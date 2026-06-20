const { Server } = require('socket.io');

let io;
const userSockets = new Map(); // Stores active connections: userId -> socketId

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: "*", // Adjust this to your frontend URL later
      methods: ["GET", "POST"]
    }
  });

  io.on('connection', (socket) => {
    console.log(`⚡ User connected: ${socket.id}`);

    // Listen for frontend registering authenticated users
    socket.on('register_user', (userId) => {
      userSockets.set(Number(userId), socket.id);
      console.log(`👤 User ID ${userId} mapped to socket ${socket.id}`);
    });

    socket.on('disconnect', () => {
      // Clean up maps when user closes browser
      for (let [userId, socketId] of userSockets.entries()) {
        if (socketId === socket.id) {
          userSockets.delete(userId);
          console.log(`❌ User ID ${userId} disconnected`);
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