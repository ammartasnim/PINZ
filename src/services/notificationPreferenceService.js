const pool = require('../config/db');

const fetchUserPreferences = async (userId) => {
  const query = `SELECT * FROM notification_preferences WHERE user_id = $1;`;
  const result = await pool.query(query, [userId]);
  return result.rows[0]; // will exist because registerUser seeds it
};

// 2. Update preference flags safely (Perfect for PATCH requests)
// Real UPSERT: inserts the row with DB defaults when it's missing (e.g. a
// guest or legacy user), otherwise updates only the fields the client sent.
// COALESCE-style partial updates are handled dynamically — unspecified
// toggles keep their current value.
const updateUserPreferences = async (userId, preferenceData) => {
  const toggleKeys = [
    'email_on_order_update', 'site_on_order_update',
    'email_on_new_pin', 'site_on_new_pin',
    'email_on_offers', 'site_on_offers',
  ];

  const provided = toggleKeys.filter((key) => preferenceData[key] !== undefined);

  // Nothing to change — return current state so the response is never a no-op.
  if (provided.length === 0) {
    return (await fetchUserPreferences(userId)) || {};
  }

  const insertCols = provided.join(', ');
  const insertPlaceholders = provided.map((_, i) => `$${i + 2}`).join(', ');
  const updateSets = provided.map((key) => `${key} = EXCLUDED.${key}`).join(', ');

  const query = `
    INSERT INTO notification_preferences (user_id, ${insertCols})
    VALUES ($1, ${insertPlaceholders})
    ON CONFLICT (user_id) DO UPDATE
    SET ${updateSets}
    RETURNING *;
  `;

  const values = [userId, ...provided.map((key) => Boolean(preferenceData[key]))];
  const result = await pool.query(query, values);
  return result.rows[0];
};

module.exports = {
  fetchUserPreferences,
  updateUserPreferences
};