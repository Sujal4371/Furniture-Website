import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  Sparkles,
  ChevronDown,
  ShieldCheck,
  LogOut,
  GitCompareArrows,
} from 'lucide-react';
import api from '../../services/api';
import { useDebounce } from '../../hooks/useDebounce';
import { logout } from '../../redux/slices/authSlice';
import { setCartDrawerOpen } from '../../redux/slices/uiSlice';
import { toggleChatOpen } from '../../redux/slices/aiSlice';
import DarkModeToggle from '../common/DarkModeToggle';
import { formatINR, getPrimaryImage } from '../../utils/format';

const QUICK_CATEGORIES = [
  { name: 'Sofas', slug: 'sofas' },
  { name: 'Beds', slug: 'beds' },
  { name: 'Wardrobes', slug: 'wardrobes' },
  { name: 'Dining Tables', slug: 'dining-tables' },
  { name: 'Chairs', slug: 'chairs' },
  { name: 'Coffee Tables', slug: 'coffee-tables' },
  { name: 'TV Units', slug: 'tv-units' },
  { name: 'Study Tables', slug: 'study-tables' },
  { name: 'Storage Furniture', slug: 'storage-furniture' },
  { name: 'Home Decor', slug: 'home-decor' },
];

const RECENT_SEARCH_KEY = 'smf_recent_searches';

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const cartItems = useSelector((s) => s.cart.items);
  const wishlistCount = useSelector((s) => s.wishlist.items.length);
  const compareCount = useSelector((s) => s.compare.items.length);

  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const mobileDialogRef = useRef(null);

  const debouncedQuery = useDebounce(searchTerm, 260);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    let active = true;
    if (!debouncedQuery.trim()) {
      setSuggestions([]);
      return;
    }
    api
      .get(`/products/suggestions?q=${encodeURIComponent(debouncedQuery.trim())}`)
      .then(({ data }) => {
        if (active) setSuggestions(data.suggestions || []);
      })
      .catch(() => {
        if (active) setSuggestions([]);
      });
    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    const nextRecent = [q, ...recentSearches.filter((s) => s !== q)].slice(0, 5);
    setRecentSearches(nextRecent);
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(nextRecent));
    setSearchFocused(false);
    navigate(`/products?q=${encodeURIComponent(q)}`);
  };

  const openMobileDrawer = () => mobileDialogRef.current?.showModal();
  const closeMobileDrawer = () => mobileDialogRef.current?.close();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
      {/* Announcement bar */}
      <div className="bg-[var(--smf-charcoal)] text-[#FAF7F2] text-xs py-2 px-4 text-center flex items-center justify-center gap-3 flex-wrap">
        <span>Complimentary white-glove delivery on orders above ₹25,000</span>
        <span className="hidden sm:inline opacity-40">|</span>
        <Link to="/ai-room-studio" className="underline underline-offset-4 font-medium hover:text-[#E4D9C8]">
          Try AI Room Studio &rarr;
        </Link>
      </div>

      {/* Main Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openMobileDrawer}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-lg hover:bg-[var(--bg-cream)]"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="w-8 h-8 rounded-lg bg-[var(--accent-wood)] text-white flex items-center justify-center font-display text-lg font-bold">
              S
            </span>
            <div>
              <span className="font-display text-xl sm:text-2xl font-bold tracking-wide block leading-none">
                SMF FURNITURES
              </span>
              <span className="text-[10px] tracking-[0.22em] uppercase text-[var(--text-secondary)] hidden sm:block">
                Atelier &amp; Living
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Search */}
        <div className="hidden md:block flex-1 max-w-md relative">
          <search>
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                placeholder="Search sofas, teak beds, oak desks, ivory..."
                aria-label="Search furniture"
                className="w-full pl-10 pr-4 py-2 text-sm rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] focus:border-[var(--accent-wood)] outline-none"
              />
            </form>
          </search>

          {searchFocused && (suggestions.length > 0 || (searchTerm.trim() === '' && recentSearches.length > 0)) && (
            <div className="absolute left-0 right-0 mt-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl p-3 z-50">
              {suggestions.length > 0 ? (
                <ul className="space-y-1.5">
                  {suggestions.map((item) => (
                    <li key={item._id}>
                      <Link
                        to={`/product/${item.slug}`}
                        className="flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--bg-cream)]"
                      >
                        <img
                          src={getPrimaryImage(item)}
                          alt={item.name}
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">{item.name}</p>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {item.categoryName} • {formatINR(item.finalPrice)}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] px-2 mb-1">
                    Recent Searches
                  </p>
                  <div className="flex flex-wrap gap-1.5 px-1">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onMouseDown={() => navigate(`/products?q=${encodeURIComponent(term)}`)}
                        className="px-2.5 py-1 text-xs rounded-full bg-[var(--bg-cream)] hover:bg-[var(--bg-beige)]"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Utility Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => dispatch(toggleChatOpen())}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--accent-wood)]/40 text-xs font-semibold text-[var(--accent-wood)] hover:bg-[var(--bg-cream)] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Concierge
          </button>

          <DarkModeToggle />

          {compareCount > 0 && (
            <Link
              to="/compare"
              aria-label={`Compare ${compareCount} products`}
              className="relative p-2 rounded-full hover:bg-[var(--bg-cream)]"
            >
              <GitCompareArrows className="w-5 h-5" />
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[var(--accent-wood)] text-white text-[10px] font-bold flex items-center justify-center">
                {compareCount}
              </span>
            </Link>
          )}

          <Link
            to="/dashboard?tab=wishlist"
            aria-label={`Wishlist (${wishlistCount} items)`}
            className="relative p-2 rounded-full hover:bg-[var(--bg-cream)]"
          >
            <Heart className="w-5 h-5" />
            {wishlistCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[var(--accent-wood)] text-white text-[10px] font-bold flex items-center justify-center">
                {wishlistCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => dispatch(setCartDrawerOpen(true))}
            aria-label={`Shopping bag (${cartCount} items)`}
            className="relative p-2 rounded-full hover:bg-[var(--bg-cream)]"
          >
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[var(--accent-wood)] text-white text-[10px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((o) => !o)}
                aria-expanded={userMenuOpen}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[var(--border-subtle)] hover:bg-[var(--bg-cream)] text-xs font-semibold"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline max-w-[90px] truncate">{user.name.split(' ')[0]}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {userMenuOpen && (
                <div
                  onMouseLeave={() => setUserMenuOpen(false)}
                  className="absolute right-0 mt-2 w-48 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl py-2 z-50"
                >
                  <Link
                    to="/dashboard"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 text-sm hover:bg-[var(--bg-cream)]"
                  >
                    Customer Dashboard
                  </Link>
                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-[var(--accent-wood)] font-semibold hover:bg-[var(--bg-cream)]"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Admin Studio
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      dispatch(logout());
                      navigate('/');
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-rose-600 hover:bg-[var(--bg-cream)] text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="px-3.5 py-1.5 rounded-full bg-[var(--smf-charcoal)] dark:bg-[var(--accent-wood)] text-white text-xs font-semibold hover:opacity-90"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Desktop Secondary Navigation */}
      <nav aria-label="Primary" className="hidden lg:block border-t border-[var(--border-subtle)] bg-[var(--bg-page)]/60">
        <div className="max-w-7xl mx-auto px-6 h-11 flex items-center justify-between text-xs font-medium">
          <div className="flex items-center gap-6">
            <div className="relative">
              <button
                type="button"
                onClick={() => setCatMenuOpen((o) => !o)}
                aria-expanded={catMenuOpen}
                className="inline-flex items-center gap-1 py-2 hover:text-[var(--accent-wood)] font-semibold"
              >
                All Categories
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {catMenuOpen && (
                <div
                  onMouseLeave={() => setCatMenuOpen(false)}
                  className="absolute left-0 top-full w-64 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl p-2 grid grid-cols-1 z-50"
                >
                  {QUICK_CATEGORIES.map((cat) => (
                    <Link
                      key={cat.slug}
                      to={`/category/${cat.slug}`}
                      onClick={() => setCatMenuOpen(false)}
                      className="px-3 py-2 rounded-xl hover:bg-[var(--bg-cream)] transition-colors"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {QUICK_CATEGORIES.slice(0, 6).map((cat) => (
              <Link
                key={cat.slug}
                to={`/category/${cat.slug}`}
                className="hover:text-[var(--accent-wood)] transition-colors"
              >
                {cat.name}
              </Link>
            ))}

            <Link to="/products" className="hover:text-[var(--accent-wood)] transition-colors">
              Full Catalog
            </Link>
          </div>

          <div className="flex items-center gap-5">
            <Link
              to="/ai-room-studio"
              className="inline-flex items-center gap-1.5 text-[var(--accent-wood)] font-semibold hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI Room Studio
            </Link>
            <Link to="/about" className="hover:text-[var(--accent-wood)]">
              About
            </Link>
            <Link to="/contact" className="hover:text-[var(--accent-wood)]">
              Contact &amp; FAQ
            </Link>
          </div>
        </div>
      </nav>

      {/* Mobile Native Modal Drawer */}
      <dialog
        ref={mobileDialogRef}
        closedby="any"
        aria-label="Mobile Navigation"
        className="m-0 h-full max-h-none w-[min(22rem,85vw)] bg-[var(--bg-surface)] text-[var(--text-primary)] p-5 border-r border-[var(--border-subtle)]"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
          <span className="font-display text-xl font-bold">SMF FURNITURES</span>
          <button
            type="button"
            autoFocus
            onClick={closeMobileDrawer}
            aria-label="Close navigation menu"
            className="p-2 rounded-lg hover:bg-[var(--bg-cream)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            handleSearchSubmit(e);
            closeMobileDrawer();
          }}
          className="mt-4 relative"
        >
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search furniture..."
            aria-label="Mobile search"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)]"
          />
        </form>

        <nav aria-label="Mobile" className="mt-5 space-y-1">
          <Link
            to="/ai-room-studio"
            onClick={closeMobileDrawer}
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[var(--bg-cream)] text-[var(--accent-wood)] font-semibold text-sm"
          >
            <Sparkles className="w-4 h-4" />
            AI Room Studio
          </Link>
          <Link
            to="/products"
            onClick={closeMobileDrawer}
            className="block px-3 py-2 rounded-xl hover:bg-[var(--bg-cream)] text-sm font-medium"
          >
            All Furniture
          </Link>
          {QUICK_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={`/category/${cat.slug}`}
              onClick={closeMobileDrawer}
              className="block px-3 py-2 rounded-xl hover:bg-[var(--bg-cream)] text-sm"
            >
              {cat.name}
            </Link>
          ))}
          <hr className="border-[var(--border-subtle)] my-3" />
          <Link to="/about" onClick={closeMobileDrawer} className="block px-3 py-2 text-sm">
            About Us
          </Link>
          <Link to="/contact" onClick={closeMobileDrawer} className="block px-3 py-2 text-sm">
            Contact &amp; FAQ
          </Link>
        </nav>
      </dialog>
    </header>
  );
}
