import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { calculateCartTotals, evaluateCoupon } from '../utils/pricing.js';

async function loadPopulatedCart(userId) {
  let cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    select: 'name slug price discountPercent finalPrice stock isAvailable images categoryName material colors fabrics deliveryEstimateDays',
  });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  // Prune deleted products
  const validItems = cart.items.filter((item) => item.product !== null);
  if (validItems.length !== cart.items.length) {
    cart.items = validItems;
    await cart.save();
  }
  const totals = await calculateCartTotals(cart.items, cart.couponCode);
  return { cart, totals };
}

export const getCart = asyncHandler(async (req, res) => {
  const { totals } = await loadPopulatedCart(req.user._id);
  res.json({ success: true, cart: totals });
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1, selectedColor = '', selectedFabric = '', selectedMaterial = '' } = req.body;

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }
  if (!product.isAvailable || product.stock < 1) {
    throw new ApiError(400, `${product.name} is currently out of stock.`);
  }

  const qty = Math.max(1, Math.min(20, Number(quantity) || 1));
  if (qty > product.stock) {
    throw new ApiError(400, `Only ${product.stock} unit(s) of ${product.name} available in stock.`);
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  const colorChoice = selectedColor || product.colors?.[0]?.name || '';
  const fabricChoice = selectedFabric || product.fabrics?.[0] || '';
  const materialChoice = selectedMaterial || product.material || '';

  const existing = cart.items.find(
    (item) =>
      String(item.product) === String(productId) &&
      item.selectedColor === colorChoice &&
      item.selectedFabric === fabricChoice &&
      item.selectedMaterial === materialChoice
  );

  if (existing) {
    const newQty = existing.quantity + qty;
    if (newQty > product.stock) {
      throw new ApiError(400, `Cannot add more. Only ${product.stock} unit(s) available in stock.`);
    }
    existing.quantity = Math.min(20, newQty);
  } else {
    cart.items.push({
      product: product._id,
      quantity: qty,
      selectedColor: colorChoice,
      selectedFabric: fabricChoice,
      selectedMaterial: materialChoice,
    });
  }

  await cart.save();
  const { totals } = await loadPopulatedCart(req.user._id);
  res.status(200).json({ success: true, message: `${product.name} added to cart.`, cart: totals });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const { quantity } = req.body;

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found.');

  const item = cart.items.id(itemId);
  if (!item) throw new ApiError(404, 'Cart item not found.');

  const product = await Product.findById(item.product);
  if (!product) {
    item.deleteOne();
    await cart.save();
    throw new ApiError(404, 'Product is no longer available.');
  }

  const nextQty = Number(quantity);
  if (nextQty <= 0) {
    item.deleteOne();
  } else {
    if (nextQty > product.stock) {
      throw new ApiError(400, `Only ${product.stock} unit(s) available in stock.`);
    }
    item.quantity = Math.min(20, nextQty);
  }

  await cart.save();
  const { totals } = await loadPopulatedCart(req.user._id);
  res.json({ success: true, cart: totals });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found.');

  const item = cart.items.id(itemId);
  if (!item) throw new ApiError(404, 'Cart item not found.');

  item.deleteOne();
  await cart.save();

  const { totals } = await loadPopulatedCart(req.user._id);
  res.json({ success: true, cart: totals });
});

export const applyCouponToCart = asyncHandler(async (req, res) => {
  const { code = '' } = req.body;
  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Your cart is empty.');
  }

  if (!code.trim()) {
    cart.couponCode = '';
    await cart.save();
    const { totals } = await loadPopulatedCart(req.user._id);
    return res.json({ success: true, message: 'Coupon removed.', cart: totals });
  }

  const { subtotal } = await calculateCartTotals(cart.items, '');
  const result = await evaluateCoupon(code, subtotal);
  if (!result.valid) {
    throw new ApiError(400, result.message);
  }

  cart.couponCode = result.coupon.code;
  await cart.save();

  const { totals } = await loadPopulatedCart(req.user._id);
  return res.json({ success: true, message: result.message, cart: totals });
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { items: [], couponCode: '' },
    { upsert: true }
  );
  const { totals } = await loadPopulatedCart(req.user._id);
  res.json({ success: true, cart: totals });
});
