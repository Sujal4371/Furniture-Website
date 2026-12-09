import crypto from 'crypto';
import RoomAnalysis from '../models/RoomAnalysis.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { validateImageMagicBytes } from '../middleware/upload.middleware.js';
import {
  isCloudinaryConfigured,
  uploadImageBuffer,
  deleteCloudinaryAsset,
} from '../config/cloudinary.js';
import { analyzeRoomWithGemini } from '../services/ai/roomAnalysis.service.js';
import { generateRoomRecommendations } from '../services/ai/roomRecommendations.service.js';

function parseArrayInput(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
    } catch {
      return value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
    }
  }
  return [];
}

export const analyzeRoom = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload a room photograph (JPEG, PNG, or WebP, max 5 MB).');
  }

  const magicCheck = validateImageMagicBytes(req.file.buffer, req.file.mimetype);
  if (!magicCheck.valid) {
    throw new ApiError(400, magicCheck.reason);
  }

  const {
    roomType = 'Living Room',
    budget = 100000,
    preferredStyle = '',
  } = req.body;

  if (!['Living Room', 'Bedroom', 'Dining Room'].includes(roomType)) {
    throw new ApiError(400, 'Supported room types are Living Room, Bedroom, and Dining Room.');
  }

  const numericBudget = Math.max(0, Number(budget) || 0);
  const preferredColors = parseArrayInput(req.body.preferredColors);
  const selectedCategories = parseArrayInput(req.body.selectedCategories);

  // Transient processing: if Cloudinary is configured, upload transiently for pipeline validation
  // and immediately remove after Gemini analysis so room photographs are never retained unnecessarily.
  let tempCloudinaryId = null;
  try {
    if (isCloudinaryConfigured()) {
      const tempUpload = await uploadImageBuffer(req.file.buffer, {
        folder: 'smf-furnitures/temp-room-analysis',
      });
      tempCloudinaryId = tempUpload?.publicId || null;
    }

    const analysisResult = await analyzeRoomWithGemini({
      buffer: req.file.buffer,
      mimeType: magicCheck.mimeType,
      roomType,
      preferredStyle,
      preferredColors,
    });

    const recommendations = await generateRoomRecommendations({
      roomType: analysisResult.roomType || roomType,
      budget: numericBudget,
      preferredStyle,
      preferredColors,
      selectedCategories,
      analysisResult,
      limit: 9,
    });

    const analysisId = `room_${crypto.randomUUID()}`;
    await RoomAnalysis.create({
      analysisId,
      user: req.user?._id || null,
      roomType,
      budget: numericBudget,
      preferredStyle,
      preferredColors,
      selectedCategories,
      analysisResult,
      recommendedProducts: recommendations.map((r) => ({
        product: r.product._id,
        reason: r.reason,
        matchScore: r.matchScore,
      })),
      imageRetentionPolicy: 'transient_no_raw_retention',
    });

    res.status(200).json({
      success: true,
      analysisId,
      disclaimer:
        'AI Room Studio provides visual style and product recommendations as a shopping aid, not exact architectural measurements.',
      roomType: analysisResult.roomType,
      interiorStyle: analysisResult.interiorStyle,
      dominantColors: analysisResult.dominantColors,
      visibleFurniture: analysisResult.visibleFurniture,
      designObservations: analysisResult.designObservations,
      approximateSpaceNotes: analysisResult.approximateSpaceNotes,
      suggestedCategories: analysisResult.suggestedCategories,
      summary: analysisResult.summary,
      recommendations,
    });
  } finally {
    if (tempCloudinaryId) {
      await deleteCloudinaryAsset(tempCloudinaryId);
    }
  }
});

export const getRoomRecommendations = asyncHandler(async (req, res) => {
  const {
    analysisId,
    roomType,
    budget,
    preferredStyle,
    preferredColors,
    selectedCategories,
  } = req.body;

  let savedAnalysis = null;
  if (analysisId) {
    savedAnalysis = await RoomAnalysis.findOne({ analysisId });
    if (!savedAnalysis) {
      throw new ApiError(404, 'Room analysis session not found or expired.');
    }
  }

  const effectiveRoomType = roomType || savedAnalysis?.analysisResult?.roomType || savedAnalysis?.roomType || 'Living Room';
  const effectiveBudget = budget !== undefined ? Number(budget) : savedAnalysis?.budget || 100000;
  const effectiveStyle = preferredStyle !== undefined ? preferredStyle : savedAnalysis?.preferredStyle || '';
  const effectiveColors = preferredColors !== undefined ? parseArrayInput(preferredColors) : savedAnalysis?.preferredColors || [];
  const effectiveCategories = selectedCategories !== undefined ? parseArrayInput(selectedCategories) : savedAnalysis?.selectedCategories || [];

  const recommendations = await generateRoomRecommendations({
    roomType: effectiveRoomType,
    budget: effectiveBudget,
    preferredStyle: effectiveStyle,
    preferredColors: effectiveColors,
    selectedCategories: effectiveCategories,
    analysisResult: savedAnalysis?.analysisResult || {},
    limit: 9,
  });

  if (savedAnalysis) {
    savedAnalysis.budget = effectiveBudget;
    savedAnalysis.preferredStyle = effectiveStyle;
    savedAnalysis.preferredColors = effectiveColors;
    savedAnalysis.selectedCategories = effectiveCategories;
    savedAnalysis.recommendedProducts = recommendations.map((r) => ({
      product: r.product._id,
      reason: r.reason,
      matchScore: r.matchScore,
    }));
    await savedAnalysis.save();
  }

  res.json({
    success: true,
    analysisId: savedAnalysis?.analysisId || null,
    recommendations,
  });
});

export const getSavedRoomAnalysis = asyncHandler(async (req, res) => {
  const analysis = await RoomAnalysis.findOne({ analysisId: req.params.analysisId }).populate({
    path: 'recommendedProducts.product',
    populate: { path: 'category', select: 'name slug' },
  });

  if (!analysis) {
    throw new ApiError(404, 'Room analysis not found.');
  }

  res.json({
    success: true,
    analysisId: analysis.analysisId,
    roomType: analysis.analysisResult?.roomType || analysis.roomType,
    interiorStyle: analysis.analysisResult?.interiorStyle,
    dominantColors: analysis.analysisResult?.dominantColors || [],
    visibleFurniture: analysis.analysisResult?.visibleFurniture || [],
    designObservations: analysis.analysisResult?.designObservations || [],
    approximateSpaceNotes: analysis.analysisResult?.approximateSpaceNotes,
    suggestedCategories: analysis.analysisResult?.suggestedCategories || [],
    summary: analysis.analysisResult?.summary,
    preferences: {
      budget: analysis.budget,
      preferredStyle: analysis.preferredStyle,
      preferredColors: analysis.preferredColors,
      selectedCategories: analysis.selectedCategories,
    },
    recommendations: (analysis.recommendedProducts || [])
      .filter((r) => r.product)
      .map((r) => ({
        product: r.product,
        reason: r.reason,
        matchScore: r.matchScore,
      })),
  });
});
