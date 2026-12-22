import mongoose from 'mongoose';

const travelerSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 1, max: 120 },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
    idType: { type: String, enum: ['Aadhaar', 'Passport', 'PAN', 'Driving License'], default: 'Aadhaar' },
    idNumber: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    package: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      required: true,
      index: true,
    },
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
    },
    departureDateId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    departureDate: {
      type: Date,
      required: true,
    },
    travelersCount: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
    },
    travelers: {
      type: [travelerSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one traveler detail is required',
      },
    },
    contactEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    contactPhone: {
      type: String,
      required: true,
      trim: true,
    },
    specialRequests: {
      type: String,
      trim: true,
      default: '',
    },
    additionalServices: {
      type: [
        {
          name: { type: String, required: true, trim: true },
          price: { type: Number, required: true, min: 0 },
        },
      ],
      default: [],
    },
    hotelBooking: {
      partnerType: {
        type: String,
        enum: ['OYO', 'Hotel'],
        default: 'Hotel',
      },
      partnerName: { type: String, default: '' },
      hotelName: { type: String, default: '' },
      roomType: { type: String, default: 'Deluxe Room' },
      voucherCode: { type: String, default: '' },
      status: {
        type: String,
        enum: ['Pending', 'Confirmed', 'Cancelled'],
        default: 'Pending',
      },
    },
    pricing: {
      pricePerPerson: { type: Number, required: true, min: 0 },
      subtotal: { type: Number, required: true, min: 0 },
      addOnsTotal: { type: Number, default: 0, min: 0 },
      taxesAndFees: { type: Number, required: true, min: 0 },
      discountAmount: { type: Number, default: 0, min: 0 },
      couponCode: { type: String, default: '' },
      totalAmount: { type: Number, required: true, min: 0 },
      currency: { type: String, default: 'INR' },
    },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Cancelled', 'Completed'],
      default: 'Pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Failed', 'Refunded'],
      default: 'Pending',
      index: true,
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
    },
    cancelledAt: { type: Date },
    cancellationReason: { type: String, default: '' },
    refundAmount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ status: 1, createdAt: -1 });

export const Booking = mongoose.model('Booking', bookingSchema);
