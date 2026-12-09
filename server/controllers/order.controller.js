import crypto from 'crypto';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { calculateCartTotals } from '../utils/pricing.js';
import { verifyRazorpaySignature } from '../services/payment/razorpay.service.js';
import { sendOrderConfirmationEmail } from '../services/email/email.service.js';

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SMF-${datePart}-${rand}`;
}

export const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod, paymentDetails = {}, couponCode = '' } = req.body;

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Your cart is empty. Add items before checking out.');
  }

  const effectiveCoupon = couponCode || cart.couponCode || '';
  const totals = await calculateCartTotals(cart.items, effectiveCoupon);
  if (totals.items.length === 0) {
    throw new ApiError(400, 'No valid products found in your cart.');
  }

  // Validate payment method before mutating stock
  let paymentStatus = 'pending';
  let orderStatus = 'Pending';
  const verifiedPaymentDetails = {};

  if (paymentMethod === 'RAZORPAY') {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = paymentDetails;
    const isValid = verifyRazorpaySignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });
    if (!isValid) {
      throw new ApiError(
        400,
        'Razorpay payment signature could not be verified. Payment was not recorded.'
      );
    }
    paymentStatus = 'paid';
    orderStatus = 'Confirmed';
    verifiedPaymentDetails.razorpayOrderId = razorpayOrderId;
    verifiedPaymentDetails.razorpayPaymentId = razorpayPaymentId;
    verifiedPaymentDetails.razorpaySignature = razorpaySignature;
    verifiedPaymentDetails.verifiedAt = new Date();
  } else if (paymentMethod === 'UPI') {
    const upiRef = String(paymentDetails.upiTransactionId || '').trim();
    if (!/^[A-Za-z0-9]{8,35}$/.test(upiRef)) {
      throw new ApiError(400, 'Please enter a valid UPI Transaction / UTR reference (8-35 characters).');
    }
    paymentStatus = 'pending'; // Pending reconciliation against bank UTR
    orderStatus = 'Pending';
    verifiedPaymentDetails.upiTransactionId = upiRef;
  } else if (paymentMethod === 'COD') {
    paymentStatus = 'pending';
    orderStatus = 'Confirmed';
  }

  // Atomically reserve stock with rollback on failure
  const decremented = [];
  try {
    for (const item of totals.items) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product._id, stock: { $gte: item.quantity }, isAvailable: true },
        { $inc: { stock: -item.quantity, soldCount: item.quantity } },
        { new: true }
      );
      if (!updated) {
        throw new ApiError(
          409,
          `${item.product.name} does not have enough stock (${item.quantity} requested).`
        );
      }
      if (updated.stock === 0) {
        updated.isAvailable = false;
        await updated.save();
      }
      decremented.push({ productId: item.product._id, quantity: item.quantity });
    }
  } catch (err) {
    // Rollback any already-decremented stock
    await Promise.all(
      decremented.map((entry) =>
        Product.findByIdAndUpdate(entry.productId, {
          $inc: { stock: entry.quantity, soldCount: -entry.quantity },
          $set: { isAvailable: true },
        })
      )
    );
    throw err;
  }

  const orderNumber = generateOrderNumber();
  const invoiceNumber = `INV-${orderNumber}`;
  const maxDays = Math.max(...totals.items.map((i) => i.product.deliveryEstimateDays || 7));

  const order = await Order.create({
    orderNumber,
    invoiceNumber,
    user: req.user._id,
    items: totals.items.map((item) => ({
      product: item.product._id,
      name: item.product.name,
      slug: item.product.slug,
      image: item.product.images?.[0]?.url || '',
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
      selectedColor: item.selectedColor,
      selectedFabric: item.selectedFabric,
      selectedMaterial: item.selectedMaterial,
    })),
    shippingAddress,
    paymentMethod,
    paymentStatus,
    paymentDetails: verifiedPaymentDetails,
    subtotal: totals.subtotal,
    discountAmount: totals.discountAmount,
    deliveryCharge: totals.deliveryCharge,
    taxAmount: totals.taxAmount,
    totalAmount: totals.totalAmount,
    couponCode: totals.couponApplied,
    orderStatus,
    statusHistory: [
      {
        status: orderStatus,
        note: `Order placed via ${paymentMethod}`,
        updatedAt: new Date(),
      },
    ],
    estimatedDeliveryDate: new Date(Date.now() + maxDays * 86400000),
  });

  if (totals.couponApplied) {
    await Coupon.findOneAndUpdate(
      { code: totals.couponApplied },
      { $inc: { usedCount: 1 } }
    );
  }

  // Clear user cart
  cart.items = [];
  cart.couponCode = '';
  await cart.save();

  // Fire and forget confirmation email
  sendOrderConfirmationEmail(req.user, order).catch(() => {});

  res.status(201).json({
    success: true,
    message: 'Order placed successfully.',
    order,
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, orders });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone');
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (String(order.user._id) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to view this order.');
  }

  res.json({ success: true, order });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const { reason = 'Cancelled by customer' } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to cancel this order.');
  }

  const cancellableStatuses = ['Pending', 'Confirmed', 'Processing'];
  if (!cancellableStatuses.includes(order.orderStatus)) {
    throw new ApiError(
      400,
      `Order cannot be cancelled once it is ${order.orderStatus}.`
    );
  }

  order.orderStatus = 'Cancelled';
  order.cancellationReason = reason;
  order.cancelledAt = new Date();
  if (order.paymentStatus === 'paid') {
    order.paymentStatus = 'refunded';
  }
  order.statusHistory.push({
    status: 'Cancelled',
    note: reason,
    updatedAt: new Date(),
  });
  await order.save();

  // Restore stock
  await Promise.all(
    order.items.map((item) =>
      Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity, soldCount: -item.quantity },
        $set: { isAvailable: true },
      })
    )
  );

  res.json({ success: true, message: 'Order cancelled and stock restored.', order });
});

export const getOrderInvoice = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone');
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }
  if (String(order.user._id) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to access this invoice.');
  }

  res.json({
    success: true,
    invoice: {
      invoiceNumber: order.invoiceNumber,
      orderNumber: order.orderNumber,
      issuedAt: order.createdAt,
      seller: {
        name: env.company.name,
        email: env.company.email,
        phone: env.company.phone,
        address: env.company.address,
      },
      customer: {
        name: order.shippingAddress.fullName,
        email: order.user.email,
        phone: order.shippingAddress.phone,
        address: `${order.shippingAddress.street}, ${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.pincode}`,
      },
      items: order.items,
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      deliveryCharge: order.deliveryCharge,
      totalAmount: order.totalAmount,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
    },
  });
});
