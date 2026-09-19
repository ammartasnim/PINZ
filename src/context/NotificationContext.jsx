import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import * as notifApi from '../api/notificationApi';

const NotificationContext = createContext(null);

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api';
const SOCKET_URL = API_BASE.replace('/api', '');

// Merge a fetched/socket list into the existing list, deduped by id so that
// a notification arriving over the socket while a fetch is in flight is never
// dropped or duplicated. Incoming entries take precedence (newer wins).
const mergeNotifications = (existing, incoming) => {
  const ids = new Set();
  const merged = [];
  for (const n of [...incoming, ...existing]) {
    if (!ids.has(n.id)) {
      ids.add(n.id);
      merged.push(n);
    }
  }
  return merged;
};

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  // Socket connection — live real-time notifications. The server resolves the
  // user from the handshake cookie; no client-side registration is needed.
  useEffect(() => {
    if (!user) {
      const id = setTimeout(() => setNotifications([]), 0);
      return () => clearTimeout(id);
    }

    const socket = io(SOCKET_URL, { withCredentials: true });

    socket.on('new_notification', (notification) => {
      setNotifications((prev) => mergeNotifications(prev, [notification]));
      setUnreadCount((c) => c + 1);
    });

    return () => socket.disconnect();
  }, [user]);

  // Initial fetch on mount
  // Fetches the latest slice of the bell feed (server returns total + unread
  // counts so the badge stays accurate even though the list is capped here).
  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    try {
      const result = await notifApi.getMyNotifications({ limit: 20 });
      const list = result.data?.notifications || [];
      setNotifications((prev) => mergeNotifications(prev, list));
      setUnreadCount(result.unread ?? 0);
    } catch (error) {
      console.error('Failed to fetch notifications:', error.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const id = setTimeout(() => fetchNotifications(), 0);
    return () => clearTimeout(id);
  }, [fetchNotifications]);

  // Mark single notification as read
  const markAsRead = async (notifId) => {
    try {
      await notifApi.readNotification(notifId);
      const wasUnread = notifications.find((n) => n.id === notifId && !n.is_read);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, is_read: true } : n))
      );
      if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));
    } catch (error) {
      console.error('Failed to mark notification as read:', error.message);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await notifApi.readAllNotifications();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all as read:', error.message);
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useNotifications = () => useContext(NotificationContext);
