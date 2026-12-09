import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ShoppingBag, Trash2 } from 'lucide-react';
import { removeCompareProduct, clearCompare } from '../redux/slices/compareSlice';
import { addToCart } from '../redux/slices/cartSlice';
import { addToast, setCartDrawerOpen } from '../redux/slices/uiSlice';
import { formatINR, getPrimaryImage } from '../utils/format';

export default function ComparePage() {
  const dispatch = useDispatch();
  const items = useSelector((s) => s.compare.items);

  if (items.length === 0) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold">Compare Furniture</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Select up to 3 products using the compare icon on any product card to compare dimensions, materials, and pricing side by side.
        </p>
        <Link
          to="/products"
          className="inline-block px-5 py-2.5 rounded-xl bg-[var(--accent-wood)] text-white text-sm font-semibold"
        >
          Browse Catalog
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl sm:text-4xl font-bold">Product Comparison</h1>
        <button
          type="button"
          onClick={() => dispatch(clearCompare())}
          className="text-xs font-semibold text-rose-600 hover:underline"
        >
          Clear All
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <table className="w-full text-sm text-left">
          <caption className="visually-hidden">Side-by-side furniture comparison</caption>
          <thead>
            <tr className="border-b border-[var(--border-subtle)]">
              <th scope="col" className="p-4 w-44 text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                Attribute
              </th>
              {items.map((p) => (
                <th key={p._id} scope="col" className="p-4 min-w-[220px] align-top">
                  <div className="space-y-3">
                    <img
                      src={getPrimaryImage(p)}
                      alt={p.name}
                      className="w-full aspect-[4/3] rounded-xl object-cover bg-[var(--bg-cream)]"
                    />
                    <Link to={`/product/${p.slug}`} className="font-display text-lg font-bold block hover:text-[var(--accent-wood)]">
                      {p.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => dispatch(removeCompareProduct(p._id))}
                      className="inline-flex items-center gap-1 text-xs text-rose-600"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            <tr>
              <th scope="row" className="p-4 font-semibold text-[var(--text-secondary)]">Price</th>
              {items.map((p) => (
                <td key={p._id} className="p-4 font-bold text-base">
                  {formatINR(p.finalPrice ?? p.price)}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="p-4 font-semibold text-[var(--text-secondary)]">Category</th>
              {items.map((p) => <td key={p._id} className="p-4">{p.categoryName}</td>)}
            </tr>
            <tr>
              <th scope="row" className="p-4 font-semibold text-[var(--text-secondary)]">Material</th>
              {items.map((p) => <td key={p._id} className="p-4">{p.material}</td>)}
            </tr>
            <tr>
              <th scope="row" className="p-4 font-semibold text-[var(--text-secondary)]">Style</th>
              {items.map((p) => <td key={p._id} className="p-4">{p.style}</td>)}
            </tr>
            <tr>
              <th scope="row" className="p-4 font-semibold text-[var(--text-secondary)]">Dimensions</th>
              {items.map((p) => (
                <td key={p._id} className="p-4">
                  {p.dimensions?.width} × {p.dimensions?.depth} × {p.dimensions?.height} {p.dimensions?.unit || 'cm'}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="p-4 font-semibold text-[var(--text-secondary)]">Rating</th>
              {items.map((p) => <td key={p._id} className="p-4">{p.rating ? `${p.rating.toFixed(1)} / 5` : 'New'}</td>)}
            </tr>
            <tr>
              <th scope="row" className="p-4 font-semibold text-[var(--text-secondary)]">Action</th>
              {items.map((p) => (
                <td key={p._id} className="p-4">
                  <button
                    type="button"
                    onClick={async () => {
                      await dispatch(addToCart({ product: p, quantity: 1 }));
                      dispatch(addToast({ type: 'success', message: `${p.name} added to bag` }));
                      dispatch(setCartDrawerOpen(true));
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-wood)] text-white text-xs font-semibold"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" /> Add to Cart
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}
