-- Restore auth_provider='LOCAL' for users that were accidentally flipped to
-- 'GOOGLE' by the old Google-link path (auth_provider got overwritten, but the
-- bcrypt password hash was left intact). Their old password keeps working.
-- Run this migration against the pinz database.

UPDATE users
SET auth_provider = 'LOCAL'
WHERE auth_provider = 'GOOGLE'
  AND password IS NOT NULL;