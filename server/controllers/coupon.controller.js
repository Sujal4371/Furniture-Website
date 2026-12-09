import Coupon from '../models/Coupon.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { evaluateCoupon } from '../utils/pricing.js';

export const getPublicCoupons = asyncHandler(async (_req, res) => {
  const now = new Date();
  const coupons = await Coupon.find({
    isActive: true,
    validUntil: { $gte: now },
  })
    .sort({ createdAt: -1 })
    .select('code description discountType discountValue minOrderAmount maxDiscountAmount validUntil');

  res.json({ success: true, coupons });
});

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal = 0 } = req.body;
  if (!code) {
    throw new ApiError(400, 'Coupon code is required.');
  }

  const result = await evaluateCoupon(code, Number(subtotal) || 0);
  if (!result.valid) {
    throw new ApiError(400, result.message);
  }

  res.json({
    success: true,
    coupon: {
      code: result.coupon.code,
      discountType: result.coupon.discountType,
      discountValue: result.coupon.discountValue,
      discountAmount: result.discountAmount,
    },
    message: result.message,
  });
});
