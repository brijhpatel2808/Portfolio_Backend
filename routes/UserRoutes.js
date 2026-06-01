import express from 'express';
import {
  getAllPublicBlog,
  getAllUniqueTags,
  getSinglePostBySlug,
  submitComment,
  userConnect,
} from '../controllers/UserController.js';

const router = express.Router();


router.post('/api/connect', userConnect);
router.get('/api/blog', getAllPublicBlog);
router.get('/api/blog/tags', getAllUniqueTags);
router.get('/api/blog/:slug', getSinglePostBySlug);
router.post('/api/blog/:slug/comment', submitComment);

export default router;
