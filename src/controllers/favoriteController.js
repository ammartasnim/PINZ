const favoriteService = require('../services/favoriteService');

// POST /api/favorites/:pinId/toggle
const toggleFavorite = async (req, res) => {
  try {
    const userId = req.user.id;
    const { pinId } = req.params;

    if (!pinId) {
      return res.status(400).json({ status: 'error', message: 'Pin ID is required.' });
    }

    const result = await favoriteService.togglePinFavorite(userId, pinId);
    
    return res.status(200).json({
      status: 'success',
      message: result.isFavorited ? 'Pin added to favorites.' : 'Pin removed from favorites.',
      data: result
    });
  } catch (error) {
    console.error('Error in toggleFavorite:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// GET /api/favorites/mine
const getMyFavorites = async (req, res) => {
  try {
    const userId = req.user.id;
    const favorites = await favoriteService.getFavoritesByUser(userId);
    
    return res.status(200).json({
      status: 'success',
      results: favorites.length,
      data: { pins: favorites }
    });
  } catch (error) {
    console.error('Error in getMyFavorites:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

module.exports = {
  toggleFavorite,
  getMyFavorites
};