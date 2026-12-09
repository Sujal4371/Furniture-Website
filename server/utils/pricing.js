import Coupon from '../models/Coupon.js';

export const FREE_DELIVERY_THRESHOLD = 25000;
export const STANDARD_DELIVERY_FEE = 999;

/**
 * Evaluates a coupon against a subtotal without mutating usage counts.
 */
export async function evaluateCoupon(code, subtotal) {
  if (!code || !code.trim()) {
    return { valid: false, discountAmount: 0, coupon: null, message: '' };
  }

  const normalized = code.trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized, isActive: true });
  if (!coupon) {
    return { valid: false, discountAmount: 0, coupon: null, message: 'Invalid or inactive coupon code' };
  }

  const now = new Date();
  if (coupon.validFrom && now < coupon.validFrom) {
    return { valid: false, discountAmount: 0, coupon: null, message: 'This coupon is not active yet' };
  }
  if (coupon.validUntil && now > coupon.validUntil) {
    return { valid: false, discountAmount: 0, coupon: null, message: 'This coupon has expired' };
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discountAmount: 0, coupon: null, message: 'This coupon usage limit has been reached' };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      discountAmount: 0,
      coupon: null,
      message: `Minimum order of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required for ${normalized}`,
    };
  }

  let discountAmount = 0;
  if (coupon.discountType === 'percentage') {
    discountAmount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscountAmount > 0) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
    }
  } else {
    discountAmount = Math.round(coupon.discountValue);
  }

  discountAmount = Math.min(discountAmount, subtotal);

  return {
    valid: true,
    discountAmount,
    coupon,
    message: `Coupon ${normalized} applied`,
  };
}

/**
 * Authoritative server-side pricing computation for cart and checkout.
 */
export async function calculateCartTotals(items, couponCode = '') {
  let subtotal = 0;
  const normalizedItems = [];

  for (const item of items) {
    const product = item.product;
    if (!product) continue;
    const unitPrice = product.finalPrice ?? product.price;
    const quantity = Math.max(1, Number(item.quantity) || 1);
    const lineTotal = unitPrice * quantity;
    subtotal += lineTotal;
    normalizedItems.push({
      _id: item._id,
      product,
      quantity,
      unitPrice,
      lineTotal,
      selectedColor: item.selectedColor || product.colors?.[0]?.name || '',
      selectedFabric: item.selectedFabric || product.fabrics?.[0] || '',
      selectedMaterial: item.selectedMaterial || product.material || '',
    });
  }

  const couponResult = await evaluateCoupon(couponCode, subtotal);
  const discountAmount = couponResult.valid ? couponResult.discountAmount : 0;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const deliveryCharge =
    subtotal === 0 || discountedSubtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const totalAmount = discountedSubtotal + deliveryCharge;

  return {
    items: normalizedItems,
    subtotal,
    discountAmount,
    deliveryCharge,
    taxAmount: 0, // Prices are inclusive of GST
    totalAmount,
    couponApplied: couponResult.valid ? couponResult.coupon.code : '',
    couponMessage: couponResult.message,
    couponValid: couponResult.valid,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
  };
}
