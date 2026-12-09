import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sparkles,
  X,
  Send,
  Trash2,
  ShoppingBag,
  ArrowUpRight,
  Bot,
  Camera,
} from 'lucide-react';
import {
  setChatOpen,
  sendAssistantMessage,
  clearAssistantConversation,
  loadConversationHistory,
  clearPendingPrompt,
} from '../../redux/slices/aiSlice';
import { addToCart } from '../../redux/slices/cartSlice';
import { addToast, setCartDrawerOpen } from '../../redux/slices/uiSlice';
import { formatINR, getPrimaryImage } from '../../utils/format';

const SUGGESTED_QUESTIONS = [
  'Find a sofa under ₹30,000.',
  'Suggest furniture for my bedroom.',
  'Show modern wooden wardrobes.',
  'Compare two dining tables.',
  'Recommend furniture for a small apartment.',
];

export default function AIAssistantWidget() {
  const dispatch = useDispatch();
  const {
    chatOpen,
    conversationId,
    messages,
    loading,
    roomContext,
    pendingPrompt,
  } = useSelector((s) => s.ai);

  const [input, setInput] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    if (conversationId && messages.length === 0) {
      dispatch(loadConversationHistory(conversationId));
    }
  }, [conversationId, dispatch, messages.length]);

  useEffect(() => {
    if (pendingPrompt) {
      setInput(pendingPrompt);
      dispatch(clearPendingPrompt());
    }
  }, [pendingPrompt, dispatch]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, chatOpen]);

  const submitPrompt = (text) => {
    const clean = text.trim();
    if (!clean || loading) return;
    setInput('');
    dispatch(sendAssistantMessage({ message: clean }));
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    submitPrompt(input);
  };

  const handleAddRecommended = async (product) => {
    const res = await dispatch(addToCart({ product, quantity: 1 }));
    if (addToCart.fulfilled.match(res)) {
      dispatch(addToast({ type: 'success', message: `${product.name} added to bag` }));
      dispatch(setCartDrawerOpen(true));
    } else {
      dispatch(addToast({ type: 'error', message: res.payload || 'Unable to add item' }));
    }
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => dispatch(setChatOpen(!chatOpen))}
        aria-label={chatOpen ? 'Close AI Furniture Assistant' : 'Open AI Furniture Assistant'}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[var(--smf-charcoal)] dark:bg-[var(--accent-wood)] text-white shadow-2xl border border-white/15"
      >
        <Sparkles className="w-4 h-4 text-[#E4D9C8]" />
        <span className="text-xs sm:text-sm font-semibold">AI Shopping Assistant</span>
      </motion.button>

      {/* Animated Chat Drawer/Modal */}
      <AnimatePresence>
        {chatOpen && (
          <motion.section
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            aria-label="SMF AI Furniture Shopping Assistant"
            className="fixed bottom-20 right-4 sm:right-6 z-50 w-[min(94vw,430px)] h-[min(78vh,640px)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3.5 bg-[var(--smf-charcoal)] text-[#FAF7F2] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[var(--accent-wood)] flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold leading-tight">
                    SMF AI Concierge
                  </h2>
                  <p className="text-[11px] text-[#E4D9C8]/85">
                    Live MongoDB Catalog &bull; Grounded Guidance
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => dispatch(clearAssistantConversation())}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                  className="p-2 rounded-lg hover:bg-white/10 text-[#FAF7F2]/80 hover:text-white"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => dispatch(setChatOpen(false))}
                  aria-label="Close assistant"
                  className="p-2 rounded-lg hover:bg-white/10 text-[#FAF7F2]/80 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Linked Room Studio Banner */}
            {roomContext?.roomType && (
              <div className="px-4 py-2 bg-[var(--bg-cream)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-wood)] truncate">
                  <Camera className="w-3.5 h-3.5 shrink-0" />
                  Room Context: {roomContext.roomType} ({roomContext.interiorStyle})
                </span>
                <Link
                  to="/ai-room-studio"
                  onClick={() => dispatch(setChatOpen(false))}
                  className="underline shrink-0 text-[var(--text-secondary)]"
                >
                  Studio
                </Link>
              </div>
            )}

            {/* Chat Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Welcome State */}
              <div className="rounded-2xl bg-[var(--bg-cream)] p-3.5 text-sm leading-relaxed border border-[var(--border-subtle)]">
                <p className="font-semibold text-[var(--text-primary)]">
                  Welcome to SMF Furnitures.
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Tell me your room, preferred wood or fabric, colour palette, or budget. Every piece I suggest is verified live against our catalog.
                </p>
                {messages.length === 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {SUGGESTED_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => submitPrompt(q)}
                        className="text-left text-xs px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-wood)] transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Conversation History */}
              {messages.map((msg, idx) => (
                <div
                  key={`${msg.timestamp}_${idx}`}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  } gap-2`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[var(--accent-wood)] text-white rounded-br-xs'
                        : msg.isError
                        ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
                        : 'bg-[var(--bg-cream)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-bl-xs'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Verified MongoDB Product Cards */}
                  {msg.recommendations?.length > 0 && (
                    <div className="w-full space-y-2.5">
                      {msg.recommendations.map(({ product, reason }) => {
                        if (!product) return null;
                        const inStock = product.isAvailable && product.stock > 0;
                        return (
                          <div
                            key={product._id}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 flex gap-3 shadow-xs"
                          >
                            <img
                              src={getPrimaryImage(product)}
                              alt={product.name}
                              className="w-18 h-18 rounded-lg object-cover bg-[var(--bg-cream)] shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <Link
                                to={`/product/${product.slug}`}
                                onClick={() => dispatch(setChatOpen(false))}
                                className="text-xs font-bold hover:text-[var(--accent-wood)] line-clamp-1 inline-flex items-center gap-1"
                              >
                                {product.name}
                                <ArrowUpRight className="w-3 h-3 shrink-0" />
                              </Link>
                              <p className="text-xs font-semibold text-[var(--accent-wood)] mt-0.5">
                                {formatINR(product.finalPrice ?? product.price)}
                                <span className="ml-2 text-[10px] font-normal text-[var(--text-secondary)]">
                                  {inStock ? `${product.stock} in stock` : 'Out of stock'}
                                </span>
                              </p>
                              {reason && (
                                <p className="text-[11px] text-[var(--text-secondary)] mt-1 line-clamp-2">
                                  {reason}
                                </p>
                              )}
                              <div className="mt-2 flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={!inStock}
                                  onClick={() => handleAddRecommended(product)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent-wood)] text-white text-[11px] font-semibold disabled:opacity-50"
                                >
                                  <ShoppingBag className="w-3 h-3" />
                                  Add to Cart
                                </button>
                                <Link
                                  to={`/product/${product.slug}`}
                                  onClick={() => dispatch(setChatOpen(false))}
                                  className="text-[11px] font-medium underline text-[var(--text-secondary)]"
                                >
                                  View Details
                                </Link>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Follow-up Prompts */}
                  {msg.followUpQuestions?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.followUpQuestions.map((fq) => (
                        <button
                          key={fq}
                          type="button"
                          onClick={() => submitPrompt(fq)}
                          className="text-[11px] px-2.5 py-1 rounded-full border border-[var(--border-subtle)] hover:border-[var(--accent-wood)] bg-[var(--bg-surface)]"
                        >
                          {fq}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {/* Typing indicator */}
              {loading && (
                <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[var(--bg-cream)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                  <span className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-wood)] animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-wood)] animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-wood)] animate-bounce [animation-delay:240ms]" />
                  </span>
                  Checking catalog &amp; crafting recommendation...
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleFormSubmit}
              className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center gap-2"
            >
              <label htmlFor="ai-chat-input" className="visually-hidden">
                Ask the AI Furniture Shopping Assistant
              </label>
              <input
                id="ai-chat-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    submitPrompt(input);
                  }
                }}
                placeholder="Ask for sofas under ₹30,000, oak beds..."
                className="flex-1 px-3.5 py-2 text-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="p-2.5 rounded-xl bg-[var(--accent-wood)] hover:bg-[var(--accent-wood-hover)] text-white disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
