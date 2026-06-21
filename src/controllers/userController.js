// src/controllers/userController.js (relevant parts only — merge into your existing file)
const userService = require('../services/userService');
const jwt = require('jsonwebtoken');

// ── COOKIE OPTIONS ────────────────────────────────────────────────────────────
// httpOnly: JS on the page can never read this cookie — XSS can't steal it.
// secure: only sent over HTTPS. Set to false in local dev over http://localhost
//         (or use NODE_ENV check below), true in production.
// sameSite: 'lax' is a sane default for a same-site frontend+backend setup;
//           use 'none' (+ secure: true) only if frontend and backend are on
//           genuinely different domains.
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days, matches JWT_EXPIRES_IN below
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

    const token = jwt.sign(
      { id: user.id, role: user.role, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN ?? '7d' }
    );

    // Token now lives ONLY in the cookie — never in the JSON body.
    res.cookie('token', token, cookieOptions);

    return res.status(200).json({
      status: 'success',
      data: user
    });
  } catch (error) {
    console.error('Error inside login controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

// ── LOGOUT ────────────────────────────────────────────────────────────────────
// Clear the cookie server-side. This is the real logout now — the frontend
// can't just "forget" the token anymore since it can't read it at all.

const logout = (req, res) => {
  res.clearCookie('token', cookieOptions);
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
    const deletedUser = await userService.deleteUserById(req.user.id);

    if (!deletedUser) {
      return res.status(404).json({ status: 'fail', message: 'User not found.' });
    }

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


module.exports = {
  register,
  login,
  logout,
  getProfile,
  updateInfo,
  changePassword,
  deleteAccount,
  getNotifications
};