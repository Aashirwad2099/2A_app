-- Wallets + per-match contest rooms / entries

CREATE TABLE IF NOT EXISTS wallets (
  user_id     UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance     NUMERIC(14,2) NOT NULL DEFAULT 0,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT wallets_balance_non_negative CHECK (balance >= 0)
);

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount          NUMERIC(14,2) NOT NULL,
  type            VARCHAR(20) NOT NULL,
  reference_type  VARCHAR(64),
  reference_id    UUID,
  balance_after   NUMERIC(14,2) NOT NULL,
  note            TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT wallet_transactions_type_check CHECK (type IN ('credit', 'debit', 'refund')),
  CONSTRAINT wallet_transactions_amount_positive CHECK (amount > 0)
);

CREATE INDEX IF NOT EXISTS idx_wallet_transactions_user
  ON wallet_transactions (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS contest_rooms (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contest_id      UUID NOT NULL REFERENCES contests(id) ON DELETE RESTRICT,
  match_id        BIGINT NOT NULL REFERENCES cricket_matches(id) ON DELETE CASCADE,
  type            VARCHAR(8) NOT NULL,
  entry_fee       NUMERIC(12,2) NOT NULL,
  winning_prize   NUMERIC(12,2) NOT NULL,
  total_spots     INT NOT NULL,
  prize_type      VARCHAR(20) NOT NULL,
  filled_spots    INT NOT NULL DEFAULT 0,
  status          VARCHAR(20) NOT NULL DEFAULT 'open',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT contest_rooms_type_check CHECK (type IN ('H2H', 'H3H', 'H4H')),
  CONSTRAINT contest_rooms_prize_type_check CHECK (prize_type IN ('guaranteed', 'flexible')),
  CONSTRAINT contest_rooms_status_check CHECK (status IN ('open', 'full', 'locked', 'cancelled')),
  CONSTRAINT contest_rooms_filled_bounds CHECK (filled_spots >= 0 AND filled_spots <= total_spots)
);

CREATE INDEX IF NOT EXISTS idx_contest_rooms_match_contest_status
  ON contest_rooms (match_id, contest_id, status);

CREATE INDEX IF NOT EXISTS idx_contest_rooms_open_fill
  ON contest_rooms (match_id, contest_id, filled_spots)
  WHERE status = 'open';

CREATE TABLE IF NOT EXISTS contest_entries (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id          UUID NOT NULL REFERENCES contest_rooms(id) ON DELETE CASCADE,
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  fantasy_team_id  UUID NOT NULL REFERENCES fantasy_teams(id) ON DELETE RESTRICT,
  entry_fee        NUMERIC(12,2) NOT NULL,
  status           VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT contest_entries_status_check CHECK (status IN ('active', 'refunded', 'settled')),
  CONSTRAINT contest_entries_room_user_unique UNIQUE (room_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_contest_entries_user ON contest_entries (user_id);
CREATE INDEX IF NOT EXISTS idx_contest_entries_room ON contest_entries (room_id);
CREATE INDEX IF NOT EXISTS idx_contest_entries_team ON contest_entries (fantasy_team_id);
