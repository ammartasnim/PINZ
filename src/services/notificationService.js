const pool = require('../config/db');
const { sendLiveNotification } = require('../config/socket');

// Maps directly to create(type, msg, targetId?, targetUrl?)
const createNotification = async (userId, type, message, targetId = null, targetUrl = null) => {
  const query = `
    INSERT INTO notifications (user_id, type, message, target_id, target_url)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *;
  `;
  const result = await pool.query(query, [userId, type, message, targetId, targetUrl]);
  const newNotif = result.rows[0];

  // ⚡ Push live over WebSockets automatically if online!
  sendLiveNotification(userId, newNotif);

  return newNotif;
};

const getUserNotifications = async (userId) => {
  const query = `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC;`;
  const result = await pool.query(query, [userId]);
  return result.rows;
};

// Maps to markAsRead(id)
const markAsRead = async (id, userId) => {
  const query = `UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2 RETURNING *;`;
  const result = await pool.query(query, [id, userId]);
  return result.rows[0];
};

// Maps to markAllAsRead()
const markAllAsRead = async (userId) => {
  const query = `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 RETURNING *;`;
  await pool.query(query, [userId]);
  return { message: "All notifications marked as read." };
};

module.exports = {
  createNotification,
  getUserNotifications,
  markAsRead,
  markAllAsRead
};