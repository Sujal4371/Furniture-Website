import { body } from 'express-validator';

export const createOrderValidator = [
  body('shippingAddress.fullName').trim().notEmpty().withMessage('Recipient full name is required'),
  body('shippingAddress.phone').trim().isLength({ min: 7, max: 20 }).withMessage('Valid phone number is required'),
  body('shippingAddress.street').trim().notEmpty().withMessage('Street address is required'),
  body('shippingAddress.city').trim().notEmpty().withMessage('City is required'),
  body('shippingAddress.state').trim().notEmpty().withMessage('State is required'),
  body('shippingAddress.pincode')
    .trim()
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Valid 6-digit Indian PIN code is required'),
  body('paymentMethod')
    .isIn(['COD', 'UPI', 'RAZORPAY'])
    .withMessage('Payment method must be COD, UPI, or RAZORPAY'),
];
