import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { X, ShoppingBag, ArrowRight, Check } from 'lucide-react';
import { addToCart } from '../../redux/slices/cartSlice';
import { addToast, setCartDrawerOpen, setQuickViewProduct } from '../../redux/slices/uiSlice';
import { formatINR, getPrimaryImage } from '../../utils/format';

export default function QuickViewModal() {
  const dispatch = useDispatch();
  const product = useSelector((s) => s.ui.quickViewProduct);
  const dialogRef = useRef(null);
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (product) {
      setSelectedColor(product.colors?.[0]?.name || '');
      setQuantity(1);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [product]);

  // Light dismiss fallback for browsers without closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let pressedOutside = false;

    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const onDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        dispatch(setQuickViewProduct(null));
      }
    };
    const onClose = () => {
      dialog.returnValue = '';
      dispatch(setQuickViewProduct(null));
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    dialog.addEventListener('close', onClose);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
      dialog.removeEventListener('close', onClose);
    };
  }, [dispatch]);

  const handleAdd = async () => {
    if (!product) return;
    const res = await dispatch(
      addToCart({
        product,
        quantity,
        selectedColor,
      })
    );
    if (addToCart.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: `${product.name} added to bag` }));
      dispatch(setQuickViewProduct(null));
      dispatch(setCartDrawerOpen(true));
    } else {
      dispatch(addToast({ type: 'error', message: res.payload || 'Unable to add item' }));
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="quick-view-title"
      className="m-auto w-[min(92vw,760px)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] p-0 shadow-2xl"
    >
      {product && (
        <div className="grid md:grid-cols-2">
          <div className="aspect-square md:aspect-auto bg-[var(--bg-cream)] overflow-hidden">
            <img
              src={getPrimaryImage(product)}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-widest text-[var(--accent-wood)] font-semibold">
                    {product.categoryName}
                  </p>
                  <h1 id="quick-view-title" className="font-display text-2xl font-bold mt-1">
                    {product.name}
                  </h1>
                </div>
                <button
                  type="button"
                  autoFocus
                  onClick={() => dispatch(setQuickViewProduct(null))}
                  aria-label="Close quick view"
                  className="p-2 rounded-full hover:bg-[var(--bg-cream)] text-[var(--text-secondary)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold">{formatINR(product.finalPrice ?? product.price)}</span>
                {product.discountPercent > 0 && (
                  <span className="text-sm line-through text-[var(--text-secondary)]">
                    {formatINR(product.price)}
                  </span>
                )}
              </div>

              <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">
                {product.shortDescription || product.description}
              </p>

              <p className="mt-3 text-xs text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">Material:</strong> {product.material}
              </p>

              {product.colors?.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold mb-2">Finish: {selectedColor}</p>
                  <div className="flex flex-wrap gap-2">
                    {product.colors.map((c) => {
                      const active = selectedColor === c.name;
                      return (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => setSelectedColor(c.name)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-colors ${
                            active
                              ? 'border-[var(--accent-wood)] bg-[var(--bg-cream)] font-semibold'
                              : 'border-[var(--border-subtle)]'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-black/20"
                            style={{ backgroundColor: c.hex }}
                          />
                          {c.name}
                          {active && <Check className="w-3 h-3" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center gap-3">
                <label htmlFor="qv-qty" className="text-xs font-semibold">
                  Qty
                </label>
                <div className="inline-flex items-center border border-[var(--border-subtle)] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-1.5 text-sm hover:bg-[var(--bg-cream)]"
                  >
                    -
                  </button>
                  <span id="qv-qty" className="px-3 text-sm font-medium">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock || 10, q + 1))}
                    className="px-3 py-1.5 text-sm hover:bg-[var(--bg-cream)]"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!product.isAvailable || product.stock < 1}
                  onClick={handleAdd}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-wood)] hover:bg-[var(--accent-wood-hover)] text-white text-sm font-semibold disabled:opacity-50"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Bag
                </button>
              </div>

              <Link
                to={`/product/${product.slug}`}
                onClick={() => dispatch(setQuickViewProduct(null))}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-wood)] hover:underline"
              >
                View full specifications &amp; reviews
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
