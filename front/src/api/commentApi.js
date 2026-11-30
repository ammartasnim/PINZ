import API from './axios';

// Protected: Add a comment to a pin
// Automatically checks if user has purchased the pin for verified purchase badge
// Error 400: Empty comment content | Error 404: Pin not found
export const addComment = async (pinId, content) => {
  const response = await API.post(`/pins/${pinId}/comments`, { content });
  return response.data; // Shape: { status: 'success', data: { id, pin_id, user_id, content, is_verified_purchase, created_at } }
};

// Public: Fetch paginated comments for a pin (newest first, with username and verified purchase info)
// Accepts { page, limit }; returns total, totalPages alongside data
// Error 404: Pin not found
export const getCommentsByPin = async (pinId, params = {}) => {
  const response = await API.get(`/pins/${pinId}/comments`, { params });
  return response.data; // Shape: { status: 'success', results, total, page, limit, totalPages, data: [ { id, content, is_verified_purchase, created_at, user_id, username }, ... ] }
};

// Public: Fetch a single comment by ID
// Returns full comment object with metadata
// Error 404: Comment not found
export const getCommentById = async (commentId) => {
  const response = await API.get(`/comments/${commentId}`);
  return response.data; // Shape: { status: 'success', data: { id, pin_id, user_id, content, is_verified_purchase, created_at } }
};

// Protected: Get current user's comment history
// Returns all comments authored by logged-in user with associated pin details
// Useful for user profile/dashboard to show all comments they've written
export const getMyComments = async () => {
  const response = await API.get(`/comments/history`);
  return response.data; // Shape: { status: 'success', results: N, data: [ { id, content, is_verified_purchase, created_at, pin_id, pin_label, pin_thumbnail }, ... ] }
};

// Admin Protected: Fetch all comments across the site (paginated)
// Error 403: Not an admin
export const getAllComments = async (params = {}) => {
  const response = await API.get(`/comments/admin/all`, { params });
  return response.data; // Shape: { status: 'success', results, total, page, limit, totalPages, data: [ { id, content, is_verified_purchase, created_at, user_id, username, pin_id, pin_label, pin_thumbnail }, ... ] }
};

// Protected: Edit a comment (author-only)
// Only the comment author can edit their own comments
// Error 400: Empty content | Error 403: Not the author | Error 404: Comment not found
export const editComment = async (commentId, content) => {
  const response = await API.patch(`/comments/${commentId}`, { content });
  return response.data; // Shape: { status: 'success', data: { id, content, created_at } }
};

// Protected: Delete a comment (author or admin)
// Authors can delete their own comments, admins can delete any comment
// Error 403: Not author and not admin | Error 404: Comment not found
export const deleteComment = async (commentId) => {
  const response = await API.delete(`/comments/${commentId}`);
  return response.data; // Shape: { status: 'success', message: 'Comment deleted successfully.' }
};
