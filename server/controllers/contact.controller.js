import Contact from '../models/Contact.js';
import Newsletter from '../models/Newsletter.js';
import Banner from '../models/Banner.js';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const submitEnquiry = asyncHandler(async (req, res) => {
  const { name, email, phone = '', subject, message } = req.body;
  if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
    throw new ApiError(400, 'Name, email, subject, and message are required.');
  }

  const contact = await Contact.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    subject: subject.trim(),
    message: message.trim(),
  });

  res.status(201).json({
    success: true,
    message: 'Thank you for reaching out. Our concierge team will respond shortly.',
    enquiryId: contact._id,
  });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email, source = 'footer' } = req.body;
  if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }

  const normalized = email.trim().toLowerCase();
  const existing = await Newsletter.findOne({ email: normalized });
  if (existing) {
    existing.isSubscribed = true;
    await existing.save();
    return res.json({
      success: true,
      message: 'You are subscribed to SMF Furnitures updates.',
    });
  }

  await Newsletter.create({ email: normalized, source });
  return res.status(201).json({
    success: true,
    message: 'Welcome to SMF Furnitures. You are now subscribed.',
  });
});

export const getPublicStorefrontConfig = asyncHandler(async (_req, res) => {
  const banners = await Banner.find({ isActive: true })
    .sort({ order: 1, createdAt: -1 })
    .populate('featuredProductIds', 'name slug finalPrice price discountPercent images categoryName');

  res.json({
    success: true,
    company: env.company,
    banners,
  });
});
