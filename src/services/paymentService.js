// src/services/paymentService.js
const pool = require('../config/db');

// ── DB METHODS (your originals, unchanged except the dead-code cleanup) ──────

// 1. Initialize a baseline payment record
const createPayment = async (orderId, amount, method) => {
  const query = `
    INSERT INTO payments (order_id, amount, payment_method, payment_status)
    VALUES ($1, $2, $3, 'PENDING')
    RETURNING *;
  `;
  const result = await pool.query(query, [orderId, amount, method]);
  return result.rows[0];
};

// 2. Fetch a payment record by its order assignment
const fetchPaymentByOrderId = async (orderId) => {
  const query = `SELECT * FROM payments WHERE order_id = $1;`;
  const result = await pool.query(query, [orderId]);
  return result.rows[0];
};

// 3. Attach file proof upload (for D17_MANUAL confirmations)
const saveProofImage = async (orderId, imageUrl) => {
  const query = `
    UPDATE payments 
    SET proof = $1 
    WHERE order_id = $2 
    RETURNING *;
  `;
  const result = await pool.query(query, [imageUrl, orderId]);
  return result.rows[0];
};

// 4. Update core state parameters (e.g. tracking hooks from gateway webhooks)
// NOTE: removed the dead `paymentDate` variable that was computed but never used —
// the inline CASE WHEN in the query already handles it correctly.
const updatePaymentStatus = async (orderId, status, reference = null) => {
  const query = `
    UPDATE payments 
    SET payment_status = $1, 
        reference = COALESCE($2, reference),
        payment_date = CASE WHEN $3 THEN CURRENT_TIMESTAMP ELSE payment_date END
    WHERE order_id = $4 
    RETURNING *;
  `;
  const result = await pool.query(query, [status, reference, status === 'PAID', orderId]);
  return result.rows[0];
};

// Admin: Fetch all payments with order info
const fetchAllPayments = async ({ page = 1, limit = 20, payment_status } = {}) => {
  const offset = (page - 1) * limit;
  const conditions = [];
  const values = [];
  let paramCount = 0;
  if (payment_status) {
    paramCount++;
    conditions.push(`p.payment_status = $${paramCount}`);
    values.push(payment_status);
  }
  const whereClause = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
  
  const countQuery = `SELECT COUNT(*) FROM payments p${whereClause};`;
  const countResult = await pool.query(countQuery, values);
  const total = parseInt(countResult.rows[0].count, 10);
  
  const dataQuery = `
    SELECT p.*, o.customer_name, o.customer_number, o.total, o.order_status, o.order_source, o.created_at AS order_created_at
    FROM payments p
    JOIN orders o ON p.order_id = o.id
    ${whereClause}
    ORDER BY p.id DESC
    LIMIT $${paramCount + 1} OFFSET $${paramCount + 2};
  `;
  const result = await pool.query(dataQuery, [...values, limit, offset]);
  return { rows: result.rows, total };
};

module.exports = {
  createPayment,
  fetchPaymentByOrderId,
  saveProofImage,
  updatePaymentStatus,
  fetchAllPayments,
};