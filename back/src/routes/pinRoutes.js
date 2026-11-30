// src/routes/pinRoutes.js
const express = require('express');
const router = express.Router();

// Controllers
const pinController = require('../controllers/pinController');
const pinTagController = require('../controllers/pinTagController');

// Middleware Shields
const { authenticate, restrictTo } = require('../middleware/auth');
const { moderateCustomImages } = require('../middleware/moderateCustomImages');

// ── MULTER SETUP FOR PIN IMAGES ──────────────────────────────────────────────
// Shared memory-based uploader (JPEG/PNG/WEBP, 5 MB cap) — files stay in memory,
// pass Sightengine moderation, then go to Supabase via the controller.
const { memoryUpload } = require('../utils/upload');
const uploadPinImages = memoryUpload();
const uploadCustomImages = memoryUpload({ files: 10 });

// Map multer upload failures to a friendly 400 JSON response (multer's default
// error handler would otherwise fall through to a 500 HTML page).
const handleUploadError = (err, res) => {
  let message = 'Upload failed.';
  if (err.code === 'LIMIT_FILE_SIZE') message = 'Each image must be 10 MB or smaller.';
  else if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') message = 'You can upload up to 10 images at a time.';
  else if (err.message) message = err.message;
  return res.status(400).json({ status: 'fail', message });
};

// ── PUBLIC CATALOG ROUTES ────────────────────────────────────────────────────
// Anyone can browse the shop catalog and view individual pin information
router.get('/', pinController.getAllPublicPins);
router.get('/all', authenticate, restrictTo('ADMIN'), pinController.getAllPins);
router.get('/:id', pinController.getPinById);
router.get('/:pinId/tags', pinTagController.getTagsByPin);
router.get('/pack/:packId', pinController.getPinsByPack);

// ── CUSTOM PIN CREATION (auth required) ────────────────────────────────────
// Pick your own image(s) → one "Custom Pin {id}" per image, so a shopper can
// order personalised pins without an admin creating them first.
// Chain: multer (memory) → Sightengine moderation → controller (saves to disk).
// The images only reach Supabase (pin-images/custom) once every file has passed.
// Daily cap: 20 images per user; guests must log in.
router.post(
  '/custom',
  authenticate,
  (req, res, next) => {
    uploadCustomImages.array('images', 10)(req, res, (err) => {
      if (err) return handleUploadError(err, res);
      next();
    });
  },
  moderateCustomImages,
  pinController.createCustomPins
);

// ── PROTECTED ADMIN CATALOG ROUTES ───────────────────────────────────────────
// Only verified administrators can alter core inventory assets

router.post(
  '/',
  authenticate,
  restrictTo('ADMIN'),
  uploadPinImages.fields([{ name: 'thumbnail', maxCount: 1 }, { name: 'img', maxCount: 1 }]),
  pinController.createPin
);

router.patch(
  '/:id',
  authenticate,
  restrictTo('ADMIN'),
  uploadPinImages.fields([{ name: 'thumbnail', maxCount: 1 }, { name: 'img', maxCount: 1 }]),
  pinController.updatePin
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