const pinLikeService = require('../services/pinLikeService');

// POST /api/likes/:pinId/toggle
const toggleLike = async (req, res) => {
  try {
    const userId = req.user.id;
    const { pinId } = req.params;
    const result = await pinLikeService.togglePinLike(userId, pinId);
    
    return res.status(200).json({
      status: 'success',
      message: result.isLiked ? 'Pin liked.' : 'Pin unliked.',
      data: result
    });
  } catch (error) {
    console.error('Error in toggleLike:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// 💡 NEW: GET /api/likes/mine
const getMyLikedPins = async (req, res) => {
  try {
    const userId = req.user.id;
    const likedPins = await pinLikeService.getLikedPinsByUser(userId);
    
    return res.status(200).json({
      status: 'success',
      results: likedPins.length,
      data: { pins: likedPins }
    });
  } catch (error) {
    console.error('Error in getMyLikedPins:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// 💡 NEW: GET /api/likes/admin/overview (Admin Protected)
const getPinsLikesOverview = async (req, res) => {
  try {
    // Structural Role Guardrail checking your role_type ENUM
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ 
        status: 'error', 
        message: 'Access denied. Management permissions required.' 
      });
    }

    const analytics = await pinLikeService.getAllPinsLikeAnalytics();
    return res.status(200).json({
      status: 'success',
      data: { analytics }
    });
  } catch (error) {
    console.error('Error in getPinsLikesOverview:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

module.exports = {
  toggleLike,
  getMyLikedPins,
  getPinsLikesOverview
};