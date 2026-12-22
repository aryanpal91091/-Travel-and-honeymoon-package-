import { Router } from 'express';
import { chatWithAssistant, clearChatHistory, getChatHistory } from '../controllers/aiController.js';
import { optionalAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.post('/chat', aiLimiter, optionalAuth, chatWithAssistant);
router.get('/history/:sessionId', optionalAuth, getChatHistory);
router.delete('/history/:sessionId', optionalAuth, clearChatHistory);

export default router;
