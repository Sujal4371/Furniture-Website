import { Router } from 'express';
import { getProductReviews, createReview } from '../controllers/review.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/:productId', getProductReviews);
router.post('/:productId', protect, createReview);

export default router;
