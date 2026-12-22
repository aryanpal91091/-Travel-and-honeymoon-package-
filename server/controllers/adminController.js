import { z } from 'zod';
import { User } from '../models/User.js';
import { Destination } from '../models/Destination.js';
import { Package } from '../models/Package.js';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { Coupon } from '../models/Coupon.js';
import { Review } from '../models/Review.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalDestinations,
    totalPackages,
    totalBookings,
    pendingBookings,
    revenueAgg,
    statusBreakdown,
    recentTransactions,
    monthlyRevenueRaw,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Destination.countDocuments({ isActive: true }),
    Package.countDocuments({ isActive: true }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'Pending' }),
    Payment.aggregate([
      { $match: { status: 'Verified' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Payment.find()
      .populate('user', 'name email')
      .populate('booking', 'bookingId status')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Booking.aggregate([
      { $match: { paymentStatus: 'Paid' } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          revenue: { $sum: '$pricing.totalAmount' },
          bookings: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 6 },
    ]),
  ]);

  const totalRevenue = revenueAgg[0]?.total || 0;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyRevenue = monthlyRevenueRaw.map((m) => ({
    label: `${monthNames[m._id.month - 1]} ${m._id.year}`,
    revenue: m.revenue,
    bookings: m.bookings,
  }));

  res.json({
    success: true,
    stats: {
      totalUsers,
      totalDestinations,
      totalPackages,
      totalBookings,
      totalRevenue,
      pendingBookings,
      statusBreakdown,
      monthlyRevenue,
      recentTransactions,
    },
  });
});

export const adminListBookings = asyncHandler(async (req, res) => {
  const { q = '', status = '', page = 1, limit = 15 } = req.query;
  const filter = {};
  if (status && status !== 'All') filter.status = status;
  if (q && String(q).trim()) {
    const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ bookingId: regex }, { contactEmail: regex }, { contactPhone: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('user', 'name email phone')
      .populate('package', 'title destinationName days nights')
      .populate('payment', 'transactionId payzoplusOrderId status amount gateway')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  res.json({
    success: true,
    bookings,
    pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
  });
});

export const adminUpdateBookingStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, hotelBookingStatus, hotelBookingPartnerType } = z
    .object({
      status: z.enum(['Pending', 'Confirmed', 'Cancelled', 'Completed']).optional(),
      hotelBookingStatus: z.enum(['Pending', 'Confirmed', 'Cancelled']).optional(),
      hotelBookingPartnerType: z.enum(['OYO', 'Hotel']).optional(),
    })
    .parse(req.body);

  const booking = await Booking.findById(id);
  if (!booking) {
    throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  }

  const previousStatus = booking.status;
  if (status) {
    booking.status = status;
    if (status === 'Cancelled' && previousStatus !== 'Cancelled') {
      booking.cancelledAt = new Date();
      booking.cancellationReason = 'Cancelled by administrator';
      if (booking.hotelBooking) {
        booking.hotelBooking.status = 'Cancelled';
      }
      await Package.findOneAndUpdate(
        { _id: booking.package, 'departureDates._id': booking.departureDateId },
        {
          $inc: {
            'departureDates.$.availableSeats': booking.travelersCount,
            availableSeats: booking.travelersCount,
          },
        }
      );
    }
  }

  if (hotelBookingStatus && booking.hotelBooking) {
    booking.hotelBooking.status = hotelBookingStatus;
  }
  if (hotelBookingPartnerType && booking.hotelBooking) {
    booking.hotelBooking.partnerType = hotelBookingPartnerType;
    booking.hotelBooking.partnerName =
      hotelBookingPartnerType === 'OYO' ? 'OYO Rooms Partner' : 'Direct Hotel Partner';
  }
  await booking.save();

  res.json({
    success: true,
    message: status
      ? `Booking status updated to ${status}`
      : 'OYO / Hotel booking updated',
    booking,
  });
});

export const adminListUsers = asyncHandler(async (req, res) => {
  const { q = '', page = 1, limit = 15 } = req.query;
  const filter = {};
  if (q && String(q).trim()) {
    const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));

  const [users, total, bookingAgg] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    User.countDocuments(filter),
    Booking.aggregate([
      {
        $group: {
          _id: '$user',
          bookingsCount: { $sum: 1 },
          totalSpent: {
            $sum: {
              $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$pricing.totalAmount', 0],
            },
          },
        },
      },
    ]),
  ]);

  const statsMap = new Map(bookingAgg.map((b) => [String(b._id), b]));
  const enriched = users.map((u) => ({
    id: String(u._id),
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    isActive: u.isActive,
    createdAt: u.createdAt,
    bookingsCount: statsMap.get(String(u._id))?.bookingsCount || 0,
    totalSpent: statsMap.get(String(u._id))?.totalSpent || 0,
  }));

  res.json({
    success: true,
    users: enriched,
    pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
  });
});

export const adminGetUserBookings = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const bookings = await Booking.find({ user: id })
    .populate('package', 'title destinationName')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, bookings });
});

export const adminToggleUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (String(id) === String(req.user._id)) {
    throw new AppError('You cannot deactivate your own admin account.', 400, 'SELF_DEACTIVATE');
  }

  const user = await User.findById(id);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  user.isActive = !user.isActive;
  await user.save();

  res.json({
    success: true,
    message: `User ${user.isActive ? 'activated' : 'deactivated'}`,
    user: user.toSafeJSON(),
  });
});

const couponSchema = z.object({
  code: z.string().trim().min(3).max(30).toUpperCase(),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(300).optional().default(''),
  discountType: z.enum(['percentage', 'flat']),
  discountValue: z.coerce.number().min(1),
  maxDiscount: z.coerce.number().min(0).nullable().optional(),
  minBookingAmount: z.coerce.number().min(0).optional().default(0),
  expiryDate: z.coerce.date(),
  usageLimit: z.coerce.number().int().min(1).optional().default(500),
  isActive: z.boolean().optional().default(true),
});

export const adminListCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  res.json({ success: true, coupons });
});

export const adminCreateCoupon = asyncHandler(async (req, res) => {
  const data = couponSchema.parse(req.body);
  const coupon = await Coupon.create(data);
  res.status(201).json({ success: true, message: 'Offer coupon created', coupon });
});

export const adminUpdateCoupon = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = couponSchema.partial().parse(req.body);
  const coupon = await Coupon.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true });
  if (!coupon) throw new AppError('Coupon not found', 404, 'COUPON_NOT_FOUND');
  res.json({ success: true, message: 'Offer updated', coupon });
});

export const adminDeleteCoupon = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const coupon = await Coupon.findByIdAndDelete(id);
  if (!coupon) throw new AppError('Coupon not found', 404, 'COUPON_NOT_FOUND');
  res.json({ success: true, message: 'Offer deleted' });
});

export const adminListReviews = asyncHandler(async (req, res) => {
  const { page = 1, limit = 15, status = 'all' } = req.query;
  const filter = {};
  if (status === 'approved') filter.isApproved = true;
  if (status === 'hidden') filter.isApproved = false;
  if (status === 'flagged') filter.isFlagged = true;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate('user', 'name email')
      .populate('package', 'title destinationName')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Review.countDocuments(filter),
  ]);

  res.json({
    success: true,
    reviews,
    pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
  });
});

async function recalculatePackageRating(packageId) {
  const stats = await Review.aggregate([
    { $match: { package: packageId, isApproved: true } },
    { $group: { _id: '$package', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Package.findByIdAndUpdate(packageId, {
    rating: stats[0] ? Number(stats[0].avgRating.toFixed(1)) : 4.5,
    reviewsCount: stats[0] ? stats[0].count : 0,
  });
}

export const adminModerateReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = z
    .object({
      isApproved: z.boolean().optional(),
      isFlagged: z.boolean().optional(),
      moderationNote: z.string().max(300).optional(),
    })
    .parse(req.body);

  const review = await Review.findByIdAndUpdate(id, { $set: data }, { new: true });
  if (!review) throw new AppError('Review not found', 404, 'REVIEW_NOT_FOUND');

  await recalculatePackageRating(review.package);

  res.json({ success: true, message: 'Review moderation updated', review });
});

export const adminDeleteReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const review = await Review.findByIdAndDelete(id);
  if (!review) throw new AppError('Review not found', 404, 'REVIEW_NOT_FOUND');
  await recalculatePackageRating(review.package);
  res.json({ success: true, message: 'Review deleted' });
});

export const adminListContactMessages = asyncHandler(async (req, res) => {
  const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(50).lean();
  res.json({ success: true, messages });
});

export const adminUpdateContactStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = z
    .object({ status: z.enum(['New', 'In Review', 'Resolved']) })
    .parse(req.body);

  const msg = await ContactMessage.findByIdAndUpdate(id, { status }, { new: true });
  if (!msg) throw new AppError('Message not found', 404, 'MESSAGE_NOT_FOUND');
  res.json({ success: true, message: 'Contact message updated', contactMessage: msg });
});
