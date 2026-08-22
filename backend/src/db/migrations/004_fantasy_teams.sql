-- Fantasy team builder tables

CREATE TABLE IF NOT EXISTS match_players (
  id              BIGSERIAL PRIMARY KEY,
  match_id        BIGINT NOT NULL REFERENCES cricket_matches(id) ON DELETE CASCADE,
  player_id       BIGINT NOT NULL,
  team_id         BIGINT NOT NULL,
  name            VARCHAR(255) NOT NULL,
  role            VARCHAR(32) NOT NULL DEFAULT 'BAT',
  role_raw        VARCHAR(64),
  image_id        BIGINT,
  is_captain_real BOOLEAN NOT NULL DEFAULT FALSE,
  credits         NUMERIC(6,2),
  raw             JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (match_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_match_players_match ON match_players (match_id);
CREATE INDEX IF NOT EXISTS idx_match_players_team ON match_players (match_id, team_id);

CREATE TABLE IF NOT EXISTS fantasy_teams (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id               BIGINT NOT NULL REFERENCES cricket_matches(id) ON DELETE CASCADE,
  name                   VARCHAR(64) NOT NULL DEFAULT 'Team',
  captain_player_id      BIGINT NOT NULL,
  vice_captain_player_id BIGINT NOT NULL,
  status                 VARCHAR(20) NOT NULL DEFAULT 'submitted',
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT fantasy_teams_status_check CHECK (status IN ('draft', 'submitted')),
  CONSTRAINT fantasy_teams_captain_diff CHECK (captain_player_id <> vice_captain_player_id)
);

CREATE INDEX IF NOT EXISTS idx_fantasy_teams_match ON fantasy_teams (match_id);
CREATE INDEX IF NOT EXISTS idx_fantasy_teams_user ON fantasy_teams (user_id);
CREATE INDEX IF NOT EXISTS idx_fantasy_teams_user_match ON fantasy_teams (user_id, match_id);

CREATE TABLE IF NOT EXISTS fantasy_team_players (
  fantasy_team_id UUID NOT NULL REFERENCES fantasy_teams(id) ON DELETE CASCADE,
  player_id       BIGINT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (fantasy_team_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_fantasy_team_players_player
  ON fantasy_team_players (player_id);
