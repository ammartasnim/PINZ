const preferenceService = require('../services/notificationPreferenceService');

// GET /api/notification-preferences
const getMyPreferences = async (req, res) => {
  try {
    const userId = req.user.id;
    const preferences = await preferenceService.fetchUserPreferences(userId);
    return res.status(200).json({ status: 'success', data: { preferences } });
  } catch (error) {
    console.error('Error in getMyPreferences:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// PATCH /api/notification-preferences
const updateMyPreferences = async (req, res) => {
  try {
    const userId = req.user.id;
    const updatedPreferences = await preferenceService.updateUserPreferences(userId, req.body);
    return res.status(200).json({ 
      status: 'success', 
      message: 'Preferences updated successfully.', 
      data: { preferences: updatedPreferences } 
    });
  } catch (error) {
    console.error('Error in updateMyPreferences:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

module.exports = {
  getMyPreferences,
  updateMyPreferences
};