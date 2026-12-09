import { Router } from 'express';
import {
  getProducts,
  getSearchSuggestions,
  getProductByIdOrSlug,
  compareProducts,
  checkPincodeDelivery,
} from '../controllers/product.controller.js';

const router = Router();

router.get('/', getProducts);
router.get('/suggestions', getSearchSuggestions);
router.get('/compare', compareProducts);
router.get('/delivery-check/:pincode', checkPincodeDelivery);
router.get('/:idOrSlug', getProductByIdOrSlug);

export default router;
