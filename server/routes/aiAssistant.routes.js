import { Router } from 'express';
import {
  chatWithAssistant,
  getConversationHistory,
  clearConversation,
} from '../controllers/aiAssistant.controller.js';
import { optionalAuth } from '../middleware/auth.middleware.js';
import { aiLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.post('/chat', aiLimiter, optionalAuth, chatWithAssistant);
router.get('/history/:conversationId', optionalAuth, getConversationHistory);
router.delete('/history/:conversationId', optionalAuth, clearConversation);

export default router;
