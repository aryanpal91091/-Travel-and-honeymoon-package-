import mongoose from 'mongoose';
import { z } from 'zod';
import { Booking } from '../models/Booking.js';
import { Package } from '../models/Package.js';
import { Coupon } from '../models/Coupon.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { calculateBookingPricing, generateBookingId } from '../utils/helpers.js';

const createBookingSchema = z.object({
  packageId: z.string().min(1),
  departureDateId: z.string().min(1),
  travelersCount: z.coerce.number().int().min(1).max(20),
  travelers: z
    .array(
      z.object({
        fullName: z.string().trim().min(2, 'Traveler name is required').max(80),
        age: z.coerce.number().int().min(1).max(120),
        gender: z.enum(['Male', 'Female', 'Other']),
        idType: z
          .enum(['Aadhaar', 'Passport', 'PAN', 'Driving License'])
          .optional()
          .default('Aadhaar'),
        idNumber: z.string().trim().max(30).optional().default(''),
      })
    )
    .min(1),
  contactEmail: z.string().trim().email().toLowerCase(),
  contactPhone: z.string().trim().min(7).max(20),
  specialRequests: z.string().trim().max(500).optional().default(''),
  additionalServices: z.array(z.string().trim().min(1)).optional().default([]),
  couponCode: z.string().trim().toUpperCase().optional().default(''),
  hotelBookingPartnerType: z.enum(['OYO', 'Hotel']).optional(),
});

export const createBooking = asyncHandler(async (req, res) => {
  const data = createBookingSchema.parse(req.body);

  if (data.travelers.length !== data.travelersCount) {
    throw new AppError(
      'Please provide details for every traveler selected.',
      400,
      'TRAVELER_COUNT_MISMATCH'
    );
  }

  const pkgCheck = await Package.findOne({ _id: data.packageId, isActive: true });
  if (!pkgCheck) {
    throw new AppError('This travel package is no longer available.', 404, 'PACKAGE_UNAVAILABLE');
  }

  const selectedDep = pkgCheck.departureDates.id(data.departureDateId);
  if (!selectedDep) {
    throw new AppError('Selected departure date is not valid.', 400, 'INVALID_DEPARTURE_DATE');
  }

  if (new Date(selectedDep.date) < new Date()) {
    throw new AppError('Cannot book a past departure date.', 400, 'PAST_DEPARTURE_DATE');
  }

  // Validate coupon if provided
  let validCoupon = null;
  if (data.couponCode) {
    const coupon = await Coupon.findOne({ code: data.couponCode, isActive: true });
    if (!coupon) {
      throw new AppError('Invalid or inactive coupon code.', 400, 'INVALID_COUPON');
    }
    if (coupon.expiryDate <= new Date()) {
      throw new AppError('This coupon has expired.', 400, 'COUPON_EXPIRED');
    }
    if (coupon.usedCount >= coupon.usageLimit) {
      throw new AppError('Coupon usage limit reached.', 400, 'COUPON_LIMIT_REACHED');
    }
    const subtotal = pkgCheck.pricePerPerson * data.travelersCount;
    if (subtotal < coupon.minBookingAmount) {
      throw new AppError(
        `Coupon ${coupon.code} requires minimum package value of ₹${coupon.minBookingAmount.toLocaleString('en-IN')}.`,
        400,
        'MIN_AMOUNT_NOT_MET'
      );
    }
    validCoupon = coupon;
  }

  // Atomic seat decrement to prevent overbooking under concurrent requests
  const updatedPkg = await Package.findOneAndUpdate(
    {
      _id: pkgCheck._id,
      isActive: true,
      departureDates: {
        $elemMatch: {
          _id: new mongoose.Types.ObjectId(data.departureDateId),
          availableSeats: { $gte: data.travelersCount },
        },
      },
    },
    {
      $inc: {
        'departureDates.$.availableSeats': -data.travelersCount,
        availableSeats: -data.travelersCount,
      },
    },
    { new: true }
  );

  if (!updatedPkg) {
    throw new AppError(
      'Not enough seats available for the selected departure date.',
      409,
      'INSUFFICIENT_SEATS'
    );
  }

  // Match requested add-on services strictly against the package's catalog prices
  const catalogAddOns = new Map(
    (updatedPkg.addOnServices || []).map((svc) => [svc.name.toLowerCase(), svc])
  );
  const selectedServices = [];
  for (const reqName of data.additionalServices || []) {
    const match = catalogAddOns.get(String(reqName).toLowerCase());
    if (match && !selectedServices.some((s) => s.name === match.name)) {
      selectedServices.push({ name: match.name, price: match.price });
    }
  }
  const addOnsTotal = selectedServices.reduce((sum, s) => sum + Number(s.price || 0), 0);

  const pricing = calculateBookingPricing({
    pricePerPerson: updatedPkg.pricePerPerson,
    travelersCount: data.travelersCount,
    coupon: validCoupon,
    addOnsTotal,
  });

  try {
    const bookingCode = generateBookingId();
    const defaultPartnerType = String(updatedPkg.hotelBookingPartner || '').startsWith('OYO')
      ? 'OYO'
      : 'Hotel';
    const partnerType = data.hotelBookingPartnerType || defaultPartnerType;
    const voucherPrefix = partnerType === 'OYO' ? 'OYO' : 'HTL';

    const booking = await Booking.create({
      bookingId: bookingCode,
      user: req.user._id,
      package: updatedPkg._id,
      destination: updatedPkg.destination,
      departureDateId: selectedDep._id,
      departureDate: selectedDep.date,
      travelersCount: data.travelersCount,
      travelers: data.travelers,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      specialRequests: data.specialRequests,
      additionalServices: selectedServices,
      hotelBooking: {
        partnerType,
        partnerName:
          partnerType === 'OYO'
            ? updatedPkg.hotelBookingPartner?.startsWith('OYO')
              ? updatedPkg.hotelBookingPartner
              : 'OYO Rooms Partner'
            : updatedPkg.hotelBookingPartner?.startsWith('OYO')
            ? 'Direct Hotel Partner'
            : updatedPkg.hotelBookingPartner || 'Direct Hotel Partner',
        hotelName: updatedPkg.hotelDetails?.name || 'Partner Stay',
        roomType: updatedPkg.hotelDetails?.roomType || 'Deluxe Room',
        voucherCode: `${voucherPrefix}-${bookingCode.slice(-6)}`,
        status: 'Pending',
      },
      pricing,
      status: 'Pending',
      paymentStatus: 'Pending',
    });

    const populated = await Booking.findById(booking._id)
      .populate('package', 'title slug destinationName images days nights hotelDetails transportDetails cancellationPolicy')
      .populate('destination', 'name slug')
      .lean();

    res.status(201).json({
      success: true,
      message: 'Booking created. Complete payment to confirm your trip.',
      booking: populated,
    });
  } catch (err) {
    // Rollback seat decrement if booking creation fails
    await Package.findOneAndUpdate(
      { _id: updatedPkg._id, 'departureDates._id': selectedDep._id },
      {
        $inc: {
          'departureDates.$.availableSeats': data.travelersCount,
          availableSeats: data.travelersCount,
        },
      }
    );
    throw err;
  }
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate('package', 'title slug destinationName images days nights hotelDetails transportDetails mealsIncluded cancellationPolicy')
    .populate('destination', 'name slug')
    .populate(
      'payment',
      'gateway payzoplusOrderId payzoplusPaymentId transactionId paymentMethod status verifiedAt amount'
    )
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    bookings,
  });
});

export const getBookingById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.isValidObjectId(id) ? { _id: id } : { bookingId: id };

  const booking = await Booking.findOne(query)
    .populate('user', 'name email phone')
    .populate('package')
    .populate('destination', 'name slug')
    .populate('payment')
    .lean();

  if (!booking) {
    throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  }

  if (
    req.user.role !== 'admin' &&
    String(booking.user?._id || booking.user) !== String(req.user._id)
  ) {
    throw new AppError('You do not have permission to view this booking.', 403, 'FORBIDDEN');
  }

  res.json({
    success: true,
    booking,
  });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason = 'Cancelled by traveler' } = z
    .object({ reason: z.string().trim().max(300).optional() })
    .parse(req.body || {});

  const booking = await Booking.findById(id);
  if (!booking) {
    throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  }

  if (req.user.role !== 'admin' && String(booking.user) !== String(req.user._id)) {
    throw new AppError('You cannot cancel someone else’s booking.', 403, 'FORBIDDEN');
  }

  if (booking.status === 'Cancelled') {
    throw new AppError('This booking is already cancelled.', 400, 'ALREADY_CANCELLED');
  }
  if (booking.status === 'Completed') {
    throw new AppError('Completed trips cannot be cancelled.', 400, 'ALREADY_COMPLETED');
  }

  // Calculate refund percentage per WanderWise cancellation policy
  const msPerDay = 24 * 60 * 60 * 1000;
  const daysUntilDeparture = Math.ceil(
    (new Date(booking.departureDate).getTime() - Date.now()) / msPerDay
  );

  let refundRate = 0;
  if (daysUntilDeparture >= 15) refundRate = 0.95;
  else if (daysUntilDeparture >= 7) refundRate = 0.5;
  else refundRate = 0;

  const refundAmount =
    booking.paymentStatus === 'Paid'
      ? Math.round(booking.pricing.totalAmount * refundRate)
      : 0;

  booking.status = 'Cancelled';
  booking.cancelledAt = new Date();
  booking.cancellationReason = reason;
  booking.refundAmount = refundAmount;
  if (booking.hotelBooking) {
    booking.hotelBooking.status = 'Cancelled';
  }
  if (booking.paymentStatus === 'Paid' && refundAmount > 0) {
    booking.paymentStatus = 'Refunded';
  }
  await booking.save();

  // Restore seats to the package departure date
  await Package.findOneAndUpdate(
    { _id: booking.package, 'departureDates._id': booking.departureDateId },
    {
      $inc: {
        'departureDates.$.availableSeats': booking.travelersCount,
        availableSeats: booking.travelersCount,
      },
    }
  );

  res.json({
    success: true,
    message:
      refundAmount > 0
        ? `Booking cancelled. Refund of ₹${refundAmount.toLocaleString('en-IN')} initiated per policy.`
        : 'Booking cancelled successfully.',
    booking,
  });
});
