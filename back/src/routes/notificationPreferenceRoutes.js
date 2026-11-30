const express = require('express');
const router = express.Router();
const preferenceController = require('../controllers/notificationPreferenceController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate); // Must be authenticated to change your own switches

router.get('/', preferenceController.getMyPreferences);
router.patch('/', preferenceController.updateMyPreferences);

module.exports = router;