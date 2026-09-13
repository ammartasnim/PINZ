const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pinPackController = require('../controllers/pinPackController');
const { authenticate, restrictTo } = require('../middleware/auth'); // Adjust path to your setup

// ── MULTER SETUP FOR PACK COVERS ─────────────────────────────────────────────
const coverStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', 'uploads', 'covers');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => cb(null, `cover-${Date.now()}${path.extname(file.originalname)}`)
});
const uploadPackCover = multer({ storage: coverStorage });

// Public browsing routes
router.get('/', pinPackController.getAllPacks);
router.get('/:id', pinPackController.getPackById);

// Admin-restricted management routes
router.post('/', authenticate, restrictTo('ADMIN'), uploadPackCover.single('coverImg'), pinPackController.createPack);
router.patch('/:id', authenticate, restrictTo('ADMIN'), uploadPackCover.single('coverImg'), pinPackController.updatePack);
router.delete('/:id', authenticate, restrictTo('ADMIN'), pinPackController.deletePack);
router.post('/:packId/pins', authenticate, restrictTo('ADMIN'), pinPackController.assignPinsToPack);

module.exports = router;