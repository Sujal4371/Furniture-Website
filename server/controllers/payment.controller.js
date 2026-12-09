import Cart from '../models/Cart.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { calculateCartTotals } from '../utils/pricing.js';
import {
  createRazorpayOrder,
  isRazorpayConfigured,
  verifyRazorpaySignature,
} from '../services/payment/razorpay.service.js';

export const getPaymentConfig = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    razorpayConfigured: isRazorpayConfigured(),
    methods: ['COD', 'UPI', 'RAZORPAY'],
  });
});

export const createPaymentOrder = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Cart is empty.');
  }

  const couponCode = req.body.couponCode || cart.couponCode || '';
  const totals = await calculateCartTotals(cart.items, couponCode);
  if (totals.totalAmount <= 0) {
    throw new ApiError(400, 'Invalid payable amount.');
  }

  const razorpayOrder = await createRazorpayOrder({
    amountInInr: totals.totalAmount,
    receipt: `rcpt_${req.user._id}_${Date.now()}`,
    notes: { userId: String(req.user._id) },
  });

  res.json({
    success: true,
    razorpayOrder,
    payableAmount: totals.totalAmount,
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
  const verified = verifyRazorpaySignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });

  if (!verified) {
    throw new ApiError(400, 'Payment signature verification failed.');
  }

  res.json({
    success: true,
    verified: true,
    message: 'Payment signature verified.',
  });
});
