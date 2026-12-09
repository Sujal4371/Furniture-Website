import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import api from '../../services/api';
import { addToast } from '../../redux/slices/uiSlice';

export default function Footer() {
  const dispatch = useDispatch();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/contact/newsletter', { email: email.trim(), source: 'footer' });
      dispatch(addToast({ type: 'success', message: data.message }));
      setEmail('');
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-cream)] text-[var(--text-primary)] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-4">
          <h3 className="font-display text-2xl font-bold">SMF FURNITURES</h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Architectural solid-wood furniture, bespoke upholstery, and intelligent room curation crafted for timeless Indian homes.
          </p>
          <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            <p className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[var(--accent-wood)]" />
              Design District Flagship, Bengaluru
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[var(--accent-wood)]" />
              concierge@smffurnitures.example.com
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-[var(--accent-wood)]" />
              +91 90000 00000
            </p>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest mb-4">Collections</h4>
          <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
            <li><Link to="/category/sofas" className="hover:text-[var(--accent-wood)]">Sofas &amp; Sectionals</Link></li>
            <li><Link to="/category/beds" className="hover:text-[var(--accent-wood)]">Solid Wood Beds</Link></li>
            <li><Link to="/category/wardrobes" className="hover:text-[var(--accent-wood)]">Modern Wardrobes</Link></li>
            <li><Link to="/category/dining-tables" className="hover:text-[var(--accent-wood)]">Dining Tables</Link></li>
            <li><Link to="/category/chairs" className="hover:text-[var(--accent-wood)]">Accent &amp; Dining Chairs</Link></li>
            <li><Link to="/category/home-decor" className="hover:text-[var(--accent-wood)]">Home Decor &amp; Rugs</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest mb-4">Experience &amp; Care</h4>
          <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
            <li><Link to="/ai-room-studio" className="hover:text-[var(--accent-wood)]">AI Room Studio</Link></li>
            <li><Link to="/compare" className="hover:text-[var(--accent-wood)]">Compare Furniture</Link></li>
            <li><Link to="/about" className="hover:text-[var(--accent-wood)]">Our Craftsmanship</Link></li>
            <li><Link to="/contact" className="hover:text-[var(--accent-wood)]">Contact &amp; FAQ</Link></li>
            <li><Link to="/dashboard" className="hover:text-[var(--accent-wood)]">Track Your Order</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest mb-4">The Atelier Journal</h4>
          <p className="text-sm text-[var(--text-secondary)] mb-3">
            Receive seasonal lookbooks, wood-care guides, and private member previews.
          </p>
          <form onSubmit={handleSubscribe} className="flex gap-2">
            <label htmlFor="footer-newsletter" className="visually-hidden">
              Email address
            </label>
            <input
              id="footer-newsletter"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="flex-1 min-w-0 px-3.5 py-2.5 text-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            />
            <button
              type="submit"
              disabled={submitting}
              aria-label="Subscribe to newsletter"
              className="px-3.5 py-2.5 rounded-xl bg-[var(--accent-wood)] hover:bg-[var(--accent-wood-hover)] text-white disabled:opacity-50"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] py-5 px-4 text-center text-xs text-[var(--text-secondary)]">
        © {new Date().getFullYear()} SMF Furnitures. Crafted with solid hardwood &amp; intelligent design.
      </div>
    </footer>
  );
}
