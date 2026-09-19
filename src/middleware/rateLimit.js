// src/middleware/rateLimit.js
const rateLimit = require('express-rate-limit');

// Shared "too many requests" responder — keeps every limiter's JSON shape
// consistent with the rest of the API ({ status, message }).
const sendTooMany = (req, res, next, options) =>
  res.status(options.statusCode).json({
    status: 'fail',
    message: 'Too many requests. Please try again later.'
  });

const standardLimiter = (windowMs, limit) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: sendTooMany
  });

// Login: allows fast retries while still cutting off credential-stuffing bursts.
const loginLimiter = standardLimiter(15 * 60 * 1000, 20);

// Password reset + code verification/reset: tightest window — these endpoints
// are the primary brute-force surface for account takeover.
const authLimiter = standardLimiter(15 * 60 * 1000, 5);

// Submission endpoints (contact form, checkout): enough room for legit users,
// blocks spam/automated flooding.
const submitLimiter = standardLimiter(15 * 60 * 1000, 30);

module.exports = { loginLimiter, authLimiter, submitLimiter };