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
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  // Socket connection — live real-time notifications. The server resolves the
  // user from the handshake cookie; no client-side registration is needed.
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }

    const socket = io(SOCKET_URL);

    socket.on('new_notification', (notification) => {
      setNotifications((prev) => mergeNotifications(prev, [notification]));
    });

    return () => socket.disconnect();
  }, [user]);

  // Initial fetch on mount
  const fetchNotifications = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    try {
      const result = await notifApi.getMyNotifications();
      const list = result.data?.notifications || [];
      setNotifications((prev) => mergeNotifications(prev, list));
    } catch (error) {
      console.error('Failed to fetch notifications:', error.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Mark single notification as read
  const markAsRead = async (notifId) => {
    try {
      await notifApi.readNotification(notifId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, is_read: true } : n))
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error.message);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await notifApi.readAllNotifications();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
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

export const useNotifications = () => useContext(NotificationContext);
