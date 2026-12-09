CREATE TABLE IF NOT EXISTS customers (
  email text PRIMARY KEY,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY,
  access_hash text NOT NULL UNIQUE,
  customer_email text NOT NULL REFERENCES customers (email),
  customer_name text NOT NULL,
  customer_city text,
  customer_phone text,
  mode text NOT NULL CHECK (mode IN ('test', 'live')),
  quest_slug text NOT NULL,
  quest_title text NOT NULL,
  starts_at timestamptz NOT NULL,
  venue text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  amount integer NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'expired', 'review', 'refunded')),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  provider_link_id text UNIQUE,
  checkout_url text,
  link_claim_until timestamptz,
  last_checked_at timestamptz
);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS customer_city text;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS customer_phone text;

CREATE INDEX IF NOT EXISTS bookings_inventory_idx ON bookings (mode, quest_slug, status);
CREATE INDEX IF NOT EXISTS bookings_reconcile_idx ON bookings (mode, expires_at) WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS payments (
  id text PRIMARY KEY,
  booking_id uuid NOT NULL UNIQUE REFERENCES bookings (id),
  amount integer NOT NULL,
  currency text NOT NULL,
  refunded_amount integer NOT NULL DEFAULT 0,
  captured_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS confirmation_outbox (
  booking_id uuid PRIMARY KEY REFERENCES bookings (id),
  body jsonb NOT NULL,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  first_attempt_at timestamptz,
  attempts integer NOT NULL DEFAULT 0,
  sent_at timestamptz,
  provider_message_id text
);
