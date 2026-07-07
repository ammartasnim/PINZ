const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate, restrictTo } = require('../middleware/auth');

router.get('/stats', authenticate, restrictTo('ADMIN'), dashboardController.getStats);

module.exports = router;
