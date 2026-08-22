-- Cricket matches synced from Cricbuzz (RapidAPI)

CREATE TABLE IF NOT EXISTS cricket_series (
  id              BIGINT PRIMARY KEY,
  name            VARCHAR(255) NOT NULL,
  sport           VARCHAR(32) NOT NULL DEFAULT 'cricket',
  raw             JSONB,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cricket_teams (
  id              BIGINT PRIMARY KEY,
  name            VARCHAR(255) NOT NULL,
  short_name      VARCHAR(32),
  image_id        BIGINT,
  raw             JSONB,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cricket_matches (
  id              BIGINT PRIMARY KEY,
  series_id       BIGINT REFERENCES cricket_series(id) ON DELETE SET NULL,
  match_desc      VARCHAR(255),
  match_format    VARCHAR(32),
  match_type      VARCHAR(64),
  series_name     VARCHAR(255),
  status_text     TEXT,
  state           VARCHAR(64),
  state_code      VARCHAR(32),
  is_live         BOOLEAN NOT NULL DEFAULT FALSE,
  start_time      TIMESTAMPTZ,
  end_time        TIMESTAMPTZ,
  venue_name      VARCHAR(255),
  venue_city      VARCHAR(128),
  team1_id        BIGINT REFERENCES cricket_teams(id) ON DELETE SET NULL,
  team2_id        BIGINT REFERENCES cricket_teams(id) ON DELETE SET NULL,
  team1_score     JSONB,
  team2_score     JSONB,
  context_text    TEXT,
  sport           VARCHAR(32) NOT NULL DEFAULT 'cricket',
  source          VARCHAR(32) NOT NULL DEFAULT 'cricbuzz',
  raw             JSONB,
  last_synced_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cricket_matches_live ON cricket_matches (is_live);
CREATE INDEX IF NOT EXISTS idx_cricket_matches_state ON cricket_matches (state);
CREATE INDEX IF NOT EXISTS idx_cricket_matches_start ON cricket_matches (start_time);
CREATE INDEX IF NOT EXISTS idx_cricket_matches_series ON cricket_matches (series_id);

CREATE TABLE IF NOT EXISTS cricket_sync_runs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sync_type       VARCHAR(32) NOT NULL,
  status          VARCHAR(32) NOT NULL,
  matches_upserted INT NOT NULL DEFAULT 0,
  error_message   TEXT,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at     TIMESTAMPTZ
);
