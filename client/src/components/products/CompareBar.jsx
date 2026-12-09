import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { GitCompareArrows, X } from 'lucide-react';
import { clearCompare, removeCompareProduct } from '../../redux/slices/compareSlice';

export default function CompareBar() {
  const dispatch = useDispatch();
  const items = useSelector((s) => s.compare.items);

  if (items.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[min(94vw,680px)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md shadow-2xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
      <div className="flex items-center gap-2 flex-wrap">
        <GitCompareArrows className="w-4 h-4 text-[var(--accent-wood)]" />
        <span className="text-xs font-semibold">Compare ({items.length}/3):</span>
        {items.map((item) => (
          <span
            key={item._id}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-cream)] text-xs"
          >
            <span className="max-w-[110px] truncate">{item.name}</span>
            <button
              type="button"
              aria-label={`Remove ${item.name} from compare`}
              onClick={() => dispatch(removeCompareProduct(item._id))}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => dispatch(clearCompare())}
          className="text-xs text-[var(--text-secondary)] hover:underline"
        >
          Clear
        </button>
        <Link
          to="/compare"
          className="px-3.5 py-1.5 rounded-xl bg-[var(--accent-wood)] text-white text-xs font-semibold"
        >
          Compare Now
        </Link>
      </div>
    </div>
  );
}
