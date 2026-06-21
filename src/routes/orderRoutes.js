const express = require('express');
const router = express.Router();

const orderController = require('../controllers/orderController');
const { authenticate, optionalAuth, restrictTo } = require('../middleware/auth');

// ── CUSTOMER ACCESSIBLE ENDPOINTS ──────────────────────────────────────────
router.post('/checkout', optionalAuth, orderController.checkout);
router.get('/my-orders', authenticate, orderController.getMyOrders);
router.get('/:id', authenticate, orderController.getSingleOrder);

// ── ADMIN MANAGEMENT DASHBOARD ──────────────────────────────────────────────
router.use(authenticate, restrictTo('ADMIN'));

router.get('/', orderController.getAllOrders);
router.patch('/:id/status', orderController.changeStatus);

module.exports = router;