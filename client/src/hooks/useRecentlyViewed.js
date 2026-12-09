import { useCallback } from 'react';
import { useSelector } from 'react-redux';
import api from '../services/api';

const LOCAL_KEY = 'smf_recently_viewed';

export function useRecentlyViewed() {
  const { token } = useSelector((s) => s.auth);

  const trackView = useCallback(
    async (product) => {
      if (!product?._id) return;
      try {
        const existing = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
        const filtered = existing.filter((p) => p._id !== product._id);
        filtered.unshift({
          _id: product._id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          discountPercent: product.discountPercent,
          finalPrice: product.finalPrice,
          images: product.images,
          categoryName: product.categoryName,
          material: product.material,
          rating: product.rating,
          numReviews: product.numReviews,
          stock: product.stock,
          isAvailable: product.isAvailable,
          colors: product.colors,
        });
        localStorage.setItem(LOCAL_KEY, JSON.stringify(filtered.slice(0, 10)));
      } catch {
        // ignore
      }

      if (token) {
        await api.post(`/users/recently-viewed/${product._id}`).catch(() => {});
      }
    },
    [token]
  );

  const getLocalRecentlyViewed = useCallback(() => {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
    } catch {
      return [];
    }
  }, []);

  return { trackView, getLocalRecentlyViewed };
}
