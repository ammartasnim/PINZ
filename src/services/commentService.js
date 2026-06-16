const pool = require('../config/db'); // Adjust path to your db pool config

// Check if a user has successfully purchased a pin
const checkIsVerifiedPurchase = async (userId, pinId) => {
  const query = `
    SELECT 1 FROM order_items oi
    JOIN orders o ON oi.order_id = o.id
    WHERE o.user_id = $1 AND oi.pin_id = $2 AND o.order_status = 'DELIVERED'
    LIMIT 1;
  `;
  const result = pool.query ? await pool.query(query, [userId, pinId]) : { rows: [] };
  return result.rows.length > 0;
};

// 1. Create a comment
const createComment = async (pinId, userId, content) => {
  const isVerified = await checkIsVerifiedPurchase(userId, pinId);
  
  const query = `
    INSERT INTO comments (pin_id, user_id, content, is_verified_purchase)
    VALUES ($1, $2, $3, $4)
    RETURNING id, pin_id, user_id, content, is_verified_purchase, created_at;
  `;
  const result = await pool.query(query, [pinId, userId, content, isVerified]);
  return result.rows[0];
};

// 2. Fetch all comments for a specific pin (includes user details for rendering)
const fetchCommentsByPin = async (pinId) => {
  const query = `
    SELECT c.id, c.content, c.is_verified_purchase, c.created_at,
           u.id AS user_id, u.username
    FROM comments c
    JOIN users u ON c.user_id = u.id
    WHERE c.pin_id = $1
    ORDER BY c.created_at DESC;
  `;
  const result = await pool.query(query, [pinId]);
  return result.rows;
};

// 3. Find a single comment (used for checking permissions before editing/deleting)
const fetchCommentById = async (id) => {
  const query = `SELECT * FROM comments WHERE id = $1;`;
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

// Fetch all comments written by a specific user
const fetchCommentsByUserId = async (userId) => {
  const query = `
    SELECT c.id, c.content, c.is_verified_purchase, c.created_at, c.pin_id,
           p.label AS pin_label, p.thumbnail AS pin_thumbnail
    FROM comments c
    JOIN pins p ON c.pin_id = p.id
    WHERE c.user_id = $1
    ORDER BY c.created_at DESC;
  `;
  const result = await pool.query(query, [userId]);
  return result.rows;
};

// 4. Update comment text
const updateComment = async (id, content) => {
  const query = `
    UPDATE comments 
    SET content = $1 
    WHERE id = $2
    RETURNING id, content, created_at;
  `;
  const result = await pool.query(query, [content, id]);
  return result.rows[0];
};

// 5. Delete a comment
const removeComment = async (id) => {
  const query = `DELETE FROM comments WHERE id = $1 RETURNING id;`;
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

module.exports = {
  createComment,
  fetchCommentsByPin,
  fetchCommentById,
  fetchCommentsByUserId,
  updateComment,
  removeComment
};