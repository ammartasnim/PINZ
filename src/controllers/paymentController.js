const paymentService = require('../services/paymentService');
const orderService = require('../services/orderService');
const notificationService = require('../services/notificationService');
const pool = require('../config/db'); // Required to pull client lists for global alerts

// POST /api/payments/upload-proof/:orderId
const attachProof = async (req, res) => {
  try {
    const { orderId } = req.params;
    
    // Check if image file exists from file upload middleware
    if (!req.file) {
      return res.status(400).json({ status: 'fail', message: 'Please attach a payment receipt image file.' });
    }

    const proofUrl = `/uploads/proofs/${req.file.filename}`; // Local filesystem path reference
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

// POST /api/payments/verify-webhook (Gateway integration point)
const verifyGatewayStatus = async (req, res) => {
  try {
    // 💡 Integration note: This endpoint acts as a callback target for standard webhooks (e.g., Konnect)
    const { paymentRef, orderId, paymentSuccess } = req.body; 

    const targetStatus = paymentSuccess ? 'PAID' : 'FAILED';
    const updatedPayment = await paymentService.updatePaymentStatus(orderId, targetStatus, paymentRef);

    if (targetStatus === 'PAID') {
      const updatedOrder = await orderService.updateStatus(orderId, 'CONFIRMED');
      
      // 🔔 Trigger Notification for the customer account if order belongs to a logged-in user
      if (updatedOrder.user_id) {
        await notificationService.createNotification(
          updatedOrder.user_id,
          'PAYMENT_CONFIRMED',
          `Good news! Your payment for Order #${orderId} was confirmed successfully. 🎉`,
          orderId,
          `/orders/${orderId}`
        );
      }
    }

    return res.status(200).json({ status: 'success', data: updatedPayment });
  } catch (error) {
    console.error('Error in verifyGatewayStatus:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// POST /api/payments/admin/approve/:orderId
const approveManualPayment = async (req, res) => {
  try {
    const { orderId } = req.params;

    // 1. Mark payment as PAID in DB
    await paymentService.updatePaymentStatus(orderId, 'PAID', 'MANUAL_D17_VERIFIED');
    
    // 2. Mark order as CONFIRMED
    const updatedOrder = await orderService.updateStatus(orderId, 'CONFIRMED');

    // 3. 🔔 Notify the user their receipt was verified!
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
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = {
  attachProof,
  verifyGatewayStatus,
  approveManualPayment
};