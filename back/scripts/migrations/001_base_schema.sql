-- 001_base_schema.sql
-- Consolidated FROM-SCRATCH schema for the pinz database.
-- Source of truth: audit-checklist.txt ▸ DATABASE SCHEMA block (verified
-- against the live DB 2026-09-13, additive changes folded in since).
--
-- HOW TO RUN:
--   Open pgAdmin → connect to an EMPTY database → open this file in the Query
--   Tool → Execute. Run top-to-bottom ONCE. It is generally idempotent
--   (IF NOT EXISTS / guard clauses), EXCEPT the `ALTER TYPE ... ADD VALUE`
--   lines, which error on re-run (ignore "already exists" / duplicate errors).
--
-- Do NOT wrap in BEGIN/COMMIT: the `ADD VALUE` statements can't run inside a
-- transaction on older PostgreSQL, and pgAdmin runs with autocommit by default.

-- ── Enums ────────────────────────────────────────────────────────────────
CREATE TYPE role_type AS ENUM ('CLIENT', 'ADMIN');
CREATE TYPE auth_provider_type AS ENUM ('LOCAL', 'GOOGLE', 'GITHUB');
CREATE TYPE order_status_type AS ENUM ('PENDING', 'CONFIRMED', 'DELIVERED', 'CANCELLED');
CREATE TYPE payment_status_type AS ENUM ('PENDING', 'PAID', 'FAILED', 'CANCELLED');
CREATE TYPE payment_method_type AS ENUM ('KONNECT', 'D17_MANUAL', 'CASH');
CREATE TYPE delivery_method_type AS ENUM ('PERSONAL_DELIVERY', 'DELIVERY_SERVICE', 'RAPID_POSTE');
CREATE TYPE order_source_type AS ENUM ('WEBSITE', 'CUSTOM');
CREATE TYPE notif_type AS ENUM ('ORDER_CONFIRMED', 'PAYMENT_CONFIRMED', 'ORDER_DELIVERED', 'NEW_PIN', 'NEW_OFFER', 'NEW_PACK');
-- NOTE: NO 'ORDER_CANCELLED' value here (user decision 2026-09-13). Cancelling
-- an order is handled as a plain status update + customer email, NOT an in-app
-- notification — orderController.changeStatus skips the cancel bell notification.
-- (It previously tried inserting 'ORDER_CANCELLED' → enum violation → 500.)
CREATE TYPE contact_status_type AS ENUM ('UNREAD', 'READ', 'ARCHIVED');

-- ── 1. Pin Packs (Bundles) ───────────────────────────────────────────────
CREATE TABLE pin_packs (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    cover_img VARCHAR(255)
);

-- ── 2. Pin Tags ──────────────────────────────────────────────────────────
CREATE TABLE pin_tags (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL
);

-- ── 3. Main Pins Inventory Table ────────────────────────────────────────
CREATE TABLE pins (
    id SERIAL PRIMARY KEY,
    label VARCHAR(255) NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    thumbnail VARCHAR(255) NOT NULL,
    img VARCHAR(255) NOT NULL,
    description TEXT,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    pack_id INT REFERENCES pin_packs(id) ON DELETE SET NULL
);

-- ── 4. Many-to-Many Join Table: Pins <-> Tags ───────────────────────────
CREATE TABLE pin_tags_join (
    pin_id INT REFERENCES pins(id) ON DELETE CASCADE,
    tag_id INT REFERENCES pin_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (pin_id, tag_id)
);

-- ── 5. Users Table ──────────────────────────────────────────────────────
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    full_name VARCHAR(255),
    password VARCHAR(255),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50), -- Nullable to support seamless OAuth (Google/Github) signups
    secondary_phone VARCHAR(50),
    address TEXT,
    gouvernorat VARCHAR(100),
    delegation VARCHAR(100),
    role role_type NOT NULL DEFAULT 'CLIENT',
    external_id VARCHAR(255),
    auth_provider auth_provider_type NOT NULL DEFAULT 'LOCAL',
    supabase_auth_id UUID UNIQUE
);

-- ── 6. Notification Preferences (Strict 1-to-1 with User) ───────────────
-- Email toggles default FALSE (email_prefs_default_off migration applied);
-- site (in-app) toggles stay TRUE.
CREATE TABLE notification_preferences (
    user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    email_on_order_update BOOLEAN NOT NULL DEFAULT FALSE,
    site_on_order_update BOOLEAN NOT NULL DEFAULT TRUE,
    email_on_new_pin BOOLEAN NOT NULL DEFAULT FALSE,
    site_on_new_pin BOOLEAN NOT NULL DEFAULT TRUE,
    email_on_offers BOOLEAN NOT NULL DEFAULT FALSE,
    site_on_offers BOOLEAN NOT NULL DEFAULT TRUE
);

-- ── 7. Carts Table (1-to-1 with authenticated client users) ─────────────
CREATE TABLE carts (
    id SERIAL PRIMARY KEY,
    user_id INT UNIQUE REFERENCES users(id) ON DELETE CASCADE
);

-- ── 8. Cart Items Table ─────────────────────────────────────────────────
CREATE TABLE cart_items (
    id SERIAL PRIMARY KEY,
    cart_id INT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    pin_id INT NOT NULL REFERENCES pins(id) ON DELETE CASCADE,
    quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0)
);

-- ── 9. Orders Table (Supports both Guest and Authenticated pipelines) ───
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    customer_name VARCHAR(255) NOT NULL,
    customer_number VARCHAR(50) NOT NULL,
    customer_second_num VARCHAR(50),
    customer_email VARCHAR(255) NOT NULL,
    order_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    delivery_method delivery_method_type NOT NULL,
    shipping_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    order_status order_status_type NOT NULL DEFAULT 'PENDING',
    delivery_address TEXT NOT NULL,
    gouvernorat VARCHAR(100) NOT NULL,
    delegation VARCHAR(100) NOT NULL,
    order_source order_source_type NOT NULL DEFAULT 'WEBSITE'
);

-- ── 10. Order Items Table (Immutable historical ledger) ─────────────────
CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    pin_id INT REFERENCES pins(id) ON DELETE SET NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    price_at_purchase NUMERIC(10, 2) NOT NULL,
    pin_label VARCHAR(255) NOT NULL
);

-- ── 11. Payments Table (Decoupled 0..1 relationship from orders) ────────
CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    order_id INT UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL,
    payment_method payment_method_type NOT NULL,
    payment_status payment_status_type NOT NULL DEFAULT 'PENDING',
    payment_date TIMESTAMP,
    reference VARCHAR(255),
    proof VARCHAR(255) -- ALIGNMENT FIX: Added to fulfill the diagram's explicit 'attachProof()' method requirement
);

-- ── 12. Pin Likes Table (Passive admin analytics) ───────────────────────
CREATE TABLE pin_likes (
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    pin_id INT REFERENCES pins(id) ON DELETE CASCADE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, pin_id)
);

-- ── 13. Favorites Table (Active client wishlist interactions) ───────────
CREATE TABLE favorites (
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    pin_id INT REFERENCES pins(id) ON DELETE CASCADE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, pin_id)
);

-- ── 14. Comments Table ──────────────────────────────────────────────────
CREATE TABLE comments (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pin_id INT NOT NULL REFERENCES pins(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ── 15. In-App Bell Notifications Table ─────────────────────────────────
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type notif_type NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    target_id VARCHAR(255),
    target_url VARCHAR(255)
);

-- ── 16. Help Desk Contact Entries Table ─────────────────────────────────
CREATE TABLE contact_entries (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    subject VARCHAR(255),
    message TEXT NOT NULL,
    status contact_status_type NOT NULL DEFAULT 'UNREAD',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ── Column additions / tweaks folded into the base schema ───────────────
ALTER TABLE users ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE pins ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
CREATE INDEX IF NOT EXISTS idx_pins_created_at ON pins (created_at);
ALTER TABLE pins ADD CONSTRAINT unique_pin_label UNIQUE (label);
ALTER TABLE pin_packs ADD CONSTRAINT unique_pack_name UNIQUE (name);
ALTER TABLE pin_packs ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE cart_items ADD CONSTRAINT cart_items_cart_id_pin_id_key UNIQUE (cart_id, pin_id);
ALTER TABLE orders ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- ── Refresh tokens table ────────────────────────────────────────────────
-- Stores a hash of each refresh token (never the raw token) so a stolen DB
-- dump alone can't be used to forge sessions. One row per active session/device.
CREATE TABLE refresh_tokens (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    revoked_at TIMESTAMP -- NULL = still active. Set on rotation or logout.
);

-- Speeds up the lookup-by-hash done on every refresh request
CREATE INDEX idx_refresh_tokens_token_hash ON refresh_tokens(token_hash);

-- Speeds up "log out everywhere" / cleanup queries scoped to a user
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);

-- ── Guest role ──────────────────────────────────────────────────────────
ALTER TYPE role_type ADD VALUE 'GUEST';

-- ── Password resets table ───────────────────────────────────────────────
CREATE TABLE password_resets (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    code_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_password_resets_user_id ON password_resets(user_id);
CREATE INDEX idx_password_resets_token_hash ON password_resets(token_hash);
CREATE INDEX idx_password_resets_code_hash ON password_resets(code_hash);

-- ── Extra delivery method ───────────────────────────────────────────────
ALTER TYPE delivery_method_type ADD VALUE 'HAND_TO_HAND';

-- ── Case-insensitive email uniqueness ───────────────────────────────────
-- Fresh builds are already consistent because app code normalizes on insert
-- (trim + lowercase). The functional index below enforces uniqueness at the
-- DB level, independent of app code.
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (LOWER(email));

-- ONE-TIME DATA REPAIRS that are NOT part of this build (already applied to
-- the live DB — do NOT run on a fresh database):
--
--   restore_local_auth_provider.sql  — restores auth_provider='LOCAL' for users
--     accidentally flipped to 'GOOGLE' whose bcrypt hash was left intact.
--   (UPDATE users SET email = LOWER(BTRIM(email)) pre-index heal for old rows.)