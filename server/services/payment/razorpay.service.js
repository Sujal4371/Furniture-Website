import crypto from 'crypto';
import Razorpay from 'razorpay';
import env from '../../config/env.js';
import ApiError from '../../utils/ApiError.js';

export function isRazorpayConfigured() {
  return Boolean(env.razorpay.keyId && env.razorpay.keySecret);
}

function getRazorpayClient() {
  if (!isRazorpayConfigured()) {
    return null;
  }
  return new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret,
  });
}

/**
 * Creates a Razorpay order in test/live mode when configured.
 * If Razorpay keys are absent, returns a clear unconfigured status instead of faking a live payment.
 */
export async function createRazorpayOrder({ amountInInr, receipt, notes = {} }) {
  const client = getRazorpayClient();
  if (!client) {
    throw new ApiError(
      503,
      'Razorpay payment gateway is not configured on this server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to enable online Razorpay test checkout, or choose Cash on Delivery / UPI.'
    );
  }

  const order = await client.orders.create({
    amount: Math.round(amountInInr * 100), // paise
    currency: 'INR',
    receipt,
    notes,
  });

  return {
    id: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: env.razorpay.keyId,
  };
}

/**
 * Verifies Razorpay HMAC-SHA256 payment signature strictly against server key secret.
 */
export function verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (!isRazorpayConfigured()) {
    return false;
  }
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }

  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(body)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expectedSignature, 'utf8'),
      Buffer.from(razorpaySignature, 'utf8')
    );
  } catch {
    return false;
  }
}
