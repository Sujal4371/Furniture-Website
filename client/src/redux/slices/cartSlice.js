import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const GUEST_CART_KEY = 'smf_guest_cart';

function computeGuestTotals(items) {
  const subtotal = items.reduce((sum, item) => sum + (item.unitPrice || 0) * item.quantity, 0);
  const deliveryCharge = subtotal === 0 || subtotal >= 25000 ? 0 : 999;
  return {
    items,
    subtotal,
    discountAmount: 0,
    deliveryCharge,
    taxAmount: 0,
    totalAmount: subtotal + deliveryCharge,
    couponApplied: '',
    freeDeliveryThreshold: 25000,
  };
}

function loadGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? computeGuestTotals(JSON.parse(raw)) : computeGuestTotals([]);
  } catch {
    return computeGuestTotals([]);
  }
}

function saveGuestCart(items) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export const fetchCart = createAsyncThunk('cart/fetchCart', async (_, { getState }) => {
  if (!getState().auth.token) {
    return loadGuestCart();
  }
  const { data } = await api.get('/cart');
  return data.cart;
});

export const syncGuestCartToServer = createAsyncThunk('cart/syncGuest', async (_, { getState }) => {
  if (!getState().auth.token) return loadGuestCart();
  const guest = loadGuestCart();
  for (const item of guest.items) {
    if (item.product?._id) {
      await api.post('/cart/items', {
        productId: item.product._id,
        quantity: item.quantity,
        selectedColor: item.selectedColor,
        selectedFabric: item.selectedFabric,
        selectedMaterial: item.selectedMaterial,
      });
    }
  }
  localStorage.removeItem(GUEST_CART_KEY);
  const { data } = await api.get('/cart');
  return data.cart;
});

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async (
    { product, productId, quantity = 1, selectedColor = '', selectedFabric = '', selectedMaterial = '' },
    { getState, rejectWithValue }
  ) => {
    try {
      const token = getState().auth.token;
      if (!token) {
        if (!product) throw new Error('Product details missing');
        const guest = loadGuestCart();
        const items = [...guest.items];
        const color = selectedColor || product.colors?.[0]?.name || '';
        const fabric = selectedFabric || product.fabrics?.[0] || '';
        const material = selectedMaterial || product.material || '';
        const unitPrice = product.finalPrice ?? product.price;
        const existingIdx = items.findIndex(
          (i) =>
            i.product._id === product._id &&
            i.selectedColor === color &&
            i.selectedFabric === fabric &&
            i.selectedMaterial === material
        );
        if (existingIdx >= 0) {
          items[existingIdx] = {
            ...items[existingIdx],
            quantity: Math.min(product.stock || 20, items[existingIdx].quantity + quantity),
            lineTotal: unitPrice * Math.min(product.stock || 20, items[existingIdx].quantity + quantity),
          };
        } else {
          items.push({
            _id: `guest_${product._id}_${Date.now()}`,
            product,
            quantity,
            unitPrice,
            lineTotal: unitPrice * quantity,
            selectedColor: color,
            selectedFabric: fabric,
            selectedMaterial: material,
          });
        }
        saveGuestCart(items);
        return computeGuestTotals(items);
      }

      const { data } = await api.post('/cart/items', {
        productId: productId || product?._id,
        quantity,
        selectedColor,
        selectedFabric,
        selectedMaterial,
      });
      return data.cart;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateCartItem = createAsyncThunk(
  'cart/updateItem',
  async ({ itemId, quantity }, { getState, rejectWithValue }) => {
    try {
      if (!getState().auth.token) {
        const guest = loadGuestCart();
        const items = guest.items
          .map((item) =>
            item._id === itemId
              ? { ...item, quantity, lineTotal: item.unitPrice * quantity }
              : item
          )
          .filter((item) => item.quantity > 0);
        saveGuestCart(items);
        return computeGuestTotals(items);
      }
      const { data } = await api.put(`/cart/items/${itemId}`, { quantity });
      return data.cart;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const removeCartItem = createAsyncThunk(
  'cart/removeItem',
  async (itemId, { getState, rejectWithValue }) => {
    try {
      if (!getState().auth.token) {
        const guest = loadGuestCart();
        const items = guest.items.filter((i) => i._id !== itemId);
        saveGuestCart(items);
        return computeGuestTotals(items);
      }
      const { data } = await api.delete(`/cart/items/${itemId}`);
      return data.cart;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const applyCoupon = createAsyncThunk(
  'cart/applyCoupon',
  async (code, { getState, rejectWithValue }) => {
    try {
      if (!getState().auth.token) {
        throw new Error('Please sign in to apply promo coupons at checkout.');
      }
      const { data } = await api.post('/cart/coupon', { code });
      return data.cart;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    ...loadGuestCart(),
    loading: false,
    error: null,
  },
  reducers: {
    resetCartState(state) {
      const empty = computeGuestTotals([]);
      Object.assign(state, empty);
      localStorage.removeItem(GUEST_CART_KEY);
    },
  },
  extraReducers: (builder) => {
    const applyPayload = (state, action) => {
      state.loading = false;
      state.error = null;
      Object.assign(state, action.payload);
    };
    builder
      .addCase(fetchCart.fulfilled, applyPayload)
      .addCase(syncGuestCartToServer.fulfilled, applyPayload)
      .addCase(addToCart.pending, (state) => {
        state.loading = true;
      })
      .addCase(addToCart.fulfilled, applyPayload)
      .addCase(addToCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateCartItem.fulfilled, applyPayload)
      .addCase(removeCartItem.fulfilled, applyPayload)
      .addCase(applyCoupon.fulfilled, applyPayload)
      .addCase(applyCoupon.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { resetCartState } = cartSlice.actions;
export default cartSlice.reducer;
