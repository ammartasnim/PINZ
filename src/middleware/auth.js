// src/middleware/auth.js
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET;

// ── AUTHENTICATE ──────────────────────────────────────────────────────────────
// ── AUTHENTICATE ──────────────────────────────────────────────────────────────
// Reads the JWT from the httpOnly cookie instead of an Authorization header.
// Requires `cookie-parser` middleware mounted in your main app file (see notes).
 
const authenticate = (req, res, next) => {
  const token = req.cookies?.token;
 
  if (!token) {
    return res.status(401).json({
      status: 'fail',
      message: 'Access denied. No token provided.'
    });
  }
 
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
// const authenticate = (req, res, next) => {
//   const authHeader = req.headers.authorization;

//   if (!authHeader || !authHeader.startsWith('Bearer ')) {
//     return res.status(401).json({
//       status: 'fail',
//       message: 'Access denied. No token provided.'
//     });
//   }

//   const token = authHeader.split(' ')[1];

//   try {
//     const decoded = jwt.verify(token, JWT_SECRET);
//     req.user = decoded; // { id, role, username }
//     next();
//   } catch (error) {
//     return res.status(401).json({
//       status: 'fail',
//       message: 'Access denied. Token is invalid or expired.'
//     });
//   }
// };

// ── OPTIONAL AUTHENTICATE ─────────────────────────────────────────────────────
// Attempts to authenticate but allows the request to proceed if no valid token.
// Useful for guest checkout: logged-in users get req.user, guests continue anyway.
const optionalAuth = (req, res, next) => {
  const token = req.cookies?.token;
  
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded; // { id, role, username }
    } catch (error) {
      // Token is invalid/expired — but we don't fail. Guest checkout allowed.
    }
  }
  // If no token or token verification failed, req.user remains undefined
  next();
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
  optionalAuth,
  restrictTo 
};