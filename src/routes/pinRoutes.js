// src/routes/pinRoutes.js
const express = require('express');
const router = express.Router();

// Controllers
const pinController = require('../controllers/pinController');
const pinTagController = require('../controllers/pinTagController');

// Middleware Shields
const { authenticate, restrictTo } = require('../middleware/auth');

// ── PUBLIC CATALOG ROUTES ────────────────────────────────────────────────────
// Anyone can browse the shop catalog and view individual pin information
router.get('/', pinController.getAllPublicPins);
router.get('/:id', pinController.getPinById);
router.get('/:pinId/tags', pinTagController.getTagsByPin);
router.get('/pack/:packId', pinController.getPinsByPack);

// ── PROTECTED ADMIN CATALOG ROUTES ───────────────────────────────────────────
// Only verified administrators can alter core inventory assets
router.post(
  '/', 
  authenticate, 
  restrictTo('ADMIN'), 
  pinController.createPin
);

router.patch(
  '/:id', 
  authenticate, 
  restrictTo('ADMIN'), 
  pinController.updatePin // FIX: Pointed to patchPin instead of updatePin
);

router.delete(
  '/:id', 
  authenticate, 
  restrictTo('ADMIN'), 
  pinController.deletePin
);

// ── PROTECTED ADMIN PIN-TAG ASSOCIATION ROUTES ──────────────────────────────
// Only administrators can link or unlink design tags to pins
router.post(
  '/:pinId/tags', 
  authenticate, 
  restrictTo('ADMIN'), 
  pinTagController.addTag
);

router.delete(
  '/:pinId/tags/:tagId', 
  authenticate, 
  restrictTo('ADMIN'), 
  pinTagController.removeTag
);

module.exports = router;