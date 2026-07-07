const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const paymentController = require('../controllers/paymentController');
const { authenticate, restrictTo } = require('../middleware/auth');

const uploadDir = 'uploads/proofs/';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true }); // Automatically creates 'uploads' and 'proofs' if missing
}

// Setup file storage configuration for D17 Screenshots
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `proof-${Date.now()}${path.extname(file.originalname)}`)
});
const upload = multer({ storage });

// Routes
// Konnect's servers call this directly — never gate this behind authenticate,
// Konnect doesn't have your JWT. Security here comes from the fetch-back-to-Konnect
// pattern inside the controller, not from a header check.
router.get('/konnect-webhook', paymentController.konnectWebhook);
// ── AUTHENTICATED (CLIENT) ────────────────────────────────────────────────────
router.post('/', authenticate, paymentController.initiatePayment);
router.get('/order/:orderId', authenticate, paymentController.getPaymentByOrder);
router.post('/upload-proof/:orderId', authenticate, upload.single('proof'), paymentController.attachProof);

// ── ADMIN ONLY ─────────────────────────────────────────────────────────────────
router.get('/', authenticate, restrictTo('ADMIN'), paymentController.getAllPayments);
router.post('/admin/approve/:orderId', authenticate, restrictTo('ADMIN'), paymentController.approveManualPayment);

module.exports = router;