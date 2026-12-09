import { createSlice } from '@reduxjs/toolkit';

const SCHEME_KEY = 'smf_color_scheme';

function getStoredScheme() {
  try {
    return localStorage.getItem(SCHEME_KEY) || 'light dark';
  } catch {
    return 'light dark';
  }
}

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    cartDrawerOpen: false,
    quickViewProduct: null,
    colorScheme: getStoredScheme(),
    toasts: [],
  },
  reducers: {
    setCartDrawerOpen(state, action) {
      state.cartDrawerOpen = action.payload;
    },
    setQuickViewProduct(state, action) {
      state.quickViewProduct = action.payload;
    },
    setColorScheme(state, action) {
      const next = action.payload; // 'light' | 'dark' | 'light dark'
      state.colorScheme = next;
      try {
        if (next === 'light dark') {
          localStorage.removeItem(SCHEME_KEY);
        } else {
          localStorage.setItem(SCHEME_KEY, next);
        }
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute('content', next);
      } catch {
        // ignore
      }
    },
    addToast(state, action) {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      state.toasts.push({
        id,
        type: action.payload.type || 'info',
        message: action.payload.message,
      });
    },
    removeToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const {
  setCartDrawerOpen,
  setQuickViewProduct,
  setColorScheme,
  addToast,
  removeToast,
} = uiSlice.actions;

export default uiSlice.reducer;
