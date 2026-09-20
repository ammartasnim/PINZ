// src/controllers/paymentController.js
const paymentService = require('../services/paymentService');
const orderService = require('../services/orderService');
const notificationService = require('../services/notificationService');
const { uploadToSupabase, createSignedProofUrl } = require('../utils/uploadToSupabase');

// ── MISSING METHODS YOU FLAGGED ───────────────────────────────────────────────

// Ownership shield: only the order's owner (or an admin) may touch its payment.
const assertOrderAccess = async (req, res, orderId) => {
  const order = await orderService.fetchOrderDetails(orderId);
  if (!order) {
    res.status(404).json({ status: 'fail', message: 'Order not found.' });
    return null;
  }
  if (order.user_id !== req.user.id && req.user.role !== 'ADMIN') {
    res.status(403).json({ status: 'fail', message: 'You are not authorized to access this order.' });
    return null;
  }
  return order;
};

// Payment method must match the delivery method, identical to the checkout
// rules: Rapid Poste is pre-paid (D17 only); the others accept cash or D17.
const isPaymentMethodAllowed = (deliveryMethod, method) => {
  if (deliveryMethod === 'RAPID_POSTE') return method === 'D17_MANUAL';
  if (deliveryMethod === 'DELIVERY_SERVICE' || deliveryMethod === 'HAND_TO_HAND') {
    return method === 'CASH' || method === 'D17_MANUAL';
  }
  return false;
};

// POST /api/payments  (called right after an order is created, before checkout)
const initiatePayment = async (req, res) => {
  try {
    const { orderId, method } = req.body;

    if (!orderId || !method) {
      return res.status(400).json({
        status: 'fail',
        message: 'orderId and method are required.'
      });
    }

    const order = await assertOrderAccess(req, res, orderId);
    if (!order) return;

    // The amount is always derived from the server-computed order total; a
    // client-supplied amount is ignored so it can never understate what is owed.
    const amount = order.total;

    if (!isPaymentMethodAllowed(order.delivery_method, method)) {
      return res.status(400).json({
        status: 'fail',
        message: 'The selected payment method is not valid for this order\'s delivery method.'
      });
    }

    // Guard against creating a duplicate payment row for the same order
    const existing = await paymentService.fetchPaymentByOrderId(orderId);
    if (existing) {
      return res.status(409).json({
        status: 'fail',
        message: 'A payment record already exists for this order.'
      });
    }

    const newPayment = await paymentService.createPayment(orderId, amount, method);

    return res.status(201).json({ status: 'success', data: newPayment });
  } catch (error) {
    console.error('Error in initiatePayment:', error.response?.data ?? error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// GET /api/payments/order/:orderId
const getPaymentByOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await assertOrderAccess(req, res, orderId);
    if (!order) return;

    const payment = await paymentService.fetchPaymentByOrderId(orderId);

    if (!payment) {
      return res.status(404).json({ status: 'fail', message: 'No payment record found for this order.' });
    }

    return res.status(200).json({
      status: 'success',
      data: { ...payment, proofUrl: await createSignedProofUrl(payment.proof) },
    });
  } catch (error) {
    console.error('Error in getPaymentByOrder:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// ── EXISTING METHODS ──────────────────────────────────────────────────────────

// POST /api/payments/upload-proof/:orderId
const attachProof = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await assertOrderAccess(req, res, orderId);
    if (!order) return;

    if (!req.file) {
      return res.status(400).json({ status: 'fail', message: 'Please attach a payment receipt image file.' });
    }

    // Upload to the private bucket (no public URL) and store the storage key.
    const key = await uploadToSupabase(req.file, 'payment-verifications', 'proofs');
    const updatedPayment = await paymentService.saveProofImage(orderId, key);

    if (!updatedPayment) {
      return res.status(404).json({ status: 'fail', message: 'Payment record assignment not found.' });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Receipt uploaded successfully! Awaiting admin verification.',
      data: { ...updatedPayment, proofUrl: await createSignedProofUrl(key) },
    });
  } catch (error) {
    console.error('Error in attachProof:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// POST /api/payments/admin/approve/:orderId  (admin-only — guard with requireAdmin in routes)
const approveManualPayment = async (req, res) => {
  try {
    const { orderId } = req.params;

    const payment = await paymentService.fetchPaymentByOrderId(orderId);
    if (!payment) {
      return res.status(404).json({ status: 'fail', message: 'No payment record found for this order.' });
    }
    if (payment.payment_status === 'PAID') {
      return res.status(409).json({ status: 'fail', message: 'This payment has already been approved.' });
    }

    // Payment → PAID and order → CONFIRMED are applied in one transaction.
    const { updatedOrder } = await paymentService.approveManualPaymentAndConfirm(orderId);

    if (updatedOrder.user_id) {
      await notificationService.createNotification(
        updatedOrder.user_id,
        'PAYMENT_CONFIRMED',
        `💳 Your D17 receipt for Order #${orderId} has been verified by admin! Your order is now confirmed.`,
        orderId,
        `/orders/${orderId}`
      );

      // Email the customer that their order is confirmed (respects email prefs)
      await notificationService.maybeEmailOrderUpdate(updatedOrder, 'CONFIRMED');
    }

    return res.status(200).json({ status: 'success', message: 'Payment approved manually.' });
  } catch (error) {
    console.error('Error in approveManualPayment:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// GET /api/payments (Admin Only)
const getAllPayments = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const { payment_status } = req.query;
    const { rows, total } = await paymentService.fetchAllPayments({ page, limit, payment_status });
    return res.status(200).json({
      status: 'success', results: rows.length, total, page, limit,
      totalPages: Math.ceil(total / limit), data: rows
    });
  } catch (error) {
    console.error('Error in getAllPayments:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

module.exports = {
  initiatePayment,
  getPaymentByOrder,
  attachProof,
  approveManualPayment,
  getAllPayments
};