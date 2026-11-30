const express = require('express');
const router = express.Router();
const favoriteController = require('../controllers/favoriteController');
const { authenticate } = require('../middleware/auth');

// Secure the entire wishlist under authentication middleware
router.use(authenticate);

router.get('/mine', favoriteController.getMyFavorites);
router.post('/:pinId/toggle', favoriteController.toggleFavorite);

module.exports = router;