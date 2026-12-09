import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import api from '../services/api';
import ProductCard from '../components/products/ProductCard';
import SkeletonCard from '../components/common/SkeletonCard';

export default function ProductsPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [facets, setFacets] = useState({ materials: [], styles: [] });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const queryState = {
    q: searchParams.get('q') || '',
    category: slug || searchParams.get('category') || '',
    material: searchParams.get('material') || '',
    color: searchParams.get('color') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    minRating: searchParams.get('minRating') || '',
    inStock: searchParams.get('inStock') || '',
    featured: searchParams.get('featured') || '',
    bestSeller: searchParams.get('bestSeller') || '',
    newArrival: searchParams.get('newArrival') || '',
    trending: searchParams.get('trending') || '',
    shopTheLook: searchParams.get('shopTheLook') || '',
    sort: searchParams.get('sort') || 'newest',
    page: Number(searchParams.get('page')) || 1,
  };

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams(searchParams);
    if (slug) {
      params.set('category', slug);
    }
    params.set('limit', '12');

    api
      .get(`/products?${params.toString()}`)
      .then(({ data }) => {
        if (!active) return;
        setProducts(data.products || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
        setFacets(data.facets || { materials: [], styles: [] });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, searchParams]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchParams({});
  };

  const currentCat = categories.find((c) => c.slug === slug);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 mb-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--accent-wood)] font-semibold">
            SMF Collection
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mt-1">
            {currentCat ? currentCat.name : queryState.shopTheLook || (queryState.q ? `Results for "${queryState.q}"` : 'All Furniture')}
          </h1>
          {currentCat?.description && (
            <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
              {currentCat.description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>

          <label htmlFor="sort-select" className="text-xs font-medium text-[var(--text-secondary)]">
            Sort:
          </label>
          <select
            id="sort-select"
            value={queryState.sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="best_selling">Best Selling</option>
            <option value="top_rated">Top Rated</option>
          </select>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Filters */}
        <aside
          className={`lg:col-span-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-6 ${
            filtersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Filters</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs text-[var(--accent-wood)] hover:underline inline-flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Reset
            </button>
          </div>

          {!slug && (
            <div>
              <label htmlFor="filter-cat" className="block text-xs font-semibold mb-1.5">
                Category
              </label>
              <select
                id="filter-cat"
                value={queryState.category}
                onChange={(e) => updateParam('category', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="filter-price" className="block text-xs font-semibold mb-1.5">
              Max Budget: {queryState.maxPrice ? `₹${Number(queryState.maxPrice).toLocaleString('en-IN')}` : 'Any'}
            </label>
            <input
              id="filter-price"
              type="range"
              min={5000}
              max={80000}
              step={2500}
              value={queryState.maxPrice || 80000}
              onChange={(e) => updateParam('maxPrice', e.target.value)}
              className="w-full accent-[var(--accent-wood)]"
            />
          </div>

          <div>
            <label htmlFor="filter-material" className="block text-xs font-semibold mb-1.5">
              Material
            </label>
            <select
              id="filter-material"
              value={queryState.material}
              onChange={(e) => updateParam('material', e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs"
            >
              <option value="">All Materials</option>
              {['Teak', 'Sheesham', 'Oak', 'Walnut', 'Linen', 'Boucle', 'Velvet', 'Marble'].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
              {(facets.materials || []).slice(0, 4).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-color" className="block text-xs font-semibold mb-1.5">
              Colour
            </label>
            <select
              id="filter-color"
              value={queryState.color}
              onChange={(e) => updateParam('color', e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs"
            >
              <option value="">Any Colour</option>
              {['Ivory', 'Cream', 'Beige', 'Charcoal', 'Walnut', 'Espresso', 'Oak', 'Teak'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-rating" className="block text-xs font-semibold mb-1.5">
              Minimum Rating
            </label>
            <select
              id="filter-rating"
              value={queryState.minRating}
              onChange={(e) => updateParam('minRating', e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs"
            >
              <option value="">All Ratings</option>
              <option value="4.5">4.5 &amp; above</option>
              <option value="4">4.0 &amp; above</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={queryState.inStock === 'true'}
              onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
              className="accent-[var(--accent-wood)] w-4 h-4"
            />
            In-stock items only
          </label>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 space-y-8">
          <p className="text-xs text-[var(--text-secondary)]">
            Showing {products.length} of {pagination.total} pieces
          </p>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center space-y-3">
              <h2 className="font-display text-2xl font-bold">No matching pieces found</h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Try adjusting your filters or ask our AI Shopping Assistant to find alternatives.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl bg-[var(--accent-wood)] text-white text-xs font-semibold"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex justify-center gap-2 pt-4">
              {Array.from({ length: pagination.pages }).map((_, idx) => {
                const pageNum = idx + 1;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => updateParam('page', String(pageNum))}
                    className={`w-9 h-9 rounded-xl text-xs font-semibold border ${
                      pagination.page === pageNum
                        ? 'bg-[var(--accent-wood)] text-white border-[var(--accent-wood)]'
                        : 'border-[var(--border-subtle)] hover:bg-[var(--bg-cream)]'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
