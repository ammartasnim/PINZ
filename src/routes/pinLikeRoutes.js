const express = require('express');
const router = express.Router();
const pinLikeController = require('../controllers/pinLikeController');
const { authenticate, restrictTo } = require('../middleware/auth');

// All endpoints inside this specific router require authentication signatures
router.use(authenticate);

router.get('/mine', pinLikeController.getMyLikedPins);
router.get('/overview', restrictTo('ADMIN'), pinLikeController.getPinsLikesOverview);
router.post('/:pinId/toggle', pinLikeController.toggleLike);

module.exports = router;