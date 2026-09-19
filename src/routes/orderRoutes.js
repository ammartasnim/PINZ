const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const orderController = require('../controllers/orderController');
const { authenticate, optionalAuth, restrictTo } = require('../middleware/auth');
const { submitLimiter } = require('../middleware/rateLimit');

// ── MULTER SETUP FOR CUSTOM PIN IMAGES ──────────────────────────────────────
// Custom pins (admin-created orders) isolate their images in uploads/custom/,
// served at /uploads/custom/* by the static mount in server.js.
const customPinStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', '..', 'uploads', 'custom');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => cb(null, `custom-${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`)
});
const uploadCustomPinImages = multer({ storage: customPinStorage });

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