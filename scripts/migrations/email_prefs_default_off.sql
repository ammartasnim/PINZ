-- Email notifications are opt-out by default in the app UX.
-- Change the DB column defaults for the three email toggles to FALSE so newly
-- seeded users (registerUser / OAuth findOrCreateLocalUser) start with email
-- notification OFF. Site (in-app) notifications remain ON by default.
--
-- NOTE: This only changes the DEFAULT for future inserts. To apply to existing
-- rows you can optionally run the UPDATE below (uncomment to execute).

ALTER TABLE notification_preferences
  ALTER COLUMN email_on_order_update SET DEFAULT FALSE,
  ALTER COLUMN email_on_new_pin      SET DEFAULT FALSE,
  ALTER COLUMN email_on_offers       SET DEFAULT FALSE;

-- Optionally apply to existing preference rows that still have the old TRUE default:
-- UPDATE notification_preferences
--    SET email_on_order_update = FALSE,
--        email_on_new_pin = FALSE,
--        email_on_offers = FALSE;
