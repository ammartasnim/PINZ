const notificationService = require('../services/notificationService');

// 1. Fetch historical feed for the logged-in user (paginated, newest first)
const getMyNotifications = async (req, res) => {
  try {
    const userId = req.user.id; // Retreived from your auth middleware
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;

    const { rows, total, unread } = await notificationService.getUserNotifications(userId, { page, limit });

    return res.status(200).json({
      status: 'success',
      results: rows.length,
      total,
      unread,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      data: { notifications: rows }
    });
  } catch (error) {
    console.error('Error in getMyNotifications controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// 2. Mark a single notification as read
const readNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const updatedNotif = await notificationService.markAsRead(id, userId);

    if (!updatedNotif) {
      return res.status(404).json({ 
        status: 'fail', 
        message: 'Notification not found or does not belong to this user.' 
      });
    }

    return res.status(200).json({
      status: 'success',
      data: { notification: updatedNotif }
    });
  } catch (error) {
    console.error('Error in readNotification controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// 3. Mark all notifications as read at once
const readAllNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await notificationService.markAllAsRead(userId);

    return res.status(200).json({
      status: 'success',
      rowCount: result.rowCount,
      message: result.message
    });
  } catch (error) {
    console.error('Error in readAllNotifications controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

module.exports = {
  getMyNotifications,
  readNotification,
  readAllNotifications
};