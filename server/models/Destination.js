import mongoose from 'mongoose';

const destinationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Destination name is required'],
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    tagline: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    region: {
      type: String,
      required: true,
      enum: ['North India', 'South India', 'West India', 'East India', 'Islands', 'Himalayas', 'International'],
    },
    travelScope: {
      type: String,
      enum: ['Domestic', 'International'],
      default: 'Domestic',
    },
    category: {
      type: String,
      required: true,
      enum: ['Mountains', 'Beaches', 'Heritage', 'Adventure', 'Spiritual', 'Backwaters', 'Honeymoon', 'Luxury'],
    },
    image: {
      type: String,
      required: [true, 'Destination image is required'],
    },
    gallery: {
      type: [String],
      default: [],
    },
    startingPrice: {
      type: Number,
      required: true,
      min: [0, 'Starting price cannot be negative'],
    },
    bestTimeToVisit: {
      type: String,
      required: true,
      trim: true,
    },
    bestSeasons: {
      type: [String],
      default: [],
    },
    popularAttractions: {
      type: [String],
      default: [],
    },
    isPopular: {
      type: Boolean,
      default: true,
    },
    rating: {
      type: Number,
      default: 4.7,
      min: 0,
      max: 5,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

destinationSchema.index({ name: 'text', description: 'text', popularAttractions: 'text' });
destinationSchema.index({ region: 1, category: 1, startingPrice: 1 });

export const Destination = mongoose.model('Destination', destinationSchema);
