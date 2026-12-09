import User from '../models/User.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, avatar } = req.body;
  const updates = {};
  if (name && name.trim().length >= 2) updates.name = name.trim();
  if (phone !== undefined) updates.phone = String(phone).trim();
  if (avatar !== undefined) updates.avatar = String(avatar).trim();

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  }).select('-password');

  res.json({ success: true, user });
});

export const addAddress = asyncHandler(async (req, res) => {
  const { label, fullName, phone, street, city, state, pincode, country, isDefault } = req.body;
  if (!fullName || !phone || !street || !city || !state || !pincode) {
    throw new ApiError(400, 'Please fill in all required address fields.');
  }

  const user = await User.findById(req.user._id);
  if (isDefault || user.addresses.length === 0) {
    user.addresses.forEach((a) => {
      a.isDefault = false;
    });
  }

  user.addresses.push({
    label: label || 'Home',
    fullName,
    phone,
    street,
    city,
    state,
    pincode,
    country: country || 'India',
    isDefault: Boolean(isDefault || user.addresses.length === 0),
  });

  await user.save();
  res.status(201).json({ success: true, addresses: user.addresses });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const addr = user.addresses.id(req.params.addressId);
  if (!addr) {
    throw new ApiError(404, 'Address not found.');
  }

  const fields = ['label', 'fullName', 'phone', 'street', 'city', 'state', 'pincode', 'country'];
  for (const field of fields) {
    if (req.body[field] !== undefined) addr[field] = req.body[field];
  }

  if (req.body.isDefault === true) {
    user.addresses.forEach((a) => {
      a.isDefault = a._id.equals(addr._id);
    });
  }

  await user.save();
  res.json({ success: true, addresses: user.addresses });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const addr = user.addresses.id(req.params.addressId);
  if (!addr) {
    throw new ApiError(404, 'Address not found.');
  }

  const wasDefault = addr.isDefault;
  addr.deleteOne();
  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();
  res.json({ success: true, addresses: user.addresses });
});

export const recordRecentlyViewed = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId).select('_id');
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const user = await User.findById(req.user._id);
  user.recentlyViewed = user.recentlyViewed.filter(
    (entry) => String(entry.product) !== String(productId)
  );
  user.recentlyViewed.unshift({ product: product._id, viewedAt: new Date() });
  user.recentlyViewed = user.recentlyViewed.slice(0, 12);
  await user.save({ validateBeforeSave: false });

  res.json({ success: true });
});

export const getRecentlyViewed = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'recentlyViewed.product',
    select: 'name slug price discountPercent finalPrice images categoryName material rating numReviews stock isAvailable colors',
  });

  const products = (user?.recentlyViewed || [])
    .map((entry) => entry.product)
    .filter(Boolean);

  res.json({ success: true, products });
});
