import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import {
  adminCreateCoupon,
  adminDeleteCoupon,
  adminDeleteReview,
  adminGetUserBookings,
  adminListBookings,
  adminListContactMessages,
  adminListCoupons,
  adminListReviews,
  adminListUsers,
  adminModerateReview,
  adminToggleUserStatus,
  adminUpdateBookingStatus,
  adminUpdateContactStatus,
  adminUpdateCoupon,
  getDashboardStats,
} from '../controllers/adminController.js';
import {
  createDestination,
  deleteDestination,
  updateDestination,
} from '../controllers/destinationController.js';
import {
  createPackage,
  deletePackage,
  updatePackage,
} from '../controllers/packageController.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `ww-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    cb(new Error('Only JPG, PNG, and WebP images are allowed'));
  },
});

const router = Router();
router.use(requireAuth, requireAdmin);

router.get('/stats', getDashboardStats);

router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No image file uploaded' });
  }
  return res.status(201).json({
    success: true,
    url: `/uploads/${req.file.filename}`,
  });
});

// Destinations management
router.post('/destinations', createDestination);
router.put('/destinations/:id', updateDestination);
router.delete('/destinations/:id', deleteDestination);

// Packages management
router.post('/packages', createPackage);
router.put('/packages/:id', updatePackage);
router.delete('/packages/:id', deletePackage);

// Bookings management
router.get('/bookings', adminListBookings);
router.patch('/bookings/:id/status', adminUpdateBookingStatus);

// Users management
router.get('/users', adminListUsers);
router.get('/users/:id/bookings', adminGetUserBookings);
router.patch('/users/:id/toggle-status', adminToggleUserStatus);

// Coupons / Offers management
router.get('/coupons', adminListCoupons);
router.post('/coupons', adminCreateCoupon);
router.put('/coupons/:id', adminUpdateCoupon);
router.delete('/coupons/:id', adminDeleteCoupon);

// Reviews moderation
router.get('/reviews', adminListReviews);
router.patch('/reviews/:id', adminModerateReview);
router.delete('/reviews/:id', adminDeleteReview);

// Contact messages
router.get('/messages', adminListContactMessages);
router.patch('/messages/:id', adminUpdateContactStatus);

export default router;
