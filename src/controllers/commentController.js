const commentService = require('../services/commentService');

// POST /api/pins/:pinId/comments
const addComment = async (req, res) => {
  try {
    const { pinId } = req.params;
    const { content } = req.body;
    const userId = req.user.id; // From auth middleware

    if (!pinId) {
      return res.status(400).json({ status: 'fail', message: 'pinId is required.' });
    }

    if (!content || content.trim() === '') {
      return res.status(400).json({ status: 'fail', message: 'Comment content cannot be empty.' });
    }

    const newComment = await commentService.createComment(pinId, userId, content);
    return res.status(201).json({ status: 'success', data: newComment });
  } catch (error) {
    console.error('Error in addComment controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// GET /api/pins/:pinId/comments
const getCommentsByPin = async (req, res) => {
  try {
    const { pinId } = req.params;

    if (!pinId) {
      return res.status(400).json({ status: 'fail', message: 'pinId is required.' });
    }

    const comments = await commentService.fetchCommentsByPin(pinId);
    return res.status(200).json({ status: 'success', results: comments.length, data: comments });
  } catch (error) {
    console.error('Error in getCommentsByPin controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// GET /api/comments/:id
const getCommentById = async (req, res) => {
  try {
    const { id } = req.params;
    const comment = await commentService.fetchCommentById(id);

    if (!comment) {
      return res.status(404).json({ status: 'fail', message: 'Comment not found.' });
    }

    return res.status(200).json({ status: 'success', data: comment });
  } catch (error) {
    console.error('Error in getCommentById controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// GET /api/comments/history
const getMyComments = async (req, res) => {
  try {
    const userId = req.user.id; // Retreived securely from auth middleware

    const comments = await commentService.fetchCommentsByUserId(userId);
    return res.status(200).json({ status: 'success', results: comments.length, data: comments });
  } catch (error) {
    console.error('Error in getMyComments controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// PATCH /api/comments/:id
const editComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    if (!content || content.trim() === '') {
      return res.status(400).json({ status: 'fail', message: 'Comment content cannot be empty.' });
    }

    const comment = await commentService.fetchCommentById(id);
    if (!comment) {
      return res.status(404).json({ status: 'fail', message: 'Comment not found.' });
    }

    // Protection Shield: Only the author can update their comment
    if (comment.user_id !== userId) {
      return res.status(403).json({ status: 'fail', message: 'You are not authorized to edit this comment.' });
    }

    const updatedComment = await commentService.updateComment(id, content);
    return res.status(200).json({ status: 'success', data: updatedComment });
  } catch (error) {
    console.error('Error in editComment controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// DELETE /api/comments/:id
const deleteComment = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const comment = await commentService.fetchCommentById(id);
    if (!comment) {
      return res.status(404).json({ status: 'fail', message: 'Comment not found.' });
    }

    // Protection Shield: Author or Admin can delete
    if (comment.user_id !== userId && userRole !== 'ADMIN') {
      return res.status(403).json({ status: 'fail', message: 'You are not authorized to delete this comment.' });
    }

    await commentService.removeComment(id);
    return res.status(200).json({ status: 'success', message: 'Comment deleted successfully.' });
  } catch (error) {
    console.error('Error in deleteComment controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

module.exports = {
  addComment,
  getCommentsByPin,
  getCommentById,
  getMyComments,
  editComment,
  deleteComment
};