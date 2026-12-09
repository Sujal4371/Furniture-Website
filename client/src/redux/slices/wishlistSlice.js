import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const GUEST_WISHLIST_KEY = 'smf_guest_wishlist';

function loadGuestWishlist() {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export const fetchWishlist = createAsyncThunk('wishlist/fetch', async (_, { getState }) => {
  if (!getState().auth.token) {
    return loadGuestWishlist();
  }
  const { data } = await api.get('/wishlist');
  return data.wishlist;
});

export const toggleWishlist = createAsyncThunk(
  'wishlist/toggle',
  async (product, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.token;
      if (!token) {
        const list = loadGuestWishlist();
        const exists = list.some((item) => item._id === product._id);
        const next = exists ? list.filter((item) => item._id !== product._id) : [product, ...list];
        localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
        return next;
      }
      const { data } = await api.post(`/wishlist/toggle/${product._id}`);
      return data.wishlist;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: {
    items: loadGuestWishlist(),
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.items = action.payload || [];
      })
      .addCase(toggleWishlist.fulfilled, (state, action) => {
        state.items = action.payload || [];
      });
  },
});

export default wishlistSlice.reducer;
