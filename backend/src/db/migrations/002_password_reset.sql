-- Password reset sessions (forgot password → OTP → reset)

CREATE TABLE IF NOT EXISTS password_reset_sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token           UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email           VARCHAR(255) NOT NULL,
  otp_hash        TEXT,
  otp_expires_at  TIMESTAMPTZ,
  otp_attempts    INT NOT NULL DEFAULT 0,
  step            VARCHAR(32) NOT NULL DEFAULT 'otp_pending',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at      TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 minutes'),
  CONSTRAINT password_reset_sessions_step_check
    CHECK (step IN ('otp_pending', 'verified', 'completed'))
);

CREATE INDEX IF NOT EXISTS idx_password_reset_sessions_token
  ON password_reset_sessions (token);

CREATE INDEX IF NOT EXISTS idx_password_reset_sessions_user
  ON password_reset_sessions (user_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_password_reset_sessions_email_active
  ON password_reset_sessions (LOWER(email))
  WHERE step <> 'completed';
