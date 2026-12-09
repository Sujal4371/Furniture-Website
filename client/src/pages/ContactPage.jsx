import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import api from '../services/api';
import { addToast } from '../redux/slices/uiSlice';

const FAQS = [
  {
    q: 'How does the AI Room Studio work?',
    a: 'Upload a photograph of your living room, bedroom, or dining room, select your budget and style preferences, and Gemini Vision analyzes the visual style and colour palette to recommend matching in-stock pieces.',
  },
  {
    q: 'Do you provide installation upon delivery?',
    a: 'Yes. Most metro and tier-1 PIN codes include complimentary white-glove placement and assembly. You can verify your exact PIN code on any product page.',
  },
  {
    q: 'Can I customize upholstery fabric or wood finish?',
    a: 'Many of our sofas, beds, and armchairs offer selectable finishes, fabrics, and timber options right on the product page.',
  },
  {
    q: 'What is your cancellation policy?',
    a: 'Orders in Pending, Confirmed, or Processing stages can be cancelled directly from your Customer Dashboard with automatic stock restoration.',
  },
];

export default function ContactPage() {
  const dispatch = useDispatch();
  const [company, setCompany] = useState({
    name: 'SMF Furnitures',
    email: 'concierge@smffurnitures.example.com',
    phone: '+91 90000 00000',
    address: 'Design District, Flagship Showroom, Bengaluru, India',
  });
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/contact/config').then(({ data }) => {
      if (data.company) setCompany(data.company);
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/contact/enquiry', form);
      dispatch(addToast({ type: 'success', message: data.message }));
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-16">
      <div className="grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-xs uppercase tracking-widest text-[var(--accent-wood)] font-semibold">
            Concierge &amp; Showrooms
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold">Get in Touch</h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Questions about custom finishes, bulk interior orders, or delivery timelines? Write to our design concierge team.
          </p>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream)] p-6 space-y-4 text-sm">
            <p className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[var(--accent-wood)] shrink-0 mt-1" />
              <span>{company.address}</span>
            </p>
            <p className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-[var(--accent-wood)] shrink-0" />
              <span>{company.email}</span>
            </p>
            <p className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-[var(--accent-wood)] shrink-0" />
              <span>{company.phone}</span>
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-2xl font-bold">Send an Enquiry</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="c-name" className="block text-xs font-semibold mb-1">Full Name *</label>
              <input id="c-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm" />
            </div>
            <div>
              <label htmlFor="c-email" className="block text-xs font-semibold mb-1">Email *</label>
              <input id="c-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="c-phone" className="block text-xs font-semibold mb-1">Phone</label>
              <input id="c-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm" />
            </div>
            <div>
              <label htmlFor="c-subj" className="block text-xs font-semibold mb-1">Subject *</label>
              <input id="c-subj" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm" />
            </div>
          </div>
          <div>
            <label htmlFor="c-msg" className="block text-xs font-semibold mb-1">Message *</label>
            <textarea id="c-msg" rows={4} required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm" />
          </div>
          <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent-wood)] text-white text-sm font-semibold">
            <Send className="w-4 h-4" />
            {submitting ? 'Sending...' : 'Submit Enquiry'}
          </button>
        </form>
      </div>

      {/* FAQ */}
      <section className="space-y-6">
        <h2 className="font-display text-3xl font-bold">Frequently Asked Questions</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {FAQS.map((item) => (
            <div key={item.q} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-2">
              <h3 className="font-display text-xl font-bold">{item.q}</h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
