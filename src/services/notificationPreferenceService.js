const pool = require('../config/db');

// // 1. Fetch preferences (Omit other columns entirely so DB defaults take over on initial create)
// const fetchUserPreferences = async (userId) => {
//   const query = `
//     INSERT INTO notification_preferences (user_id)
//     VALUES ($1)
//     ON CONFLICT (user_id) DO UPDATE 
//     SET user_id = EXCLUDED.user_id 
//     RETURNING *;
//   `;
//   const result = await pool.query(query, [userId]);
//   return result.rows[0];
// };
const fetchUserPreferences = async (userId) => {
  const query = `SELECT * FROM notification_preferences WHERE user_id = $1;`;
  const result = await pool.query(query, [userId]);
  return result.rows[0]; // will exist because registerUser seeds it
};

// 2. Update preference flags safely (Perfect for PATCH requests)
const updateUserPreferences = async (userId, preferenceData) => {
  // 💡 Step A: Guarantee the preference row exists in the table first
  await fetchUserPreferences(userId);

  const { 
    email_on_order_update, site_on_order_update, 
    email_on_new_pin, site_on_new_pin, 
    email_on_offers, site_on_offers 
  } = preferenceData;

  // 💡 Step B: Run a clean UPDATE. COALESCE falls back to the current DB value if the argument is NULL!
  const query = `
    UPDATE notification_preferences 
    SET 
      email_on_order_update = COALESCE($2, email_on_order_update),
      site_on_order_update  = COALESCE($3, site_on_order_update),
      email_on_new_pin      = COALESCE($4, email_on_new_pin),
      site_on_new_pin       = COALESCE($5, site_on_new_pin),
      email_on_offers       = COALESCE($6, email_on_offers),
      site_on_offers        = COALESCE($7, site_on_offers)
    WHERE user_id = $1
    RETURNING *;
  `;
  
  // Explicitly mapping JavaScript 'undefined' properties to SQL nulls for COALESCE
  const values = [
    userId,
    email_on_order_update !== undefined ? email_on_order_update : null,
    site_on_order_update !== undefined ? site_on_order_update : null,
    email_on_new_pin !== undefined ? email_on_new_pin : null,
    site_on_new_pin !== undefined ? site_on_new_pin : null,
    email_on_offers !== undefined ? email_on_offers : null,
    site_on_offers !== undefined ? site_on_offers : null
  ];

  const result = await pool.query(query, values);
  return result.rows[0];
};

module.exports = {
  fetchUserPreferences,
  updateUserPreferences
};