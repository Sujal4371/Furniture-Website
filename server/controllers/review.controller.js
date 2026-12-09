import Review from '../models/Review.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export async function recalculateProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { product: productId, isApproved: true } },
    {
      $group: {
        _id: '$product',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Product.findByIdAndUpdate(productId, {
      rating: Math.round(stats[0].avgRating * 10) / 10,
      numReviews: stats[0].count,
    });
  } else {
    await Product.findByIdAndUpdate(productId, { rating: 0, numReviews: 0 });
  }
}

export const getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({
    product: req.params.productId,
    isApproved: true,
  }).sort({ createdAt: -1 });

  res.json({ success: true, reviews });
});

export const createReview = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { rating, title = '', comment } = req.body;

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  if (!rating || Number(rating) < 1 || Number(rating) > 5) {
    throw new ApiError(400, 'Rating must be between 1 and 5.');
  }
  if (!comment || !comment.trim()) {
    throw new ApiError(400, 'Review comment is required.');
  }

  const existing = await Review.findOne({ product: product._id, user: req.user._id });
  if (existing) {
    throw new ApiError(409, 'You have already reviewed this product.');
  }

  const hasPurchased = await Order.exists({
    user: req.user._id,
    'items.product': product._id,
    orderStatus: { $ne: 'Cancelled' },
  });

  const review = await Review.create({
    product: product._id,
    user: req.user._id,
    userName: req.user.name,
    rating: Number(rating),
    title: title.trim(),
    comment: comment.trim(),
    isVerifiedPurchase: Boolean(hasPurchased),
    isApproved: true,
  });

  await recalculateProductRating(product._id);

  res.status(201).json({ success: true, review });
});
