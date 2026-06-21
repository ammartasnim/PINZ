import API from './axios';

// ═══════════════════════════════════════════════════════════════════
//  NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════════

// Protected: Get current user's notification feed
export const getMyNotifications = async () => {
  const response = await API.get('/notifications');
  return response.data; // Shape: { status: 'success', results: N, data: { notifications: [...] } }
};

// Protected: Mark a single notification as read
// Error 404: Notification not found or does not belong to this user
export const readNotification = async (notifId) => {
  const response = await API.patch(`/notifications/${notifId}/read`);
  return response.data; // Shape: { status: 'success', data: { notification: { ... } } }
};

// Protected: Mark all notifications as read at once
export const readAllNotifications = async () => {
  const response = await API.patch('/notifications/read-all');
  return response.data; // Shape: { status: 'success', rowCount: N, message: '...' }
};

// ═══════════════════════════════════════════════════════════════════
//  NOTIFICATION PREFERENCES
// ═══════════════════════════════════════════════════════════════════

// Protected: Get current user's notification preference toggles
export const getMyPreferences = async () => {
  const response = await API.get('/preferences');
  return response.data; // Shape: { status: 'success', data: { preferences: { ... } } }
};

// Protected: Update notification preference settings
export const updateMyPreferences = async (preferencesData) => {
  const response = await API.patch('/preferences', preferencesData);
  return response.data; // Shape: { status: 'success', message: 'Preferences updated successfully.', data: { preferences: { ... } } }
};
