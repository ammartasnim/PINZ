// src/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// FIX: Point to your actual middleware file name (auth.js)
const { authenticate } = require('../middleware/auth');

// ── PUBLIC ROUTES (No token required) ────────────────────────────────────────
router.post('/register', userController.register);
router.post('/login',    userController.login);

// ── PROTECTED ROUTES (Token required) ────────────────────────────────────────
router.post ('/logout',             authenticate, userController.logout);
router.get  ('/me',                 authenticate, userController.getProfile);
router.patch('/me',                 authenticate, userController.updateInfo);
router.patch('/me/password',        authenticate, userController.changePassword);
router.delete('/me',                authenticate, userController.deleteAccount);
router.get  ('/me/notifications',   authenticate, userController.getNotifications);
// router.get  ('/me/preferences',    authenticate, userController.getNotifPreferences);
// router.patch('/me/preferences',    authenticate, userController.updateNotifPreferences);

module.exports = router;