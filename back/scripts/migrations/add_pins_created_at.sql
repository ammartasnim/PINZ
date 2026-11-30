-- Add a creation timestamp to pins so daily custom-pin usage caps can be
-- counted (custom-pin throttling: 20 images per user per day).
ALTER TABLE pins ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
CREATE INDEX IF NOT EXISTS idx_pins_created_at ON pins (created_at);