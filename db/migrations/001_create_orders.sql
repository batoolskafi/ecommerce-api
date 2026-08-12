-- Orders table — required for the IDOR checks in task 8.
-- This mirrors the schema already present in the project database, so running
-- it on a fresh database produces the same shape the application expects.
--
--   psql "$DATABASE_URL" -f db/migrations/001_create_orders.sql

CREATE TABLE IF NOT EXISTS orders (
  id                BIGSERIAL PRIMARY KEY,
  user_id           BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status            VARCHAR(30) DEFAULT 'pending'
                    CHECK (status IN ('pending', 'confirmed', 'processing',
                                      'shipped', 'delivered', 'cancelled')),
  total_amount      NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  shipping_address  TEXT NOT NULL,
  notes             TEXT,
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
