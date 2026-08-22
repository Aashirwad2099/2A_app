-- Match-end settlement: room can be settled; entries store rank/prize

ALTER TABLE contest_rooms
  DROP CONSTRAINT IF EXISTS contest_rooms_status_check;

ALTER TABLE contest_rooms
  ADD CONSTRAINT contest_rooms_status_check
  CHECK (status IN ('open', 'full', 'locked', 'cancelled', 'settled'));

ALTER TABLE contest_entries
  ADD COLUMN IF NOT EXISTS rank INT,
  ADD COLUMN IF NOT EXISTS prize_amount NUMERIC(12,2) NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_contest_rooms_settle
  ON contest_rooms (status, match_id)
  WHERE status IN ('locked', 'full');
