const express = require('express');
const router = express.Router();

const orderController = require('../controllers/orderController');
const { authenticate, optionalAuth, restrictTo } = require('../middleware/auth');
const { submitLimiter } = require('../middleware/rateLimit');

// ── CUSTOM PIN IMAGE UPLOAD (memory) ────────────────────────────────────────
// Admin-created custom order images are captured in memory and uploaded to
// Supabase by the controller.
const { memoryUpload } = require('../utils/upload');
const uploadCustomPinImages = memoryUpload({ files: 10 });

// ── CUSTOMER ACCESSIBLE ENDPOINTS ──────────────────────────────────────────
router.post('/checkout', optionalAuth, submitLimiter, orderController.checkout);
router.get('/mine', authenticate, orderController.getMyOrders);
router.get('/:id', authenticate, orderController.getSingleOrder);

// ── ADMIN MANAGEMENT DASHBOARD ──────────────────────────────────────────────
router.use(authenticate, restrictTo('ADMIN'));

router.post('/admin/create', uploadCustomPinImages.any(), orderController.adminCreateOrder);
router.get('/', orderController.getAllOrders);
router.patch('/:id/status', orderController.changeStatus);

module.exports = router;