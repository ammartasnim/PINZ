// src/routes/pinRoutes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Controllers
const pinController = require('../controllers/pinController');
const pinTagController = require('../controllers/pinTagController');

// Middleware Shields
const { authenticate, restrictTo } = require('../middleware/auth');

// ── MULTER SETUP FOR PIN IMAGES ──────────────────────────────────────────────
const pinStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const subDir = file.fieldname === 'thumbnail' ? 'thumbnails' : 'imgs';
    const dir = `uploads/${subDir}/`;
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`)
});
const uploadPinImages = multer({ storage: pinStorage });

// ── PUBLIC CATALOG ROUTES ────────────────────────────────────────────────────
// Anyone can browse the shop catalog and view individual pin information
router.get('/', pinController.getAllPublicPins);
router.get('/all', authenticate, restrictTo('ADMIN'), pinController.getAllPins);
router.get('/:id', pinController.getPinById);
router.get('/:pinId/tags', pinTagController.getTagsByPin);
router.get('/pack/:packId', pinController.getPinsByPack);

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