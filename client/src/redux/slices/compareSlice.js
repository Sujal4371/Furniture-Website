import { createSlice } from '@reduxjs/toolkit';

const COMPARE_KEY = 'smf_compare_ids';

function loadInitialCompare() {
  try {
    const raw = sessionStorage.getItem(COMPARE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

const compareSlice = createSlice({
  name: 'compare',
  initialState: {
    items: loadInitialCompare(),
  },
  reducers: {
    toggleCompareProduct(state, action) {
      const product = action.payload;
      const idx = state.items.findIndex((p) => p._id === product._id);
      if (idx >= 0) {
        state.items.splice(idx, 1);
      } else if (state.items.length < 3) {
        state.items.push(product);
      }
      sessionStorage.setItem(COMPARE_KEY, JSON.stringify(state.items));
    },
    removeCompareProduct(state, action) {
      state.items = state.items.filter((p) => p._id !== action.payload);
      sessionStorage.setItem(COMPARE_KEY, JSON.stringify(state.items));
    },
    clearCompare(state) {
      state.items = [];
      sessionStorage.removeItem(COMPARE_KEY);
    },
  },
});

export const { toggleCompareProduct, removeCompareProduct, clearCompare } = compareSlice.actions;
export default compareSlice.reducer;
