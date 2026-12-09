import User from '../models/User.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'wishlist',
    select: 'name slug price discountPercent finalPrice images categoryName material rating numReviews stock isAvailable colors',
  });
  res.json({ success: true, wishlist: user?.wishlist || [] });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const user = await User.findById(req.user._id);
  const idx = user.wishlist.findIndex((id) => String(id) === String(productId));

  let action = 'added';
  if (idx >= 0) {
    user.wishlist.splice(idx, 1);
    action = 'removed';
  } else {
    user.wishlist.push(product._id);
  }

  await user.save({ validateBeforeSave: false });
  const populated = await User.findById(req.user._id).populate({
    path: 'wishlist',
    select: 'name slug price discountPercent finalPrice images categoryName material rating numReviews stock isAvailable colors',
  });

  res.json({
    success: true,
    action,
    wishlist: populated.wishlist,
  });
});
