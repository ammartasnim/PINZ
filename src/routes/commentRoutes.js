const express = require('express');
const router = express.Router({ mergeParams: true }); // mergeParams lets us read :pinId from parent routers!

const commentController = require('../controllers/commentController');
const { authenticate } = require('../middleware/auth');

// ── NESTED PIN ROUTES (/api/pins/:pinId/comments) ───────────────────────────
router.post('/', authenticate, commentController.addComment);
router.get('/', commentController.getCommentsByPin);

// ── USER OWN COMMENTS HISTORY ───────────────────────────────────────────────
// Securely grabs history for the currently logged-in authenticated user
router.get('/history', authenticate, commentController.getMyComments);

// ── INDIVIDUAL ROUTING (/api/comments/:id) ───────────────────────────────────
router.get('/:id', commentController.getCommentById);
router.patch('/:id', authenticate, commentController.editComment);
router.delete('/:id', authenticate, commentController.deleteComment);

module.exports = router;