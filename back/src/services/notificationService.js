const pool = require('../config/db');
const { sendLiveNotification } = require('../config/socket');
const preferenceService = require('./notificationPreferenceService');
const { sendOrderStatusMail } = require('./emailService');
const { toPositiveId, clampInt } = require('../utils/validation');

// Maps directly to create(type, msg, targetId?, targetUrl?)
const createNotification = async (userId, type, message, targetId = null, targetUrl = null) => {
  
  // 1. Fetch user's preference switches from your custom table
  const prefs = (await preferenceService.fetchUserPreferences(userId)) ?? {
    site_on_new_pin: true,
    site_on_offers: true,
    site_on_order_update: true,
  };

  // 2. Map notification types to your specific "site" columns
  let isSiteAllowed = true;

  if (type === 'NEW_PIN' && !prefs.site_on_new_pin) {
    isSiteAllowed = false;
  }
  
  if (type === 'NEW_OFFER' || type === 'NEW_PACK') {
    if (!prefs.site_on_offers) isSiteAllowed = false;
  }

  if (type === 'ORDER_CONFIRMED' || type === 'ORDER_DELIVERED' || type === 'PAYMENT_CONFIRMED') {
    if (!prefs.site_on_order_update) isSiteAllowed = false;
  }

  // 3. Guardrail: Exit early if the user turned off site alerts for this category
  if (!isSiteAllowed) {
    console.log(`🔕 In-App Notification skipped: User ${userId} has disabled site alerts for ${type}.`);
    return null;
  }

  // 4. Save to database and emit to socket if allowed
  const query = `
    INSERT INTO notifications (user_id, type, message, target_id, target_url)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *;
  `;
  const result = await pool.query(query, [userId, type, message, targetId, targetUrl]);
  const newNotif = result.rows[0];

  sendLiveNotification(userId, newNotif);
  return newNotif;
};

// Sends a customer-facing email when their order status changes, but only if
// they haven't turned off "email on order update" notifications. Fire-and-forget.
const maybeEmailOrderUpdate = async (order, status) => {
  if (!order?.user_id) return;

  let prefs = null;
  try {
    prefs = await preferenceService.fetchUserPreferences(order.user_id);
  } catch (error) {
    console.error('[email] Failed to load preferences for order update email:', error.message);
  }

  // Opt-in only: emails fire exclusively when the user explicitly enabled
  // them. Missing preferences, preference errors, and default-to-false rows
  // all resolve to "no email".
  const emailAllowed = prefs?.email_on_order_update === true;
  if (!emailAllowed) {
    console.log(`🔕 Email skipped: User ${order.user_id} disabled order update emails.`);
    return;
  }

  try {
    await sendOrderStatusMail(order, status);
  } catch (error) {
    console.error('[email] Failed to send order status mail:', error.message);
  }
};

// Paginated notification feed for a user. Returns the requested page/slice
// (newest first) plus the user's TOTAL and UNREAD counts so the bell badge
// stays accurate even though the in-memory list is bounded to the latest page.
const getUserNotifications = async (userId, { page = 1, limit = 20 } = {}) => {
  page = clampInt(page, 1);
  limit = clampInt(limit, 20);

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE is_read = FALSE)::int AS unread
       FROM notifications
      WHERE user_id = $1;`,
    [userId]
  );
  const { total, unread } = countResult.rows[0];

  const offset = (page - 1) * limit;
  const dataResult = await pool.query(
    `SELECT *
       FROM notifications
      WHERE user_id = $1
      ORDER BY created_at DESC, id DESC
      LIMIT $2 OFFSET $3;`,
    [userId, limit, offset]
  );

  return { rows: dataResult.rows, total, unread };
};

// Maps to markAsRead(id)
const markAsRead = async (id, userId) => {
  // Non-numeric ids read as "not found" → 404, not a 500.
  const parsedId = toPositiveId(id);
  if (!parsedId) return null;
  const query = `UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2 RETURNING *;`;
  const result = await pool.query(query, [parsedId, userId]);
  return result.rows[0];
};

// Maps to markAllAsRead()
const markAllAsRead = async (userId) => {
  const query = `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 RETURNING *;`;
  const result = await pool.query(query, [userId]);
  return { 
    rowCount: result.rowCount,
    message: `${result.rowCount} notification(s) marked as read.`
  };
};

module.exports = {
  createNotification,
  maybeEmailOrderUpdate,
  getUserNotifications,
  markAsRead,
  markAllAsRead
};