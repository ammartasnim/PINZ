const pool = require('../config/db');

// Toggle favorite state (Wishlist add/remove)
const togglePinFavorite = async (userId, pinId) => {
  const checkQuery = `SELECT 1 FROM favorites WHERE user_id = $1 AND pin_id = $2;`;
  const checkResult = await pool.query(checkQuery, [userId, pinId]);
  let isFavorited = false;

  if (checkResult.rows.length > 0) {
    // Row exists -> Remove from favorites
    await pool.query(`DELETE FROM favorites WHERE user_id = $1 AND pin_id = $2;`, [userId, pinId]);
  } else {
    // Row missing -> Add to favorites
    await pool.query(`INSERT INTO favorites (user_id, pin_id) VALUES ($1, $2);`, [userId, pinId]);
    isFavorited = true;
  }

  return { isFavorited };
};

// Get all detailed pin records favorited by a user
const getFavoritesByUser = async (userId) => {
  const query = `
    SELECT p.*, f.created_at AS favorited_at
    FROM pins p
    JOIN favorites f ON p.id = f.pin_id
    WHERE f.user_id = $1
    ORDER BY f.created_at DESC;
  `;
  const result = await pool.query(query, [userId]);
  return result.rows;
};

module.exports = {
  togglePinFavorite,
  getFavoritesByUser
};