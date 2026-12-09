import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  UploadCloud,
  Sparkles,
  RefreshCw,
  Trash2,
  Check,
  ShoppingBag,
  MessageSquarePlus,
  Info,
  Palette,
  Eye,
} from 'lucide-react';
import api from '../services/api';
import {
  attachRoomAnalysisContext,
  clearRoomAnalysisState,
  openChatWithPrompt,
} from '../redux/slices/aiSlice';
import { addToCart } from '../redux/slices/cartSlice';
import { addToast, setCartDrawerOpen } from '../redux/slices/uiSlice';
import { formatINR, getPrimaryImage } from '../utils/format';

const ROOM_TYPES = ['Living Room', 'Bedroom', 'Dining Room'];
const STYLES = ['Modern', 'Minimalist', 'Scandinavian', 'Mid-Century', 'Contemporary', 'Luxury'];
const COLOR_PREFS = ['Warm Ivory', 'Beige', 'Walnut Brown', 'Charcoal', 'Sage Green', 'Navy'];
const CATEGORY_OPTIONS = [
  'Sofas',
  'Beds',
  'Wardrobes',
  'Dining Tables',
  'Chairs',
  'Coffee Tables',
  'TV Units',
  'Study Tables',
  'Storage Furniture',
  'Home Decor',
];
const BUDGET_PRESETS = [
  { label: 'Under ₹25,000', value: 25000 },
  { label: 'Under ₹45,000', value: 45000 },
  { label: 'Under ₹75,000', value: 75000 },
  { label: 'Under ₹1,50,000', value: 150000 },
];

export default function AIRoomStudioPage() {
  const dispatch = useDispatch();
  const savedAnalysis = useSelector((s) => s.ai.latestRoomAnalysis);

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [roomType, setRoomType] = useState('Living Room');
  const [budget, setBudget] = useState(45000);
  const [preferredStyle, setPreferredStyle] = useState('Modern');
  const [preferredColors, setPreferredColors] = useState(['Warm Ivory', 'Walnut Brown']);
  const [selectedCategories, setSelectedCategories] = useState(['Sofas', 'Coffee Tables']);

  const [analyzing, setAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState(savedAnalysis);

  const handleFileSelected = (selected) => {
    if (!selected) return;
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(selected.type)) {
      setErrorMessage('Please upload a valid JPEG, PNG, or WebP photograph.');
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setErrorMessage('Image size must be 5 MB or less.');
      return;
    }
    setErrorMessage('');
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const clearImage = () => {
    setFile(null);
    setPreviewUrl('');
    setErrorMessage('');
  };

  const toggleSelection = (list, setter, value) => {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!file) {
      setErrorMessage('Please upload a photograph of your room first.');
      return;
    }

    setAnalyzing(true);
    setErrorMessage('');

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('roomType', roomType);
      formData.append('budget', String(budget));
      formData.append('preferredStyle', preferredStyle);
      formData.append('preferredColors', JSON.stringify(preferredColors));
      formData.append('selectedCategories', JSON.stringify(selectedCategories));

      const { data } = await api.post('/ai/room-analysis', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setResult(data);
      dispatch(attachRoomAnalysisContext(data));
      dispatch(addToast({ type: 'success', message: 'Room analysis complete!' }));
    } catch (err) {
      setErrorMessage(err.message);
      dispatch(addToast({ type: 'error', message: err.message }));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleResetStudio = () => {
    clearImage();
    setResult(null);
    dispatch(clearRoomAnalysisState());
  };

  const handleAddToCart = async (product) => {
    const res = await dispatch(addToCart({ product, quantity: 1 }));
    if (addToCart.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: `${product.name} added to bag` }));
      dispatch(setCartDrawerOpen(true));
    }
  };

  const handleContinueInAssistant = (promptText) => {
    if (result) {
      dispatch(attachRoomAnalysisContext(result));
    }
    dispatch(openChatWithPrompt(promptText));
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      {/* Hero */}
      <section className="rounded-3xl bg-[var(--bg-cream)] border border-[var(--border-subtle)] p-8 sm:p-12 relative overflow-hidden">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--accent-wood)]">
            <Sparkles className="w-3.5 h-3.5" />
            Gemini Vision Interior Studio
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold mt-4 leading-tight">
            AI Room Studio
          </h1>
          <p className="mt-3 text-base text-[var(--text-secondary)] leading-relaxed">
            Upload a photograph of your room and let our vision studio study its palette, lighting, and character—then pair verified SMF Furnitures pieces tailored to your budget and aesthetic.
          </p>
        </div>
      </section>

      {/* Studio Workspace */}
      <form onSubmit={handleAnalyze} className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Upload Zone */}
        <div className="lg:col-span-5 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFileSelected(e.dataTransfer.files?.[0]);
            }}
            className={`rounded-3xl border-2 border-dashed p-6 text-center transition-colors ${
              isDragging
                ? 'border-[var(--accent-wood)] bg-[var(--bg-cream)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
            }`}
          >
            {previewUrl ? (
              <div className="space-y-4">
                <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[var(--bg-cream)]">
                  <img
                    src={previewUrl}
                    alt="Uploaded room preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-center gap-3">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-cream)]">
                    <RefreshCw className="w-3.5 h-3.5" />
                    Replace Image
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => handleFileSelected(e.target.files?.[0])}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={clearImage}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-300 text-rose-600 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <label className="cursor-pointer block py-12 space-y-3">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--bg-cream)] flex items-center justify-center text-[var(--accent-wood)]">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <p className="font-display text-2xl font-semibold">
                  Drop your room photograph here
                </p>
                <p className="text-xs text-[var(--text-secondary)] max-w-xs mx-auto">
                  Supports JPEG, PNG, and WebP up to 5 MB. Photos are analyzed transiently and never retained unnecessarily.
                </p>
                <span className="inline-block px-5 py-2.5 rounded-xl bg-[var(--accent-wood)] text-white text-xs font-semibold">
                  Choose Photograph
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => handleFileSelected(e.target.files?.[0])}
                />
              </label>
            )}
          </div>

          <p className="text-xs text-[var(--text-secondary)] flex items-start gap-2 px-2">
            <Info className="w-4 h-4 shrink-0 text-[var(--accent-wood)] mt-0.5" />
            <span>
              AI Room Studio serves as an interior styling &amp; catalog recommendation aid, not an exact room measurement tool.
            </span>
          </p>
        </div>

        {/* Right: Preferences */}
        <div className="lg:col-span-7 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold">Room Preferences</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Combine visual room analysis with your exact needs and budget.
            </p>
          </div>

          {/* Room Type */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-2">Room Type</p>
            <div className="grid grid-cols-3 gap-2.5">
              {ROOM_TYPES.map((rt) => (
                <button
                  key={rt}
                  type="button"
                  onClick={() => setRoomType(rt)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                    roomType === rt
                      ? 'border-[var(--accent-wood)] bg-[var(--accent-wood)] text-white'
                      : 'border-[var(--border-subtle)] hover:bg-[var(--bg-cream)]'
                  }`}
                >
                  {rt}
                </button>
              ))}
            </div>
          </div>

          {/* Budget */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label htmlFor="studio-budget" className="text-xs font-semibold uppercase tracking-wider">
                Budget Ceiling
              </label>
              <span className="text-sm font-bold text-[var(--accent-wood)]">
                Up to {formatINR(budget)}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              {BUDGET_PRESETS.map((b) => (
                <button
                  key={b.value}
                  type="button"
                  onClick={() => setBudget(b.value)}
                  className={`px-3 py-1.5 rounded-full text-xs border ${
                    budget === b.value
                      ? 'border-[var(--accent-wood)] bg-[var(--bg-cream)] font-semibold'
                      : 'border-[var(--border-subtle)]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <input
              id="studio-budget"
              type="range"
              min={10000}
              max={150000}
              step={5000}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-[var(--accent-wood)]"
            />
          </div>

          {/* Style */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-2">Preferred Style</p>
            <div className="flex flex-wrap gap-2">
              {STYLES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setPreferredStyle(st)}
                  className={`px-3.5 py-1.5 rounded-full text-xs border ${
                    preferredStyle === st
                      ? 'border-[var(--accent-wood)] bg-[var(--accent-wood)] text-white font-semibold'
                      : 'border-[var(--border-subtle)] hover:bg-[var(--bg-cream)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Colors */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-2">Preferred Colours</p>
            <div className="flex flex-wrap gap-2">
              {COLOR_PREFS.map((clr) => {
                const active = preferredColors.includes(clr);
                return (
                  <button
                    key={clr}
                    type="button"
                    onClick={() => toggleSelection(preferredColors, setPreferredColors, clr)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border ${
                      active
                        ? 'border-[var(--accent-wood)] bg-[var(--bg-cream)] font-semibold'
                        : 'border-[var(--border-subtle)]'
                    }`}
                  >
                    {active && <Check className="w-3 h-3 text-[var(--accent-wood)]" />}
                    {clr}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Categories (Multi-select) */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-2">
              Furniture Categories (Select Multiple)
            </p>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_OPTIONS.map((cat) => {
                const active = selectedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleSelection(selectedCategories, setSelectedCategories, cat)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs border ${
                      active
                        ? 'border-[var(--accent-wood)] bg-[var(--accent-wood)] text-white font-semibold'
                        : 'border-[var(--border-subtle)] hover:bg-[var(--bg-cream)]'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {errorMessage && (
            <div role="alert" className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
              {errorMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={analyzing}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent-wood)] hover:bg-[var(--accent-wood-hover)] text-white text-sm font-semibold disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {analyzing ? 'Analyzing Room Aesthetics...' : 'Analyze Room'}
            </button>

            {result && (
              <button
                type="button"
                onClick={handleResetStudio}
                className="px-4 py-3 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-cream)]"
              >
                Start Fresh Analysis
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Loading State */}
      {analyzing && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream)] p-10 text-center space-y-3"
        >
          <div className="w-12 h-12 mx-auto rounded-full border-2 border-[var(--accent-wood)] border-t-transparent animate-spin" />
          <p className="font-display text-2xl font-semibold">
            Reading Room Lighting, Style &amp; Palette...
          </p>
          <p className="text-sm text-[var(--text-secondary)]">
            Matching visual observations against verified SMF Furnitures inventory.
          </p>
        </motion.div>
      )}

      {/* Analysis Results */}
      {result && !analyzing && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
              <div>
                <p className="text-xs uppercase tracking-widest text-[var(--accent-wood)] font-semibold">
                  Room Analysis Summary
                </p>
                <h2 className="font-display text-3xl font-bold mt-1">
                  {result.roomType} &bull; {result.interiorStyle} Aesthetic
                </h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleContinueInAssistant(
                    `Based on my ${result.roomType} analysis (${result.interiorStyle}), can you suggest similar options or darker colour variants?`
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--smf-charcoal)] dark:bg-[var(--accent-wood)] text-white text-xs font-semibold"
              >
                <MessageSquarePlus className="w-4 h-4" />
                Continue in AI Assistant
              </button>
            </div>

            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {result.summary}
            </p>

            <div className="grid md:grid-cols-3 gap-6">
              {/* Dominant Colors */}
              <div className="rounded-2xl bg-[var(--bg-cream)] p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 mb-3">
                  <Palette className="w-4 h-4 text-[var(--accent-wood)]" />
                  Colour Palette
                </h3>
                <div className="space-y-2">
                  {(result.dominantColors || []).map((c, idx) => (
                    <div key={`${c.name}_${idx}`} className="flex items-center gap-2.5">
                      <span
                        className="w-6 h-6 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span className="text-xs font-medium">{c.name}</span>
                      <span className="text-[11px] text-[var(--text-secondary)] ml-auto">
                        {c.hex}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Design Observations */}
              <div className="rounded-2xl bg-[var(--bg-cream)] p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 mb-3">
                  <Eye className="w-4 h-4 text-[var(--accent-wood)]" />
                  Visual Observations
                </h3>
                <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] list-disc pl-4">
                  {(result.designObservations || []).map((obs, i) => (
                    <li key={i}>{obs}</li>
                  ))}
                </ul>
              </div>

              {/* Visible Furniture & Space Notes */}
              <div className="rounded-2xl bg-[var(--bg-cream)] p-4 space-y-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider mb-1.5">
                    Visible Pieces
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {result.visibleFurniture?.length
                      ? result.visibleFurniture.join(', ')
                      : 'Open or minimal furnishing detected'}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider mb-1.5">
                    Visual Space Notes
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {result.approximateSpaceNotes}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Recommended Products */}
          <div>
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-3xl font-bold">
                Curated Pieces for Your Room
              </h2>
              <span className="text-xs text-[var(--text-secondary)]">
                {result.recommendations?.length || 0} verified catalog matches
              </span>
            </div>

            {result.recommendations?.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
                <p className="text-sm text-[var(--text-secondary)]">
                  No exact in-stock items matched that budget ceiling. Try raising the budget slider or selecting additional categories.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {result.recommendations.map(({ product, reason, matchScore }, index) => (
                  <div
                    key={product._id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden flex flex-col justify-between shadow-xs"
                  >
                    <div>
                      <div className="relative aspect-[4/3] bg-[var(--bg-cream)]">
                        <img
                          src={getPrimaryImage(product)}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/70 text-white text-[11px] font-semibold">
                          #{index + 1} &bull; {matchScore}% Match
                        </span>
                      </div>

                      <div className="p-4 space-y-2">
                        <p className="text-[11px] uppercase tracking-wider text-[var(--accent-wood)] font-semibold">
                          {product.categoryName} &bull; {product.material}
                        </p>
                        <h3 className="font-display text-xl font-bold">{product.name}</h3>
                        <p className="text-base font-bold">{formatINR(product.finalPrice ?? product.price)}</p>
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {reason}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 pt-0 space-y-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleAddToCart(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[var(--accent-wood)] hover:bg-[var(--accent-wood-hover)] text-white text-xs font-semibold"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Add to Cart
                        </button>
                        <Link
                          to={`/product/${product.slug}`}
                          className="px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-cream)]"
                        >
                          Details
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleContinueInAssistant(
                            `I like the ${product.name} from my room analysis. Can you show similar options in a darker colour?`
                          )
                        }
                        className="w-full py-2 rounded-xl text-[11px] font-semibold text-[var(--accent-wood)] bg-[var(--bg-cream)] hover:bg-[var(--bg-beige)]"
                      >
                        Ask AI for similar in darker colour
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.section>
      )}
    </main>
  );
}
