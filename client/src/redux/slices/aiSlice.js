import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const CONV_KEY = 'smf_ai_conversation_id';

function getOrCreateConversationId() {
  try {
    const existing = localStorage.getItem(CONV_KEY);
    if (existing) return existing;
    const next = `conv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(CONV_KEY, next);
    return next;
  } catch {
    return `conv_${Date.now().toString(36)}`;
  }
}

export const loadConversationHistory = createAsyncThunk(
  'ai/loadHistory',
  async (conversationId) => {
    const { data } = await api.get(`/ai/assistant/history/${conversationId}`);
    return data;
  }
);

export const sendAssistantMessage = createAsyncThunk(
  'ai/sendMessage',
  async ({ message, selectedProductId = '' }, { getState, rejectWithValue }) => {
    const state = getState().ai;
    try {
      const { data } = await api.post('/ai/assistant/chat', {
        message,
        conversationId: state.conversationId,
        roomAnalysisId: state.roomAnalysisId || undefined,
        selectedProductId: selectedProductId || undefined,
        history: state.messages.slice(-8).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      });
      return data;
    } catch (err) {
      return rejectWithValue({
        message: err.message,
        aiUnavailable: Boolean(err.data?.aiUnavailable || err.status === 503),
      });
    }
  }
);

export const clearAssistantConversation = createAsyncThunk(
  'ai/clearConversation',
  async (_, { getState }) => {
    const { conversationId } = getState().ai;
    await api.delete(`/ai/assistant/history/${conversationId}`).catch(() => {});
    const nextId = `conv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      localStorage.setItem(CONV_KEY, nextId);
    } catch {
      // ignore
    }
    return nextId;
  }
);

const aiSlice = createSlice({
  name: 'ai',
  initialState: {
    chatOpen: false,
    conversationId: getOrCreateConversationId(),
    messages: [],
    loading: false,
    roomAnalysisId: '',
    roomContext: null,
    latestRoomAnalysis: null,
  },
  reducers: {
    setChatOpen(state, action) {
      state.chatOpen = action.payload;
    },
    toggleChatOpen(state) {
      state.chatOpen = !state.chatOpen;
    },
    attachRoomAnalysisContext(state, action) {
      const analysis = action.payload;
      state.latestRoomAnalysis = analysis;
      state.roomAnalysisId = analysis?.analysisId || '';
      state.roomContext = analysis
        ? {
            roomType: analysis.roomType,
            interiorStyle: analysis.interiorStyle,
            dominantColors: (analysis.dominantColors || []).map((c) => c.name),
            suggestedCategories: analysis.suggestedCategories || [],
            summary: analysis.summary || '',
          }
        : null;
    },
    clearRoomAnalysisState(state) {
      state.latestRoomAnalysis = null;
      state.roomAnalysisId = '';
      state.roomContext = null;
    },
    openChatWithPrompt(state, action) {
      state.chatOpen = true;
      state.pendingPrompt = action.payload || '';
    },
    clearPendingPrompt(state) {
      state.pendingPrompt = '';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadConversationHistory.fulfilled, (state, action) => {
        if (action.payload.messages?.length) {
          state.messages = action.payload.messages;
        }
        if (action.payload.roomContext) {
          state.roomContext = action.payload.roomContext;
        }
        if (action.payload.roomAnalysisId) {
          state.roomAnalysisId = action.payload.roomAnalysisId;
        }
      })
      .addCase(sendAssistantMessage.pending, (state, action) => {
        state.loading = true;
        state.messages.push({
          role: 'user',
          content: action.meta.arg.message,
          timestamp: new Date().toISOString(),
        });
      })
      .addCase(sendAssistantMessage.fulfilled, (state, action) => {
        state.loading = false;
        state.conversationId = action.payload.conversationId || state.conversationId;
        if (action.payload.roomContext) {
          state.roomContext = action.payload.roomContext;
        }
        state.messages.push({
          role: 'assistant',
          content: action.payload.reply,
          recommendations: action.payload.recommendations || [],
          followUpQuestions: action.payload.followUpQuestions || [],
          timestamp: new Date().toISOString(),
        });
      })
      .addCase(sendAssistantMessage.rejected, (state, action) => {
        state.loading = false;
        state.messages.push({
          role: 'assistant',
          content:
            action.payload?.message ||
            'Our AI Shopping Assistant is currently unavailable. Please check server configuration or try again.',
          recommendations: [],
          followUpQuestions: [],
          isError: true,
          timestamp: new Date().toISOString(),
        });
      })
      .addCase(clearAssistantConversation.fulfilled, (state, action) => {
        state.conversationId = action.payload;
        state.messages = [];
        state.roomAnalysisId = '';
        state.roomContext = null;
      });
  },
});

export const {
  setChatOpen,
  toggleChatOpen,
  attachRoomAnalysisContext,
  clearRoomAnalysisState,
  openChatWithPrompt,
  clearPendingPrompt,
} = aiSlice.actions;

export default aiSlice.reducer;
