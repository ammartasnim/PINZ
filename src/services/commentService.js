const pool = require('../config/db'); // Adjust path to your db pool config
const { toPositiveId, clampInt } = require('../utils/validation');

// Check if a user has successfully purchased a pin
const checkIsVerifiedPurchase = async (userId, pinId) => {
  const query = `
    SELECT 1 FROM order_items oi
    JOIN orders o ON oi.order_id = o.id
    WHERE o.user_id = $1 AND oi.pin_id = $2 AND o.order_status = 'DELIVERED'
    LIMIT 1;
  `;
  const result = await pool.query(query, [userId, pinId]);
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

// 2. Fetch paginated comments for a specific pin (includes user details for rendering)
const fetchCommentsByPin = async (pinId, { page = 1, limit = 10 } = {}) => {
  page = clampInt(page, 1);
  limit = clampInt(limit, 10);
  const offset = (page - 1) * limit;

  const countQuery = `SELECT COUNT(*) FROM comments WHERE pin_id = $1;`;
  const countResult = await pool.query(countQuery, [pinId]);
  const total = parseInt(countResult.rows[0].count, 10);

  const query = `
    SELECT c.id, c.content, c.is_verified_purchase, c.created_at,
           u.id AS user_id, u.username
    FROM comments c
    JOIN users u ON c.user_id = u.id
    WHERE c.pin_id = $1
    ORDER BY c.created_at DESC
    LIMIT $2 OFFSET $3;
  `;
  const result = await pool.query(query, [pinId, limit, offset]);
  return { rows: result.rows, total };
};

// 3. Find a single comment (used for checking permissions before editing/deleting)
const fetchCommentById = async (id) => {
  // Non-numeric ids are treated as "not found" → 404, not a 500.
  const parsedId = toPositiveId(id);
  if (!parsedId) return null;
  const query = `SELECT * FROM comments WHERE id = $1;`;
  const result = await pool.query(query, [parsedId]);
  return result.rows[0];
};

// Fetch all comments across the site (admin) — includes author and pin info
// Optional pin_id narrows the result to a single pin's comments
const fetchAllComments = async ({ page = 1, limit = 20, pin_id } = {}) => {
  page = clampInt(page, 1);
  limit = clampInt(limit, 20);
  const offset = (page - 1) * limit;
  const values = [];
  const whereClause = pin_id ? 'WHERE c.pin_id = $1' : '';
  if (pin_id) values.push(pin_id);

  const countQuery = `SELECT COUNT(*) FROM comments c ${whereClause};`;
  const countResult = await pool.query(countQuery, values);
  const total = parseInt(countResult.rows[0].count, 10);

  const query = `
    SELECT c.id, c.content, c.is_verified_purchase, c.created_at,
           u.id AS user_id, u.username,
           p.id AS pin_id, p.label AS pin_label, p.thumbnail AS pin_thumbnail
    FROM comments c
    JOIN users u ON c.user_id = u.id
    JOIN pins p ON c.pin_id = p.id
    ${whereClause}
    ORDER BY c.created_at DESC
    LIMIT $${values.length + 1} OFFSET $${values.length + 2};
  `;
  values.push(limit, offset);
  const result = await pool.query(query, values);
  return { rows: result.rows, total };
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
  fetchAllComments,
  updateComment,
  removeComment
};