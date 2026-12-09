import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    subtitle: { type: String, trim: true, default: '', maxlength: 300 },
    badge: { type: String, trim: true, default: '' },
    ctaText: { type: String, trim: true, default: 'Explore Collection' },
    ctaLink: { type: String, trim: true, default: '/products' },
    image: { type: String, required: true },
    placement: {
      type: String,
      enum: ['hero', 'offer', 'inspiration'],
      default: 'offer',
      index: true,
    },
    featuredProductIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
      },
    ],
    isActive: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Banner = mongoose.model('Banner', bannerSchema);
export default Banner;
