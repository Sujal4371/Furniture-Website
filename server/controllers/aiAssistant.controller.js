import crypto from 'crypto';
import Conversation from '../models/Conversation.js';
import RoomAnalysis from '../models/RoomAnalysis.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { retrieveProductsForAssistant } from '../services/ai/productRetrieval.service.js';
import { generateAssistantResponse } from '../services/ai/aiAssistant.service.js';

export const chatWithAssistant = asyncHandler(async (req, res) => {
  const {
    message,
    conversationId: incomingConversationId,
    history = [],
    roomAnalysisId = '',
    selectedProductId = '',
  } = req.body;

  if (!message || typeof message !== 'string' || !message.trim()) {
    throw new ApiError(400, 'Please enter a message for the shopping assistant.');
  }
  const cleanMessage = message.trim().slice(0, 1500);
  const conversationId =
    incomingConversationId?.trim() || `conv_${crypto.randomUUID()}`;

  let conversation = await Conversation.findOne({ conversationId });
  if (!conversation) {
    conversation = new Conversation({
      conversationId,
      user: req.user?._id || null,
      messages: [],
    });
  } else if (req.user && !conversation.user) {
    conversation.user = req.user._id;
  }

  // Attach or refresh Room Studio context if roomAnalysisId is provided
  if (roomAnalysisId) {
    const analysis = await RoomAnalysis.findOne({ analysisId: roomAnalysisId });
    if (analysis) {
      conversation.roomAnalysisId = analysis.analysisId;
      conversation.roomContext = {
        roomType: analysis.analysisResult?.roomType || analysis.roomType,
        interiorStyle: analysis.analysisResult?.interiorStyle || analysis.preferredStyle,
        dominantColors: (analysis.analysisResult?.dominantColors || []).map((c) => c.name).filter(Boolean),
        visibleFurniture: analysis.analysisResult?.visibleFurniture || [],
        suggestedCategories: analysis.analysisResult?.suggestedCategories || analysis.selectedCategories || [],
        preferredStyle: analysis.preferredStyle,
        preferredColors: analysis.preferredColors || [],
        budget: analysis.budget,
        summary: analysis.analysisResult?.summary || '',
      };
    }
  }

  // Attach selected product context if customer clicked "Ask AI about similar"
  if (selectedProductId) {
    const selectedProduct = await Product.findById(selectedProductId).select('name categoryName style finalPrice');
    if (selectedProduct) {
      conversation.roomContext = {
        ...(conversation.roomContext || {}),
        selectedProductId: String(selectedProduct._id),
        selectedProductName: selectedProduct.name,
        suggestedCategories: [
          selectedProduct.categoryName,
          ...(conversation.roomContext?.suggestedCategories || []),
        ].slice(0, 4),
      };
    }
  }

  // 1. Retrieve verified MongoDB products matching query & room context
  const { intent, products: candidateProducts, matchQuality } = await retrieveProductsForAssistant(
    cleanMessage,
    conversation.roomContext,
    8
  );

  // Merge persisted history with any caller-supplied history if conversation is new
  const effectiveHistory =
    conversation.messages.length > 0
      ? conversation.messages
      : Array.isArray(history)
      ? history.slice(-8)
      : [];

  // 2. Call OpenAI with verified MongoDB catalog context
  const aiResult = await generateAssistantResponse({
    message: cleanMessage,
    history: effectiveHistory,
    candidateProducts,
    matchQuality,
    roomContext: conversation.roomContext?.roomType ? conversation.roomContext : null,
  });

  // 3. Persist conversation turn
  conversation.messages.push({
    role: 'user',
    content: cleanMessage,
    timestamp: new Date(),
  });

  const reasonMap = {};
  const recommendedIds = [];
  for (const rec of aiResult.recommendations) {
    const pid = String(rec.product._id);
    recommendedIds.push(rec.product._id);
    reasonMap[pid] = rec.reason;
  }

  conversation.messages.push({
    role: 'assistant',
    content: aiResult.reply,
    recommendedProductIds: recommendedIds,
    recommendationReasons: reasonMap,
    followUpQuestions: aiResult.followUpQuestions,
    timestamp: new Date(),
  });

  // Keep conversation bounded to last 40 messages
  if (conversation.messages.length > 40) {
    conversation.messages = conversation.messages.slice(-40);
  }
  conversation.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await conversation.save();

  res.status(aiResult.aiUnavailable ? 503 : 200).json({
    success: !aiResult.aiUnavailable,
    aiUnavailable: aiResult.aiUnavailable,
    conversationId: conversation.conversationId,
    reply: aiResult.reply,
    recommendations: aiResult.recommendations,
    followUpQuestions: aiResult.followUpQuestions,
    extractedIntent: intent,
    roomContext: conversation.roomContext?.roomType ? conversation.roomContext : null,
  });
});

export const getConversationHistory = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const conversation = await Conversation.findOne({ conversationId }).populate({
    path: 'messages.recommendedProductIds',
    select: 'name slug price discountPercent finalPrice stock isAvailable images categoryName material colors deliveryEstimateDays rating',
  });

  if (!conversation) {
    return res.json({ success: true, conversationId, messages: [], roomContext: null });
  }

  return res.json({
    success: true,
    conversationId: conversation.conversationId,
    roomAnalysisId: conversation.roomAnalysisId,
    roomContext: conversation.roomContext?.roomType ? conversation.roomContext : null,
    messages: conversation.messages.map((m) => ({
      role: m.role,
      content: m.content,
      timestamp: m.timestamp,
      followUpQuestions: m.followUpQuestions || [],
      recommendations: (m.recommendedProductIds || []).map((prod) => ({
        product: prod,
        reason: m.recommendationReasons?.get?.(String(prod._id)) || '',
      })),
    })),
  });
});

export const clearConversation = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  await Conversation.findOneAndDelete({ conversationId });
  res.json({ success: true, message: 'Conversation cleared.' });
});
