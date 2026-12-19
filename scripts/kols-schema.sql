-- KOL profiles for feyber.asia
CREATE TABLE IF NOT EXISTS kol_profiles (
  id uuid PRIMARY KEY,
  nickname text NOT NULL,
  category text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CONSTRAINT kol_profiles_status_check CHECK (status IN ('pending', 'approved')),
  avatar text NOT NULL DEFAULT 'orbit'
    CONSTRAINT kol_profiles_avatar_check CHECK (avatar IN ('orbit', 'amber', 'prism', 'nova', 'mint', 'grid', 'mono', 'sun')),
  bio text,
  socials jsonb NOT NULL DEFAULT '[]'::jsonb,
  rates jsonb NOT NULL DEFAULT '{}'::jsonb,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Migrasi untuk instalasi lama yang belum punya kolom status/avatar.
ALTER TABLE kol_profiles
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending';

ALTER TABLE kol_profiles
  ADD COLUMN IF NOT EXISTS avatar text NOT NULL DEFAULT 'orbit';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'kol_profiles_avatar_check'
      AND conrelid = 'kol_profiles'::regclass
  ) THEN
    ALTER TABLE kol_profiles
      ADD CONSTRAINT kol_profiles_avatar_check
      CHECK (avatar IN ('orbit', 'amber', 'prism', 'nova', 'mint', 'grid', 'mono', 'sun'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'kol_profiles_status_check'
      AND conrelid = 'kol_profiles'::regclass
  ) THEN
    ALTER TABLE kol_profiles
      ADD CONSTRAINT kol_profiles_status_check
      CHECK (status IN ('pending', 'approved'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS kol_profiles_status_idx
  ON kol_profiles (status);

-- Nickname dipakai sebagai username; unik case-insensitive.
CREATE UNIQUE INDEX IF NOT EXISTS kol_profiles_nickname_key
  ON kol_profiles (lower(btrim(nickname)));

CREATE INDEX IF NOT EXISTS kol_profiles_nickname_alpha
  ON kol_profiles (lower(nickname));

-- Rate limit fixed-window, disimpan di Postgres supaya konsisten antar instance.
CREATE TABLE IF NOT EXISTS kol_rate_limits (
  key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  count integer NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS kol_rate_limits_window_start_idx
  ON kol_rate_limits (window_start);

-- Nonce ALTCHA yang sudah dipakai (cegah replay payload).
CREATE TABLE IF NOT EXISTS kol_altcha_used (
  nonce text PRIMARY KEY,
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS kol_altcha_used_expires_at_idx
  ON kol_altcha_used (expires_at);
