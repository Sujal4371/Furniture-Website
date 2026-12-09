import { Link } from 'react-router-dom';
import { Award, Compass, Sparkles, TreePine } from 'lucide-react';

export default function AboutPage() {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-16">
      <section className="grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs uppercase tracking-widest text-[var(--accent-wood)] font-semibold">
            Our Heritage &amp; Philosophy
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight">
            Designed with Quiet Luxury. Crafted for Generations.
          </h1>
          <p className="text-base text-[var(--text-secondary)] leading-relaxed">
            SMF Furnitures brings together master Indian joinery and contemporary architectural restraint. Every silhouette begins with sustainably seasoned Burma teak, Sheesham, and white oak—paired with tactile European linens and natural stone.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/products" className="px-5 py-3 rounded-xl bg-[var(--accent-wood)] text-white text-xs font-semibold">
              Explore Collections
            </Link>
            <Link to="/ai-room-studio" className="px-5 py-3 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold">
              Visit AI Room Studio
            </Link>
          </div>
        </div>
        <div className="lg:col-span-6">
          <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-[var(--border-subtle)]">
            <img
              src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80"
              alt="SMF Furnitures craftsmanship showroom"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            icon: TreePine,
            title: 'Seasoned Timber',
            text: 'Kiln-dried solid hardwoods calibrated for India’s diverse climate zones.',
          },
          {
            icon: Compass,
            title: 'Architectural Proportion',
            text: 'Balanced seating depths, clean bevels, and compact-apartment friendly footprints.',
          },
          {
            icon: Sparkles,
            title: 'Intelligent Curation',
            text: 'AI Room Studio & AI Shopping Assistant anchored strictly to verified catalog data.',
          },
          {
            icon: Award,
            title: '5-Year Structural Promise',
            text: 'Every frame, mortise joint, and hardware hinge is backed by our studio guarantee.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
              <Icon className="w-6 h-6 text-[var(--accent-wood)]" />
              <h2 className="font-display text-xl font-bold">{item.title}</h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{item.text}</p>
            </div>
          );
        })}
      </section>
    </main>
  );
}
