const express = require('express');
const router = express.Router();
const pinPackController = require('../controllers/pinPackController');
const { authenticate, restrictTo } = require('../middleware/auth'); // Adjust path to your setup

// ── SHARED MEMORY UPLOADER FOR PACK COVERS ───────────────────────────────────
// Covers are captured in memory and uploaded to Supabase by the controller.
const { memoryUpload } = require('../utils/upload');
const uploadPackCover = memoryUpload({ files: 1 });

// Public browsing routes
router.get('/', pinPackController.getAllPacks);
router.get('/:id', pinPackController.getPackById);

// Admin-restricted management routes
router.post('/', authenticate, restrictTo('ADMIN'), uploadPackCover.single('coverImg'), pinPackController.createPack);
router.patch('/:id', authenticate, restrictTo('ADMIN'), uploadPackCover.single('coverImg'), pinPackController.updatePack);
router.delete('/:id', authenticate, restrictTo('ADMIN'), pinPackController.deletePack);
router.post('/:packId/pins', authenticate, restrictTo('ADMIN'), pinPackController.assignPinsToPack);

module.exports = router;