import { Router } from 'express';
import {
  analyzeRoom,
  getRoomRecommendations,
  getSavedRoomAnalysis,
} from '../controllers/roomAnalysis.controller.js';
import { optionalAuth } from '../middleware/auth.middleware.js';
import { aiLimiter } from '../middleware/rateLimit.middleware.js';
import { uploadSingleImage } from '../middleware/upload.middleware.js';

const router = Router();

router.post('/room-analysis', aiLimiter, optionalAuth, uploadSingleImage, analyzeRoom);
router.post('/room-recommendations', aiLimiter, optionalAuth, getRoomRecommendations);
router.get('/room-analysis/:analysisId', optionalAuth, getSavedRoomAnalysis);

export default router;
