const pool = require('../config/db');

// Toggle like state
const togglePinLike = async (userId, pinId) => {
  const checkQuery = `SELECT 1 FROM pin_likes WHERE user_id = $1 AND pin_id = $2;`;
  const checkResult = await pool.query(checkQuery, [userId, pinId]);
  let isLiked = false;

  if (checkResult.rows.length > 0) {
    await pool.query(`DELETE FROM pin_likes WHERE user_id = $1 AND pin_id = $2;`, [userId, pinId]);
  } else {
    await pool.query(`INSERT INTO pin_likes (user_id, pin_id) VALUES ($1, $2);`, [userId, pinId]);
    isLiked = true;
  }

  const countResult = await pool.query(`SELECT COUNT(*) FROM pin_likes WHERE pin_id = $1;`, [pinId]);
  return { isLiked, totalLikes: parseInt(countResult.rows[0].count, 10) };
};

// 💡 NEW: Get all pins liked by a specific user
const getLikedPinsByUser = async (userId) => {
  const query = `
    SELECT p.*, pl.created_at AS liked_at
    FROM pins p
    JOIN pin_likes pl ON p.id = pl.pin_id
    WHERE pl.user_id = $1
    ORDER BY pl.created_at DESC;
  `;
  const result = await pool.query(query, [userId]);
  return result.rows;
};

// 💡 NEW: Admin feature - Get total like analytics across all pins
const getAllPinsLikeAnalytics = async () => {
  const query = `
    SELECT 
      p.id AS pin_id, 
      p.label, 
      p.thumbnail, 
      p.price,
      COUNT(pl.pin_id)::INT AS total_likes
    FROM pins p
    LEFT JOIN pin_likes pl ON p.id = pl.pin_id
    GROUP BY p.id
    ORDER BY total_likes DESC, p.label ASC;
  `;
  const result = await pool.query(query);
  return result.rows;
};

module.exports = {
  togglePinLike,
  getLikedPinsByUser,
  getAllPinsLikeAnalytics
};