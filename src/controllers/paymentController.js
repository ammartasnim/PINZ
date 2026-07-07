// src/controllers/paymentController.js
const paymentService = require('../services/paymentService');
const orderService = require('../services/orderService');
const notificationService = require('../services/notificationService');

// ── MISSING METHODS YOU FLAGGED ───────────────────────────────────────────────

// POST /api/payments  (called right after an order is created, before checkout)
const initiatePayment = async (req, res) => {
  try {
    const { orderId, amount, method } = req.body;

    if (!orderId || !amount || !method) {
      return res.status(400).json({
        status: 'fail',
        message: 'orderId, amount, and method are required.'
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

    // If the method is KONNECT, immediately kick off the gateway session
    // and hand back the payUrl for the frontend to redirect the customer to.
    if (method === 'KONNECT') {
      const order = await orderService.fetchOrderById(orderId);

      const konnectResponse = await paymentService.initKonnectPayment({
        amount: Math.round(amount * 1000), // convert TND -> millimes
        orderId,
        firstName: order.customer_name?.split(' ')[0] ?? 'Customer',
        lastName: order.customer_name?.split(' ').slice(1).join(' ') || 'N/A',
        email: order.customer_email,
        phoneNumber: order.customer_number,
      });

      // Store Konnect's paymentRef so the webhook can find this row later
      await paymentService.saveKonnectPaymentRef(orderId, konnectResponse.paymentRef);

      return res.status(201).json({
        status: 'success',
        data: newPayment,
        payUrl: konnectResponse.payUrl
      });
    }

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
    const payment = await paymentService.fetchPaymentByOrderId(orderId);

    if (!payment) {
      return res.status(404).json({ status: 'fail', message: 'No payment record found for this order.' });
    }

    return res.status(200).json({ status: 'success', data: payment });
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

    if (!req.file) {
      return res.status(400).json({ status: 'fail', message: 'Please attach a payment receipt image file.' });
    }

    const proofUrl = `/uploads/proofs/${req.file.filename}`;
    const updatedPayment = await paymentService.saveProofImage(orderId, proofUrl);

    if (!updatedPayment) {
      return res.status(404).json({ status: 'fail', message: 'Payment record assignment not found.' });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Receipt uploaded successfully! Awaiting admin verification.',
      data: updatedPayment
    });
  } catch (error) {
    console.error('Error in attachProof:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// GET /api/payments/konnect-webhook?payment_ref=xxxx
// REWRITTEN: Konnect calls this as a GET with the ref in the query string,
// not a POST with a JSON body. We never trust paymentSuccess from the caller
// at all — there's no such field. Instead we take payment_ref and ask
// Konnect's own API what the real status is. That round-trip IS the security
// check: a forged webhook call can't fake what Konnect tells us when asked.
const konnectWebhook = async (req, res) => {
  try {
    const { payment_ref } = req.query;

    if (!payment_ref) {
      return res.status(400).json({ status: 'fail', message: 'Missing payment_ref.' });
    }

    // Find which of our orders this paymentRef belongs to
    const payment = await paymentService.fetchPaymentByReference(payment_ref);
    if (!payment) {
      console.warn(`Webhook received for unknown payment_ref: ${payment_ref}`);
      return res.status(404).json({ status: 'fail', message: 'Unknown payment reference.' });
    }

    // Idempotency guard — Konnect may retry webhooks. If we've already
    // processed this as PAID, don't re-notify or re-confirm the order.
    if (payment.payment_status === 'PAID') {
      return res.status(200).json({ status: 'success', message: 'Already processed.' });
    }

    // Ask Konnect directly for the real status — this is the trust boundary
    const details = await paymentService.fetchKonnectPaymentDetails(payment_ref);

    const targetStatus = details.status === 'completed' ? 'PAID' : 'FAILED';
    const updatedPayment = await paymentService.updatePaymentStatus(
      payment.order_id,
      targetStatus,
      payment_ref
    );

    if (targetStatus === 'PAID') {
      const updatedOrder = await orderService.updateStatus(payment.order_id, 'CONFIRMED');

      if (updatedOrder.user_id) {
        await notificationService.createNotification(
          updatedOrder.user_id,
          'PAYMENT_CONFIRMED',
          `Good news! Your payment for Order #${payment.order_id} was confirmed successfully. 🎉`,
          payment.order_id,
          `/orders/${payment.order_id}`
        );
      }
    }

    return res.status(200).json({ status: 'success', data: updatedPayment });
  } catch (error) {
    console.error('Error in konnectWebhook:', error.response?.data ?? error.message);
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

    await paymentService.updatePaymentStatus(orderId, 'PAID', 'MANUAL_D17_VERIFIED');
    const updatedOrder = await orderService.updateStatus(orderId, 'CONFIRMED');

    if (updatedOrder.user_id) {
      await notificationService.createNotification(
        updatedOrder.user_id,
        'PAYMENT_CONFIRMED',
        `💳 Your D17 receipt for Order #${orderId} has been verified by admin! Your order is now confirmed.`,
        orderId,
        `/orders/${orderId}`
      );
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
  konnectWebhook,
  approveManualPayment,
  getAllPayments
};