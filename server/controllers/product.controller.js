import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const PINCODE_DELIVERY_ZONES = {
  '5': { region: 'South India Metro & Tier-1', baseDays: 3, codEligible: true, assemblyIncluded: true },
  '4': { region: 'West India & Mumbai/Pune Corridor', baseDays: 4, codEligible: true, assemblyIncluded: true },
  '1': { region: 'North India & NCR', baseDays: 4, codEligible: true, assemblyIncluded: true },
  '2': { region: 'North & Central Belt', baseDays: 5, codEligible: true, assemblyIncluded: true },
  '6': { region: 'Southern Peninsula & Chennai/Kochi', baseDays: 4, codEligible: true, assemblyIncluded: true },
  '7': { region: 'East India & Kolkata Hub', baseDays: 5, codEligible: true, assemblyIncluded: false },
  '3': { region: 'Rajasthan & Gujarat Hub', baseDays: 5, codEligible: true, assemblyIncluded: true },
  '8': { region: 'Eastern Heartland', baseDays: 6, codEligible: true, assemblyIncluded: false },
  '9': { region: 'Special Service Zone', baseDays: 7, codEligible: false, assemblyIncluded: false },
};

export const getProducts = asyncHandler(async (req, res) => {
  const {
    q = '',
    category = '',
    material = '',
    color = '',
    style = '',
    roomType = '',
    minPrice,
    maxPrice,
    minRating,
    inStock,
    featured,
    bestSeller,
    newArrival,
    trending,
    shopTheLook,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};

  if (q && q.trim()) {
    const safeQ = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(safeQ, 'i');
    filter.$or = [
      { name: regex },
      { shortDescription: regex },
      { description: regex },
      { categoryName: regex },
      { material: regex },
      { style: regex },
      { tags: regex },
      { 'colors.name': regex },
    ];
  }

  if (category && category !== 'all') {
    const catDoc = await Category.findOne({
      $or: [{ slug: category.toLowerCase() }, { name: new RegExp(`^${category}$`, 'i') }],
    });
    if (catDoc) {
      filter.category = catDoc._id;
    } else {
      filter.categoryName = new RegExp(category, 'i');
    }
  }

  if (material) {
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [
        { material: new RegExp(material, 'i') },
        { materialsAvailable: new RegExp(material, 'i') },
      ],
    });
  }

  if (color) {
    filter['colors.name'] = new RegExp(color, 'i');
  }

  if (style) {
    filter.style = new RegExp(style, 'i');
  }

  if (roomType) {
    filter.roomTypes = new RegExp(roomType, 'i');
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.finalPrice = {};
    if (minPrice !== undefined && minPrice !== '') filter.finalPrice.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== '') filter.finalPrice.$lte = Number(maxPrice);
  }

  if (minRating !== undefined && minRating !== '') {
    filter.rating = { $gte: Number(minRating) };
  }

  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
    filter.isAvailable = true;
  }

  if (featured === 'true') filter.isFeatured = true;
  if (bestSeller === 'true') filter.isBestSeller = true;
  if (newArrival === 'true') filter.isNewArrival = true;
  if (trending === 'true') filter.isTrending = true;
  if (shopTheLook) filter.shopTheLookRoom = new RegExp(shopTheLook, 'i');

  const sortMap = {
    price_asc: { finalPrice: 1 },
    price_desc: { finalPrice: -1 },
    newest: { createdAt: -1 },
    best_selling: { soldCount: -1, rating: -1 },
    top_rated: { rating: -1, numReviews: -1 },
  };
  const sortQuery = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total, facets] = await Promise.all([
    Product.find(filter).sort(sortQuery).skip(skip).limit(limitNum).populate('category', 'name slug'),
    Product.countDocuments(filter),
    Product.aggregate([
      {
        $group: {
          _id: null,
          materials: { $addToSet: '$material' },
          styles: { $addToSet: '$style' },
          minPrice: { $min: '$finalPrice' },
          maxPrice: { $max: '$finalPrice' },
        },
      },
    ]),
  ]);

  res.json({
    success: true,
    products,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
    facets: facets[0] || { materials: [], styles: [], minPrice: 0, maxPrice: 200000 },
  });
});

export const getSearchSuggestions = asyncHandler(async (req, res) => {
  const { q = '' } = req.query;
  if (!q.trim()) {
    return res.json({ success: true, suggestions: [] });
  }
  const safeQ = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(safeQ, 'i');

  const products = await Product.find({
    $or: [
      { name: regex },
      { categoryName: regex },
      { material: regex },
      { 'colors.name': regex },
    ],
  })
    .limit(6)
    .select('name slug categoryName finalPrice images material');

  return res.json({ success: true, suggestions: products });
});

export const getProductByIdOrSlug = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.Types.ObjectId.isValid(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const product = await Product.findOne(query).populate('category', 'name slug');
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const related = await Product.find({
    _id: { $ne: product._id },
    $or: [{ category: product.category._id }, { style: product.style }],
  })
    .limit(4)
    .select('name slug price discountPercent finalPrice images categoryName material rating numReviews stock isAvailable colors');

  res.json({ success: true, product, related });
});

export const compareProducts = asyncHandler(async (req, res) => {
  const idsParam = req.query.ids || '';
  const ids = idsParam
    .split(',')
    .map((id) => id.trim())
    .filter((id) => mongoose.Types.ObjectId.isValid(id))
    .slice(0, 3);

  if (ids.length === 0) {
    return res.json({ success: true, products: [] });
  }

  const products = await Product.find({ _id: { $in: ids } }).populate('category', 'name slug');
  return res.json({ success: true, products });
});

export const checkPincodeDelivery = asyncHandler(async (req, res) => {
  const { pincode } = req.params;
  if (!/^[1-9][0-9]{5}$/.test(pincode)) {
    throw new ApiError(400, 'Please enter a valid 6-digit Indian PIN code.');
  }

  const zone = PINCODE_DELIVERY_ZONES[pincode[0]] || PINCODE_DELIVERY_ZONES['5'];
  const minDate = new Date(Date.now() + zone.baseDays * 86400000);
  const maxDate = new Date(Date.now() + (zone.baseDays + 2) * 86400000);

  res.json({
    success: true,
    serviceable: true,
    pincode,
    region: zone.region,
    estimatedDays: `${zone.baseDays}–${zone.baseDays + 2} business days`,
    estimatedRange: `${minDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${maxDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`,
    codAvailable: zone.codEligible,
    freeInstallation: zone.assemblyIncluded,
  });
});
