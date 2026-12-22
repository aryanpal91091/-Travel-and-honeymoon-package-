import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    gateway: {
      type: String,
      default: 'PayzoPlus',
    },
    payzoplusOrderId: {
      type: String,
      required: true,
      unique: true,
    },
    payzoplusPaymentId: {
      type: String,
      sparse: true,
      unique: true,
    },
    payzoplusSignature: {
      type: String,
      select: false,
    },
    paymentMethod: {
      type: String,
      default: '',
    },
    transactionId: {
      type: String,
      default: '',
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    amountInPaise: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    status: {
      type: String,
      enum: ['Created', 'Verified', 'Failed', 'Refunded'],
      default: 'Created',
      index: true,
    },
    failureReason: {
      type: String,
      default: '',
    },
    verifiedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

export const Payment = mongoose.model('Payment', paymentSchema);
