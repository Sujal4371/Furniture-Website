import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Sparkles,
  Camera,
  ShieldCheck,
  Truck,
  TreePine,
  Star,
  Bot,
} from 'lucide-react';
import api from '../services/api';
import ProductCard from '../components/products/ProductCard';
import SkeletonCard from '../components/common/SkeletonCard';
import { setChatOpen } from '../redux/slices/aiSlice';

const TESTIMONIALS = [
  {
    name: 'Ananya Deshmukh',
    city: 'Mumbai',
    quote:
      'I uploaded a photo of our sunlit living room into AI Room Studio and found the Aurelia Linen Sofa and Travertino Coffee Table within our budget.',
  },
  {
    name: 'Rohan Kulkarni',
    city: 'Bengaluru',
    quote:
      'Solid Sheesham joinery with zero shortcuts. The white-glove installation team assembled our queen bed in twenty minutes.',
  },
  {
    name: 'Meera Nair',
    city: 'Kochi',
    quote:
      'Asking the AI Shopping Assistant to compare compact dining tables saved us hours of guesswork for our apartment.',
  },
];

export default function HomePage() {
  const dispatch = useDispatch();
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [trending, setTrending] = useState([]);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/categories'),
      api.get('/products?featured=true&limit=4'),
      api.get('/products?bestSeller=true&limit=4'),
      api.get('/products?newArrival=true&limit=4'),
      api.get('/products?trending=true&limit=4'),
      api.get('/contact/config'),
    ])
      .then(([catRes, featRes, bestRes, newRes, trendRes, cfgRes]) => {
        if (!active) return;
        setCategories(catRes.data.categories || []);
        setFeatured(featRes.data.products || []);
        setBestSellers(bestRes.data.products || []);
        setNewArrivals(newRes.data.products || []);
        setTrending(trendRes.data.products || []);
        setBanners(cfgRes.data.banners || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const offerBanner = banners.find((b) => b.placement === 'offer');
  const inspirationBanners = banners.filter((b) => b.placement === 'inspiration');

  return (
    <main className="space-y-20">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[var(--bg-cream)] border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-6"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--accent-wood)]">
              <Sparkles className="w-3.5 h-3.5" />
              Heirloom Solid Wood &amp; AI Interior Curation
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08]">
              Transform Your Space. Elevate Your Living.
            </h1>
            <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-xl">
              Discover thoughtfully designed furniture that brings comfort, elegance and personality to every corner of your home.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[var(--accent-wood)] hover:bg-[var(--accent-wood-hover)] text-white text-sm font-semibold transition-colors"
              >
                Explore Collection
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/ai-room-studio"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-beige)] text-sm font-semibold transition-colors"
              >
                <Camera className="w-4 h-4 text-[var(--accent-wood)]" />
                Discover Your Room Style
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6"
          >
            <div className="aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl border border-[var(--border-subtle)]">
              <img
                src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1400&q=85"
                alt="SMF Furnitures minimalist living room showcase"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Shop by Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-[var(--accent-wood)] font-semibold">
              Curated Rooms
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-1">
              Shop by Category
            </h2>
          </div>
          <Link to="/products" className="text-xs font-semibold text-[var(--accent-wood)] hover:underline">
            View All Furniture &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/category/${cat.slug}`}
              className="group rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:shadow-md transition-shadow"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[var(--bg-cream)]">
                <img
                  src={cat.image}
                  alt={cat.name}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-3.5 flex items-center justify-between">
                <span className="font-display text-lg font-semibold">{cat.name}</span>
                <span className="text-xs text-[var(--text-secondary)]">{cat.productCount || 0}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Collections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-[var(--accent-wood)] font-semibold">
              Atelier Signature
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-1">
              Featured Collections
            </h2>
          </div>
          <Link to="/products?featured=true" className="text-xs font-semibold text-[var(--accent-wood)] hover:underline">
            Explore All &rarr;
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
            : featured.map((prod) => <ProductCard key={prod._id} product={prod} />)}
        </div>
      </section>

      {/* Dual AI Feature Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid md:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream)] p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-wood)]">
              <Bot className="w-4 h-4" />
              AI Shopping Assistant
            </span>
            <h2 className="font-display text-3xl font-bold">
              Conversational Furniture Discovery
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Ask for sofas under ₹30,000, compare dining tables, or request solid wood beds for compact bedrooms. Every recommendation is verified directly against live MongoDB stock.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => dispatch(setChatOpen(true))}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[var(--smf-charcoal)] dark:bg-[var(--accent-wood)] text-white text-xs font-semibold"
            >
              Launch AI Assistant
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--smf-charcoal)] text-[#FAF7F2] p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E4D9C8]">
              <Camera className="w-4 h-4" />
              AI Room Studio
            </span>
            <h2 className="font-display text-3xl font-bold">
              Upload Your Room, See What Fits
            </h2>
            <p className="text-sm text-[#E4D9C8]/80 leading-relaxed">
              Snap a photograph of your living room, bedroom, or dining area. Gemini Vision analyzes your space&apos;s palette and style, then curates pieces within your budget.
            </p>
          </div>
          <div>
            <Link
              to="/ai-room-studio"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[var(--accent-wood)] hover:bg-[var(--accent-wood-hover)] text-white text-xs font-semibold"
            >
              Open AI Room Studio
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Best Sellers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-[var(--accent-wood)] font-semibold">
              Most Loved
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-1">
              Best Sellers
            </h2>
          </div>
          <Link to="/products?sort=best_selling" className="text-xs font-semibold text-[var(--accent-wood)] hover:underline">
            Shop Best Sellers &rarr;
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestSellers.map((prod) => (
            <ProductCard key={prod._id} product={prod} />
          ))}
        </div>
      </section>

      {/* Exclusive Offer Banner */}
      {offerBanner && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="rounded-3xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-cream)] grid md:grid-cols-2 items-center">
            <div className="p-8 sm:p-12 space-y-4">
              <span className="px-3 py-1 rounded-full bg-[var(--accent-wood)] text-white text-xs font-semibold">
                {offerBanner.badge || 'Exclusive Offer'}
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold">{offerBanner.title}</h2>
              <p className="text-sm text-[var(--text-secondary)]">{offerBanner.subtitle}</p>
              <p className="text-xs font-semibold text-[var(--accent-wood)]">
                Use code <span className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">WELCOME10</span> at checkout
              </p>
              <Link
                to={offerBanner.ctaLink || '/products'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[var(--smf-charcoal)] dark:bg-[var(--accent-wood)] text-white text-xs font-semibold"
              >
                {offerBanner.ctaText || 'Explore Offer'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="aspect-[16/10] h-full">
              <img
                src={offerBanner.image}
                alt={offerBanner.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>
      )}

      {/* New Arrivals & Trending */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-1 gap-16">
        <div>
          <div className="flex items-end justify-between mb-6">
            <h2 className="font-display text-3xl font-bold">New Arrivals</h2>
            <Link to="/products?newArrival=true" className="text-xs font-semibold text-[var(--accent-wood)] hover:underline">
              See All &rarr;
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {newArrivals.map((prod) => (
              <ProductCard key={prod._id} product={prod} />
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-end justify-between mb-6">
            <h2 className="font-display text-3xl font-bold">Trending Furniture</h2>
            <Link to="/products?trending=true" className="text-xs font-semibold text-[var(--accent-wood)] hover:underline">
              See All &rarr;
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trending.map((prod) => (
              <ProductCard key={prod._id} product={prod} />
            ))}
          </div>
        </div>
      </section>

      {/* Shop the Look / Inspiration Gallery */}
      {inspirationBanners.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="mb-8">
            <p className="text-xs uppercase tracking-widest text-[var(--accent-wood)] font-semibold">
              Inspiration Gallery
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-1">
              Shop the Look
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {inspirationBanners.map((look) => (
              <div
                key={look._id}
                className="rounded-3xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    src={look.image}
                    alt={look.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <h3 className="font-display text-2xl font-bold">{look.title}</h3>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">{look.subtitle}</p>
                  </div>

                  {look.featuredProductIds?.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {look.featuredProductIds.map((fp) => (
                        <Link
                          key={fp._id}
                          to={`/product/${fp.slug}`}
                          className="px-3 py-1.5 rounded-full bg-[var(--bg-cream)] hover:bg-[var(--bg-beige)] text-xs font-medium"
                        >
                          {fp.name} &rarr;
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Why Choose Us */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-[var(--bg-cream)] border border-[var(--border-subtle)] p-8 sm:p-12">
          <h2 className="font-display text-3xl font-bold text-center mb-10">
            Why Discerning Homes Choose SMF
          </h2>
          <div className="grid sm:grid-cols-3 gap-8">
            <div className="space-y-2">
              <TreePine className="w-7 h-7 text-[var(--accent-wood)]" />
              <h3 className="font-display text-xl font-bold">Kiln-Dried Hardwoods</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Seasoned Burma teak, Sheesham, and white oak finished with eco-conscious matte oils.
              </p>
            </div>
            <div className="space-y-2">
              <Truck className="w-7 h-7 text-[var(--accent-wood)]" />
              <h3 className="font-display text-xl font-bold">White-Glove Assembly</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Complimentary shipping above ₹25,000 with room-of-choice placement and installation.
              </p>
            </div>
            <div className="space-y-2">
              <ShieldCheck className="w-7 h-7 text-[var(--accent-wood)]" />
              <h3 className="font-display text-xl font-bold">5-Year Craftsmanship Guarantee</h3>
              <p className="text-sm text-[var(--text-secondary)]">
                Rigorous joinery testing, verified catalog transparency, and dedicated concierge support.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <h2 className="font-display text-3xl font-bold text-center mb-8">
          Customer Stories
        </h2>
        <div className="grid md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <blockquote
              key={t.name}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4"
            >
              <div className="flex gap-1 text-amber-500">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-current" />
                ))}
              </div>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                &ldquo;{t.quote}&rdquo;
              </p>
              <footer className="text-xs font-semibold">
                {t.name} &bull; <span className="text-[var(--text-secondary)]">{t.city}</span>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    </main>
  );
}
