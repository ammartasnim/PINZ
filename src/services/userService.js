// src/services/userService.js
const pool = require('../config/db');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { clampInt } = require('../utils/validation');

const SALT_ROUNDS = 12;

// ── REGISTER ──────────────────────────────────────────────────────────────────

// Creates a new LOCAL user + seeds their NotificationPreference row atomically
const registerUser = async (userData) => {
  const { username, password, phone, secondary_phone, address, full_name } = userData;
  // Emails are stored normalized (trimmed + lowercase) so the same inbox can
  // never be registered or logged into under two different casings.
  const email = String(userData.email || '').trim().toLowerCase();

  // Hash the password before any DB interaction
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  // Use a transaction: both inserts must succeed or neither does
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const userQuery = `
      INSERT INTO users (username, password, email, phone, secondary_phone, address, full_name, role, auth_provider)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'CLIENT', 'LOCAL')
      RETURNING id, username, email, phone, secondary_phone, address, full_name, role, auth_provider;
    `;
    const userValues = [
      username,
      hashedPassword,
      email,
      phone ?? null,
      secondary_phone ?? null,
      address ?? null,
      full_name ?? null
    ];
    const userResult = await client.query(userQuery, userValues);
    const newUser = userResult.rows[0];

    // Seed NotificationPreference with all defaults = true
    const prefQuery = `
      INSERT INTO notification_preferences (user_id)
      VALUES ($1);
    `;
    await client.query(prefQuery, [newUser.id]);

    await client.query('COMMIT');
    return newUser; // Never returns password hash
  } catch (error) {
    await client.query('ROLLBACK');
    throw error; // Re-throw so the controller catches it
  } finally {
    client.release();
  }
};

// ── LOGIN ─────────────────────────────────────────────────────────────────────

// Validates credentials and returns the user row (without password)
const verifyUserCredentials = async (email, password) => {
  const query = `
    SELECT id, username, email, phone, secondary_phone, address, full_name, gouvernorat, delegation, role, auth_provider, password
    FROM users
    WHERE LOWER(email) = LOWER($1) OR username = $1;
  `;
  const result = await pool.query(query, [email]);
  const user = result.rows[0];

  // User not found
  if (!user) return null;

  // OAuth-only user (no password hash) trying to log in with password
  if (user.auth_provider !== 'LOCAL' || !user.password) return null;

  // Compare submitted password against stored hash
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return null;

  // Strip password hash before returning
  const { password: _pw, ...safeUser } = user;
  return safeUser;
};

// ── FETCH ─────────────────────────────────────────────────────────────────────

const fetchUserById = async (id) => {
  const query = `
    SELECT id, username, email, phone, secondary_phone, address, full_name, gouvernorat, delegation, role, auth_provider, created_at
    FROM users
    WHERE id = $1;
  `;
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

// ── UPDATE INFO ───────────────────────────────────────────────────────────────

// Partial update — same whitelist pattern as pinService
const modifyUserInfo = async (id, userData) => {
  const fields = [];
  const values = [];
  let index = 1;

  const allowedUpdates = {
    username:        (val) => val,
    email:           (val) => val,
    phone:           (val) => val ?? null,
    secondary_phone: (val) => val ?? null,
    address:         (val) => val ?? null,
    full_name:       (val) => val ?? null,
    gouvernorat:     (val) => val ?? null,
    delegation:      (val) => val ?? null,
  };

  for (const [key, sanitize] of Object.entries(allowedUpdates)) {
    if (userData[key] !== undefined) {
      fields.push(`${key} = $${index}`);
      values.push(sanitize(userData[key]));
      index++;
    }
  }

  if (fields.length === 0) return null;

  values.push(id);
  const query = `
    UPDATE users
    SET ${fields.join(', ')}
    WHERE id = $${index}
    RETURNING id, username, email, phone, secondary_phone, address, full_name, gouvernorat, delegation, role, auth_provider;
  `;

  const result = await pool.query(query, values);
  return result.rows[0];
};

// ── CHANGE PASSWORD ───────────────────────────────────────────────────────────

// Only callable for LOCAL users — guarded at controller level too
const updatePassword = async (id, oldPassword, newPassword) => {
  // Fetch current hash
  const fetchQuery = `SELECT password, auth_provider FROM users WHERE id = $1;`;
  const fetchResult = await pool.query(fetchQuery, [id]);
  const user = fetchResult.rows[0];

  if (!user) return { success: false, reason: 'not_found' };
  if (user.auth_provider !== 'LOCAL') return { success: false, reason: 'oauth_user' };

  const isMatch = await bcrypt.compare(oldPassword, user.password);
  if (!isMatch) return { success: false, reason: 'wrong_password' };

  const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  const updateQuery = `UPDATE users SET password = $1 WHERE id = $2;`;
  await pool.query(updateQuery, [newHash, id]);

  return { success: true };
};

// ── DELETE ACCOUNT ────────────────────────────────────────────────────────────

const deleteUserById = async (id) => {
  const query = `
    DELETE FROM users
    WHERE id = $1
    RETURNING id, username, email;
  `;
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

// ── NOTIFICATIONS ─────────────────────────────────────────────────────────────

const fetchUserNotifications = async (id) => {
  const query = `
    SELECT id, type, message, is_read, created_at, target_id, target_url
    FROM notifications
    WHERE user_id = $1
    ORDER BY created_at DESC;
  `;
  const result = await pool.query(query, [id]);
  return result.rows;
};


// ── ADMIN: FETCH ALL USERS ─────────────────────────────────────────────────────

const fetchAllUsers = async ({ page = 1, limit = 20, role } = {}) => {
  page = clampInt(page, 1);
  limit = clampInt(limit, 20);
  const offset = (page - 1) * limit;
  const values = [];
  let paramCount = 0;
  let whereClause = '';
  if (role) {
    paramCount++;
    whereClause = ` WHERE role = $${paramCount}`;
    values.push(role);
  }
  const countQuery = `SELECT COUNT(*) FROM users${whereClause};`;
  const countResult = await pool.query(countQuery, values);
  const total = parseInt(countResult.rows[0].count, 10);
  
  const dataQuery = `
    SELECT id, username, email, phone, secondary_phone, address, full_name, gouvernorat, delegation, role, auth_provider, created_at
    FROM users
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT $${paramCount + 1} OFFSET $${paramCount + 2};
  `;
  const result = await pool.query(dataQuery, [...values, limit, offset]);
  return { rows: result.rows, total };
};

// ── FIND OR CREATE GUEST USER ─────────────────────────────────────────────────

const findOrCreateGuestUser = async (customerName, customerEmail, customerNumber) => {
  // Try to find existing guest by email or phone
  const findQuery = `
    SELECT id, username, email, phone, role
    FROM users
    WHERE (email = $1 OR phone = $2) AND role = 'GUEST'
    LIMIT 1;
  `;
  const existing = await pool.query(findQuery, [customerEmail || '', customerNumber]);
  if (existing.rows.length > 0) return existing.rows[0];

  // Create new guest user. The email (NOT NULL + UNIQUE) must be unique per
  // guest — a bare '' would collide on the second phone-less guest and 500.
  const stamp = Date.now();
  const nonce = crypto.randomBytes(4).toString('hex');
  const email = (customerEmail && customerEmail.trim())
    ? customerEmail.trim()
    : `guest_${stamp}_${nonce}@pinz.local`;
  const username = `guest_${stamp}_${nonce}`;
  const guestQuery = `
    INSERT INTO users (username, email, phone, role, auth_provider)
    VALUES ($1, $2, $3, 'GUEST', 'LOCAL')
    RETURNING id, username, email, phone, role;
  `;
  const result = await pool.query(guestQuery, [username, email, customerNumber]);
  return result.rows[0];
};

// ── DUPLICATE CHECKS (used during registration) ───────────────────────────────

const isEmailTaken = async (email) => {
  const result = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1);', [email]);
  return result.rows.length > 0;
};

const isUsernameTaken = async (username) => {
  const result = await pool.query('SELECT id FROM users WHERE username = $1;', [username]);
  return result.rows.length > 0;
};

const adminUpdateUser = async (id, userData) => {
  const fields = [];
  const values = [];
  let index = 1;

  const allowedUpdates = ['username', 'email', 'phone', 'secondary_phone', 'address', 'full_name', 'gouvernorat', 'delegation', 'role'];

  if (userData.password !== undefined) {
    if (userData.password.length < 8) {
      const err = new Error('Password must be at least 8 characters.');
      err.statusCode = 400;
      throw err;
    }
    fields.push(`password = $${index}`);
    values.push(await bcrypt.hash(userData.password, SALT_ROUNDS));
    index++;
  }

  for (const key of allowedUpdates) {
    if (userData[key] !== undefined) {
      fields.push(`${key} = $${index}`);
      values.push(userData[key] ?? null);
      index++;
    }
  }

  if (fields.length === 0) return null;

  values.push(id);
  const query = `
    UPDATE users
    SET ${fields.join(', ')}
    WHERE id = $${index}
    RETURNING id, username, email, phone, secondary_phone, address, full_name, gouvernorat, delegation, role, auth_provider, created_at;
  `;

  const result = await pool.query(query, values);
  return result.rows[0];
};

// ── PASSWORD RESET ──────────────────────────────────────────────────────────

const RESET_TOKEN_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

// Generate a random 6-digit numeric code (CSPRNG, secure against guessing)
const generateCode = () => {
  return String(crypto.randomInt(100000, 1000000));
};

// Hash a string with SHA-256 for token/code storage
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

// Create a password reset record (token + code) and revoke any previous unused ones
const createResetToken = async (userId) => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const rawCode = generateCode();
  const tokenHash = sha256(rawToken);
  const codeHash = sha256(rawCode);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Revoke any existing unused reset records for this user
    await client.query(
      'UPDATE password_resets SET used = TRUE WHERE user_id = $1 AND used = FALSE',
      [userId]
    );

    const result = await client.query(
      `INSERT INTO password_resets (user_id, token_hash, code_hash, expires_at)
       VALUES ($1, $2, $3, $4)
       RETURNING id, expires_at`,
      [userId, tokenHash, codeHash, expiresAt]
    );

    await client.query('COMMIT');
    return { rawToken, rawCode, expiresAt, recordId: result.rows[0].id };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Find a user by email (returns id, username, email or null)
const findUserByEmail = async (email) => {
  const result = await pool.query(
    'SELECT id, username, email, auth_provider FROM users WHERE LOWER(email) = LOWER($1)',
    [email]
  );
  return result.rows[0] || null;
};

// Verify and consume a reset token (by raw token string)
const consumeResetToken = async (rawToken) => {
  const tokenHash = sha256(rawToken);

  const result = await pool.query(
    `SELECT id, user_id, expires_at, used
     FROM password_resets
     WHERE token_hash = $1 AND used = FALSE
     ORDER BY created_at DESC
     LIMIT 1`,
    [tokenHash]
  );

  const record = result.rows[0];
  if (!record) return { valid: false, reason: 'invalid_token' };
  if (record.used) return { valid: false, reason: 'already_used' };
  if (new Date(record.expires_at) < new Date()) return { valid: false, reason: 'expired' };

  // Mark as used
  await pool.query('UPDATE password_resets SET used = TRUE WHERE id = $1', [record.id]);

  return { valid: true, userId: record.user_id };
};

// Verify and consume a reset code (by raw code string)
const consumeResetCode = async (rawCode) => {
  const codeHash = sha256(rawCode);

  const result = await pool.query(
    `SELECT id, user_id, expires_at, used
     FROM password_resets
     WHERE code_hash = $1 AND used = FALSE
     ORDER BY created_at DESC
     LIMIT 1`,
    [codeHash]
  );

  const record = result.rows[0];
  if (!record) return { valid: false, reason: 'invalid_code' };
  if (record.used) return { valid: false, reason: 'already_used' };
  if (new Date(record.expires_at) < new Date()) return { valid: false, reason: 'expired' };

  // Mark as used
  await pool.query('UPDATE password_resets SET used = TRUE WHERE id = $1', [record.id]);

  return { valid: true, userId: record.user_id };
};

// Verify a reset code WITHOUT consuming it (returns valid + codeId for later consumption)
const verifyResetCode = async (rawCode) => {
  const codeHash = sha256(rawCode);

  const result = await pool.query(
    `SELECT id, user_id, expires_at, used
     FROM password_resets
     WHERE code_hash = $1 AND used = FALSE
     ORDER BY created_at DESC
     LIMIT 1`,
    [codeHash]
  );

  const record = result.rows[0];
  if (!record) return { valid: false, reason: 'invalid_code' };
  if (record.used) return { valid: false, reason: 'already_used' };
  if (new Date(record.expires_at) < new Date()) return { valid: false, reason: 'expired' };

  return { valid: true, codeId: record.id, userId: record.user_id };
};

// Set a new password for a user (no old password check)
const resetUserPassword = async (userId, newPassword) => {
  const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await pool.query('UPDATE users SET password = $1 WHERE id = $2', [newHash, userId]);
};

module.exports = {
  registerUser,
  verifyUserCredentials,
  fetchUserById,
  modifyUserInfo,
  updatePassword,
  deleteUserById,
  fetchUserNotifications,
  isEmailTaken,
  isUsernameTaken,
  fetchAllUsers,
  findOrCreateGuestUser,
  adminUpdateUser,
  createResetToken,
  findUserByEmail,
  consumeResetToken,
  consumeResetCode,
  verifyResetCode,
  resetUserPassword,
};