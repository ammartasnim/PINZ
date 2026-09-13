// src/controllers/userController.js
const userService = require('../services/userService');
const refreshTokenService = require('../services/refreshTokenService');
const emailService = require('../services/emailService');
const supabaseAuthService = require('../services/supabaseAuthService');
const jwt = require('jsonwebtoken');

// ── COOKIE OPTIONS ────────────────────────────────────────────────────────────
// Access token: short-lived, sent on every request.
const accessCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 15 * 60 * 1000, // 15 minutes
};
 
// Refresh token: long-lived, only ever sent to the refresh endpoint.
// Scoping the `path` means the browser won't attach this cookie on every
// single API call — only when hitting /api/users/refresh — which limits
// exposure if any other endpoint is ever compromised by something like
// a malicious script making requests (CSRF-adjacent defense in depth).
const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days, matches REFRESH_TOKEN_EXPIRY_DAYS
  path: '/api/users/refresh',
};
 
// Helper so login and refresh both issue tokens the same way
const issueTokenPair = async (res, user) => {
  const accessToken = jwt.sign(
    { id: user.id, role: user.role, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
  const refreshToken = await refreshTokenService.issueRefreshToken(user.id);
 
  res.cookie('token', accessToken, accessCookieOptions);
  res.cookie('refreshToken', refreshToken, refreshCookieOptions);
};
 
// ── LOGIN ─────────────────────────────────────────────────────────────────────
 
const login = async (req, res) => {
  try {
    const { identifier, password } = req.body;
 
    if (!identifier || !password) {
      return res.status(400).json({
        status: 'fail',
        message: 'Username/Email and password are required.'
      });
    }
 
    const user = await userService.verifyUserCredentials(identifier, password);
 
    if (!user) {
      return res.status(401).json({
        status: 'fail',
        message: 'Invalid credentials provided.'
      });
    }
 
    await issueTokenPair(res, user);
 
    return res.status(200).json({ status: 'success', data: user });
  } catch (error) {
    console.error('Error inside login controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};
 
// ── REFRESH ───────────────────────────────────────────────────────────────────
// Called by the frontend's axios interceptor whenever a request 401s because
// the short-lived access token expired. Issues a brand new pair (rotation).
 
const refresh = async (req, res) => {
  try {
    const rawRefreshToken = req.cookies?.refreshToken;
 
    if (!rawRefreshToken) {
      return res.status(401).json({ status: 'fail', message: 'No refresh token provided.' });
    }
 
    let validation;
    try {
      validation = await refreshTokenService.validateRefreshToken(rawRefreshToken);
    } catch (error) {
      // Reuse detection: if someone presents an already-rotated or revoked
      // token, that's a strong signal the token was stolen and the thief and
      // the real user are now racing each other. Nuke every session for
      // this user as a precaution — forces a clean re-login everywhere.
      if (error.message === 'reused_token') {
        // We can still read the userId out of the JWT payload even though
        // validation failed at the DB layer — the signature itself is fine.
        try {
          const decoded = jwt.verify(rawRefreshToken, process.env.JWT_REFRESH_SECRET);
          await refreshTokenService.revokeAllUserTokens(decoded.id);
        } catch {
          // If even the signature is invalid, there's no user to revoke for
        }
      }
 
      res.clearCookie('token', { path: '/' });
      res.clearCookie('refreshToken', { path: '/api/users/refresh' });
      return res.status(401).json({
        status: 'fail',
        message: 'Session expired or invalid. Please log in again.'
      });
    }
 
    const { decoded, tokenRow } = validation;
    const user = await userService.fetchUserById(decoded.id);
 
    if (!user) {
      return res.status(401).json({ status: 'fail', message: 'User no longer exists.' });
    }
 
    // Rotation: invalidate the presented token, issue a fresh pair
    const newRefreshToken = await refreshTokenService.rotateRefreshToken(tokenRow, user.id);
 
    const accessToken = jwt.sign(
      { id: user.id, role: user.role, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );
 
    res.cookie('token', accessToken, accessCookieOptions);
    res.cookie('refreshToken', newRefreshToken, refreshCookieOptions);
 
    return res.status(200).json({ status: 'success', data: user });
  } catch (error) {
    console.error('Error inside refresh controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};
 
// ── LOGOUT ────────────────────────────────────────────────────────────────────
 
const logout = async (req, res) => {
  try {
    const rawRefreshToken = req.cookies?.refreshToken;
    if (rawRefreshToken) {
      await refreshTokenService.revokeToken(rawRefreshToken);
    }
  } catch (error) {
    console.error('Error revoking token on logout:', error.message);
    // Don't block logout on this — clear cookies regardless
  }
 
  res.clearCookie('token', { path: '/' });
  res.clearCookie('refreshToken', { path: '/api/users/refresh' });
 
  return res.status(200).json({
    status: 'success',
    message: 'Logged out successfully.'
  });
};

// ── REGISTER ──────────────────────────────────────────────────────────────────

// const register = async (req, res) => {
//   try {
//     const { username, password, email, phone, secondary_phone, address } = req.body;

//     if (!username || !password || !email) {
//       return res.status(400).json({
//         status: 'fail',
//         message: 'Missing required fields: username, password, and email are mandatory.'
//       });
//     }

//     // Duplicate checks before hitting the INSERT
//     if (await userService.isEmailTaken(email)) {
//       return res.status(409).json({ status: 'fail', message: 'Email is already registered.' });
//     }
//     if (await userService.isUsernameTaken(username)) {
//       return res.status(409).json({ status: 'fail', message: 'Username is already taken.' });
//     }

//     const newUser = await userService.registerUser({ username, password, email, phone, secondary_phone, address });

//     return res.status(201).json({ status: 'success', data: newUser });
//   } catch (error) {
//     console.error('Error inside register controller:', error.message);
//     return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
//   }
// };
const register = async (req, res) => {
  try {
    const { username, password, email, phone, secondary_phone, address } = req.body;

    if (!username || !password || !email) {
      return res.status(400).json({
        status: 'fail',
        message: 'Missing required fields: username, password, and email are mandatory.'
      });
    }

    // High-level duplicate checks 
    if (await userService.isEmailTaken(email)) {
      return res.status(409).json({ status: 'fail', message: 'Email is already registered.' });
    }
    if (await userService.isUsernameTaken(username)) {
      return res.status(409).json({ status: 'fail', message: 'Username is already taken.' });
    }

    const newUser = await userService.registerUser({ username, password, email, phone, secondary_phone, address });

    // Notify the store inbox about the new account (fire-and-forget)
    emailService.sendNewAccountAlert(newUser);

    return res.status(201).json({ status: 'success', data: newUser });
  } catch (error) {
    // FIX: Catch unexpected race conditions if duplicate records beat the manual checks
    if (error.code === '23505') {
      return res.status(409).json({ 
        status: 'fail', 
        message: 'Registration conflict: Email or Username was occupied simultaneously.' 
      });
    }
    console.error('Error inside register controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

// // ── LOGIN ─────────────────────────────────────────────────────────────────────

// const login = async (req, res) => {
//   try {
//     // FIX: Destructure 'identifier' (which can handle either username or email input)
//     const { identifier, password } = req.body;

//     if (!identifier || !password) {
//       return res.status(400).json({
//         status: 'fail',
//         message: 'Username/Email and password are required.'
//       });
//     }

//     // Pass the identifier down to the updated service method
//     const user = await userService.verifyUserCredentials(identifier, password);

//     // Keep the message vague for security
//     if (!user) {
//       return res.status(401).json({
//         status: 'fail',
//         message: 'Invalid credentials provided.'
//       });
//     }

//     // Sign a JWT with the user's details
//     const token = jwt.sign(
//       { id: user.id, role: user.role, username: user.username },
//       process.env.JWT_SECRET ?? 'temporary_development_fallback_secret',
//       { expiresIn: process.env.JWT_EXPIRES_IN ?? '7d' }
//     );

//     return res.status(200).json({
//       status: 'success',
//       token,
//       data: user
//     });
//   } catch (error) {
//     console.error('Error inside login controller:', error.message);
//     return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
//   }
// };

// // ── LOGOUT ────────────────────────────────────────────────────────────────────
// // JWT is stateless — logout is handled client-side by discarding the token.
// // This endpoint exists as a clean contract for the frontend to call.

// const logout = (req, res) => {
//   return res.status(200).json({
//     status: 'success',
//     message: 'Logged out successfully. Please discard your token on the client.'
//   });
// };

// ── GET OWN PROFILE ───────────────────────────────────────────────────────────

const getProfile = async (req, res) => {
  try {
    const user = await userService.fetchUserById(req.user.id);

    if (!user) {
      return res.status(404).json({ status: 'fail', message: 'User not found.' });
    }

    return res.status(200).json({ status: 'success', data: user });
  } catch (error) {
    console.error('Error inside getProfile controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

// ── UPDATE INFO ───────────────────────────────────────────────────────────────

const updateInfo = async (req, res) => {
  try {
    if (Object.keys(req.body).length === 0) {
      return res.status(400).json({ status: 'fail', message: 'No fields provided to update.' });
    }

    const updatedUser = await userService.modifyUserInfo(req.user.id, req.body);

    if (!updatedUser) {
      return res.status(400).json({ status: 'fail', message: 'No valid fields were provided.' });
    }

    return res.status(200).json({ status: 'success', data: updatedUser });
  } catch (error) {
    // Catch unique constraint violations (duplicate email/username)
    if (error.code === '23505') {
      return res.status(409).json({ status: 'fail', message: 'Email or username is already taken.' });
    }
    console.error('Error inside updateInfo controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

// ── CHANGE PASSWORD ───────────────────────────────────────────────────────────

const changePassword = async (req, res) => {
  try {
    const { old_password, new_password } = req.body;

    if (!old_password || !new_password) {
      return res.status(400).json({
        status: 'fail',
        message: 'Both old_password and new_password are required.'
      });
    }

    if (new_password.length < 8) {
      return res.status(400).json({
        status: 'fail',
        message: 'New password must be at least 8 characters.'
      });
    }

    const result = await userService.updatePassword(req.user.id, old_password, new_password);

    if (!result.success) {
      const messages = {
        not_found:     'User not found.',
        oauth_user:    'Password change is not available for OAuth accounts.',
        wrong_password: 'Old password is incorrect.'
      };
      return res.status(400).json({
        status: 'fail',
        message: messages[result.reason] ?? 'Password change failed.'
      });
    }

    return res.status(200).json({ status: 'success', message: 'Password updated successfully.' });
  } catch (error) {
    console.error('Error inside changePassword controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

// ── DELETE ACCOUNT ────────────────────────────────────────────────────────────

const deleteAccount = async (req, res) => {
  try {
    await refreshTokenService.revokeAllUserTokens(req.user.id);

    const deletedUser = await userService.deleteUserById(req.user.id);

    if (!deletedUser) {
      return res.status(404).json({ status: 'fail', message: 'User not found.' });
    }

    res.clearCookie('token', { path: '/' });
    res.clearCookie('refreshToken', { path: '/api/users/refresh' });

    return res.status(200).json({
      status: 'success',
      message: `Account for '${deletedUser.username}' has been permanently deleted.`
    });
  } catch (error) {
    console.error('Error inside deleteAccount controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

// ── NOTIFICATIONS ─────────────────────────────────────────────────────────────

const getNotifications = async (req, res) => {
  try {
    const notifications = await userService.fetchUserNotifications(req.user.id);
    return res.status(200).json({
      status: 'success',
      count: notifications.length,
      data: notifications
    });
  } catch (error) {
    console.error('Error inside getNotifications controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};


// ── ADMIN: GET ALL USERS ───────────────────────────────────────────────────────

const getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const { role } = req.query;
    const { rows, total } = await userService.fetchAllUsers({ page, limit, role });
    return res.status(200).json({
      status: 'success', results: rows.length, total, page, limit,
      totalPages: Math.ceil(total / limit), data: rows
    });
  } catch (error) {
    console.error('Error inside getAllUsers controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

const adminUpdateUser = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ status: 'fail', message: 'Invalid user ID.' });
    }
    if (Object.keys(req.body).length === 0) {
      return res.status(400).json({ status: 'fail', message: 'No fields provided to update.' });
    }

    const updatedUser = await userService.adminUpdateUser(id, req.body);

    if (!updatedUser) {
      return res.status(400).json({ status: 'fail', message: 'No valid fields were provided.' });
    }

    return res.status(200).json({ status: 'success', data: updatedUser });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ status: 'fail', message: 'Email or username is already taken.' });
    }
    if (error.statusCode) {
      return res.status(error.statusCode).json({ status: 'fail', message: error.message });
    }
    console.error('Error inside adminUpdateUser controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

// ── FORGOT PASSWORD ──────────────────────────────────────────────────────────

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        status: 'fail',
        message: 'Email is required.'
      });
    }

    const user = await userService.findUserByEmail(email);

    // Always return success to prevent email enumeration
    if (!user || user.auth_provider !== 'LOCAL') {
      return res.status(200).json({
        status: 'success',
        message: 'If an account with that email exists, a reset code has been sent.'
      });
    }

    const { rawToken, rawCode } = await userService.createResetToken(user.id);
    emailService.sendPasswordResetEmail(user, rawCode, rawToken);

    return res.status(200).json({
      status: 'success',
      message: 'If an account with that email exists, a reset code has been sent.'
    });
  } catch (error) {
    console.error('Error inside forgotPassword controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

// ── VERIFY RESET CODE ───────────────────────────────────────────────────────
// Checks if a 6-digit code is valid without consuming it.
// The code is only consumed when the user actually resets their password.

const verifyResetCode = async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({
        status: 'fail',
        message: 'Reset code is required.'
      });
    }

    const result = await userService.verifyResetCode(code);

    if (!result.valid) {
      const messages = {
        invalid_code: 'Invalid or expired reset code.',
        already_used: 'This code has already been used.'
      };
      return res.status(400).json({
        status: 'fail',
        message: messages[result.reason] || 'Code verification failed.'
      });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Code verified successfully.'
    });
  } catch (error) {
    console.error('Error inside verifyResetCode controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

// ── RESET PASSWORD ──────────────────────────────────────────────────────────
// Accepts either a token (from email link) or a code (6-digit from email),
// plus the new password.

const resetPassword = async (req, res) => {
  try {
    const { token, code, new_password } = req.body;

    if (!new_password || new_password.length < 8) {
      return res.status(400).json({
        status: 'fail',
        message: 'New password must be at least 8 characters.'
      });
    }

    if (!token && !code) {
      return res.status(400).json({
        status: 'fail',
        message: 'Either a reset token or a 6-digit code is required.'
      });
    }

    let result;
    if (token) {
      result = await userService.consumeResetToken(token);
    } else {
      result = await userService.consumeResetCode(code);
    }

    if (!result.valid) {
      const messages = {
        invalid_token: 'Invalid or expired reset link.',
        invalid_code: 'Invalid or expired reset code.',
        already_used: 'This reset link/code has already been used.'
      };
      return res.status(400).json({
        status: 'fail',
        message: messages[result.reason] || 'Reset failed.'
      });
    }

    await userService.resetUserPassword(result.userId, new_password);

    return res.status(200).json({
      status: 'success',
      message: 'Password has been reset successfully. You can now sign in.'
    });
  } catch (error) {
    console.error('Error inside resetPassword controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

// ── SUPABASE OAUTH: VERIFY TOKEN ─────────────────────────────────────────────
// The frontend completes the Google OAuth flow with Supabase and sends us the
// session's access_token. We verify it against Supabase, find/create the local
// user, issue our own cookie JWT pair, and respond with JSON.
const verifySupabaseToken = async (req, res) => {
  try {
    const { accessToken } = req.body;
    if (!accessToken) {
      return res.status(400).json({ message: 'Missing Supabase access token' });
    }

    const supabaseUser = await supabaseAuthService.verifySupabaseAccessToken(accessToken);

    const { user, isNew } = await supabaseAuthService.findOrCreateLocalUser({
      email: supabaseUser.email,
      name: supabaseUser.name,
      supabaseId: supabaseUser.id,
      emailVerified: supabaseUser.emailVerified,
    });

    await issueTokenPair(res, user);

    if (isNew) {
      emailService.sendNewAccountAlert(user);
    }

    return res.status(200).json({ success: true, user });
  } catch (error) {
    console.error('Error verifying Supabase token:', error.message);
    return res.status(401).json({ message: 'Supabase verification failed' });
  }
};

module.exports = {
  register,
  login,
  refresh,
  logout,
  getProfile,
  updateInfo,
  changePassword,
  deleteAccount,
  getNotifications,
  getAllUsers,
  adminUpdateUser,
  forgotPassword,
  verifyResetCode,
  resetPassword,
  verifySupabaseToken,
};