const express = require('express');
const router = express.Router();

const contactController = require('../controllers/contactEntryController');
const { authenticate, optionalAuth, restrictTo } = require('../middleware/auth');
const { submitLimiter } = require('../middleware/rateLimit');

// ── PUBLIC ACTIONS ──────────────────────────────────────────────────────────
router.post('/', optionalAuth, submitLimiter, contactController.submitContact);

// ── ADMIN CONTROL ACTIONS (Protected) ───────────────────────────────────────
router.use(authenticate, restrictTo('ADMIN'));

router.get('/', contactController.getContacts);
router.patch('/:id/toggle-read', contactController.toggleRead);
router.patch('/:id/archive', contactController.archiveEntry);
router.post('/:id/reply', contactController.replyToContact);
router.delete('/:id', contactController.deleteContact);

module.exports = router;