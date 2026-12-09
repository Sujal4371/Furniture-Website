import { Router } from 'express';
import {
  getDashboardStats,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadAdminImage,
  createCategory,
  updateCategory,
  deleteCategory,
  getAllOrders,
  updateOrderStatus,
  getAllCustomers,
  toggleCustomerStatus,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  getAllReviews,
  moderateReview,
  deleteReview,
  getAllBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  getAllEnquiries,
  updateEnquiryStatus,
  getNewsletterSubscribers,
} from '../controllers/admin.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { uploadSingleImage } from '../middleware/upload.middleware.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboardStats);

router.post('/upload', uploadSingleImage, uploadAdminImage);

router.post('/products', createProduct);
router.put('/products/:id', updateProduct);
router.delete('/products/:id', deleteProduct);

router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/orders', getAllOrders);
router.put('/orders/:id/status', updateOrderStatus);

router.get('/customers', getAllCustomers);
router.put('/customers/:id/toggle-active', toggleCustomerStatus);

router.get('/coupons', getAllCoupons);
router.post('/coupons', createCoupon);
router.put('/coupons/:id', updateCoupon);
router.delete('/coupons/:id', deleteCoupon);

router.get('/reviews', getAllReviews);
router.put('/reviews/:id/moderate', moderateReview);
router.delete('/reviews/:id', deleteReview);

router.get('/banners', getAllBanners);
router.post('/banners', createBanner);
router.put('/banners/:id', updateBanner);
router.delete('/banners/:id', deleteBanner);

router.get('/enquiries', getAllEnquiries);
router.put('/enquiries/:id', updateEnquiryStatus);

router.get('/newsletter', getNewsletterSubscribers);

export default router;
