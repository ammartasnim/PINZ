const express = require('express');
const router = express.Router();

const contactController = require('../controllers/contactEntryController');
const { authenticate, restrictTo } = require('../middleware/auth');

// Optional Authentication Middleware Interceptor for submission
const optionalAuth = (req, res, next) => {
  if (req.headers.authorization) {
    return authenticate(req, res, next);
  }
  next();
};

// ── PUBLIC ACTIONS ──────────────────────────────────────────────────────────
router.post('/', optionalAuth, contactController.submitContact);

// ── ADMIN CONTROL ACTIONS (Protected) ───────────────────────────────────────
router.use(authenticate, restrictTo('ADMIN'));

router.get('/', contactController.getContacts);
router.patch('/:id/toggle-read', contactController.toggleRead);
router.patch('/:id/archive', contactController.archiveEntry);
router.post('/:id/reply', contactController.replyToContact);
router.delete('/:id', contactController.deleteContact);

module.exports = router;