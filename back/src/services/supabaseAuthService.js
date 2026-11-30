const pool = require('../config/db');
const supabase = require('../config/supabase');

// ── VERIFY SUPABASE ACCESS TOKEN ─────────────────────────────────────────────
// The frontend exchanges the Google OAuth code for a Supabase session and sends
// us the session's access_token. We confirm it's a valid Supabase-issued token
// via the Auth API and return the underlying Google identity details.
const verifySupabaseAccessToken = async (accessToken) => {
  const { data, error } = await supabase.auth.getUser(accessToken);

  if (error || !data?.user) {
    throw new Error(error?.message || 'Invalid Supabase session token');
  }

  const user = data.user;
  return {
    id: user.id,
    email: user.email,
    name: user.user_metadata?.full_name || user.user_metadata?.name || null,
    emailVerified: user.email_confirmed_at != null,
  };
};

// ── FIND OR CREATE LOCAL USER ────────────────────────────────────────────────
// After getting the Supabase user info, we either:
//   1. Find existing user by email and return them
//   2. Link an existing LOCAL user to this Google account
//   3. Create a brand new CLIENT user (no password, auth_provider='GOOGLE')
const findOrCreateLocalUser = async ({ email, name, supabaseId, emailVerified }) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Check if a user with this email already exists
    const existingResult = await client.query(
      'SELECT id, username, email, role, auth_provider FROM users WHERE email = $1',
      [email]
    );

    if (existingResult.rows.length > 0) {
      const existingUser = existingResult.rows[0];

      // Already linked to Google — just return them
      if (existingUser.auth_provider === 'GOOGLE') {
        await client.query('COMMIT');
        return { user: existingUser, isNew: false };
      }

      // User registered with password (LOCAL) — link their Google account
      // Keep auth_provider as LOCAL so password login still works; only store
      // the external_id so we know they also authenticated via Google.
      if (existingUser.auth_provider === 'LOCAL') {
        await client.query(
          `UPDATE users SET external_id = $1 WHERE id = $2`,
          [supabaseId, existingUser.id]
        );
        await client.query('COMMIT');
        return { user: existingUser, isNew: false };
      }
    }

    // Brand new user — generate a unique username from the email prefix
    const baseUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    let username = baseUsername || 'user';
    let suffix = 1;
    while (true) {
      const check = await client.query('SELECT id FROM users WHERE username = $1', [username]);
      if (check.rows.length === 0) break;
      username = `${baseUsername}${suffix}`;
      suffix++;
    }

    // Create the new user
    const newUserResult = await client.query(
      `INSERT INTO users (username, email, full_name, auth_provider, external_id, role)
       VALUES ($1, $2, $3, 'GOOGLE', $4, 'CLIENT')
       RETURNING id, username, email, full_name, role, auth_provider`,
      [username, email, name, supabaseId]
    );
    const newUser = newUserResult.rows[0];

    // Seed notification_preferences (same as registerUser)
    await client.query('INSERT INTO notification_preferences (user_id) VALUES ($1)', [newUser.id]);

    await client.query('COMMIT');
    return { user: newUser, isNew: true };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  verifySupabaseAccessToken,
  findOrCreateLocalUser,
};