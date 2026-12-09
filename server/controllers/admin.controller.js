import User from '../models/User.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import Coupon from '../models/Coupon.js';
import Banner from '../models/Banner.js';
import Contact from '../models/Contact.js';
import Newsletter from '../models/Newsletter.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { uploadImageBuffer, isCloudinaryConfigured } from '../config/cloudinary.js';
import { validateImageMagicBytes } from '../middleware/upload.middleware.js';
import { recalculateProductRating } from './review.controller.js';

function slugify(str) {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    totalOrders,
    totalCustomers,
    totalProducts,
    lowStockCount,
    revenueAgg,
    recentOrders,
    bestSellers,
    monthlySales,
  ] = await Promise.all([
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Product.countDocuments({ stock: { $lte: 5 } }),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' }, totalItemsSold: { $sum: { $size: '$items' } } } },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name email'),
    Product.find().sort({ soldCount: -1 }).limit(5).select('name sku finalPrice stock soldCount images categoryName'),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
  ]);

  res.json({
    success: true,
    stats: {
      totalOrders,
      totalSales: revenueAgg[0]?.totalItemsSold || 0,
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
      totalCustomers,
      totalProducts,
      lowStockCount,
    },
    recentOrders,
    bestSellers,
    salesChart: monthlySales.map((m) => ({
      month: m._id,
      revenue: m.revenue,
      orders: m.orders,
    })),
  });
});

// Product CRUD
export const createProduct = asyncHandler(async (req, res) => {
  const { category, name, sku } = req.body;
  const catDoc = await Category.findById(category);
  if (!catDoc) {
    throw new ApiError(400, 'Valid category ID is required.');
  }

  const slug = req.body.slug ? slugify(req.body.slug) : `${slugify(name)}-${Date.now().toString(36)}`;
  const product = await Product.create({
    ...req.body,
    slug,
    sku: (sku || `SMF-${Date.now().toString(36)}`).toUpperCase(),
    category: catDoc._id,
    categoryName: catDoc.name,
  });

  res.status(201).json({ success: true, product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');

  if (req.body.category) {
    const catDoc = await Category.findById(req.body.category);
    if (!catDoc) throw new ApiError(400, 'Valid category ID is required.');
    product.category = catDoc._id;
    product.categoryName = catDoc.name;
  }

  const updatable = [
    'name',
    'shortDescription',
    'description',
    'price',
    'discountPercent',
    'stock',
    'isAvailable',
    'material',
    'materialsAvailable',
    'colors',
    'fabrics',
    'dimensions',
    'weightKg',
    'images',
    'style',
    'roomTypes',
    'tags',
    'specifications',
    'deliveryEstimateDays',
    'isFeatured',
    'isBestSeller',
    'isNewArrival',
    'isTrending',
    'shopTheLookRoom',
  ];

  for (const field of updatable) {
    if (req.body[field] !== undefined) {
      product[field] = req.body[field];
    }
  }

  await product.save();
  res.json({ success: true, product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');
  res.json({ success: true, message: 'Product deleted.' });
});

export const uploadAdminImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please attach an image file.');
  }

  const check = validateImageMagicBytes(req.file.buffer, req.file.mimetype);
  if (!check.valid) {
    throw new ApiError(400, check.reason);
  }

  if (isCloudinaryConfigured()) {
    const uploaded = await uploadImageBuffer(req.file.buffer, { folder: 'smf-furnitures/products' });
    return res.json({ success: true, url: uploaded.url, publicId: uploaded.publicId });
  }

  // Fallback: inline base64 data URI for local development when Cloudinary keys are absent
  const dataUri = `data:${check.mimeType};base64,${req.file.buffer.toString('base64')}`;
  return res.json({
    success: true,
    url: dataUri,
    warning: 'Cloudinary is not configured; returning inline data URL for development.',
  });
});

// Category CRUD
export const createCategory = asyncHandler(async (req, res) => {
  const { name, description = '', image = '', displayOrder = 0 } = req.body;
  if (!name?.trim()) throw new ApiError(400, 'Category name is required.');

  const category = await Category.create({
    name: name.trim(),
    slug: slugify(name),
    description,
    image,
    displayOrder,
  });
  res.status(201).json({ success: true, category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (updates.name) updates.slug = slugify(updates.name);
  const category = await Category.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!category) throw new ApiError(404, 'Category not found.');
  res.json({ success: true, category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const hasProducts = await Product.exists({ category: req.params.id });
  if (hasProducts) {
    throw new ApiError(400, 'Cannot delete a category that still has products.');
  }
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found.');
  res.json({ success: true, message: 'Category deleted.' });
});

// Orders
export const getAllOrders = asyncHandler(async (req, res) => {
  const { status = '' } = req.query;
  const filter = status ? { orderStatus: status } : {};
  const orders = await Order.find(filter).sort({ createdAt: -1 }).populate('user', 'name email phone');
  res.json({ success: true, orders });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus, paymentStatus, note = '' } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  if (orderStatus) {
    order.orderStatus = orderStatus;
    order.statusHistory.push({
      status: orderStatus,
      note: note || `Status updated to ${orderStatus}`,
      updatedAt: new Date(),
    });
    if (orderStatus === 'Delivered' && order.paymentMethod === 'COD') {
      order.paymentStatus = 'paid';
    }
  }
  if (paymentStatus) {
    order.paymentStatus = paymentStatus;
  }

  await order.save();
  res.json({ success: true, order });
});

// Customers
export const getAllCustomers = asyncHandler(async (_req, res) => {
  const customers = await User.find({ role: 'customer' })
    .sort({ createdAt: -1 })
    .select('-password');

  const orderStats = await Order.aggregate([
    { $match: { orderStatus: { $ne: 'Cancelled' } } },
    { $group: { _id: '$user', orderCount: { $sum: 1 }, totalSpent: { $sum: '$totalAmount' } } },
  ]);
  const statsMap = new Map(orderStats.map((s) => [String(s._id), s]));

  const enriched = customers.map((c) => ({
    ...c.toObject(),
    orderCount: statsMap.get(String(c._id))?.orderCount || 0,
    totalSpent: statsMap.get(String(c._id))?.totalSpent || 0,
  }));

  res.json({ success: true, customers: enriched });
});

export const toggleCustomerStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user || user.role === 'admin') {
    throw new ApiError(404, 'Customer account not found.');
  }
  user.isActive = !user.isActive;
  await user.save({ validateBeforeSave: false });
  res.json({ success: true, customer: user });
});

// Coupons
export const getAllCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json({ success: true, coupons });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(req.body);
  res.status(201).json({ success: true, coupon });
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!coupon) throw new ApiError(404, 'Coupon not found.');
  res.json({ success: true, coupon });
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Coupon deleted.' });
});

// Reviews moderation
export const getAllReviews = asyncHandler(async (_req, res) => {
  const reviews = await Review.find()
    .sort({ createdAt: -1 })
    .populate('product', 'name slug')
    .populate('user', 'name email');
  res.json({ success: true, reviews });
});

export const moderateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found.');
  review.isApproved = Boolean(req.body.isApproved);
  await review.save();
  await recalculateProductRating(review.product);
  res.json({ success: true, review });
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found.');
  await recalculateProductRating(review.product);
  res.json({ success: true, message: 'Review deleted.' });
});

// Banners
export const getAllBanners = asyncHandler(async (_req, res) => {
  const banners = await Banner.find().sort({ order: 1, createdAt: -1 });
  res.json({ success: true, banners });
});

export const createBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.create(req.body);
  res.status(201).json({ success: true, banner });
});

export const updateBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!banner) throw new ApiError(404, 'Banner not found.');
  res.json({ success: true, banner });
});

export const deleteBanner = asyncHandler(async (req, res) => {
  await Banner.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Banner deleted.' });
});

// Enquiries & Newsletter
export const getAllEnquiries = asyncHandler(async (_req, res) => {
  const enquiries = await Contact.find().sort({ createdAt: -1 });
  res.json({ success: true, enquiries });
});

export const updateEnquiryStatus = asyncHandler(async (req, res) => {
  const enquiry = await Contact.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status, adminNote: req.body.adminNote || '' },
    { new: true }
  );
  if (!enquiry) throw new ApiError(404, 'Enquiry not found.');
  res.json({ success: true, enquiry });
});

export const getNewsletterSubscribers = asyncHandler(async (_req, res) => {
  const subscribers = await Newsletter.find().sort({ createdAt: -1 });
  res.json({ success: true, subscribers });
});
