const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io;
const userSockets = new Map(); // Stores active connections: userId -> socketId

const JWT_SECRET = process.env.JWT_SECRET;

// Resolve the authenticated user id from the httpOnly token cookie sent with
// the socket handshake (same-site: frontend -> backend on localhost). The
// server NEVER trusts a userId emitted from the client.
const getSocketUserId = (socket) => {
  try {
    const cookieHeader = socket.handshake.headers.cookie || '';
    const token = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('token='))
      ?.slice('token='.length);
    if (!token) return null;
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded.id;
  } catch (error) {
    return null;
  }
};

const initSocket = (server) => {
  const corsOrigins = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  io = new Server(server, {
    cors: {
      origin: corsOrigins,
      credentials: true,
      methods: ["GET", "POST"]
    }
  });

  io.on('connection', (socket) => {
    console.log(`⚡ User connected: ${socket.id}`);

    const userId = getSocketUserId(socket);
    if (userId) {
      userSockets.set(Number(userId), socket.id);
      console.log(`👤 User ID ${userId} mapped to socket ${socket.id}`);
    }

    // Compatibility listener only: the payload is ignored, the verified
    // handshake cookie is the single source of truth for socket ownership.
    socket.on('register_user', () => {});

    socket.on('disconnect', () => {
      // Clean up maps when user closes browser
      for (let [mappedId, socketId] of userSockets.entries()) {
        if (socketId === socket.id) {
          userSockets.delete(mappedId);
          console.log(`❌ User ID ${mappedId} disconnected`);
          break;
        }
      }
    });
  });

  return io;
};

// Utility function to fire events from inside controllers/services
const sendLiveNotification = (userId, notificationData) => {
  if (io) {
    const targetSocketId = userSockets.get(Number(userId));
    if (targetSocketId) {
      io.to(targetSocketId).emit('new_notification', notificationData);
      console.log(`📡 Real-time notification sent to User ${userId}`);
    }
  }
};

module.exports = { initSocket, sendLiveNotification };