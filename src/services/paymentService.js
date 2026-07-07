// src/services/paymentService.js
const pool = require('../config/db');
const { konnectClient } = require('../config/konnect');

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

// Store Konnect's paymentRef on the payment row so we can match the webhook
// callback back to the right order later. Reusing the existing `reference`
// column for this — set at init time, then possibly overwritten with a human
// reference at confirmation time (e.g. 'MANUAL_D17_VERIFIED').
const saveKonnectPaymentRef = async (orderId, paymentRef) => {
  const query = `
    UPDATE payments 
    SET reference = $1 
    WHERE order_id = $2 
    RETURNING *;
  `;
  const result = await pool.query(query, [paymentRef, orderId]);
  return result.rows[0];
};

// Find a payment row by the Konnect paymentRef stored in `reference` —
// needed because the webhook only gives us payment_ref, not our orderId.
const fetchPaymentByReference = async (paymentRef) => {
  const query = `SELECT * FROM payments WHERE reference = $1;`;
  const result = await pool.query(query, [paymentRef]);
  return result.rows[0];
};

// ── KONNECT API METHODS ───────────────────────────────────────────────────────

// Initiates a payment with Konnect and returns { payUrl, paymentRef }.
// amount must be in millimes (smallest currency unit) — e.g. 10.500 TND = 10500.
const initKonnectPayment = async ({ amount, orderId, firstName, lastName, email, phoneNumber }) => {
  const payload = {
    receiverWalletId: process.env.KONNECT_WALLET_ID,
    token: 'TND',
    amount, // in millimes
    type: 'immediate',
    description: `Payment for Order #${orderId}`,
    acceptedPaymentMethods: ['bank_card', 'wallet', 'e-DINAR'],
    lifespan: 10, // minutes before the payment link expires
    checkoutForm: true,
    firstName,
    lastName,
    email,
    phoneNumber,
    orderId: String(orderId),
    // silentWebhook: true means Konnect calls your webhook server-to-server
    // without redirecting the customer's browser there — recommended for APIs.
    silentWebhook: true,
    webhook: `${process.env.BACKEND_URL}/api/payments/konnect-webhook`,
    successUrl: `${process.env.FRONTEND_URL}/orders/${orderId}?payment=success`,
    failUrl: `${process.env.FRONTEND_URL}/orders/${orderId}?payment=failed`,
  };

  const response = await konnectClient.post('/payments/init-payment', payload);
  return response.data; // { payUrl, paymentRef }
};

// This is the trust boundary: we NEVER believe the webhook's own data.
// We take only the payment_ref from it, then ask Konnect directly what the
// real status is. This makes the endpoint un-spoofable without needing a
// signature check — an attacker can fake a webhook call, but they can't
// fake what Konnect itself says when we query it back.
const fetchKonnectPaymentDetails = async (paymentRef) => {
  const response = await konnectClient.get(`/payments/${paymentRef}`);
  return response.data.payment; // { id, status, amount, transactions: [...], orderId, ... }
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
  saveKonnectPaymentRef,
  fetchPaymentByReference,
  initKonnectPayment,
  fetchKonnectPaymentDetails,
  fetchAllPayments,
};