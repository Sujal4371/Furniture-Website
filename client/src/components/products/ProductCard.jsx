import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Heart, Eye, ShoppingBag, Star, GitCompareArrows } from 'lucide-react';
import { addToCart } from '../../redux/slices/cartSlice';
import { toggleWishlist } from '../../redux/slices/wishlistSlice';
import { toggleCompareProduct } from '../../redux/slices/compareSlice';
import { addToast, setCartDrawerOpen, setQuickViewProduct } from '../../redux/slices/uiSlice';
import { formatINR, getPrimaryImage } from '../../utils/format';

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const wishlistItems = useSelector((s) => s.wishlist.items);
  const compareItems = useSelector((s) => s.compare.items);

  const isWishlisted = wishlistItems.some((item) => item._id === product._id);
  const isCompared = compareItems.some((item) => item._id === product._id);
  const inStock = product.isAvailable && product.stock > 0;
  const displayPrice = product.finalPrice ?? product.price;

  const handleAddToCart = async () => {
    if (!inStock) return;
    const res = await dispatch(addToCart({ product, quantity: 1 }));
    if (addToCart.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: `${product.name} added to bag` }));
      dispatch(setCartDrawerOpen(true));
    } else {
      dispatch(addToast({ type: 'error', message: res.payload || 'Could not add item' }));
    }
  };

  const handleToggleWishlist = () => {
    dispatch(toggleWishlist(product));
    dispatch(
      addToast({
        type: 'info',
        message: isWishlisted ? 'Removed from wishlist' : 'Saved to wishlist',
      })
    );
  };

  const handleCompare = () => {
    if (!isCompared && compareItems.length >= 3) {
      dispatch(addToast({ type: 'error', message: 'You can compare up to 3 products at once.' }));
      return;
    }
    dispatch(toggleCompareProduct(product));
  };

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.22 }}
      className="group relative flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-xs hover:shadow-md transition-shadow"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[var(--bg-cream)]">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={getPrimaryImage(product)}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.discountPercent > 0 && (
            <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-[var(--accent-wood)] text-white">
              -{product.discountPercent}%
            </span>
          )}
          {!inStock && (
            <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-neutral-800/85 text-white">
              Out of Stock
            </span>
          )}
        </div>

        {/* Action buttons */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={handleToggleWishlist}
            aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`p-2 rounded-full backdrop-blur-md border transition-colors ${
              isWishlisted
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-white/90 dark:bg-neutral-900/80 text-[var(--text-primary)] border-black/10 hover:bg-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </motion.button>

          <button
            type="button"
            onClick={() => dispatch(setQuickViewProduct(product))}
            aria-label={`Quick view ${product.name}`}
            className="p-2 rounded-full bg-white/90 dark:bg-neutral-900/80 text-[var(--text-primary)] border border-black/10 backdrop-blur-md hover:bg-white transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleCompare}
            aria-label={isCompared ? `Remove ${product.name} from comparison` : `Compare ${product.name}`}
            className={`p-2 rounded-full backdrop-blur-md border transition-colors ${
              isCompared
                ? 'bg-[var(--accent-wood)] text-white border-[var(--accent-wood)]'
                : 'bg-white/90 dark:bg-neutral-900/80 text-[var(--text-primary)] border-black/10 hover:bg-white'
            }`}
          >
            <GitCompareArrows className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span className="uppercase tracking-wider font-medium">{product.categoryName}</span>
            {product.rating > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                {product.rating.toFixed(1)}
              </span>
            )}
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="mt-1 block font-display text-lg font-semibold text-[var(--text-primary)] hover:text-[var(--accent-wood)] transition-colors line-clamp-1"
          >
            {product.name}
          </Link>

          <p className="mt-0.5 text-xs text-[var(--text-secondary)] line-clamp-1">
            {product.material}
          </p>

          {product.colors?.length > 0 && (
            <div className="mt-2.5 flex items-center gap-1.5">
              {product.colors.slice(0, 4).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="w-3.5 h-3.5 rounded-full border border-black/20"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div>
            <span className="text-base font-bold text-[var(--text-primary)]">
              {formatINR(displayPrice)}
            </span>
            {product.discountPercent > 0 && (
              <span className="ml-2 text-xs line-through text-[var(--text-secondary)]">
                {formatINR(product.price)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!inStock}
            onClick={handleAddToCart}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-wood)] hover:bg-[var(--accent-wood-hover)] text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {inStock ? 'Add' : 'Sold Out'}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
