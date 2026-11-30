// src/services/paymentService.js
const pool = require('../config/db');
const { clampInt } = require('../utils/validation');
const { createSignedUrls } = require('../utils/uploadToSupabase');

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

// 4b. Admin approves a D17 transfer: mark the payment PAID AND confirm the
// order atomically. Either both persist or neither does — no half-state if the
// second UPDATE fails. Throws with code 'NOT_PENDING' if no payable row.
const approveManualPaymentAndConfirm = async (orderId) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const paymentRes = await client.query(
      `UPDATE payments
       SET payment_status = 'PAID',
           reference = COALESCE('MANUAL_D17_VERIFIED', reference),
           payment_date = CASE WHEN payment_status != 'PAID' THEN CURRENT_TIMESTAMP ELSE payment_date END
       WHERE order_id = $1 AND payment_status != 'PAID'
       RETURNING *;`,
      [orderId]
    );
    const payment = paymentRes.rows[0];
    if (!payment) {
      const error = new Error('No pending payment found for this order.');
      error.code = 'NOT_PENDING';
      throw error;
    }

    const orderRes = await client.query(
      `UPDATE orders SET order_status = 'CONFIRMED' WHERE id = $1 RETURNING *;`,
      [orderId]
    );
    const updatedOrder = orderRes.rows[0];

    await client.query('COMMIT');
    return { payment, updatedOrder };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Admin: Fetch all payments with order info
const fetchAllPayments = async ({ page = 1, limit = 20, payment_status } = {}) => {
  page = clampInt(page, 1);
  limit = clampInt(limit, 20);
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
  const rows = result.rows;
  // Attach short-lived signed URLs for private-bucket proof keys (legacy
  // "/uploads/..." values are left as-is and simply get no proofUrl).
  const urlMap = await createSignedUrls(rows.map((r) => r.proof));
  for (const row of rows) {
    row.proofUrl = row.proof ? (urlMap.get(row.proof) ?? null) : null;
  }
  return { rows, total };
};

module.exports = {
  createPayment,
  fetchPaymentByOrderId,
  saveProofImage,
  updatePaymentStatus,
  approveManualPaymentAndConfirm,
  fetchAllPayments,
};