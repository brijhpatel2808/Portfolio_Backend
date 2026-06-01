import express from 'express';
import {
  getAllPublicBlog,
  getAllUniqueTags,
  getSinglePostBySlug,
  submitComment,
  userConnect,
} from '../controllers/UserController.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// ✅ Rate Limiters
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: { error: 'Too many requests. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const blogReadLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  message: { error: 'Too many requests. Slow down.' },
});

router.post('/api/connect', contactLimiter, userConnect);
router.get('/api/blog', blogReadLimiter, getAllPublicBlog);
router.get('/api/blog/tags', blogReadLimiter, getAllUniqueTags);
router.get('/api/blog/:slug', blogReadLimiter, getSinglePostBySlug);
router.post('/api/blog/:slug/comment', blogReadLimiter, submitComment);

export default router;
