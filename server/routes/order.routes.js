import { Router } from 'express';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getOrderInvoice,
} from '../controllers/order.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { createOrderValidator } from '../validators/order.validator.js';

const router = Router();

router.use(protect);

router.post('/', createOrderValidator, validate, createOrder);
router.get('/my-orders', getMyOrders);
router.get('/:id', getOrderById);
router.post('/:id/cancel', cancelOrder);
router.get('/:id/invoice', getOrderInvoice);

export default router;
