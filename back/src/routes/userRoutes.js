// src/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { loginLimiter, authLimiter } = require('../middleware/rateLimit');

const { authenticate, restrictTo } = require('../middleware/auth');

// ── PUBLIC ROUTES (No token required) ────────────────────────────────────────
router.post('/register', userController.register);
router.post('/login',    loginLimiter, userController.login);
router.post('/refresh',  userController.refresh);
router.post('/forgot-password', authLimiter, userController.forgotPassword);
router.post('/verify-reset-code', authLimiter, userController.verifyResetCode);
router.post('/reset-password',  authLimiter, userController.resetPassword);

// ── SUPABASE OAUTH (No token required — user isn't logged in yet) ────────────
router.post('/auth/supabase/verify', userController.verifySupabaseToken);

// ── PROTECTED ROUTES (Token required) ────────────────────────────────────────
router.post ('/logout',                          userController.logout);
router.get  ('/me',                 authenticate, userController.getProfile);
router.patch('/me',                 authenticate, userController.updateInfo);
router.patch('/me/password',        authenticate, userController.changePassword);
router.delete('/me',                authenticate, userController.deleteAccount);
router.get  ('/me/notifications',   authenticate, userController.getNotifications);

// ── ADMIN ROUTES ─────────────────────────────────────────────────────────────
router.get('/', authenticate, restrictTo('ADMIN'), userController.getAllUsers);
router.patch('/:id', authenticate, restrictTo('ADMIN'), userController.adminUpdateUser);

module.exports = router;