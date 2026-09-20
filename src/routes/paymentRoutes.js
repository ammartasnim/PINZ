const express = require('express');
const router = express.Router();

const paymentController = require('../controllers/paymentController');
const { authenticate, restrictTo } = require('../middleware/auth');

// Shared memory uploader (JPEG/PNG/WEBP, 5 MB cap) — proof images are uploaded
// to the private Supabase bucket by the controller.
const { memoryUpload } = require('../utils/upload');
const upload = memoryUpload({ files: 1 });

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