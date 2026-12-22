import mongoose from 'mongoose';

const itineraryItemSchema = new mongoose.Schema(
  {
    day: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    meals: { type: [String], default: [] },
    stay: { type: String, default: '' },
  },
  { _id: false }
);

const departureDateSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true },
    totalSeats: { type: Number, required: true, min: 1 },
    availableSeats: { type: Number, required: true, min: 0 },
  },
  { _id: true }
);

const packageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Package title is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
      index: true,
    },
    destinationName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    highlights: {
      type: [String],
      default: [],
    },
    images: {
      type: [String],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one package image is required',
      },
    },
    days: {
      type: Number,
      required: true,
      min: 1,
    },
    nights: {
      type: Number,
      required: true,
      min: 0,
    },
    pricePerPerson: {
      type: Number,
      required: true,
      min: 0,
      index: true,
    },
    originalPrice: {
      type: Number,
      min: 0,
    },
    hotelCategory: {
      type: String,
      required: true,
      enum: ['3-Star', '4-Star', '5-Star', 'Boutique Resort', 'Luxury Camp'],
    },
    hotelBookingPartner: {
      type: String,
      enum: ['OYO Rooms', 'OYO Townhouse', 'Direct Hotel Partner', 'Boutique Hotel', 'Luxury Resort'],
      default: 'Direct Hotel Partner',
    },
    hotelBookingIncluded: {
      type: Boolean,
      default: true,
    },
    packageType: {
      type: String,
      required: true,
      enum: [
        'Adventure',
        'Family',
        'Honeymoon',
        'Luxury',
        'Budget',
        'Group Tour',
        'Cultural',
        'Weekend Getaway',
        'Custom',
      ],
    },
    travelScope: {
      type: String,
      enum: ['Domestic', 'International'],
      default: 'Domestic',
      index: true,
    },
    isHoneymoonSpecial: {
      type: Boolean,
      default: false,
    },
    honeymoonPerks: {
      type: [String],
      default: [],
    },
    addOnServices: {
      type: [
        {
          name: { type: String, required: true, trim: true },
          price: { type: Number, required: true, min: 0 },
          description: { type: String, default: '' },
        },
      ],
      default: [],
    },
    hotelDetails: {
      name: { type: String, required: true },
      category: { type: String, required: true },
      location: { type: String, required: true },
      roomType: { type: String, default: 'Deluxe Room' },
      amenities: { type: [String], default: [] },
    },
    transportDetails: {
      mode: { type: String, required: true },
      pickupDrop: { type: String, required: true },
      localTransfers: { type: String, required: true },
      notes: { type: String, default: '' },
    },
    mealsIncluded: {
      type: String,
      required: true,
      default: 'Daily Breakfast & Dinner',
    },
    sightseeingDetails: {
      type: [String],
      default: [],
    },
    activities: {
      type: [String],
      default: [],
    },
    includedFacilities: {
      type: [String],
      default: [],
    },
    excludedFacilities: {
      type: [String],
      default: [],
    },
    itinerary: {
      type: [itineraryItemSchema],
      default: [],
    },
    departureDates: {
      type: [departureDateSchema],
      default: [],
    },
    availableSeats: {
      type: Number,
      default: 0,
      min: 0,
    },
    cancellationPolicy: {
      type: String,
      default:
        'Free cancellation up to 15 days before departure (95% refund). 50% refund between 7–14 days before departure. Non-refundable within 7 days of departure.',
    },
    rating: {
      type: Number,
      default: 4.6,
      min: 0,
      max: 5,
    },
    reviewsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    bookingsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isTrending: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

packageSchema.pre('save', function syncTotalSeats(next) {
  if (Array.isArray(this.departureDates) && this.departureDates.length > 0) {
    this.availableSeats = this.departureDates.reduce(
      (sum, d) => sum + Math.max(0, Number(d.availableSeats || 0)),
      0
    );
  }
  next();
});

packageSchema.index({ title: 'text', description: 'text', destinationName: 'text' });
packageSchema.index({ pricePerPerson: 1, days: 1, rating: -1, bookingsCount: -1 });

export const Package = mongoose.model('Package', packageSchema);
