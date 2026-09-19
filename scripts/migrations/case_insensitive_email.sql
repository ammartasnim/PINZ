-- case_insensitive_email.sql
-- Make email uniqueness case-insensitive.
--
-- Two steps (run in order, idempotent):
--   1. Normalize ALL existing emails to trimmed lowercase. Code (userService,
--      registerUser, verifyUserCredentials, findUserByEmail, isEmailTaken) now
--      stores/looks up normalized emails, so this heals historical data.
--   2. Add a functional unique index on LOWER(email) so the DB itself enforces
--      case-insensitive uniqueness, independent of app code.
--
-- If step 1 surfaces duplicates (unique violation 23505), STOP and fix the
-- conflicting rows manually before re-running the index creation. The service
-- code relies on this index; do not skip it.
--
-- NOTE: `email` is NOT NULL in the schema, so the COALESCE guard is only a
-- defensive no-op for hypothetical NULL rows.

BEGIN;

UPDATE users
   SET email = LOWER(BTRIM(email))
 WHERE email <> LOWER(BTRIM(email));

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx
  ON users (LOWER(email));

COMMIT;