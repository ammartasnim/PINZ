const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const paymentController = require('../controllers/paymentController');
const { authenticate, restrictTo } = require('../middleware/auth');

const uploadDir = path.join(__dirname, '..', 'uploads', 'proofs');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true }); // Automatically creates 'uploads' and 'proofs' if missing
}

// Setup file storage configuration for D17 Screenshots
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `proof-${Date.now()}${path.extname(file.originalname)}`)
});

// Only accept image uploads that match the pin-upload policy, capped at 5 MB.
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    const error = new Error('Only PNG, JPEG, or WEBP images are allowed.');
    error.statusCode = 400;
    cb(error);
  }
});

// Wrap multer middleware so storage/filter/limit errors (which multer raises
// as its own error type) become a clean 400 JSON response instead of an HTML
// 500 from Express's default error handler.
const singleProofUpload = (req, res, next) => {
  upload.single('proof')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ status: 'fail', message: 'Proof image must be 5 MB or smaller.' });
    }
    return res.status(err.statusCode || 400).json({ status: 'fail', message: err.message || 'Invalid proof upload.' });
  });
};

// Routes
// ── AUTHENTICATED (CLIENT) ────────────────────────────────────────────────────
router.post('/', authenticate, paymentController.initiatePayment);
router.get('/order/:orderId', authenticate, paymentController.getPaymentByOrder);
router.post('/upload-proof/:orderId', authenticate, singleProofUpload, paymentController.attachProof);

// ── ADMIN ONLY ─────────────────────────────────────────────────────────────────
router.get('/', authenticate, restrictTo('ADMIN'), paymentController.getAllPayments);
router.post('/admin/approve/:orderId', authenticate, restrictTo('ADMIN'), paymentController.approveManualPayment);

module.exports = router;