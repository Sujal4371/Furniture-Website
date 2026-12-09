import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag } from 'lucide-react';
import { updateCartItem, removeCartItem, applyCoupon } from '../redux/slices/cartSlice';
import { addToast } from '../redux/slices/uiSlice';
import { formatINR, getPrimaryImage } from '../utils/format';

export default function CartPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const cart = useSelector((s) => s.cart);
  const { token } = useSelector((s) => s.auth);
  const [couponCode, setCouponCode] = useState('');

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const res = await dispatch(applyCoupon(couponCode.trim()));
    if (applyCoupon.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: 'Coupon applied' }));
      setCouponCode('');
    } else {
      dispatch(addToast({ type: 'error', message: res.payload }));
    }
  };

  if (cart.items.length === 0) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <ShoppingBag className="w-12 h-12 mx-auto text-[var(--text-secondary)] opacity-60" />
        <h1 className="font-display text-4xl font-bold">Your Shopping Bag is Empty</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Browse our handcrafted furniture collections or let our AI Studio curate pieces for your space.
        </p>
        <div className="flex justify-center gap-3">
          <Link to="/products" className="px-5 py-2.5 rounded-xl bg-[var(--accent-wood)] text-white text-sm font-semibold">
            Explore Collection
          </Link>
          <Link to="/ai-room-studio" className="px-5 py-2.5 rounded-xl border border-[var(--border-subtle)] text-sm font-semibold">
            AI Room Studio
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-3xl sm:text-4xl font-bold mb-8">Shopping Bag</h1>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => {
            const p = item.product;
            if (!p) return null;
            return (
              <div
                key={item._id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 flex gap-4 items-center"
              >
                <img
                  src={getPrimaryImage(p)}
                  alt={p.name}
                  className="w-24 h-24 rounded-xl object-cover bg-[var(--bg-cream)] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <Link to={`/product/${p.slug}`} className="font-display text-xl font-bold hover:text-[var(--accent-wood)]">
                    {p.name}
                  </Link>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {[item.selectedColor, item.selectedFabric, item.selectedMaterial].filter(Boolean).join(' • ')}
                  </p>
                  <p className="text-sm font-bold mt-2">{formatINR(item.unitPrice)}</p>
                </div>

                <div className="flex flex-col items-end gap-3">
                  <button
                    type="button"
                    aria-label={`Remove ${p.name}`}
                    onClick={() => dispatch(removeCartItem(item._id))}
                    className="text-[var(--text-secondary)] hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="inline-flex items-center border border-[var(--border-subtle)] rounded-xl">
                    <button
                      type="button"
                      onClick={() => dispatch(updateCartItem({ itemId: item._id, quantity: item.quantity - 1 }))}
                      className="p-2 hover:bg-[var(--bg-cream)]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-xs font-semibold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => dispatch(updateCartItem({ itemId: item._id, quantity: item.quantity + 1 }))}
                      className="p-2 hover:bg-[var(--bg-cream)]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lg:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream)] p-6 space-y-4">
          <h2 className="font-display text-2xl font-bold">Order Summary</h2>

          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Coupon code (WELCOME10)"
              aria-label="Coupon code"
              className="flex-1 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[var(--smf-charcoal)] dark:bg-[var(--accent-wood)] text-white text-xs font-semibold">
              Apply
            </button>
          </form>

          <div className="space-y-2 text-sm pt-2">
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Subtotal</span>
              <span>{formatINR(cart.subtotal)}</span>
            </div>
            {cart.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <span>Discount ({cart.couponApplied})</span>
                <span>-{formatINR(cart.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Delivery</span>
              <span>{cart.deliveryCharge === 0 ? 'Complimentary' : formatINR(cart.deliveryCharge)}</span>
            </div>
            <div className="flex justify-between font-bold text-lg pt-3 border-t border-[var(--border-subtle)]">
              <span>Total</span>
              <span>{formatINR(cart.totalAmount)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(token ? '/checkout' : '/login?redirect=/checkout')}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[var(--accent-wood)] hover:bg-[var(--accent-wood-hover)] text-white text-sm font-semibold"
          >
            Proceed to Checkout
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </main>
  );
}
