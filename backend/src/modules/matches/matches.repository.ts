import { query } from '../../config/database.js';
import type { CricbuzzTeamScore } from './matches.types.js';
import type { NormalizedMatch } from './matches.mapper.js';

export interface MatchListRow {
  id: number;
  series_name: string | null;
  match_desc: string | null;
  match_format: string | null;
  status_text: string | null;
  state: string | null;
  is_live: boolean;
  start_time: Date | null;
  venue_name: string | null;
  venue_city: string | null;
  context_text: string | null;
  team1_score: CricbuzzTeamScore | null;
  team2_score: CricbuzzTeamScore | null;
  team1_id: number | null;
  team1_name: string | null;
  team1_short_name: string | null;
  team1_image_id: number | null;
  team2_id: number | null;
  team2_name: string | null;
  team2_short_name: string | null;
  team2_image_id: number | null;
  last_synced_at: Date;
}

export async function upsertTeam(team: NonNullable<NormalizedMatch['team1']>): Promise<void> {
  await query(
    `INSERT INTO cricket_teams (id, name, short_name, image_id, updated_at)
     VALUES ($1, $2, $3, $4, NOW())
     ON CONFLICT (id) DO UPDATE SET
       name = EXCLUDED.name,
       short_name = EXCLUDED.short_name,
       image_id = EXCLUDED.image_id,
       updated_at = NOW()`,
    [team.id, team.name, team.shortName, team.imageId],
  );
}

export async function upsertSeries(seriesId: number, name: string): Promise<void> {
  await query(
    `INSERT INTO cricket_series (id, name, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (id) DO UPDATE SET
       name = EXCLUDED.name,
       updated_at = NOW()`,
    [seriesId, name],
  );
}

export async function upsertMatch(match: NormalizedMatch): Promise<void> {
  if (match.seriesId && match.seriesName) {
    await upsertSeries(match.seriesId, match.seriesName);
  }
  if (match.team1) await upsertTeam(match.team1);
  if (match.team2) await upsertTeam(match.team2);

  await query(
    `INSERT INTO cricket_matches (
      id, series_id, match_desc, match_format, match_type, series_name,
      status_text, state, is_live, start_time, end_time, venue_name, venue_city,
      team1_id, team2_id, team1_score, team2_score, context_text, raw,
      last_synced_at, updated_at
    ) VALUES (
      $1,$2,$3,$4,$5,$6,
      $7,$8,$9,$10,$11,$12,$13,
      $14,$15,$16::jsonb,$17::jsonb,$18,$19::jsonb,
      NOW(), NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      series_id = EXCLUDED.series_id,
      match_desc = EXCLUDED.match_desc,
      match_format = EXCLUDED.match_format,
      match_type = EXCLUDED.match_type,
      series_name = EXCLUDED.series_name,
      status_text = EXCLUDED.status_text,
      state = EXCLUDED.state,
      is_live = EXCLUDED.is_live,
      start_time = EXCLUDED.start_time,
      end_time = EXCLUDED.end_time,
      venue_name = EXCLUDED.venue_name,
      venue_city = EXCLUDED.venue_city,
      team1_id = EXCLUDED.team1_id,
      team2_id = EXCLUDED.team2_id,
      team1_score = EXCLUDED.team1_score,
      team2_score = EXCLUDED.team2_score,
      context_text = EXCLUDED.context_text,
      raw = EXCLUDED.raw,
      last_synced_at = NOW(),
      updated_at = NOW()`,
    [
      match.id,
      match.seriesId,
      match.matchDesc,
      match.matchFormat,
      match.matchType,
      match.seriesName,
      match.statusText,
      match.state,
      match.isLive,
      match.startTime,
      match.endTime,
      match.venueName,
      match.venueCity,
      match.team1?.id ?? null,
      match.team2?.id ?? null,
      JSON.stringify(match.team1Score),
      JSON.stringify(match.team2Score),
      match.contextText,
      JSON.stringify(match.raw),
    ],
  );
}

export async function markNonLiveAsNotLive(liveMatchIds: number[]): Promise<void> {
  if (liveMatchIds.length === 0) {
    await query(`UPDATE cricket_matches SET is_live = FALSE, updated_at = NOW() WHERE is_live = TRUE`);
    return;
  }

  await query(
    `UPDATE cricket_matches
     SET is_live = FALSE, updated_at = NOW()
     WHERE is_live = TRUE
       AND NOT (id = ANY($1::bigint[]))`,
    [liveMatchIds],
  );

  // Completed matches should never stay in the live bucket
  await query(
    `UPDATE cricket_matches
     SET is_live = FALSE, updated_at = NOW()
     WHERE is_live = TRUE
       AND (
         LOWER(COALESCE(state, '')) LIKE '%complete%'
         OR LOWER(COALESCE(state, '')) LIKE '%result%'
       )`,
  );
}

const LIST_SELECT = `
  SELECT
    m.id,
    m.series_name,
    m.match_desc,
    m.match_format,
    m.status_text,
    m.state,
    m.is_live,
    m.start_time,
    m.venue_name,
    m.venue_city,
    m.context_text,
    m.team1_score,
    m.team2_score,
    t1.id AS team1_id,
    t1.name AS team1_name,
    t1.short_name AS team1_short_name,
    t1.image_id AS team1_image_id,
    t2.id AS team2_id,
    t2.name AS team2_name,
    t2.short_name AS team2_short_name,
    t2.image_id AS team2_image_id,
    m.last_synced_at
  FROM cricket_matches m
  LEFT JOIN cricket_teams t1 ON t1.id = m.team1_id
  LEFT JOIN cricket_teams t2 ON t2.id = m.team2_id
`;

const LIVE_WHERE = `m.is_live = TRUE`;

const UPCOMING_WHERE = `
  m.is_live = FALSE
  AND (
    LOWER(COALESCE(m.state, '')) LIKE '%upcoming%'
    OR LOWER(COALESCE(m.state, '')) LIKE '%preview%'
    OR m.start_time > NOW() - INTERVAL '3 hours'
  )
  AND (m.start_time IS NULL OR m.start_time > NOW() - INTERVAL '1 day')
  AND LOWER(COALESCE(m.state, '')) NOT LIKE '%complete%'
  AND LOWER(COALESCE(m.state, '')) NOT LIKE '%result%'
`;

export async function listLiveMatches(limit = 20, offset = 0): Promise<MatchListRow[]> {
  const result = await query<MatchListRow>(
    `${LIST_SELECT}
     WHERE ${LIVE_WHERE}
     ORDER BY m.start_time DESC NULLS LAST
     LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
  return result.rows;
}

export async function countLiveMatches(): Promise<number> {
  const result = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM cricket_matches m WHERE ${LIVE_WHERE}`,
  );
  return parseInt(result.rows[0]?.count ?? '0', 10);
}

export async function listUpcomingMatches(limit = 20, offset = 0): Promise<MatchListRow[]> {
  const result = await query<MatchListRow>(
    `${LIST_SELECT}
     WHERE ${UPCOMING_WHERE}
     ORDER BY m.start_time ASC NULLS LAST
     LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
  return result.rows;
}

export async function countUpcomingMatches(): Promise<number> {
  const result = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM cricket_matches m WHERE ${UPCOMING_WHERE}`,
  );
  return parseInt(result.rows[0]?.count ?? '0', 10);
}

export async function getLatestSyncedAt(): Promise<Date | null> {
  const result = await query<{ last_synced_at: Date | null }>(
    `SELECT MAX(last_synced_at) AS last_synced_at FROM cricket_matches`,
  );
  return result.rows[0]?.last_synced_at ?? null;
}

export async function createSyncRun(syncType: string): Promise<string> {
  const result = await query<{ id: string }>(
    `INSERT INTO cricket_sync_runs (sync_type, status)
     VALUES ($1, 'running')
     RETURNING id`,
    [syncType],
  );
  return result.rows[0].id;
}

export async function finishSyncRun(
  id: string,
  status: 'success' | 'failed',
  matchesUpserted: number,
  errorMessage?: string,
): Promise<void> {
  await query(
    `UPDATE cricket_sync_runs
     SET status = $2,
         matches_upserted = $3,
         error_message = $4,
         finished_at = NOW()
     WHERE id = $1`,
    [id, status, matchesUpserted, errorMessage ?? null],
  );
}
