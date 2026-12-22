import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Destination } from '../models/Destination.js';
import { Package } from '../models/Package.js';
import { Coupon } from '../models/Coupon.js';
import { Review } from '../models/Review.js';
import { destinationsSeed, buildPackagesSeed, couponsSeed } from './seedData.js';

export async function runSeed({ silent = false } = {}) {
  const log = (...args) => {
    if (!silent) console.log(...args);
  };

  // 1. Seed Admin & Demo Traveler User
  const adminPasswordHash = await bcrypt.hash(env.adminPassword, 12);
  let admin = await User.findOne({ email: env.adminEmail.toLowerCase() });
  if (!admin) {
    admin = await User.create({
      name: env.adminName,
      email: env.adminEmail.toLowerCase(),
      phone: '+91 9876543210',
      passwordHash: adminPasswordHash,
      role: 'admin',
    });
    log(`Created admin user: ${admin.email}`);
  }

  const demoEmail = 'traveler@wanderwise.ai';
  let demoUser = await User.findOne({ email: demoEmail });
  if (!demoUser) {
    const demoHash = await bcrypt.hash('Traveler@123', 12);
    demoUser = await User.create({
      name: 'Aarav Sharma',
      email: demoEmail,
      phone: '+91 9811122233',
      passwordHash: demoHash,
      role: 'user',
    });
    log(`Created demo traveler user: ${demoEmail}`);
  }

  const secondReviewerEmail = 'priya.mehta@wanderwise.ai';
  let reviewer2 = await User.findOne({ email: secondReviewerEmail });
  if (!reviewer2) {
    const revHash = await bcrypt.hash('Traveler@123', 12);
    reviewer2 = await User.create({
      name: 'Priya Mehta',
      email: secondReviewerEmail,
      phone: '+91 9822233344',
      passwordHash: revHash,
      role: 'user',
    });
  }

  // 2. Seed Destinations
  const destMap = {};
  for (const d of destinationsSeed) {
    const doc = await Destination.findOneAndUpdate(
      { slug: d.slug },
      { $set: d },
      { upsert: true, new: true, runValidators: true }
    );
    destMap[d.slug] = doc;
  }
  log(`Seeded ${Object.keys(destMap).length} destinations`);

  // 3. Seed Packages
  const pkgSeeds = buildPackagesSeed(destMap);
  const pkgMap = {};
  for (const p of pkgSeeds) {
    let existing = await Package.findOne({ slug: p.slug });
    if (!existing) {
      existing = await Package.create(p);
    } else {
      Object.assign(existing, p);
      await existing.save();
    }
    pkgMap[p.slug] = existing;
  }
  log(`Seeded ${Object.keys(pkgMap).length} travel packages`);

  // 4. Seed Coupons
  for (const c of couponsSeed) {
    await Coupon.findOneAndUpdate(
      { code: c.code },
      { $set: c },
      { upsert: true, new: true, runValidators: true }
    );
  }
  log(`Seeded ${couponsSeed.length} promotional coupons`);

  // 5. Seed Sample Reviews (for realistic testimonials & ratings)
  const sampleReviews = [
    {
      user: demoUser._id,
      package: pkgMap['manali-snow-solang-valley-escape']._id,
      rating: 5,
      title: 'Unforgettable Atal Tunnel & Solang trip!',
      comment:
        'Everything from the mountain-view resort to the private cab through Atal Tunnel was seamless. Our driver was punctual and knowledgeable.',
    },
    {
      user: reviewer2._id,
      package: pkgMap['manali-snow-solang-valley-escape']._id,
      rating: 5,
      title: 'Great value for couples and families',
      comment:
        'Loved the Old Manali cafe recommendations and heated rooms. The meals at the resort were warm and delicious.',
    },
    {
      user: demoUser._id,
      package: pkgMap['enchanting-kashmir-valley-dal-lake']._id,
      rating: 5,
      title: 'Dal Lake houseboat felt magical',
      comment:
        'Waking up on Dal Lake with hot Kashmiri Kahwa was surreal. Gulmarg and Pahalgam transfers ran like clockwork.',
    },
    {
      user: reviewer2._id,
      package: pkgMap['kerala-backwaters-munnar-tea-trails']._id,
      rating: 5,
      title: 'Peaceful backwaters and misty Munnar hills',
      comment:
        'The private houseboat chef cooked the best Kerala meals. Highly recommend WanderWise for family vacations.',
    },
    {
      user: demoUser._id,
      package: pkgMap['goa-sun-sand-spice-retreat']._id,
      rating: 5,
      title: 'Smooth Goa weekend with great resort location',
      comment:
        'Resort was minutes from Candolim Beach and the Mandovi sunset cruise was a lovely highlight.',
    },
    {
      user: reviewer2._id,
      package: pkgMap['andaman-coral-islands-havelock-bliss']._id,
      rating: 5,
      title: 'Zero hassle island ferries and crystal reefs',
      comment:
        'Makruzz ferry tickets and jetty pickups were handled proactively. Radhanagar sunset left us speechless!',
    },
  ];

  for (const r of sampleReviews) {
    await Review.findOneAndUpdate(
      { user: r.user, package: r.package },
      { $set: r },
      { upsert: true, new: true }
    );
  }
  log(`Seeded ${sampleReviews.length} verified reviews`);

  return { admin, demoUser, destMap, pkgMap };
}

// Run directly if executed as CLI script
const isDirectExecution =
  process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('utils/seed.js');

if (isDirectExecution) {
  connectDB()
    .then(async () => {
      await runSeed();
      await disconnectDB();
      console.log('Database seeding completed successfully.');
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Database seeding failed:', err);
      await disconnectDB();
      process.exit(1);
    });
}
