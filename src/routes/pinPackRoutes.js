const express = require('express');
const router = express.Router();
const pinPackController = require('../controllers/pinPackController');
const { authenticate, restrictTo } = require('../middleware/auth'); // Adjust path to your setup

// Public browsing routes
router.get('/', pinPackController.getAllPacks);
router.get('/:id', pinPackController.getPackById);

// Admin-restricted management routes
router.post('/', authenticate, restrictTo('ADMIN'), pinPackController.createPack);
router.patch('/:id', authenticate, restrictTo('ADMIN'), pinPackController.updatePack);
router.delete('/:id', authenticate, restrictTo('ADMIN'), pinPackController.deletePack);
router.post('/:packId/pins', authenticate, restrictTo('ADMIN'), pinPackController.assignPinsToPack);

module.exports = router;