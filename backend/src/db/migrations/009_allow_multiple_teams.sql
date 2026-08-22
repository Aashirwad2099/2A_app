-- One team per user per contest by default; owner can enable multi-team later

ALTER TABLE contests
  ADD COLUMN IF NOT EXISTS allow_multiple_teams BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN contests.allow_multiple_teams IS
  'When false, a user may join a match contest with only one fantasy team. When true, multiple teams are allowed.';
