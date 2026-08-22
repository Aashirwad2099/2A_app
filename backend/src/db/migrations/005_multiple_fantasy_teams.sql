-- Allow multiple fantasy teams per user per match

ALTER TABLE fantasy_teams
  DROP CONSTRAINT IF EXISTS fantasy_teams_user_id_match_id_key;

ALTER TABLE fantasy_teams
  ADD COLUMN IF NOT EXISTS name VARCHAR(64);

UPDATE fantasy_teams
SET name = 'Team 1'
WHERE name IS NULL;

ALTER TABLE fantasy_teams
  ALTER COLUMN name SET DEFAULT 'Team',
  ALTER COLUMN name SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_fantasy_teams_user_match
  ON fantasy_teams (user_id, match_id);
