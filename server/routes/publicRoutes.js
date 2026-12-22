import { Router } from 'express';
import {
  getPublicTestimonials,
  listActiveOffers,
  subscribeNewsletter,
  submitContact,
  validateCoupon,
} from '../controllers/publicController.js';
import { getWishlist, toggleWishlist } from '../controllers/userFeatureController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/offers', listActiveOffers);
router.post('/coupons/validate', validateCoupon);
router.post('/contact', optionalAuth, submitContact);
router.post('/enquiries', optionalAuth, submitContact);
router.post('/newsletter', subscribeNewsletter);
router.get('/testimonials', getPublicTestimonials);
router.get('/wishlist', requireAuth, getWishlist);
router.post('/wishlist/:packageId', requireAuth, toggleWishlist);

export default router;
