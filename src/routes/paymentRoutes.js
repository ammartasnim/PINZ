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
router.post('/upload-proof/:orderId', authenticate, upload.single('proof'), paymentController.attachProof);
router.post('/verify-webhook', paymentController.verifyGatewayStatus);
router.post('/approve/:orderId', authenticate, restrictTo('ADMIN'), paymentController.approveManualPayment);

module.exports = router;