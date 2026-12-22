import { Router } from 'express';
import {
  createPaymentOrder,
  recordPaymentFailure,
  verifyPayment,
} from '../controllers/paymentController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.post('/create-order', createPaymentOrder);
router.post('/verify', verifyPayment);
router.post('/failure', recordPaymentFailure);

export default router;
