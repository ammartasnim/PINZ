// src/services/refreshTokenService.js
const pool = require('../config/db');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const REFRESH_TOKEN_EXPIRY_DAYS = 30;

// We store a SHA-256 hash of the refresh token, never the raw value.
// This way, even if your DB leaks, attackers can't replay sessions from it —
// you can't reverse a hash back into a usable token.
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Generates a new refresh token (a signed JWT, just so it carries the userId
// and has a built-in expiry check), stores its hash, and returns the RAW
// token to be sent to the client. The raw value is never stored anywhere.
// NOTE: a random `jwtid` makes every issuance unique. Without it, signing
// twice for the same user within the same second (e.g. StrictMode double
// requests, or two logins at once) produces identical tokens → identical
// hashes → "duplicate key value violates unique constraint
// refresh_tokens_token_hash_key".
const issueRefreshToken = async (userId) => {
  const rawToken = jwt.sign(
    { id: userId },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: `${REFRESH_TOKEN_EXPIRY_DAYS}d`, jwtid: crypto.randomBytes(16).toString('hex') }
  );

  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3);`,
    [userId, tokenHash, expiresAt]
  );

  return rawToken;
};

// Validates a refresh token presented by the client:
// 1. Verifies the JWT signature/expiry itself
// 2. Looks up its hash in the DB to confirm it hasn't been revoked/rotated already
// Returns the DB row if valid, throws otherwise.
const validateRefreshToken = async (rawToken) => {
  // Step 1: cryptographic validity (signature + expiry baked into the JWT)
  let decoded;
  try {
    decoded = jwt.verify(rawToken, process.env.JWT_REFRESH_SECRET);
  } catch (error) {
    throw new Error('invalid_token');
  }

  // Step 2: check our DB record for this token's hash
  const tokenHash = hashToken(rawToken);
  const result = await pool.query(
    `SELECT * FROM refresh_tokens WHERE token_hash = $1;`,
    [tokenHash]
  );
  const tokenRow = result.rows[0];

  if (!tokenRow) {
    // Token has a valid signature but no matching DB row — this can only
    // happen if it was already rotated away (and the row was deleted/revoked)
    // and someone is replaying an old, used token. Treat as theft.
    throw new Error('reused_token');
  }

  if (tokenRow.revoked_at) {
    // Token exists but was explicitly revoked (logout, or a prior rotation).
    // Same theft signal as above — a legitimate client would never present
    // a token after using or revoking it.
    throw new Error('reused_token');
  }

  if (new Date(tokenRow.expires_at) < new Date()) {
    throw new Error('expired_token');
  }

  return { decoded, tokenRow };
};

// Rotation: invalidate the old token row and issue a brand new one — atomically.
// Called every time /auth/refresh succeeds. The conditional
// `AND revoked_at IS NULL` turns a concurrent double-rotation of the same token
// into a 'reused_token' signal (the second caller finds nothing to revoke),
// which the controller treats as token theft and nukes every session.
const rotateRefreshToken = async (oldTokenRow, userId) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const revokeRes = await client.query(
      `UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND revoked_at IS NULL
       RETURNING id;`,
      [oldTokenRow.id]
    );
    if (revokeRes.rows.length === 0) {
      throw new Error('reused_token');
    }

    const rawToken = jwt.sign(
      { id: userId },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: `${REFRESH_TOKEN_EXPIRY_DAYS}d`, jwtid: crypto.randomBytes(16).toString('hex') }
    );
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    await client.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3);`,
      [userId, tokenHash, expiresAt]
    );

    await client.query('COMMIT');
    return rawToken;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// If reuse is detected, the safest response is to revoke ALL of that user's
// active refresh tokens — forcing every device to log in again. This limits
// the damage window if a token was genuinely stolen.
const revokeAllUserTokens = async (userId) => {
  await pool.query(
    `UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND revoked_at IS NULL;`,
    [userId]
  );
};

// Used by logout — revoke just the one token being presented.
const revokeToken = async (rawToken) => {
  const tokenHash = hashToken(rawToken);
  await pool.query(
    `UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = $1;`,
    [tokenHash]
  );
};

// Optional maintenance helper — call this periodically (e.g. a daily cron)
// to keep the table from growing forever with dead rows.
const deleteExpiredTokens = async () => {
  const result = await pool.query(
    `DELETE FROM refresh_tokens WHERE expires_at < CURRENT_TIMESTAMP;`
  );
  return result.rowCount;
};

module.exports = {
  issueRefreshToken,
  validateRefreshToken,
  rotateRefreshToken,
  revokeAllUserTokens,
  revokeToken,
  deleteExpiredTokens,
};