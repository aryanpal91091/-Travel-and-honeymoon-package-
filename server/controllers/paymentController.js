import crypto from 'crypto';
import { z } from 'zod';
import { env } from '../config/env.js';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { Package } from '../models/Package.js';
import { Coupon } from '../models/Coupon.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

function isPayzoPlusConfigured() {
  return (
    Boolean(env.payzoplusMerchantId) &&
    Boolean(env.payzoplusApiKey) &&
    Boolean(env.payzoplusSecretKey) &&
    !env.payzoplusMerchantId.includes('your_merchant_id') &&
    !env.payzoplusApiKey.includes('your_api_key') &&
    !env.payzoplusSecretKey.includes('your_payzoplus')
  );
}

export function verifyPayzoPlusSignature({ orderId, paymentId, signature, secret }) {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { bookingId } = z.object({ bookingId: z.string().min(1) }).parse(req.body);

  const booking = await Booking.findById(bookingId).populate('package', 'title');
  if (!booking) {
    throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  }
  if (String(booking.user) !== String(req.user._id)) {
    throw new AppError('Unauthorized to pay for this booking.', 403, 'FORBIDDEN');
  }
  if (booking.status === 'Cancelled') {
    throw new AppError('Cannot pay for a cancelled booking.', 400, 'BOOKING_CANCELLED');
  }
  if (booking.paymentStatus === 'Paid') {
    throw new AppError('This booking is already paid and confirmed.', 400, 'ALREADY_PAID');
  }

  if (!isPayzoPlusConfigured()) {
    throw new AppError(
      'PayzoPlus test credentials are not configured on the server. Set PAYZOPLUS_MERCHANT_ID, PAYZOPLUS_API_KEY, and PAYZOPLUS_SECRET_KEY in .env to process payments.',
      503,
      'PAYMENT_GATEWAY_UNCONFIGURED'
    );
  }

  const amountInPaise = Math.round(booking.pricing.totalAmount * 100);
  const apiRes = await fetch(`${env.payzoplusBaseUrl.replace(/\/$/, '')}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.payzoplusApiKey}`,
      'x-payzoplus-merchant-id': env.payzoplusMerchantId,
    },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      amount: amountInPaise,
      currency: 'INR',
      receipt: booking.bookingId,
      customer: {
        name: req.user.name,
        email: booking.contactEmail,
        phone: booking.contactPhone,
      },
      notes: {
        bookingId: booking.bookingId,
        packageTitle: booking.package?.title || 'Travel Package',
        userId: req.user._id.toString(),
      },
    }),
  });

  if (!apiRes.ok) {
    const errText = await apiRes.text().catch(() => '');
    throw new AppError(
      `PayzoPlus order creation failed (${apiRes.status})${errText ? `: ${errText}` : ''}`,
      502,
      'PAYZOPLUS_ORDER_ERROR'
    );
  }

  const order = await apiRes.json();
  const orderId = order.id || order.orderId;
  if (!orderId) {
    throw new AppError('Invalid response from PayzoPlus order API', 502, 'PAYZOPLUS_ORDER_ERROR');
  }

  const payment = await Payment.create({
    booking: booking._id,
    user: req.user._id,
    gateway: 'PayzoPlus',
    payzoplusOrderId: orderId,
    amount: booking.pricing.totalAmount,
    amountInPaise,
    currency: 'INR',
    status: 'Created',
  });

  booking.payment = payment._id;
  await booking.save();

  res.json({
    success: true,
    gateway: 'PayzoPlus',
    merchantId: env.payzoplusMerchantId,
    apiKey: env.payzoplusApiKey,
    checkoutUrl: order.checkoutUrl || env.payzoplusCheckoutUrl,
    order: {
      id: orderId,
      amount: order.amount || amountInPaise,
      currency: order.currency || 'INR',
      receipt: order.receipt || booking.bookingId,
    },
    bookingId: booking._id,
    bookingCode: booking.bookingId,
    prefill: {
      name: req.user.name,
      email: booking.contactEmail,
      contact: booking.contactPhone,
    },
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const schema = z.object({
    bookingId: z.string().min(1),
    payzoplus_order_id: z.string().min(1),
    payzoplus_payment_id: z.string().min(1),
    payzoplus_signature: z.string().min(1),
    paymentMethod: z.string().max(40).optional().default(''),
  });

  const {
    bookingId,
    payzoplus_order_id,
    payzoplus_payment_id,
    payzoplus_signature,
    paymentMethod,
  } = schema.parse(req.body);

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  }
  if (String(booking.user) !== String(req.user._id)) {
    throw new AppError('Unauthorized payment verification attempt.', 403, 'FORBIDDEN');
  }

  const payment = await Payment.findOne({
    booking: booking._id,
    payzoplusOrderId: payzoplus_order_id,
  });
  if (!payment) {
    throw new AppError('Payment order record not found.', 404, 'PAYMENT_NOT_FOUND');
  }

  if (!env.payzoplusSecretKey || env.payzoplusSecretKey.includes('your_payzoplus')) {
    throw new AppError(
      'PayzoPlus verification secret is missing on server.',
      503,
      'PAYMENT_GATEWAY_UNCONFIGURED'
    );
  }

  const isValid = verifyPayzoPlusSignature({
    orderId: payzoplus_order_id,
    paymentId: payzoplus_payment_id,
    signature: payzoplus_signature,
    secret: env.payzoplusSecretKey,
  });

  if (!isValid) {
    payment.status = 'Failed';
    payment.failureReason = 'Invalid PayzoPlus signature verification';
    await payment.save();

    booking.paymentStatus = 'Failed';
    await booking.save();

    throw new AppError(
      'Payment verification failed. PayzoPlus signature mismatch.',
      400,
      'PAYMENT_VERIFICATION_FAILED'
    );
  }

  // Verified on server! Mark Payment Verified & Booking + OYO/Hotel Stay Confirmed
  payment.payzoplusPaymentId = payzoplus_payment_id;
  payment.payzoplusSignature = payzoplus_signature;
  payment.paymentMethod = paymentMethod;
  payment.transactionId = payzoplus_payment_id;
  payment.status = 'Verified';
  payment.verifiedAt = new Date();
  await payment.save();

  booking.payment = payment._id;
  booking.paymentStatus = 'Paid';
  booking.status = 'Confirmed';
  if (booking.hotelBooking) {
    booking.hotelBooking.status = 'Confirmed';
  }
  await booking.save();

  await Package.findByIdAndUpdate(booking.package, {
    $inc: { bookingsCount: 1 },
  });

  if (booking.pricing?.couponCode) {
    await Coupon.findOneAndUpdate(
      { code: booking.pricing.couponCode },
      { $inc: { usedCount: 1 } }
    );
  }

  const confirmedBooking = await Booking.findById(booking._id)
    .populate('package', 'title slug destinationName images days nights')
    .populate(
      'payment',
      'gateway payzoplusOrderId payzoplusPaymentId transactionId paymentMethod status verifiedAt amount'
    )
    .lean();

  res.json({
    success: true,
    message: 'PayzoPlus payment verified and booking confirmed!',
    booking: confirmedBooking,
  });
});

export const recordPaymentFailure = asyncHandler(async (req, res) => {
  const { bookingId, payzoplus_order_id, reason } = z
    .object({
      bookingId: z.string().min(1),
      payzoplus_order_id: z.string().optional(),
      reason: z.string().max(300).optional().default('Payment cancelled or declined'),
    })
    .parse(req.body);

  const booking = await Booking.findById(bookingId);
  if (!booking || String(booking.user) !== String(req.user._id)) {
    throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  }

  if (payzoplus_order_id) {
    await Payment.findOneAndUpdate(
      { booking: booking._id, payzoplusOrderId: payzoplus_order_id, status: 'Created' },
      { $set: { status: 'Failed', failureReason: reason } }
    );
  }

  if (booking.paymentStatus !== 'Paid') {
    booking.paymentStatus = 'Failed';
    await booking.save();
  }

  res.json({
    success: true,
    message: 'Payment failure recorded. You can retry PayzoPlus payment from My Bookings.',
  });
});
