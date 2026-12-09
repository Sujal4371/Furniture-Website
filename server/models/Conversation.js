import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 6000,
    },
    recommendedProductIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
      },
    ],
    recommendationReasons: {
      type: Map,
      of: String,
      default: {},
    },
    followUpQuestions: {
      type: [String],
      default: [],
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    conversationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    roomAnalysisId: {
      type: String,
      default: '',
      index: true,
    },
    roomContext: {
      roomType: { type: String, default: '' },
      interiorStyle: { type: String, default: '' },
      dominantColors: { type: [String], default: [] },
      visibleFurniture: { type: [String], default: [] },
      suggestedCategories: { type: [String], default: [] },
      preferredStyle: { type: String, default: '' },
      preferredColors: { type: [String], default: [] },
      budget: { type: Number, default: 0 },
      selectedProductId: { type: String, default: '' },
      selectedProductName: { type: String, default: '' },
      summary: { type: String, default: '' },
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7-day retention policy
      index: { expireAfterSeconds: 0 },
    },
  },
  { timestamps: true }
);

const Conversation = mongoose.model('Conversation', conversationSchema);
export default Conversation;
