const pool = require('../config/db');
const { clampInt } = require('../utils/validation');

// Toggle favorite state atomically (Wishlist add/remove): INSERT … ON CONFLICT
// DO NOTHING. No row inserted → the favorite already existed → DELETE it.
// No SELECT-then-decide race; repeated toggles stay idempotent.
const togglePinFavorite = async (userId, pinId) => {
  const insertResult = await pool.query(
    `INSERT INTO favorites (user_id, pin_id) VALUES ($1, $2)
     ON CONFLICT (user_id, pin_id) DO NOTHING
     RETURNING 1;`,
    [userId, pinId]
  );

  const isFavorited = insertResult.rows.length > 0;
  if (!isFavorited) {
    await pool.query(`DELETE FROM favorites WHERE user_id = $1 AND pin_id = $2;`, [userId, pinId]);
  }

  return { isFavorited };
};

// Detailed pin records favorited by a user, newest favorite first.
// When page/limit ARE provided → paginated: returns { rows, total }.
// When omitted → returns ALL rows unchanged (backwards-compatible for the
// heart-state seeding calls on Catalog / PinDetails, which only need pin ids).
const getFavoritesByUser = async (userId, { page, limit } = {}) => {
  const withPagination = page !== undefined || limit !== undefined;

  if (!withPagination) {
    const query = `
      SELECT p.*, f.created_at AS favorited_at
      FROM pins p
      JOIN favorites f ON p.id = f.pin_id
      WHERE f.user_id = $1
      ORDER BY f.created_at DESC;
    `;
    const result = await pool.query(query, [userId]);
    return result.rows;
  }

  page = clampInt(page, 1);
  limit = clampInt(limit, 20);

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM favorites WHERE user_id = $1;`,
    [userId]
  );
  const total = countResult.rows[0].total;

  const offset = (page - 1) * limit;
  const query = `
    SELECT p.*, f.created_at AS favorited_at
    FROM pins p
    JOIN favorites f ON p.id = f.pin_id
    WHERE f.user_id = $1
    ORDER BY f.created_at DESC
    LIMIT $2 OFFSET $3;
  `;
  const result = await pool.query(query, [userId, limit, offset]);
  return { rows: result.rows, total };
};

module.exports = {
  togglePinFavorite,
  getFavoritesByUser
};