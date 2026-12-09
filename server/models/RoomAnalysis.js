import mongoose from 'mongoose';

const roomAnalysisSchema = new mongoose.Schema(
  {
    analysisId: {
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
    roomType: {
      type: String,
      enum: ['Living Room', 'Bedroom', 'Dining Room'],
      required: true,
    },
    budget: {
      type: Number,
      required: true,
      min: 0,
    },
    preferredStyle: {
      type: String,
      trim: true,
      default: 'Modern',
    },
    preferredColors: {
      type: [String],
      default: [],
    },
    selectedCategories: {
      type: [String],
      default: [],
    },
    analysisResult: {
      roomType: String,
      interiorStyle: String,
      dominantColors: [
        {
          name: String,
          hex: String,
        },
      ],
      visibleFurniture: [String],
      designObservations: [String],
      approximateSpaceNotes: String,
      suggestedCategories: [String],
      summary: String,
    },
    recommendedProducts: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        reason: String,
        matchScore: Number,
      },
    ],
    // Privacy: raw photographs are processed transiently and not permanently persisted in DB
    imageRetentionPolicy: {
      type: String,
      default: 'transient_no_raw_retention',
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14-day retention
      index: { expireAfterSeconds: 0 },
    },
  },
  { timestamps: true }
);

const RoomAnalysis = mongoose.model('RoomAnalysis', roomAnalysisSchema);
export default RoomAnalysis;
