import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Package, MapPin, Heart, User, Clock, Settings, FileText } from 'lucide-react';
import api from '../services/api';
import { setUser } from '../redux/slices/authSlice';
import { addToast, setColorScheme } from '../redux/slices/uiSlice';
import ProductCard from '../components/products/ProductCard';
import { formatINR, formatDate } from '../utils/format';

export default function DashboardPage() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, token } = useSelector((s) => s.auth);
  const wishlist = useSelector((s) => s.wishlist.items);
  const colorScheme = useSelector((s) => s.ui.colorScheme);

  const tab = searchParams.get('tab') || 'orders';

  const [orders, setOrders] = useState([]);
  const [recentProducts, setRecentProducts] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    if (!token) return;
    api.get('/orders/my-orders').then(({ data }) => setOrders(data.orders || [])).catch(() => {});
    api.get('/users/recently-viewed').then(({ data }) => setRecentProducts(data.products || [])).catch(() => {});
  }, [token]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/users/profile', { name: profileName, phone: profilePhone });
      dispatch(setUser(data.user));
      dispatch(addToast({ type: 'success', message: 'Profile updated' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/users/addresses', newAddress);
      dispatch(setUser({ ...user, addresses: data.addresses }));
      setNewAddress({ ...newAddress, street: '', city: '', state: '', pincode: '' });
      dispatch(addToast({ type: 'success', message: 'Address saved' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      const { data } = await api.post(`/orders/${orderId}/cancel`, { reason: 'Customer cancelled from dashboard' });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      dispatch(addToast({ type: 'info', message: 'Order cancelled' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handleViewInvoice = async (orderId) => {
    try {
      const { data } = await api.get(`/orders/${orderId}/invoice`);
      setSelectedInvoice(data.invoice);
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/update-password', pwdForm);
      setPwdForm({ currentPassword: '', newPassword: '' });
      dispatch(addToast({ type: 'success', message: 'Password updated successfully' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const tabs = [
    { id: 'orders', label: 'Orders & Tracking', icon: Package },
    { id: 'wishlist', label: 'Wishlist', icon: Heart },
    { id: 'recent', label: 'Recently Viewed', icon: Clock },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-3xl sm:text-4xl font-bold mb-6">
        Welcome, {user?.name || 'Guest'}
      </h1>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-1">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSearchParams({ tab: t.id })}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left ${
                  tab === t.id
                    ? 'bg-[var(--accent-wood)] text-white'
                    : 'hover:bg-[var(--bg-cream)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </aside>

        <section className="lg:col-span-9 space-y-6">
          {tab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold">Order History &amp; Tracking</h2>
              {orders.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">You have not placed any orders yet.</p>
              ) : (
                orders.map((order) => {
                  const canCancel = ['Pending', 'Confirmed', 'Processing'].includes(order.orderStatus);
                  return (
                    <div
                      key={order._id}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
                    >
                      <div className="flex flex-wrap justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                        <div>
                          <p className="font-bold text-sm">{order.orderNumber}</p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            Placed {formatDate(order.createdAt)} &bull; {order.paymentMethod} ({order.paymentStatus})
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="px-3 py-1 rounded-full bg-[var(--bg-cream)] text-xs font-semibold">
                            {order.orderStatus}
                          </span>
                          <p className="font-bold text-sm mt-1">{formatINR(order.totalAmount)}</p>
                        </div>
                      </div>

                      <div className="space-y-1 text-xs text-[var(--text-secondary)]">
                        {order.items.map((item, idx) => (
                          <p key={idx}>
                            {item.name} × {item.quantity} — {formatINR(item.lineTotal)}
                          </p>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => handleViewInvoice(order._id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-cream)]"
                        >
                          <FileText className="w-3.5 h-3.5" /> View Invoice
                        </button>
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(order._id)}
                            className="px-3 py-1.5 rounded-xl border border-rose-300 text-rose-600 text-xs font-semibold"
                          >
                            Cancel Order
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {selectedInvoice && (
                <div className="rounded-2xl border border-[var(--accent-wood)] bg-[var(--bg-cream)] p-6 space-y-3">
                  <div className="flex justify-between items-center">
                    <h3 className="font-display text-xl font-bold">Invoice {selectedInvoice.invoiceNumber}</h3>
                    <button type="button" onClick={() => setSelectedInvoice(null)} className="text-xs underline">
                      Close
                    </button>
                  </div>
                  <p className="text-xs"><strong>Seller:</strong> {selectedInvoice.seller.name} ({selectedInvoice.seller.address})</p>
                  <p className="text-xs"><strong>Billed To:</strong> {selectedInvoice.customer.name} — {selectedInvoice.customer.address}</p>
                  <p className="text-sm font-bold">Grand Total: {formatINR(selectedInvoice.totalAmount)}</p>
                </div>
              )}
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold">Saved Wishlist</h2>
              {wishlist.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">No saved pieces yet.</p>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {wishlist.map((p) => <ProductCard key={p._id} product={p} />)}
                </div>
              )}
            </div>
          )}

          {tab === 'recent' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold">Recently Viewed</h2>
              {recentProducts.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">Browse furniture pieces to see your viewing history here.</p>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {recentProducts.map((p) => <ProductCard key={p._id} product={p} />)}
                </div>
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="space-y-6">
              <h2 className="font-display text-2xl font-bold">Saved Addresses</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {(user?.addresses || []).map((addr) => (
                  <div key={addr._id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs space-y-1">
                    <p className="font-bold">{addr.label} {addr.isDefault && '(Default)'}</p>
                    <p>{addr.fullName} &bull; {addr.phone}</p>
                    <p className="text-[var(--text-secondary)]">{addr.street}, {addr.city}, {addr.state} - {addr.pincode}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddAddress} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
                <h3 className="font-display text-lg font-bold">Add New Address</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input placeholder="Label (Home/Office)" value={newAddress.label} onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })} className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
                  <input required placeholder="Full Name" value={newAddress.fullName} onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })} className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
                  <input required placeholder="Phone" value={newAddress.phone} onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })} className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
                  <input required placeholder="Street Address" value={newAddress.street} onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })} className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
                  <input required placeholder="City" value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
                  <input required placeholder="State" value={newAddress.state} onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })} className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
                  <input required placeholder="PIN Code" value={newAddress.pincode} onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })} className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
                </div>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[var(--accent-wood)] text-white text-xs font-semibold">
                  Save Address
                </button>
              </form>
            </div>
          )}

          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4 max-w-lg">
              <h2 className="font-display text-2xl font-bold">Profile Information</h2>
              <div>
                <label htmlFor="prof-name" className="block text-xs font-semibold mb-1">Full Name</label>
                <input id="prof-name" value={profileName} onChange={(e) => setProfileName(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm" />
              </div>
              <div>
                <label htmlFor="prof-phone" className="block text-xs font-semibold mb-1">Phone</label>
                <input id="prof-phone" value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm" />
              </div>
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-[var(--accent-wood)] text-white text-xs font-semibold">
                Save Profile
              </button>
            </form>
          )}

          {tab === 'settings' && (
            <div className="space-y-6 max-w-lg">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
                <h2 className="font-display text-2xl font-bold">Appearance</h2>
                <p className="text-xs text-[var(--text-secondary)]">Choose how SMF Furnitures appears on this device.</p>
                <div className="flex gap-2">
                  {[
                    { label: 'System', value: 'light dark' },
                    { label: 'Light', value: 'light' },
                    { label: 'Dark', value: 'dark' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => dispatch(setColorScheme(opt.value))}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold border ${
                        colorScheme === opt.value
                          ? 'border-[var(--accent-wood)] bg-[var(--accent-wood)] text-white'
                          : 'border-[var(--border-subtle)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleChangePassword} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
                <h2 className="font-display text-2xl font-bold">Change Password</h2>
                <input
                  type="password"
                  required
                  placeholder="Current password"
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="New password (min 8 chars)"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
                />
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-[var(--accent-wood)] text-white text-xs font-semibold">
                  Update Password
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
