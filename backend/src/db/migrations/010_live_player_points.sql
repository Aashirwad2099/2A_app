-- Live player stats + fantasy team points (recalculated every ~20 minutes during live matches)

CREATE TABLE IF NOT EXISTS player_match_stats (
  match_id              BIGINT NOT NULL REFERENCES cricket_matches(id) ON DELETE CASCADE,
  player_id             BIGINT NOT NULL,
  runs                  INT NOT NULL DEFAULT 0,
  balls_faced           INT NOT NULL DEFAULT 0,
  fours                 INT NOT NULL DEFAULT 0,
  sixes                 INT NOT NULL DEFAULT 0,
  is_out                BOOLEAN NOT NULL DEFAULT FALSE,
  wickets               INT NOT NULL DEFAULT 0,
  bowled_or_lbw_wickets INT NOT NULL DEFAULT 0,
  maidens               INT NOT NULL DEFAULT 0,
  dot_balls             INT NOT NULL DEFAULT 0,
  overs_bowled          NUMERIC(6,1) NOT NULL DEFAULT 0,
  runs_conceded         INT NOT NULL DEFAULT 0,
  catches               INT NOT NULL DEFAULT 0,
  stumpings             INT NOT NULL DEFAULT 0,
  run_outs_direct       INT NOT NULL DEFAULT 0,
  run_outs_shared       INT NOT NULL DEFAULT 0,
  lineup_status         VARCHAR(20) NOT NULL DEFAULT 'playing_xi',
  fantasy_points_base   NUMERIC(10,2) NOT NULL DEFAULT 0,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (match_id, player_id),
  CONSTRAINT player_match_stats_lineup_check
    CHECK (lineup_status IN ('playing_xi', 'substitute', 'not_playing'))
);

CREATE INDEX IF NOT EXISTS idx_player_match_stats_match
  ON player_match_stats (match_id);

CREATE TABLE IF NOT EXISTS fantasy_team_points (
  fantasy_team_id UUID NOT NULL REFERENCES fantasy_teams(id) ON DELETE CASCADE,
  match_id        BIGINT NOT NULL REFERENCES cricket_matches(id) ON DELETE CASCADE,
  total_points    NUMERIC(12,2) NOT NULL DEFAULT 0,
  player_points   JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (fantasy_team_id),
  CONSTRAINT fantasy_team_points_match_fk CHECK (match_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_fantasy_team_points_match
  ON fantasy_team_points (match_id);

CREATE INDEX IF NOT EXISTS idx_fantasy_team_points_total
  ON fantasy_team_points (match_id, total_points DESC);
