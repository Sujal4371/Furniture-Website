import { Router } from 'express';
import { getPublicCoupons, validateCoupon } from '../controllers/coupon.controller.js';

const router = Router();

router.get('/', getPublicCoupons);
router.post('/validate', validateCoupon);

export default router;
