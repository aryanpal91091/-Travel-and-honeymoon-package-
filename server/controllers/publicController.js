import { z } from 'zod';
import { Coupon } from '../models/Coupon.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { NewsletterSubscriber } from '../models/NewsletterSubscriber.js';
import { Review } from '../models/Review.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { calculateBookingPricing } from '../utils/helpers.js';

export const listActiveOffers = asyncHandler(async (req, res) => {
  const offers = await Coupon.find({
    isActive: true,
    expiryDate: { $gt: new Date() },
    $expr: { $lt: ['$usedCount', '$usageLimit'] },
  })
    .sort({ discountValue: -1 })
    .lean();

  res.json({
    success: true,
    offers,
  });
});

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, pricePerPerson, travelersCount, addOnsTotal = 0 } = z
    .object({
      code: z.string().trim().min(2).toUpperCase(),
      pricePerPerson: z.coerce.number().min(0),
      travelersCount: z.coerce.number().int().min(1).max(20),
      addOnsTotal: z.coerce.number().min(0).optional().default(0),
    })
    .parse(req.body);

  const coupon = await Coupon.findOne({ code, isActive: true });
  if (!coupon) {
    throw new AppError('Invalid or inactive coupon code', 404, 'INVALID_COUPON');
  }
  if (coupon.expiryDate <= new Date()) {
    throw new AppError('This coupon has expired', 400, 'COUPON_EXPIRED');
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    throw new AppError('This coupon has reached its usage limit', 400, 'COUPON_LIMIT_REACHED');
  }

  const subtotal = Math.round(pricePerPerson * travelersCount);
  if (subtotal < coupon.minBookingAmount) {
    throw new AppError(
      `Minimum package amount of ₹${coupon.minBookingAmount.toLocaleString('en-IN')} required for ${coupon.code}`,
      400,
      'MIN_AMOUNT_NOT_MET'
    );
  }

  const pricing = calculateBookingPricing({ pricePerPerson, travelersCount, coupon, addOnsTotal });
  res.json({
    success: true,
    coupon: {
      code: coupon.code,
      title: coupon.title,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
    },
    pricing,
  });
});

export const submitContact = asyncHandler(async (req, res) => {
  const data = z
    .object({
      name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
      email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
      subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(150),
      message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
      enquiryType: z
        .enum(['General', 'Honeymoon', 'Custom Package', 'Package Enquiry'])
        .optional()
        .default('General'),
      phone: z.string().trim().max(25).optional().default(''),
      destination: z.string().trim().max(100).optional().default(''),
      travelDate: z.string().trim().max(50).optional().default(''),
      budget: z.string().trim().max(60).optional().default(''),
      packageTitle: z.string().trim().max(150).optional().default(''),
    })
    .parse(req.body);

  const msg = await ContactMessage.create({
    ...data,
    user: req.user?._id || null,
  });

  res.status(201).json({
    success: true,
    message:
      data.enquiryType === 'Honeymoon'
        ? 'Honeymoon enquiry received! Our romance concierge will reach out with a tailored itinerary.'
        : 'Thank you for reaching out! Our travel desk will reply within 24 hours.',
    ticketId: msg._id,
  });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email } = z
    .object({ email: z.string().trim().email('Please enter a valid email address').toLowerCase() })
    .parse(req.body);

  await NewsletterSubscriber.findOneAndUpdate(
    { email },
    { $set: { email, isSubscribed: true } },
    { upsert: true, new: true }
  );

  res.status(201).json({
    success: true,
    message: 'Subscribed! Watch your inbox for curated seasonal deals.',
  });
});

export const getPublicTestimonials = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ isApproved: true, rating: { $gte: 4 } })
    .populate('user', 'name')
    .populate('package', 'title destinationName slug')
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();

  res.json({
    success: true,
    testimonials: reviews,
  });
});
