import { Router } from 'express';
import {
  submitEnquiry,
  subscribeNewsletter,
  getPublicStorefrontConfig,
} from '../controllers/contact.controller.js';

const router = Router();

router.get('/config', getPublicStorefrontConfig);
router.post('/enquiry', submitEnquiry);
router.post('/newsletter', subscribeNewsletter);

export default router;
