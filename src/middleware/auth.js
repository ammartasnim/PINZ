// src/middleware/auth.js
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET ?? 'super_secret_fallback_key';

// ── AUTHENTICATE ──────────────────────────────────────────────────────────────
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      status: 'fail',
      message: 'Access denied. No token provided.'
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, role, username }
    next();
  } catch (error) {
    return res.status(401).json({
      status: 'fail',
      message: 'Access denied. Token is invalid or expired.'
    });
  }
};

// ── REQUIRE ROLE (Dynamic & Future-Proof) ──────────────────────────────────────
// Dynamically checks if the logged-in user's role matches any of the allowed roles.
const restrictTo = (...allowedRoles) => {
  return (req, res, next) => {
    // Guard clause: ensure user is authenticated and has an allowed role
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'fail',
        message: 'Access denied. You do not have the required permissions.'
      });
    }
    next();
  };
};

module.exports = { 
  authenticate, 
  restrictTo 
};