const paymentService = require('../services/paymentService');
const orderService = require('../services/orderService');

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
      // Sync order table record status context automatically
      await orderService.updateStatus(orderId, 'CONFIRMED');
    }

    return res.status(200).json({ status: 'success', data: updatedPayment });
  } catch (error) {
    console.error('Error in verifyGatewayStatus:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

module.exports = {
  attachProof,
  verifyGatewayStatus
};