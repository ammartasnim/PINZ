const express = require('express');

const commentController = require('../controllers/commentController');
const { authenticate, restrictTo } = require('../middleware/auth');

// ── NESTED PIN ROUTER (/api/pins/:pinId/comments) ───────────────────────────
// mergeParams lets this router read :pinId from the parent mount.
const nestedCommentRoutes = express.Router({ mergeParams: true });

nestedCommentRoutes.post('/', authenticate, commentController.addComment);
nestedCommentRoutes.get('/', commentController.getCommentsByPin);

// ── FLAT ROUTER (/api/comments) ─────────────────────────────────────────────
const commentRoutes = express.Router();

// ── USER OWN COMMENTS HISTORY ───────────────────────────────────────────────
// Securely grabs history for the currently logged-in authenticated user
commentRoutes.get('/history', authenticate, commentController.getMyComments);

// ── ADMIN: ALL COMMENTS ACROSS THE SITE (paginated) ─────────────────────────
commentRoutes.get('/admin/all', authenticate, restrictTo('ADMIN'), commentController.getAllComments);

// ── INDIVIDUAL ROUTING (/api/comments/:id) ───────────────────────────────────
commentRoutes.get('/:id', commentController.getCommentById);
commentRoutes.patch('/:id', authenticate, commentController.editComment);
commentRoutes.delete('/:id', authenticate, commentController.deleteComment);

module.exports = { commentRoutes, nestedCommentRoutes };