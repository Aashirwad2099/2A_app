-- Auth / users schema for betting_app

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           VARCHAR(255) NOT NULL UNIQUE,
  username        VARCHAR(50)  NOT NULL UNIQUE,
  password_hash   TEXT         NOT NULL,
  referral_code   VARCHAR(32)  NOT NULL UNIQUE,
  referred_by     UUID         REFERENCES users(id) ON DELETE SET NULL,
  email_verified  BOOLEAN      NOT NULL DEFAULT FALSE,
  phone           VARCHAR(20),
  phone_verified  BOOLEAN      NOT NULL DEFAULT FALSE,
  role            VARCHAR(20)  NOT NULL DEFAULT 'user',
  status          VARCHAR(20)  NOT NULL DEFAULT 'active',
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT users_role_check CHECK (role IN ('user', 'admin')),
  CONSTRAINT users_status_check CHECK (status IN ('active', 'suspended', 'deleted'))
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_users_username ON users (LOWER(username));
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON users (referral_code);

-- Multi-step registration before the account is created
CREATE TABLE IF NOT EXISTS registration_sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token           UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  email           VARCHAR(255) NOT NULL,
  password_hash   TEXT NOT NULL,
  referral_code   VARCHAR(32),
  referred_by     UUID REFERENCES users(id) ON DELETE SET NULL,
  username        VARCHAR(50),
  otp_hash        TEXT,
  otp_expires_at  TIMESTAMPTZ,
  otp_attempts    INT NOT NULL DEFAULT 0,
  step            VARCHAR(32) NOT NULL DEFAULT 'credentials',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at      TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '1 hour'),
  CONSTRAINT registration_sessions_step_check
    CHECK (step IN ('credentials', 'username', 'otp_pending', 'completed'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_registration_sessions_email_active
  ON registration_sessions (LOWER(email))
  WHERE step <> 'completed';

CREATE INDEX IF NOT EXISTS idx_registration_sessions_token
  ON registration_sessions (token);
