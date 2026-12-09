import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Tag,
  MessageSquare,
  Plus,
  Trash2,
  Upload,
  Check,
  Image as ImageIcon,
} from 'lucide-react';
import api from '../services/api';
import { addToast } from '../redux/slices/uiSlice';
import { formatINR, formatDate } from '../utils/format';

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export default function AdminDashboardPage() {
  const dispatch = useDispatch();
  const [tab, setTab] = useState('overview');

  const [dashboard, setDashboard] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [banners, setBanners] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [subscribers, setSubscribers] = useState([]);

  const [newProd, setNewProd] = useState({
    name: '',
    sku: '',
    category: '',
    price: 25000,
    discountPercent: 10,
    stock: 10,
    material: 'Solid Teak',
    style: 'Modern',
    shortDescription: '',
    description: '',
    imageUrl: '',
  });
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 5000,
    validUntil: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
  });
  const [newCat, setNewCat] = useState({ name: '', description: '', image: '' });
  const [newBanner, setNewBanner] = useState({ title: '', subtitle: '', image: '', placement: 'offer', ctaLink: '/products' });

  const loadAll = useCallback(async () => {
    try {
      const [dash, prod, cat, ord, cust, coup, rev, ban, enq, news] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/products?limit=48'),
        api.get('/categories'),
        api.get('/admin/orders'),
        api.get('/admin/customers'),
        api.get('/admin/coupons'),
        api.get('/admin/reviews'),
        api.get('/admin/banners'),
        api.get('/admin/enquiries'),
        api.get('/admin/newsletter'),
      ]);
      setDashboard(dash.data);
      setProducts(prod.data.products || []);
      setCategories(cat.data.categories || []);
      setOrders(ord.data.orders || []);
      setCustomers(cust.data.customers || []);
      setCoupons(coup.data.coupons || []);
      setReviews(rev.data.reviews || []);
      setBanners(ban.data.banners || []);
      setEnquiries(enq.data.enquiries || []);
      setSubscribers(news.data.subscribers || []);
      if (cat.data.categories?.length) {
        setNewProd((prev) => (prev.category ? prev : { ...prev, category: cat.data.categories[0]._id }));
      }
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  }, [dispatch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const { data } = await api.post('/admin/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setNewProd((prev) => ({ ...prev, imageUrl: data.url }));
      dispatch(addToast({ type: 'success', message: 'Image uploaded' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/products', {
        ...newProd,
        images: newProd.imageUrl ? [{ url: newProd.imageUrl, alt: newProd.name, isPrimary: true }] : [],
        colors: [{ name: 'Warm Natural', hex: '#A47144' }],
        roomTypes: ['Living Room'],
      });
      dispatch(addToast({ type: 'success', message: 'Product created!' }));
      setNewProd({ ...newProd, name: '', sku: '', shortDescription: '', description: '', imageUrl: '' });
      loadAll();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handleDeleteProduct = async (id) => {
    await api.delete(`/admin/products/${id}`);
    setProducts((prev) => prev.filter((p) => p._id !== id));
    dispatch(addToast({ type: 'info', message: 'Product removed' }));
  };

  const handleOrderStatus = async (orderId, orderStatus) => {
    const { data } = await api.put(`/admin/orders/${orderId}/status`, { orderStatus });
    setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
    dispatch(addToast({ type: 'success', message: `Order updated to ${orderStatus}` }));
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    await api.post('/admin/coupons', newCoupon);
    setNewCoupon({ ...newCoupon, code: '' });
    dispatch(addToast({ type: 'success', message: 'Coupon created' }));
    loadAll();
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    await api.post('/admin/categories', newCat);
    setNewCat({ name: '', description: '', image: '' });
    dispatch(addToast({ type: 'success', message: 'Category created' }));
    loadAll();
  };

  const handleCreateBanner = async (e) => {
    e.preventDefault();
    await api.post('/admin/banners', newBanner);
    setNewBanner({ title: '', subtitle: '', image: '', placement: 'offer', ctaLink: '/products' });
    dispatch(addToast({ type: 'success', message: 'Banner published' }));
    loadAll();
  };

  const navItems = [
    { id: 'overview', label: 'Overview & Analytics', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Inventory', icon: Package },
    { id: 'orders', label: 'Orders & Invoices', icon: ShoppingCart },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'marketing', label: 'Coupons & Banners', icon: Tag },
    { id: 'engagement', label: 'Reviews & Enquiries', icon: MessageSquare },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--accent-wood)] font-semibold">
            Admin Console
          </p>
          <h1 className="font-display text-3xl font-bold">SMF Studio Management</h1>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border ${
                tab === item.id
                  ? 'bg-[var(--accent-wood)] text-white border-[var(--accent-wood)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-cream)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Overview */}
      {tab === 'overview' && dashboard && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Revenue', val: formatINR(dashboard.stats.totalRevenue) },
              { label: 'Total Orders', val: dashboard.stats.totalOrders },
              { label: 'Customers', val: dashboard.stats.totalCustomers },
              { label: 'Catalog Products', val: dashboard.stats.totalProducts },
              { label: 'Low Stock Alerts', val: dashboard.stats.lowStockCount },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                <p className="text-xs text-[var(--text-secondary)]">{kpi.label}</p>
                <p className="font-display text-2xl font-bold mt-1">{kpi.val}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h2 className="font-display text-2xl font-bold mb-4">Revenue Trend</h2>
            <div className="h-64">
              {dashboard.salesChart?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dashboard.salesChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4D9C8" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="revenue" stroke="#6E4B32" fill="#E4D9C8" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-[var(--text-secondary)] pt-16 text-center">
                  Revenue chart populates as orders are placed.
                </p>
              )}
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
              <h2 className="font-display text-xl font-bold mb-4">Recent Orders</h2>
              <div className="space-y-2 text-xs">
                {dashboard.recentOrders?.map((o) => (
                  <div key={o._id} className="flex justify-between py-2 border-b border-[var(--border-subtle)]">
                    <span>{o.orderNumber} &bull; {o.user?.name}</span>
                    <span className="font-semibold">{formatINR(o.totalAmount)} ({o.orderStatus})</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
              <h2 className="font-display text-xl font-bold mb-4">Best-Selling Products</h2>
              <div className="space-y-2 text-xs">
                {dashboard.bestSellers?.map((p) => (
                  <div key={p._id} className="flex justify-between py-2 border-b border-[var(--border-subtle)]">
                    <span>{p.name} ({p.soldCount} sold)</span>
                    <span className="font-semibold">{formatINR(p.finalPrice)} &bull; Stock: {p.stock}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Products & Categories */}
      {tab === 'products' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-6">
            <form onSubmit={handleCreateProduct} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
              <h2 className="font-display text-xl font-bold flex items-center gap-2">
                <Plus className="w-4 h-4" /> Add Product
              </h2>
              <input required placeholder="Product Name" value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="SKU (e.g. SMF-109)" value={newProd.sku} onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })} className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
                <select value={newProd.category} onChange={(e) => setNewProd({ ...newProd, category: e.target.value })} className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs">
                  {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
                <input type="number" required placeholder="Price ₹" value={newProd.price} onChange={(e) => setNewProd({ ...newProd, price: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
                <input type="number" required placeholder="Stock" value={newProd.stock} onChange={(e) => setNewProd({ ...newProd, stock: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
              </div>
              <input required placeholder="Material (e.g. Sheesham Wood)" value={newProd.material} onChange={(e) => setNewProd({ ...newProd, material: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
              <textarea required rows={2} placeholder="Description" value={newProd.description} onChange={(e) => setNewProd({ ...newProd, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />

              <div className="flex gap-2 items-center">
                <input placeholder="Image URL or upload" value={newProd.imageUrl} onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })} className="flex-1 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
                <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold">
                  <Upload className="w-3.5 h-3.5" /> Upload
                  <input type="file" accept="image/*" className="sr-only" onChange={handleImageUpload} />
                </label>
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[var(--accent-wood)] text-white text-xs font-semibold">
                Create Product
              </button>
            </form>

            <form onSubmit={handleCreateCategory} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
              <h2 className="font-display text-xl font-bold">Add Category</h2>
              <input required placeholder="Category Name" value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
              <input placeholder="Image URL" value={newCat.image} onChange={(e) => setNewCat({ ...newCat, image: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
              <button type="submit" className="w-full py-2 rounded-xl bg-[var(--smf-charcoal)] dark:bg-[var(--accent-wood)] text-white text-xs font-semibold">
                Save Category
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 overflow-x-auto">
            <h2 className="font-display text-xl font-bold mb-4">Catalog ({products.length})</h2>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <th scope="col" className="py-2">Product</th>
                  <th scope="col" className="py-2">Category</th>
                  <th scope="col" className="py-2">Price</th>
                  <th scope="col" className="py-2">Stock</th>
                  <th scope="col" className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {products.map((p) => (
                  <tr key={p._id}>
                    <td className="py-2.5 font-semibold">{p.name}</td>
                    <td className="py-2.5">{p.categoryName}</td>
                    <td className="py-2.5">{formatINR(p.finalPrice)}</td>
                    <td className="py-2.5">{p.stock}</td>
                    <td className="py-2.5">
                      <button type="button" onClick={() => handleDeleteProduct(p._id)} aria-label={`Delete ${p.name}`} className="text-rose-600">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Orders */}
      {tab === 'orders' && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 overflow-x-auto">
          <h2 className="font-display text-xl font-bold mb-4">All Orders ({orders.length})</h2>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                <th scope="col" className="py-2">Order #</th>
                <th scope="col" className="py-2">Customer</th>
                <th scope="col" className="py-2">Payment</th>
                <th scope="col" className="py-2">Total</th>
                <th scope="col" className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {orders.map((o) => (
                <tr key={o._id}>
                  <td className="py-3 font-semibold">{o.orderNumber}</td>
                  <td className="py-3">{o.user?.name}</td>
                  <td className="py-3">{o.paymentMethod} ({o.paymentStatus})</td>
                  <td className="py-3 font-bold">{formatINR(o.totalAmount)}</td>
                  <td className="py-3">
                    <select
                      value={o.orderStatus}
                      onChange={(e) => handleOrderStatus(o._id, e.target.value)}
                      className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    >
                      {ORDER_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Customers */}
      {tab === 'customers' && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 overflow-x-auto">
          <h2 className="font-display text-xl font-bold mb-4">Customers ({customers.length})</h2>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                <th scope="col" className="py-2">Name</th>
                <th scope="col" className="py-2">Email</th>
                <th scope="col" className="py-2">Orders</th>
                <th scope="col" className="py-2">Total Spent</th>
                <th scope="col" className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {customers.map((c) => (
                <tr key={c._id}>
                  <td className="py-3 font-semibold">{c.name}</td>
                  <td className="py-3">{c.email}</td>
                  <td className="py-3">{c.orderCount}</td>
                  <td className="py-3">{formatINR(c.totalSpent)}</td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.put(`/admin/customers/${c._id}/toggle-active`);
                        loadAll();
                      }}
                      className={`px-2.5 py-1 rounded-full ${c.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}
                    >
                      {c.isActive ? 'Active' : 'Suspended'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Coupons & Banners */}
      {tab === 'marketing' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
            <h2 className="font-display text-xl font-bold">Coupons</h2>
            <form onSubmit={handleCreateCoupon} className="grid grid-cols-2 gap-2">
              <input required placeholder="Code (e.g. FESTIVE15)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
              <input type="number" required placeholder="Discount Value" value={newCoupon.discountValue} onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
              <button type="submit" className="col-span-2 py-2 rounded-xl bg-[var(--accent-wood)] text-white text-xs font-semibold">
                Create Coupon
              </button>
            </form>
            <div className="space-y-2 text-xs">
              {coupons.map((c) => (
                <div key={c._id} className="flex justify-between items-center p-2.5 rounded-xl bg-[var(--bg-cream)]">
                  <span><strong>{c.code}</strong> ({c.discountValue}{c.discountType === 'percentage' ? '%' : '₹'})</span>
                  <button type="button" onClick={async () => { await api.delete(`/admin/coupons/${c._id}`); loadAll(); }} className="text-rose-600">Delete</button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
            <h2 className="font-display text-xl font-bold flex items-center gap-2"><ImageIcon className="w-4 h-4" /> Promotional Banners</h2>
            <form onSubmit={handleCreateBanner} className="space-y-2">
              <input required placeholder="Banner Title" value={newBanner.title} onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
              <input required placeholder="Image URL" value={newBanner.image} onChange={(e) => setNewBanner({ ...newBanner, image: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs" />
              <button type="submit" className="w-full py-2 rounded-xl bg-[var(--smf-charcoal)] dark:bg-[var(--accent-wood)] text-white text-xs font-semibold">Add Banner</button>
            </form>
            <div className="space-y-2 text-xs">
              {banners.map((b) => (
                <div key={b._id} className="flex justify-between items-center p-2.5 rounded-xl bg-[var(--bg-cream)]">
                  <span className="truncate">{b.title} ({b.placement})</span>
                  <button type="button" onClick={async () => { await api.delete(`/admin/banners/${b._id}`); loadAll(); }} className="text-rose-600">Remove</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Reviews, Enquiries & Newsletter */}
      {tab === 'engagement' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
            <h2 className="font-display text-xl font-bold">Review Moderation ({reviews.length})</h2>
            {reviews.map((r) => (
              <div key={r._id} className="p-3 rounded-xl bg-[var(--bg-cream)] text-xs space-y-1">
                <div className="flex justify-between font-semibold">
                  <span>{r.userName} on {r.product?.name}</span>
                  <span>{r.rating}★</span>
                </div>
                <p>{r.comment}</p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      await api.put(`/admin/reviews/${r._id}/moderate`, { isApproved: !r.isApproved });
                      loadAll();
                    }}
                    className="inline-flex items-center gap-1 underline"
                  >
                    <Check className="w-3 h-3" /> {r.isApproved ? 'Hide' : 'Approve'}
                  </button>
                  <button type="button" onClick={async () => { await api.delete(`/admin/reviews/${r._id}`); loadAll(); }} className="text-rose-600 underline">
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
              <h2 className="font-display text-xl font-bold">Customer Enquiries ({enquiries.length})</h2>
              {enquiries.map((e) => (
                <div key={e._id} className="p-3 rounded-xl bg-[var(--bg-cream)] text-xs space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span>{e.name} ({e.email})</span>
                    <span>{formatDate(e.createdAt)}</span>
                  </div>
                  <p className="font-medium">{e.subject}</p>
                  <p className="text-[var(--text-secondary)]">{e.message}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2">
              <h2 className="font-display text-xl font-bold">Newsletter Subscribers ({subscribers.length})</h2>
              <div className="flex flex-wrap gap-2">
                {subscribers.map((s) => (
                  <span key={s._id} className="px-2.5 py-1 rounded-full bg-[var(--bg-cream)] text-xs">
                    {s.email}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
