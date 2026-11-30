const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth'); // Adjust path to your auth middleware

// All notification routes require a valid user token
router.use(authenticate);

router.get('/', notificationController.getMyNotifications);
router.patch('/read-all', notificationController.readAllNotifications);
router.patch('/:id/read', notificationController.readNotification);

module.exports = router;