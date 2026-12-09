import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, MapPin, CreditCard, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { fetchCart, resetCartState } from '../redux/slices/cartSlice';
import { addToast } from '../redux/slices/uiSlice';
import { formatINR } from '../utils/format';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const cart = useSelector((s) => s.cart);

  const [step, setStep] = useState(1);
  const [address, setAddress] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [upiTransactionId, setUpiTransactionId] = useState('');
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  useEffect(() => {
    dispatch(fetchCart());
    api.get('/payments/config').then(({ data }) => {
      setRazorpayConfigured(Boolean(data.razorpayConfigured));
    }).catch(() => {});
  }, [dispatch]);

  useEffect(() => {
    if (user?.addresses?.length) {
      const def = user.addresses.find((a) => a.isDefault) || user.addresses[0];
      setAddress({
        fullName: def.fullName,
        phone: def.phone,
        street: def.street,
        city: def.city,
        state: def.state,
        pincode: def.pincode,
        country: def.country || 'India',
      });
    }
  }, [user]);

  const handlePlaceOrder = async () => {
    setPlacing(true);
    try {
      if (paymentMethod === 'RAZORPAY') {
        const sdkLoaded = await loadRazorpayScript();
        if (!sdkLoaded) {
          throw new Error('Could not load Razorpay checkout SDK.');
        }
        const { data: orderData } = await api.post('/payments/razorpay/order', {
          couponCode: cart.couponApplied,
        });

        const options = {
          key: orderData.razorpayOrder.keyId,
          amount: orderData.razorpayOrder.amount,
          currency: 'INR',
          name: 'SMF Furnitures',
          description: 'Furniture Order Payment',
          order_id: orderData.razorpayOrder.id,
          handler: async (response) => {
            try {
              const { data: created } = await api.post('/orders', {
                shippingAddress: address,
                paymentMethod: 'RAZORPAY',
                paymentDetails: {
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                },
                couponCode: cart.couponApplied,
              });
              setConfirmedOrder(created.order);
              setStep(4);
              dispatch(resetCartState());
            } catch (err) {
              dispatch(addToast({ type: 'error', message: err.message }));
            }
          },
          prefill: {
            name: address.fullName,
            email: user?.email,
            contact: address.phone,
          },
          theme: { color: '#6E4B32' },
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
        setPlacing(false);
        return;
      }

      const { data } = await api.post('/orders', {
        shippingAddress: address,
        paymentMethod,
        paymentDetails: paymentMethod === 'UPI' ? { upiTransactionId } : {},
        couponCode: cart.couponApplied,
      });

      setConfirmedOrder(data.order);
      setStep(4);
      dispatch(resetCartState());
      dispatch(addToast({ type: 'success', message: 'Order confirmed!' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    } finally {
      setPlacing(false);
    }
  };

  if (step === 4 && confirmedOrder) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6">
        <CheckCircle2 className="w-16 h-16 mx-auto text-emerald-600" />
        <h1 className="font-display text-4xl font-bold">Order Confirmed</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Order <strong className="text-[var(--text-primary)]">{confirmedOrder.orderNumber}</strong> has been placed for {formatINR(confirmedOrder.totalAmount)}.
        </p>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-left text-sm space-y-2">
          <p><strong>Payment Method:</strong> {confirmedOrder.paymentMethod} ({confirmedOrder.paymentStatus})</p>
          <p><strong>Delivery Address:</strong> {confirmedOrder.shippingAddress.street}, {confirmedOrder.shippingAddress.city} - {confirmedOrder.shippingAddress.pincode}</p>
        </div>
        <div className="flex justify-center gap-3">
          <Link to="/dashboard?tab=orders" className="px-5 py-2.5 rounded-xl bg-[var(--accent-wood)] text-white text-sm font-semibold">
            Track Order &amp; Invoice
          </Link>
          <Link to="/products" className="px-5 py-2.5 rounded-xl border border-[var(--border-subtle)] text-sm font-semibold">
            Continue Shopping
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <h1 className="font-display text-3xl sm:text-4xl font-bold">Checkout</h1>

      {/* Progress Stepper */}
      <nav aria-label="Checkout progress">
        <ol className="grid grid-cols-3 gap-3 text-xs font-semibold">
          {[
            { num: 1, label: '1. Delivery Address' },
            { num: 2, label: '2. Order Summary' },
            { num: 3, label: '3. Payment' },
          ].map((s) => (
            <li
              key={s.num}
              aria-current={step === s.num ? 'step' : undefined}
              className={`p-3 rounded-xl border text-center ${
                step === s.num
                  ? 'border-[var(--accent-wood)] bg-[var(--accent-wood)] text-white'
                  : step > s.num
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
              }`}
            >
              {s.label}
            </li>
          ))}
        </ol>
      </nav>

      {/* Step 1: Address */}
      {step === 1 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setStep(2);
          }}
          className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4"
        >
          <h2 className="font-display text-2xl font-bold flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[var(--accent-wood)]" />
            Shipping Address
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="chk-name" className="block text-xs font-semibold mb-1">Full Name *</label>
              <input
                id="chk-name"
                required
                autocomplete="name"
                value={address.fullName}
                onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
              />
            </div>
            <div>
              <label htmlFor="chk-phone" className="block text-xs font-semibold mb-1">Phone *</label>
              <input
                id="chk-phone"
                type="tel"
                required
                autocomplete="tel"
                value={address.phone}
                onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="chk-street" className="block text-xs font-semibold mb-1">Street Address *</label>
            <textarea
              id="chk-street"
              rows={2}
              required
              autocomplete="street-address"
              value={address.street}
              onChange={(e) => setAddress({ ...address, street: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="chk-city" className="block text-xs font-semibold mb-1">City *</label>
              <input
                id="chk-city"
                required
                value={address.city}
                onChange={(e) => setAddress({ ...address, city: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
              />
            </div>
            <div>
              <label htmlFor="chk-state" className="block text-xs font-semibold mb-1">State *</label>
              <input
                id="chk-state"
                required
                value={address.state}
                onChange={(e) => setAddress({ ...address, state: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
              />
            </div>
            <div>
              <label htmlFor="chk-pin" className="block text-xs font-semibold mb-1">6-Digit PIN Code *</label>
              <input
                id="chk-pin"
                type="text"
                inputMode="numeric"
                pattern="[1-9][0-9]{5}"
                required
                autocomplete="postal-code"
                value={address.pincode}
                onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
              />
            </div>
          </div>

          <button type="submit" className="px-6 py-3 rounded-xl bg-[var(--accent-wood)] text-white text-sm font-semibold">
            Continue to Order Summary
          </button>
        </form>
      )}

      {/* Step 2: Order Summary */}
      {step === 2 && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-2xl font-bold">Review Items &amp; Delivery</h2>
          <div className="divide-y divide-[var(--border-subtle)]">
            {cart.items.map((item) => (
              <div key={item._id} className="py-3 flex justify-between text-sm">
                <span>
                  {item.product?.name} × {item.quantity} ({item.selectedColor})
                </span>
                <span className="font-semibold">{formatINR(item.lineTotal)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-1.5 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(cart.subtotal)}</span></div>
            {cart.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600"><span>Discount</span><span>-{formatINR(cart.discountAmount)}</span></div>
            )}
            <div className="flex justify-between"><span>Delivery</span><span>{cart.deliveryCharge === 0 ? 'Complimentary' : formatINR(cart.deliveryCharge)}</span></div>
            <div className="flex justify-between font-bold text-lg pt-2"><span>Payable Total</span><span>{formatINR(cart.totalAmount)}</span></div>
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={() => setStep(1)} className="px-5 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold">
              Back
            </button>
            <button type="button" onClick={() => setStep(3)} className="px-6 py-2.5 rounded-xl bg-[var(--accent-wood)] text-white text-xs font-semibold">
              Proceed to Payment
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Payment */}
      {step === 3 && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-2xl font-bold flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[var(--accent-wood)]" />
            Select Payment Method
          </h2>

          <div className="space-y-3">
            <label className="flex items-start gap-3 p-4 rounded-2xl border border-[var(--border-subtle)] cursor-pointer">
              <input
                type="radio"
                name="payMethod"
                value="COD"
                checked={paymentMethod === 'COD'}
                onChange={() => setPaymentMethod('COD')}
                className="mt-1 accent-[var(--accent-wood)]"
              />
              <div>
                <p className="text-sm font-semibold">Cash / Card on Delivery</p>
                <p className="text-xs text-[var(--text-secondary)]">Pay upon white-glove inspection at your doorstep.</p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-2xl border border-[var(--border-subtle)] cursor-pointer">
              <input
                type="radio"
                name="payMethod"
                value="UPI"
                checked={paymentMethod === 'UPI'}
                onChange={() => setPaymentMethod('UPI')}
                className="mt-1 accent-[var(--accent-wood)]"
              />
              <div className="flex-1 space-y-2">
                <p className="text-sm font-semibold">UPI Transfer</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Pay to UPI ID <strong>smffurnitures@upi</strong> and enter your 12-digit UTR reference below for verification.
                </p>
                {paymentMethod === 'UPI' && (
                  <input
                    type="text"
                    placeholder="Enter UPI Transaction / UTR ID (8-35 chars)"
                    value={upiTransactionId}
                    onChange={(e) => setUpiTransactionId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs"
                  />
                )}
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-2xl border border-[var(--border-subtle)] cursor-pointer">
              <input
                type="radio"
                name="payMethod"
                value="RAZORPAY"
                checked={paymentMethod === 'RAZORPAY'}
                onChange={() => setPaymentMethod('RAZORPAY')}
                className="mt-1 accent-[var(--accent-wood)]"
              />
              <div>
                <p className="text-sm font-semibold">
                  Razorpay Online Checkout (Test Mode)
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {razorpayConfigured
                    ? 'Cards, NetBanking & UPI verified via Razorpay HMAC signature.'
                    : 'Requires RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in server .env.'}
                </p>
              </div>
            </label>
          </div>

          <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[var(--accent-wood)]" />
            All order amounts and payment signatures are independently verified on the backend.
          </p>

          <div className="flex gap-3">
            <button type="button" onClick={() => setStep(2)} className="px-5 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold">
              Back
            </button>
            <button
              type="button"
              disabled={placing}
              onClick={handlePlaceOrder}
              className="px-6 py-3 rounded-xl bg-[var(--accent-wood)] hover:bg-[var(--accent-wood-hover)] text-white text-sm font-semibold disabled:opacity-50"
            >
              {placing ? 'Verifying & Placing Order...' : `Place Order (${formatINR(cart.totalAmount)})`}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
