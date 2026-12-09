import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Trash2, Plus, Minus, ShoppingBag, Tag, ArrowRight } from 'lucide-react';
import { setCartDrawerOpen, addToast } from '../../redux/slices/uiSlice';
import { updateCartItem, removeCartItem, applyCoupon } from '../../redux/slices/cartSlice';
import { formatINR, getPrimaryImage } from '../../utils/format';

export default function CartDrawer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const open = useSelector((s) => s.ui.cartDrawerOpen);
  const cart = useSelector((s) => s.cart);
  const { token } = useSelector((s) => s.auth);
  const [couponInput, setCouponInput] = useState('');

  const threshold = cart.freeDeliveryThreshold || 25000;
  const remainingForFree = Math.max(0, threshold - (cart.subtotal || 0));
  const progressPct = Math.min(100, Math.round(((cart.subtotal || 0) / threshold) * 100));

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!token) {
      dispatch(addToast({ type: 'info', message: 'Sign in to apply coupon codes.' }));
      return;
    }
    const res = await dispatch(applyCoupon(couponInput.trim()));
    if (applyCoupon.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: 'Coupon updated' }));
      setCouponInput('');
    } else {
      dispatch(addToast({ type: 'error', message: res.payload || 'Invalid coupon' }));
    }
  };

  const goToCheckout = () => {
    dispatch(setCartDrawerOpen(false));
    navigate(token ? '/checkout' : '/login?redirect=/checkout');
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => dispatch(setCartDrawerOpen(false))}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 w-full max-w-md h-full bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl flex flex-col border-l border-[var(--border-subtle)]"
          >
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[var(--accent-wood)]" />
                <h2 className="font-display text-2xl font-semibold">
                  Your Bag ({cart.items.reduce((sum, i) => sum + i.quantity, 0)})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => dispatch(setCartDrawerOpen(false))}
                aria-label="Close bag"
                className="p-2 rounded-full hover:bg-[var(--bg-cream)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free delivery bar */}
            <div className="px-5 py-3 bg-[var(--bg-cream)] border-b border-[var(--border-subtle)]">
              <p className="text-xs font-medium text-[var(--text-primary)]">
                {remainingForFree === 0
                  ? 'Complimentary white-glove delivery unlocked!'
                  : `Add ${formatINR(remainingForFree)} more for complimentary delivery.`}
              </p>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-[var(--bg-beige)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent-wood)] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <ShoppingBag className="w-12 h-12 text-[var(--text-secondary)] opacity-50 mb-3" />
                  <p className="font-display text-xl font-semibold">Your bag is empty</p>
                  <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-xs">
                    Explore handcrafted sofas, beds, and tables or ask our AI Concierge for curated ideas.
                  </p>
                  <Link
                    to="/products"
                    onClick={() => dispatch(setCartDrawerOpen(false))}
                    className="mt-5 px-5 py-2.5 rounded-xl bg-[var(--accent-wood)] text-white text-sm font-semibold"
                  >
                    Browse Collection
                  </Link>
                </div>
              ) : (
                cart.items.map((item) => {
                  const prod = item.product;
                  if (!prod) return null;
                  return (
                    <div
                      key={item._id}
                      className="flex gap-3.5 pb-4 border-b border-[var(--border-subtle)]"
                    >
                      <img
                        src={getPrimaryImage(prod)}
                        alt={prod.name}
                        className="w-20 h-20 rounded-xl object-cover bg-[var(--bg-cream)] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between gap-2">
                          <Link
                            to={`/product/${prod.slug}`}
                            onClick={() => dispatch(setCartDrawerOpen(false))}
                            className="text-sm font-semibold hover:text-[var(--accent-wood)] truncate"
                          >
                            {prod.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => dispatch(removeCartItem(item._id))}
                            aria-label={`Remove ${prod.name}`}
                            className="text-[var(--text-secondary)] hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                          {[item.selectedColor, item.selectedFabric].filter(Boolean).join(' • ')}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[var(--border-subtle)] rounded-lg">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() =>
                                dispatch(updateCartItem({ itemId: item._id, quantity: item.quantity - 1 }))
                              }
                              className="p-1.5 hover:bg-[var(--bg-cream)]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() =>
                                dispatch(updateCartItem({ itemId: item._id, quantity: item.quantity + 1 }))
                              }
                              className="p-1.5 hover:bg-[var(--bg-cream)]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="text-sm font-bold">{formatINR(item.lineTotal)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Totals & Checkout */}
            {cart.items.length > 0 && (
              <div className="p-5 border-t border-[var(--border-subtle)] bg-[var(--bg-cream)] space-y-3">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Coupon code (e.g. WELCOME10)"
                      aria-label="Coupon code"
                      className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-beige)]"
                  >
                    Apply
                  </button>
                </form>

                {cart.couponApplied && (
                  <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400">
                    <span>Coupon {cart.couponApplied} applied</span>
                    <button
                      type="button"
                      onClick={() => dispatch(applyCoupon(''))}
                      className="underline"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Subtotal</span>
                    <span>{formatINR(cart.subtotal)}</span>
                  </div>
                  {cart.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                      <span>Discount</span>
                      <span>-{formatINR(cart.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Delivery</span>
                    <span>{cart.deliveryCharge === 0 ? 'Complimentary' : formatINR(cart.deliveryCharge)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-base pt-2 border-t border-[var(--border-subtle)]">
                    <span>Total</span>
                    <span>{formatINR(cart.totalAmount)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    to="/cart"
                    onClick={() => dispatch(setCartDrawerOpen(false))}
                    className="text-center py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold hover:bg-[var(--bg-beige)]"
                  >
                    View Full Bag
                  </Link>
                  <button
                    type="button"
                    onClick={goToCheckout}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[var(--accent-wood)] hover:bg-[var(--accent-wood-hover)] text-white text-xs font-semibold"
                  >
                    Checkout
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
