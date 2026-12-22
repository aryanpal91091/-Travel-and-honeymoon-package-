import mongoose from 'mongoose';
import { z } from 'zod';
import { Destination } from '../models/Destination.js';
import { Package } from '../models/Package.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { slugify } from '../utils/helpers.js';

const destinationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(160).optional().default(''),
  description: z.string().trim().min(15).max(2000),
  region: z.enum([
    'North India',
    'South India',
    'West India',
    'East India',
    'Islands',
    'Himalayas',
    'International',
  ]),
  travelScope: z.enum(['Domestic', 'International']).optional().default('Domestic'),
  category: z.enum([
    'Mountains',
    'Beaches',
    'Heritage',
    'Adventure',
    'Spiritual',
    'Backwaters',
    'Honeymoon',
    'Luxury',
  ]),
  image: z.string().trim().min(5),
  gallery: z.array(z.string().trim()).optional().default([]),
  startingPrice: z.coerce.number().min(0),
  bestTimeToVisit: z.string().trim().min(2).max(120),
  bestSeasons: z.array(z.string().trim()).optional().default([]),
  popularAttractions: z.array(z.string().trim()).optional().default([]),
  isPopular: z.boolean().optional().default(true),
  rating: z.coerce.number().min(0).max(5).optional().default(4.7),
});

export const listDestinations = asyncHandler(async (req, res) => {
  const {
    q = '',
    category = '',
    region = '',
    sort = 'popular',
    popularOnly = '',
    page = 1,
    limit = 20,
  } = req.query;

  const filter = { isActive: true };
  if (category && category !== 'All') filter.category = category;
  if (region && region !== 'All') filter.region = region;
  if (popularOnly === 'true') filter.isPopular = true;

  if (q && String(q).trim()) {
    const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { name: regex },
      { tagline: regex },
      { description: regex },
      { popularAttractions: regex },
    ];
  }

  const sortMap = {
    popular: { isPopular: -1, rating: -1, name: 1 },
    price_asc: { startingPrice: 1 },
    price_desc: { startingPrice: -1 },
    rating: { rating: -1 },
    name: { name: 1 },
  };
  const sortOrder = sortMap[sort] || sortMap.popular;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [destinations, total, pkgCounts] = await Promise.all([
    Destination.find(filter).sort(sortOrder).skip(skip).limit(limitNum).lean(),
    Destination.countDocuments(filter),
    Package.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$destination', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(pkgCounts.map((c) => [String(c._id), c.count]));
  const items = destinations.map((d) => ({
    ...d,
    packageCount: countMap.get(String(d._id)) || 0,
  }));

  res.json({
    success: true,
    destinations: items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const getDestination = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug, isActive: true }
    : { slug: String(idOrSlug).toLowerCase(), isActive: true };

  const destination = await Destination.findOne(query).lean();
  if (!destination) {
    throw new AppError('Destination not found', 404, 'DESTINATION_NOT_FOUND');
  }

  const packages = await Package.find({
    destination: destination._id,
    isActive: true,
  })
    .sort({ pricePerPerson: 1 })
    .lean();

  res.json({
    success: true,
    destination,
    packages,
  });
});

export const createDestination = asyncHandler(async (req, res) => {
  const data = destinationSchema.parse(req.body);
  const slug = slugify(data.name);

  const destination = await Destination.create({
    ...data,
    slug,
  });

  res.status(201).json({
    success: true,
    message: 'Destination created successfully',
    destination,
  });
});

export const updateDestination = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = destinationSchema.partial().parse(req.body);
  if (data.name) {
    data.slug = slugify(data.name);
  }

  const destination = await Destination.findByIdAndUpdate(
    id,
    { $set: data },
    { new: true, runValidators: true }
  );

  if (!destination) {
    throw new AppError('Destination not found', 404, 'DESTINATION_NOT_FOUND');
  }

  res.json({
    success: true,
    message: 'Destination updated successfully',
    destination,
  });
});

export const deleteDestination = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const linkedPackages = await Package.countDocuments({ destination: id, isActive: true });
  if (linkedPackages > 0) {
    throw new AppError(
      `Cannot delete destination with ${linkedPackages} active package(s). Remove or reassign those packages first.`,
      400,
      'DESTINATION_IN_USE'
    );
  }

  const deleted = await Destination.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError('Destination not found', 404, 'DESTINATION_NOT_FOUND');
  }

  res.json({
    success: true,
    message: 'Destination deleted successfully',
  });
});
