import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Star,
  Heart,
  ShoppingBag,
  Truck,
  Check,
  ShieldCheck,
  ZoomIn,
  Sparkles,
  GitCompareArrows,
} from 'lucide-react';
import api from '../services/api';
import { addToCart } from '../redux/slices/cartSlice';
import { toggleWishlist } from '../redux/slices/wishlistSlice';
import { toggleCompareProduct } from '../redux/slices/compareSlice';
import { addToast, setCartDrawerOpen } from '../redux/slices/uiSlice';
import { openChatWithPrompt } from '../redux/slices/aiSlice';
import { useRecentlyViewed } from '../hooks/useRecentlyViewed';
import ProductCard from '../components/products/ProductCard';
import { formatINR, formatDate } from '../utils/format';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { token } = useSelector((s) => s.auth);
  const wishlistItems = useSelector((s) => s.wishlist.items);
  const { trackView, getLocalRecentlyViewed } = useRecentlyViewed();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedFabric, setSelectedFabric] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [pincode, setPincode] = useState('');
  const [deliveryInfo, setDeliveryInfo] = useState(null);
  const [pincodeError, setPincodeError] = useState('');

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveImageIdx(0);
    setZoomed(false);

    api
      .get(`/products/${slug}`)
      .then(async ({ data }) => {
        if (!active) return;
        const prod = data.product;
        setProduct(prod);
        setRelated(data.related || []);
        setSelectedColor(prod.colors?.[0]?.name || '');
        setSelectedFabric(prod.fabrics?.[0] || '');
        setSelectedMaterial(prod.materialsAvailable?.[0] || prod.material || '');
        trackView(prod);

        const revRes = await api.get(`/reviews/${prod._id}`);
        if (active) setReviews(revRes.data.reviews || []);

        setRecentlyViewed(
          getLocalRecentlyViewed().filter((item) => item._id !== prod._id).slice(0, 4)
        );
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, trackView, getLocalRecentlyViewed]);

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="h-96 rounded-3xl bg-[var(--bg-cream)] animate-pulse" />
      </main>
    );
  }

  if (!product) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold">Product Not Found</h1>
        <Link to="/products" className="inline-block px-5 py-2.5 rounded-xl bg-[var(--accent-wood)] text-white text-sm font-semibold">
          Return to Catalog
        </Link>
      </main>
    );
  }

  const isWishlisted = wishlistItems.some((w) => w._id === product._id);
  const inStock = product.isAvailable && product.stock > 0;
  const images = product.images?.length
    ? product.images
    : [{ url: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', alt: product.name }];

  const handleAddToCart = async (goCheckout = false) => {
    const res = await dispatch(
      addToCart({
        product,
        quantity,
        selectedColor,
        selectedFabric,
        selectedMaterial,
      })
    );
    if (addToCart.fulfilled.match(res)) {
      if (goCheckout) {
        navigate(token ? '/checkout' : '/login?redirect=/checkout');
      } else {
        dispatch(addToast({ type: 'success', message: `${product.name} added to bag` }));
        dispatch(setCartDrawerOpen(true));
      }
    } else {
      dispatch(addToast({ type: 'error', message: res.payload || 'Unable to add item' }));
    }
  };

  const handleCheckPincode = async (e) => {
    e.preventDefault();
    setPincodeError('');
    setDeliveryInfo(null);
    try {
      const { data } = await api.get(`/products/delivery-check/${pincode.trim()}`);
      setDeliveryInfo(data);
    } catch (err) {
      setPincodeError(err.message);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!token) {
      navigate(`/login?redirect=/product/${product.slug}`);
      return;
    }
    setSubmittingReview(true);
    try {
      const { data } = await api.post(`/reviews/${product._id}`, {
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      });
      setReviews((prev) => [data.review, ...prev]);
      setReviewTitle('');
      setReviewComment('');
      dispatch(addToast({ type: 'success', message: 'Thank you for your review!' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-16">
      <div className="grid lg:grid-cols-12 gap-10 items-start">
        {/* Image Gallery + Zoom */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-[var(--bg-cream)] border border-[var(--border-subtle)]">
            <img
              src={images[activeImageIdx]?.url}
              alt={images[activeImageIdx]?.alt || product.name}
              onClick={() => setZoomed((z) => !z)}
              className={`w-full h-full object-cover cursor-zoom-in transition-transform duration-500 ${
                zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
              }`}
            />
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label="Toggle image zoom"
              className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/65 text-white text-xs backdrop-blur-sm"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              {zoomed ? 'Reset Zoom' : 'Zoom'}
            </button>
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImageIdx(i)}
                  className={`w-24 aspect-[4/3] rounded-xl overflow-hidden border-2 shrink-0 ${
                    i === activeImageIdx
                      ? 'border-[var(--accent-wood)]'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt={img.alt || product.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Customization */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <Link
                to={`/category/${product.category?.slug || ''}`}
                className="text-xs uppercase tracking-widest text-[var(--accent-wood)] font-semibold hover:underline"
              >
                {product.categoryName}
              </Link>
              <span className="text-xs text-[var(--text-secondary)]">SKU: {product.sku}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold mt-2">{product.name}</h1>

            <div className="mt-2 flex items-center gap-3">
              <span className="inline-flex items-center gap-1 text-sm font-semibold">
                <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                {product.rating ? product.rating.toFixed(1) : 'New'}
              </span>
              <span className="text-xs text-[var(--text-secondary)]">
                ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
              </span>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {inStock ? `In Stock (${product.stock} left)` : 'Out of Stock'}
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold">{formatINR(product.finalPrice ?? product.price)}</span>
            {product.discountPercent > 0 && (
              <>
                <span className="text-base line-through text-[var(--text-secondary)]">
                  {formatINR(product.price)}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-wood)] text-white text-xs font-semibold">
                  Save {product.discountPercent}%
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {product.description}
          </p>

          {/* Colour Selection */}
          {product.colors?.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider mb-2">
                Colour Finish: <span className="text-[var(--accent-wood)]">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => {
                  const active = selectedColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border ${
                        active
                          ? 'border-[var(--accent-wood)] bg-[var(--bg-cream)] font-semibold'
                          : 'border-[var(--border-subtle)]'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: c.hex }} />
                      {c.name}
                      {active && <Check className="w-3 h-3" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Fabric & Material Customization */}
          {product.fabrics?.length > 0 && (
            <div>
              <label htmlFor="prod-fabric" className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                Upholstery / Finish
              </label>
              <select
                id="prod-fabric"
                value={selectedFabric}
                onChange={(e) => setSelectedFabric(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm"
              >
                {product.fabrics.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          )}

          {product.materialsAvailable?.length > 1 && (
            <div>
              <label htmlFor="prod-mat" className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
                Timber / Material Option
              </label>
              <select
                id="prod-mat"
                value={selectedMaterial}
                onChange={(e) => setSelectedMaterial(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm"
              >
                {product.materialsAvailable.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-surface)]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 text-sm font-bold hover:bg-[var(--bg-cream)]"
              >
                -
              </button>
              <span className="px-4 text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock || 10, q + 1))}
                className="px-3.5 py-2.5 text-sm font-bold hover:bg-[var(--bg-cream)]"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={!inStock}
              onClick={() => handleAddToCart(false)}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--accent-wood)] hover:bg-[var(--accent-wood-hover)] text-white text-sm font-semibold disabled:opacity-50"
            >
              <ShoppingBag className="w-4 h-4" />
              Add to Cart
            </button>

            <button
              type="button"
              disabled={!inStock}
              onClick={() => handleAddToCart(true)}
              className="px-5 py-3 rounded-xl bg-[var(--smf-charcoal)] dark:bg-[#332D27] text-white text-sm font-semibold disabled:opacity-50"
            >
              Buy Now
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => dispatch(toggleWishlist(product))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-cream)]"
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600 text-rose-600' : ''}`} />
              {isWishlisted ? 'Wishlisted' : 'Save to Wishlist'}
            </button>
            <button
              type="button"
              onClick={() => dispatch(toggleCompareProduct(product))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-cream)]"
            >
              <GitCompareArrows className="w-4 h-4" />
              Compare
            </button>
            <button
              type="button"
              onClick={() =>
                dispatch(
                  openChatWithPrompt(
                    `Tell me more about ${product.name} or suggest similar ${product.categoryName} in other colours.`
                  )
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-cream)] text-[var(--accent-wood)] text-xs font-semibold"
            >
              <Sparkles className="w-4 h-4" />
              Ask AI Concierge
            </button>
          </div>

          {/* Delivery PIN Code Checker */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream)] p-4 space-y-2.5">
            <p className="text-xs font-semibold flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-[var(--accent-wood)]" />
              Check Delivery &amp; Installation Estimate
            </p>
            <form onSubmit={handleCheckPincode} className="flex gap-2">
              <label htmlFor="pincode-input" className="visually-hidden">
                6-digit PIN code
              </label>
              <input
                id="pincode-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Enter 6-digit PIN (e.g. 560038)"
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--smf-charcoal)] dark:bg-[var(--accent-wood)] text-white text-xs font-semibold"
              >
                Check
              </button>
            </form>
            {pincodeError && <p className="text-xs text-rose-600">{pincodeError}</p>}
            {deliveryInfo && (
              <div className="text-xs text-[var(--text-secondary)] space-y-1">
                <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Serviceable in {deliveryInfo.region} &bull; Est. {deliveryInfo.estimatedRange}
                </p>
                <p>
                  {deliveryInfo.freeInstallation ? 'Complimentary Installation Included' : 'Standard Curbside Delivery'} &bull;{' '}
                  {deliveryInfo.codAvailable ? 'Cash on Delivery Eligible' : 'Prepaid Only'}
                </p>
              </div>
            )}
            <p className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-wood)]" />
              Typical dispatch within {product.deliveryEstimateDays} business days.
            </p>
          </div>
        </div>
      </div>

      {/* Specifications Table */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold mb-4">Dimensions &amp; Specifications</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <caption className="visually-hidden">Specifications for {product.name}</caption>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              <tr>
                <th scope="row" className="py-3 font-semibold w-48 text-[var(--text-secondary)]">Dimensions (W × D × H)</th>
                <td className="py-3">
                  {product.dimensions?.width} × {product.dimensions?.depth} × {product.dimensions?.height} {product.dimensions?.unit || 'cm'}
                </td>
              </tr>
              <tr>
                <th scope="row" className="py-3 font-semibold text-[var(--text-secondary)]">Primary Material</th>
                <td className="py-3">{product.material}</td>
              </tr>
              <tr>
                <th scope="row" className="py-3 font-semibold text-[var(--text-secondary)]">Style</th>
                <td className="py-3">{product.style}</td>
              </tr>
              <tr>
                <th scope="row" className="py-3 font-semibold text-[var(--text-secondary)]">Weight</th>
                <td className="py-3">{product.weightKg} kg</td>
              </tr>
              {(product.specifications || []).map((spec) => (
                <tr key={spec.label}>
                  <th scope="row" className="py-3 font-semibold text-[var(--text-secondary)]">{spec.label}</th>
                  <td className="py-3">{spec.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Reviews */}
      <section className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl font-bold">Customer Reviews</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No reviews yet. Be the first to share your experience.</p>
          ) : (
            reviews.map((rev) => (
              <div key={rev._id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{rev.userName}</span>
                  <span className="text-xs text-[var(--text-secondary)]">{formatDate(rev.createdAt)}</span>
                </div>
                <div className="flex items-center gap-1 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
                {rev.title && <p className="text-sm font-semibold">{rev.title}</p>}
                <p className="text-sm text-[var(--text-secondary)]">{rev.comment}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSubmitReview} className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream)] p-6 space-y-4 h-fit">
          <h3 className="font-display text-xl font-bold">Write a Review</h3>
          <div>
            <label htmlFor="rev-rating" className="block text-xs font-semibold mb-1">Rating</label>
            <select
              id="rev-rating"
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} Stars</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rev-title" className="block text-xs font-semibold mb-1">Title</label>
            <input
              id="rev-title"
              type="text"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Summarize your impression"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm"
            />
          </div>
          <div>
            <label htmlFor="rev-comment" className="block text-xs font-semibold mb-1">Review</label>
            <textarea
              id="rev-comment"
              rows={3}
              required
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="How does this piece look and feel in your home?"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submittingReview}
            className="w-full py-2.5 rounded-xl bg-[var(--accent-wood)] text-white text-xs font-semibold"
          >
            {submittingReview ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      </section>

      {/* Related & Recently Viewed */}
      {related.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-display text-3xl font-bold">Related Pieces</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}

      {recentlyViewed.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-display text-3xl font-bold">Recently Viewed</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentlyViewed.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}
    </main>
  );
}
