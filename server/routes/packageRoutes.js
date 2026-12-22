import { Router } from 'express';
import { comparePackages, getPackage, listPackages } from '../controllers/packageController.js';
import { submitReview } from '../controllers/userFeatureController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, listPackages);
router.get('/compare', comparePackages);
router.get('/:idOrSlug', getPackage);
router.post('/:packageId/reviews', requireAuth, submitReview);

export default router;
