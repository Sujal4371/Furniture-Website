import { Router } from 'express';
import {
  updateProfile,
  addAddress,
  updateAddress,
  deleteAddress,
  recordRecentlyViewed,
  getRecentlyViewed,
} from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.use(protect);

router.put('/profile', updateProfile);
router.post('/addresses', addAddress);
router.put('/addresses/:addressId', updateAddress);
router.delete('/addresses/:addressId', deleteAddress);
router.get('/recently-viewed', getRecentlyViewed);
router.post('/recently-viewed/:productId', recordRecentlyViewed);

export default router;
