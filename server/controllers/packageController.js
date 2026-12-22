import mongoose from 'mongoose';
import { z } from 'zod';
import { Package } from '../models/Package.js';
import { Destination } from '../models/Destination.js';
import { Review } from '../models/Review.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { slugify } from '../utils/helpers.js';

const packageSchema = z.object({
  title: z.string().trim().min(3).max(140),
  destination: z.string().min(1),
  description: z.string().trim().min(15).max(3000),
  highlights: z.array(z.string().trim()).optional().default([]),
  images: z.array(z.string().trim().min(5)).min(1),
  days: z.coerce.number().int().min(1).max(30),
  nights: z.coerce.number().int().min(0).max(29),
  pricePerPerson: z.coerce.number().min(500),
  originalPrice: z.coerce.number().min(0).optional(),
  hotelCategory: z.enum(['3-Star', '4-Star', '5-Star', 'Boutique Resort', 'Luxury Camp']),
  hotelBookingPartner: z
    .enum(['OYO Rooms', 'OYO Townhouse', 'Direct Hotel Partner', 'Boutique Hotel', 'Luxury Resort'])
    .optional()
    .default('Direct Hotel Partner'),
  hotelBookingIncluded: z.boolean().optional().default(true),
  packageType: z.enum([
    'Adventure',
    'Family',
    'Honeymoon',
    'Luxury',
    'Budget',
    'Group Tour',
    'Cultural',
    'Weekend Getaway',
    'Custom',
  ]),
  travelScope: z.enum(['Domestic', 'International']).optional().default('Domestic'),
  isHoneymoonSpecial: z.boolean().optional().default(false),
  honeymoonPerks: z.array(z.string().trim()).optional().default([]),
  addOnServices: z
    .array(
      z.object({
        name: z.string().trim().min(2),
        price: z.coerce.number().min(0),
        description: z.string().trim().optional().default(''),
      })
    )
    .optional()
    .default([]),
  hotelDetails: z.object({
    name: z.string().trim().min(2),
    category: z.string().trim().min(2),
    location: z.string().trim().min(2),
    roomType: z.string().trim().optional().default('Deluxe Room'),
    amenities: z.array(z.string().trim()).optional().default([]),
  }),
  transportDetails: z.object({
    mode: z.string().trim().min(2),
    pickupDrop: z.string().trim().min(2),
    localTransfers: z.string().trim().min(2),
    notes: z.string().trim().optional().default(''),
  }),
  mealsIncluded: z.string().trim().min(2),
  sightseeingDetails: z.array(z.string().trim()).optional().default([]),
  activities: z.array(z.string().trim()).optional().default([]),
  includedFacilities: z.array(z.string().trim()).optional().default([]),
  excludedFacilities: z.array(z.string().trim()).optional().default([]),
  itinerary: z
    .array(
      z.object({
        day: z.coerce.number().int().min(1),
        title: z.string().trim().min(2),
        description: z.string().trim().min(5),
        meals: z.array(z.string().trim()).optional().default([]),
        stay: z.string().trim().optional().default(''),
      })
    )
    .optional()
    .default([]),
  departureDates: z
    .array(
      z.object({
        date: z.coerce.date(),
        totalSeats: z.coerce.number().int().min(1),
        availableSeats: z.coerce.number().int().min(0),
      })
    )
    .min(1, 'At least one departure date is required'),
  cancellationPolicy: z.string().trim().optional(),
  isTrending: z.boolean().optional().default(false),
});

export const listPackages = asyncHandler(async (req, res) => {
  const {
    q = '',
    destination = '',
    minPrice,
    maxPrice,
    minDays,
    maxDays,
    hotelCategory = '',
    packageType = '',
    travelScope = '',
    honeymoonOnly = '',
    minRating,
    trending = '',
    sort = 'popular',
    page = 1,
    limit = 12,
    includeInactive = '',
  } = req.query;

  const filter = {};
  if (!(includeInactive === 'true' && req.user?.role === 'admin')) {
    filter.isActive = true;
  }

  if (q && String(q).trim()) {
    const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { title: regex },
      { destinationName: regex },
      { description: regex },
      { sightseeingDetails: regex },
    ];
  }

  if (destination && destination !== 'All') {
    if (mongoose.isValidObjectId(destination)) {
      filter.destination = destination;
    } else {
      const destRegex = new RegExp(
        `^${String(destination).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
        'i'
      );
      filter.destinationName = destRegex;
    }
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.pricePerPerson = {};
    if (minPrice !== undefined && minPrice !== '') filter.pricePerPerson.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== '') filter.pricePerPerson.$lte = Number(maxPrice);
  }

  if (minDays !== undefined || maxDays !== undefined) {
    filter.days = {};
    if (minDays !== undefined && minDays !== '') filter.days.$gte = Number(minDays);
    if (maxDays !== undefined && maxDays !== '') filter.days.$lte = Number(maxDays);
  }

  if (hotelCategory && hotelCategory !== 'All') {
    filter.hotelCategory = hotelCategory;
  }
  if (packageType && packageType !== 'All') {
    filter.packageType = packageType;
  }
  if (travelScope && travelScope !== 'All') {
    filter.travelScope = travelScope;
  }
  if (honeymoonOnly === 'true') {
    filter.$and = [
      ...(filter.$and || []),
      { $or: [{ packageType: 'Honeymoon' }, { isHoneymoonSpecial: true }] },
    ];
  }
  if (minRating !== undefined && minRating !== '') {
    filter.rating = { $gte: Number(minRating) };
  }
  if (trending === 'true') {
    filter.isTrending = true;
  }

  const sortMap = {
    popular: { bookingsCount: -1, rating: -1 },
    price_asc: { pricePerPerson: 1 },
    price_desc: { pricePerPerson: -1 },
    rating: { rating: -1, reviewsCount: -1 },
    newest: { createdAt: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.popular;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [packages, total] = await Promise.all([
    Package.find(filter)
      .populate('destination', 'name slug region category')
      .sort(sortOrder)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Package.countDocuments(filter),
  ]);

  res.json({
    success: true,
    packages,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const getPackage = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug, isActive: true }
    : { slug: String(idOrSlug).toLowerCase(), isActive: true };

  const pkg = await Package.findOne(query)
    .populate('destination', 'name slug region category bestTimeToVisit image')
    .lean();

  if (!pkg) {
    throw new AppError('Travel package not found', 404, 'PACKAGE_NOT_FOUND');
  }

  const reviews = await Review.find({ package: pkg._id, isApproved: true })
    .populate('user', 'name')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    package: pkg,
    reviews,
  });
});

export const comparePackages = asyncHandler(async (req, res) => {
  const rawIds = String(req.query.ids || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => mongoose.isValidObjectId(s));

  if (rawIds.length < 2) {
    throw new AppError('Select at least 2 packages to compare', 400, 'MIN_COMPARE_REQUIRED');
  }
  if (rawIds.length > 4) {
    throw new AppError('You can compare up to 4 packages at a time', 400, 'MAX_COMPARE_EXCEEDED');
  }

  const packages = await Package.find({ _id: { $in: rawIds }, isActive: true })
    .populate('destination', 'name slug region')
    .lean();

  if (packages.length < 2) {
    throw new AppError('Could not find enough valid packages to compare', 404, 'PACKAGES_NOT_FOUND');
  }

  // Transparent Value Scoring:
  // 40% Affordability per day + 30% Rating + 15% Hotel Tier + 15% Inclusions Count
  const hotelTierScore = {
    '3-Star': 60,
    '4-Star': 80,
    'Luxury Camp': 85,
    'Boutique Resort': 90,
    '5-Star': 100,
  };

  const pricePerDays = packages.map((p) => p.pricePerPerson / Math.max(1, p.days));
  const minPPD = Math.min(...pricePerDays);
  const maxInclusions = Math.max(...packages.map((p) => p.includedFacilities?.length || 1), 1);

  const scored = packages.map((pkg) => {
    const ppd = pkg.pricePerPerson / Math.max(1, pkg.days);
    const affordabilityScore = (minPPD / ppd) * 100;
    const ratingScore = ((pkg.rating || 4.5) / 5) * 100;
    const hotelScore = hotelTierScore[pkg.hotelCategory] || 75;
    const inclusionScore = ((pkg.includedFacilities?.length || 0) / maxInclusions) * 100;

    const valueScore = Number(
      (
        affordabilityScore * 0.4 +
        ratingScore * 0.3 +
        hotelScore * 0.15 +
        inclusionScore * 0.15
      ).toFixed(1)
    );

    return {
      ...pkg,
      pricePerDay: Math.round(ppd),
      valueScore,
    };
  });

  const bestValue = [...scored].sort((a, b) => b.valueScore - a.valueScore)[0];

  res.json({
    success: true,
    packages: scored,
    bestValueId: bestValue._id,
    criteriaNote:
      'Best Value is calculated transparently from Price per Day (40%), Traveler Rating (30%), Hotel Category (15%), and Included Facilities (15%).',
  });
});

export const createPackage = asyncHandler(async (req, res) => {
  const data = packageSchema.parse(req.body);
  const destination = await Destination.findById(data.destination);
  if (!destination) {
    throw new AppError('Selected destination does not exist', 404, 'DESTINATION_NOT_FOUND');
  }

  const baseSlug = slugify(data.title);
  const exists = await Package.findOne({ slug: baseSlug });
  const slug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const pkg = await Package.create({
    ...data,
    slug,
    destination: destination._id,
    destinationName: destination.name,
  });

  res.status(201).json({
    success: true,
    message: 'Travel package created successfully',
    package: pkg,
  });
});

export const updatePackage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = packageSchema.partial().parse(req.body);

  const pkg = await Package.findById(id);
  if (!pkg) {
    throw new AppError('Travel package not found', 404, 'PACKAGE_NOT_FOUND');
  }

  if (data.destination) {
    const dest = await Destination.findById(data.destination);
    if (!dest) {
      throw new AppError('Destination not found', 404, 'DESTINATION_NOT_FOUND');
    }
    pkg.destination = dest._id;
    pkg.destinationName = dest.name;
    delete data.destination;
  }

  Object.assign(pkg, data);
  await pkg.save();

  res.json({
    success: true,
    message: 'Package updated successfully',
    package: pkg,
  });
});

export const deletePackage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const pkg = await Package.findByIdAndUpdate(id, { isActive: false }, { new: true });
  if (!pkg) {
    throw new AppError('Travel package not found', 404, 'PACKAGE_NOT_FOUND');
  }

  res.json({
    success: true,
    message: 'Package deactivated successfully',
  });
});
