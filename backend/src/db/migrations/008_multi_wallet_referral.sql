-- Split wallets + referral commission + withdrawals

ALTER TABLE wallets
  ADD COLUMN IF NOT EXISTS deposit_balance NUMERIC(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS winning_balance NUMERIC(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS affiliation_balance NUMERIC(14,2) NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'wallets' AND column_name = 'balance'
  ) THEN
    UPDATE wallets SET deposit_balance = balance WHERE deposit_balance = 0 AND balance <> 0;
    ALTER TABLE wallets DROP CONSTRAINT IF EXISTS wallets_balance_non_negative;
    ALTER TABLE wallets DROP COLUMN balance;
  END IF;
END $$;

ALTER TABLE wallets DROP CONSTRAINT IF EXISTS wallets_deposit_non_negative;
ALTER TABLE wallets DROP CONSTRAINT IF EXISTS wallets_winning_non_negative;
ALTER TABLE wallets DROP CONSTRAINT IF EXISTS wallets_affiliation_non_negative;

ALTER TABLE wallets
  ADD CONSTRAINT wallets_deposit_non_negative CHECK (deposit_balance >= 0),
  ADD CONSTRAINT wallets_winning_non_negative CHECK (winning_balance >= 0),
  ADD CONSTRAINT wallets_affiliation_non_negative CHECK (affiliation_balance >= 0);

ALTER TABLE wallet_transactions
  ADD COLUMN IF NOT EXISTS wallet_type VARCHAR(20);

UPDATE wallet_transactions
SET wallet_type = 'deposit'
WHERE wallet_type IS NULL;

ALTER TABLE wallet_transactions
  ALTER COLUMN wallet_type SET NOT NULL,
  ALTER COLUMN wallet_type SET DEFAULT 'deposit';

ALTER TABLE wallet_transactions DROP CONSTRAINT IF EXISTS wallet_transactions_type_check;
ALTER TABLE wallet_transactions
  ADD CONSTRAINT wallet_transactions_type_check
  CHECK (type IN ('credit', 'debit', 'refund', 'convert_out', 'convert_in', 'withdraw'));

ALTER TABLE wallet_transactions DROP CONSTRAINT IF EXISTS wallet_transactions_wallet_type_check;
ALTER TABLE wallet_transactions
  ADD CONSTRAINT wallet_transactions_wallet_type_check
  CHECK (wallet_type IN ('deposit', 'winning', 'affiliation'));

CREATE TABLE IF NOT EXISTS referral_commission_rates (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  referral_code       VARCHAR(32) NOT NULL UNIQUE,
  commission_percent  NUMERIC(5,2) NOT NULL DEFAULT 0,
  is_active           BOOLEAN NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT referral_commission_percent_range CHECK (commission_percent >= 0 AND commission_percent <= 100)
);

CREATE INDEX IF NOT EXISTS idx_referral_rates_code ON referral_commission_rates (referral_code);

CREATE TABLE IF NOT EXISTS referral_commissions (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  referred_user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contest_entry_id     UUID NOT NULL UNIQUE REFERENCES contest_entries(id) ON DELETE CASCADE,
  room_id              UUID NOT NULL REFERENCES contest_rooms(id) ON DELETE CASCADE,
  rake_amount          NUMERIC(14,2) NOT NULL,
  commission_percent   NUMERIC(5,2) NOT NULL,
  commission_amount    NUMERIC(14,2) NOT NULL,
  status               VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at              TIMESTAMPTZ,
  CONSTRAINT referral_commissions_status_check CHECK (status IN ('pending', 'paid', 'void')),
  CONSTRAINT referral_commissions_amounts_non_negative CHECK (
    rake_amount >= 0 AND commission_percent >= 0 AND commission_amount >= 0
  )
);

CREATE INDEX IF NOT EXISTS idx_referral_commissions_room_status
  ON referral_commissions (room_id, status);

CREATE INDEX IF NOT EXISTS idx_referral_commissions_referrer
  ON referral_commissions (referrer_id, status);

CREATE TABLE IF NOT EXISTS withdrawals (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  wallet_type  VARCHAR(20) NOT NULL,
  amount       NUMERIC(14,2) NOT NULL,
  status       VARCHAR(20) NOT NULL DEFAULT 'pending',
  note         TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  CONSTRAINT withdrawals_wallet_type_check CHECK (wallet_type IN ('winning', 'affiliation')),
  CONSTRAINT withdrawals_status_check CHECK (status IN ('pending', 'approved', 'rejected')),
  CONSTRAINT withdrawals_amount_positive CHECK (amount > 0)
);

CREATE INDEX IF NOT EXISTS idx_withdrawals_user ON withdrawals (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_withdrawals_status ON withdrawals (status);
