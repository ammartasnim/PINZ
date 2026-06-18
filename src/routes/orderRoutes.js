const express = require('express');
const router = express.Router();

const orderController = require('../controllers/orderController');
const { authenticate, restrictTo } = require('../middleware/auth');

// Loose interceptor middleware to support both registered accounts and raw guests
const optionalAuth = (req, res, next) => {
  if (req.headers.authorization) {
    return authenticate(req, res, next);
  }
  next();
};

// ── CUSTOMER ACCESSIBLE ENDPOINTS ──────────────────────────────────────────
router.post('/checkout', optionalAuth, orderController.checkout);
router.get('/my-orders', authenticate, orderController.getMyOrders);
router.get('/:id', authenticate, orderController.getSingleOrder);

// ── ADMIN MANAGEMENT DASHBOARD ──────────────────────────────────────────────
router.use(authenticate, restrictTo('ADMIN'));

router.get('/', orderController.getAllOrders);
router.patch('/:id/status', orderController.changeStatus);

module.exports = router;