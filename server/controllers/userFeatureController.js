import { z } from 'zod';
import { Wishlist } from '../models/Wishlist.js';
import { Review } from '../models/Review.js';
import { Package } from '../models/Package.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id })
    .populate({
      path: 'packages',
      match: { isActive: true },
      select: 'title slug destinationName images days nights pricePerPerson originalPrice rating hotelCategory packageType availableSeats',
    })
    .lean();

  res.json({
    success: true,
    packages: wishlist?.packages || [],
  });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { packageId } = req.params;
  const pkg = await Package.findOne({ _id: packageId, isActive: true });
  if (!pkg) {
    throw new AppError('Travel package not found', 404, 'PACKAGE_NOT_FOUND');
  }

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, packages: [pkg._id] });
    return res.json({
      success: true,
      wishlisted: true,
      message: 'Added to your wishlist',
      packageIds: wishlist.packages.map(String),
    });
  }

  const exists = wishlist.packages.some((id) => String(id) === String(pkg._id));
  if (exists) {
    wishlist.packages = wishlist.packages.filter((id) => String(id) !== String(pkg._id));
  } else {
    wishlist.packages.push(pkg._id);
  }
  await wishlist.save();

  res.json({
    success: true,
    wishlisted: !exists,
    message: !exists ? 'Added to your wishlist' : 'Removed from your wishlist',
    packageIds: wishlist.packages.map(String),
  });
});

export const submitReview = asyncHandler(async (req, res) => {
  const { packageId } = req.params;
  const data = z
    .object({
      rating: z.coerce.number().int().min(1).max(5),
      title: z.string().trim().max(120).optional().default(''),
      comment: z.string().trim().min(5, 'Please write at least 5 characters').max(1000),
    })
    .parse(req.body);

  const pkg = await Package.findOne({ _id: packageId, isActive: true });
  if (!pkg) {
    throw new AppError('Travel package not found', 404, 'PACKAGE_NOT_FOUND');
  }

  const review = await Review.findOneAndUpdate(
    { user: req.user._id, package: pkg._id },
    {
      $set: {
        rating: data.rating,
        title: data.title,
        comment: data.comment,
        isApproved: true,
        isFlagged: false,
      },
    },
    { upsert: true, new: true, runValidators: true }
  );

  // Recalculate package average rating & review count
  const stats = await Review.aggregate([
    { $match: { package: pkg._id, isApproved: true } },
    {
      $group: {
        _id: '$package',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats[0]) {
    pkg.rating = Number(stats[0].avgRating.toFixed(1));
    pkg.reviewsCount = stats[0].count;
    await pkg.save();
  }

  const populated = await Review.findById(review._id).populate('user', 'name').lean();

  res.status(201).json({
    success: true,
    message: 'Thank you for sharing your review!',
    review: populated,
    rating: pkg.rating,
    reviewsCount: pkg.reviewsCount,
  });
});
