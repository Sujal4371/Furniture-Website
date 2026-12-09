import { Router } from 'express';
import {
  getPaymentConfig,
  createPaymentOrder,
  verifyPayment,
} from '../controllers/payment.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/config', getPaymentConfig);
router.post('/razorpay/order', protect, createPaymentOrder);
router.post('/razorpay/verify', protect, verifyPayment);

export default router;
