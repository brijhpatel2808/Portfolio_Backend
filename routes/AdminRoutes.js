import express from 'express';
import { adminAuth } from '../middleware/IsAdmin.js';

import {
  getAllPosts,
  createPost,
  updatePost,
  deletePost,
  togglePublish,
  getPendingComments,
  approveComment,
  deleteComment,
  adminLogin,
  adminLogout,
} from '../controllers/AdminController.js';

const router = express.Router();

router.post('/login', adminLogin);

// POSTS
router.get('/blog', adminAuth, getAllPosts);

router.post('/blog', adminAuth, createPost);

router.post('/logout', adminAuth, adminLogout);

router.put('/blog/:id', adminAuth, updatePost);

router.delete('/blog/:id', adminAuth, deletePost);

router.patch('/blog/:id/publish', adminAuth, togglePublish);

// COMMENTS
router.get('/comments', adminAuth, getPendingComments);

router.patch('/comments/:id/approve', adminAuth, approveComment);

router.delete('/comments/:id', adminAuth, deleteComment);

export default router;
