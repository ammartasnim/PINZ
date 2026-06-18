const pool = require('../config/db');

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

// 3. Attach file proof upload (For D17_MANUAL confirmations)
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
const updatePaymentStatus = async (orderId, status, reference = null) => {
  const paymentDate = status === 'PAID' ? 'CURRENT_TIMESTAMP' : 'NULL';
  
  const query = `
    UPDATE payments 
    SET payment_status = $1, 
        reference = COALESCE($2, reference),
        payment_date = CASE WHEN $1 = 'PAID' THEN CURRENT_TIMESTAMP ELSE payment_date END
    WHERE order_id = $3 
    RETURNING *;
  `;
  const result = await pool.query(query, [status, reference, orderId]);
  return result.rows[0];
};

module.exports = {
  createPayment,
  fetchPaymentByOrderId,
  saveProofImage,
  updatePaymentStatus
};