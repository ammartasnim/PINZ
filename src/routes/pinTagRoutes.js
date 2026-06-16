const express = require('express');
const router = express.Router();
const pinTagController = require('../controllers/pinTagController');
const { authenticate, restrictTo } = require('../middleware/auth');

// Public Browsing Endpoints
router.get('/', pinTagController.getAllTags);
router.get('/:tagId/pins', pinTagController.getPinsByTag);

// Protected Admin Management Endpoints
router.post('/', authenticate, restrictTo('ADMIN'), pinTagController.createTag);
router.delete('/:id', authenticate, restrictTo('ADMIN'), pinTagController.deleteTag);
router.post('/link', authenticate, restrictTo('ADMIN'), pinTagController.addTag);
router.post('/unlink', authenticate, restrictTo('ADMIN'), pinTagController.removeTag);

module.exports = router;