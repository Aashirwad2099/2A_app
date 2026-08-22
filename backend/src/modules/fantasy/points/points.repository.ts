import { query } from '../../../config/database.js';
import type { FantasyRole, LineupStatus } from './points.types.js';

export interface PlayerMatchStatsRow {
  match_id: string;
  player_id: string;
  runs: number;
  balls_faced: number;
  fours: number;
  sixes: number;
  is_out: boolean;
  wickets: number;
  bowled_or_lbw_wickets: number;
  maidens: number;
  dot_balls: number;
  overs_bowled: string;
  runs_conceded: number;
  catches: number;
  stumpings: number;
  run_outs_direct: number;
  run_outs_shared: number;
  lineup_status: LineupStatus;
  fantasy_points_base: string;
  updated_at: Date;
}

export async function getMatchFormat(matchId: number): Promise<string | null> {
  const result = await query<{ match_format: string | null }>(
    `SELECT match_format FROM cricket_matches WHERE id = $1 LIMIT 1`,
    [matchId],
  );
  return result.rows[0]?.match_format ?? null;
}

export async function listLiveOrRecentlyLiveMatchIds(): Promise<
  Array<{ id: number; match_format: string | null; state: string | null; is_live: boolean }>
> {
  const result = await query<{
    id: string;
    match_format: string | null;
    state: string | null;
    is_live: boolean;
  }>(
    `SELECT id::text AS id, match_format, state, is_live
     FROM cricket_matches
     WHERE is_live = TRUE
        OR (
          LOWER(COALESCE(state, '')) LIKE '%progress%'
          OR LOWER(COALESCE(state, '')) LIKE '%live%'
          OR LOWER(COALESCE(state, '')) LIKE '%innings%'
          OR LOWER(COALESCE(state, '')) LIKE '%stumps%'
        )
        OR (
          -- keep scoring recently finished matches for a short window
          LOWER(COALESCE(state, '')) LIKE '%complete%'
          AND updated_at > NOW() - INTERVAL '6 hours'
        )
     ORDER BY is_live DESC, start_time DESC NULLS LAST
     LIMIT 30`,
  );
  return result.rows.map((r) => ({
    id: Number(r.id),
    match_format: r.match_format,
    state: r.state,
    is_live: r.is_live,
  }));
}

export async function listMatchPlayerNames(
  matchId: number,
): Promise<Array<{ playerId: number; name: string; role: FantasyRole }>> {
  const result = await query<{ player_id: string; name: string; role: FantasyRole }>(
    `SELECT player_id::text AS player_id, name, role
     FROM match_players
     WHERE match_id = $1`,
    [matchId],
  );
  return result.rows.map((r) => ({
    playerId: Number(r.player_id),
    name: r.name,
    role: r.role,
  }));
}

export async function upsertPlayerMatchStats(
  matchId: number,
  rows: Array<{
    playerId: number;
    runs: number;
    ballsFaced: number;
    fours: number;
    sixes: number;
    isOut: boolean;
    wickets: number;
    bowledOrLbwWickets: number;
    maidens: number;
    dotBalls: number;
    oversBowled: number;
    runsConceded: number;
    catches: number;
    stumpings: number;
    runOutsDirect: number;
    runOutsShared: number;
    lineupStatus: LineupStatus;
    fantasyPointsBase: number;
  }>,
): Promise<void> {
  for (const r of rows) {
    await query(
      `INSERT INTO player_match_stats (
         match_id, player_id, runs, balls_faced, fours, sixes, is_out,
         wickets, bowled_or_lbw_wickets, maidens, dot_balls, overs_bowled, runs_conceded,
         catches, stumpings, run_outs_direct, run_outs_shared,
         lineup_status, fantasy_points_base, updated_at
       ) VALUES (
         $1,$2,$3,$4,$5,$6,$7,
         $8,$9,$10,$11,$12,$13,
         $14,$15,$16,$17,
         $18,$19, NOW()
       )
       ON CONFLICT (match_id, player_id) DO UPDATE SET
         runs = EXCLUDED.runs,
         balls_faced = EXCLUDED.balls_faced,
         fours = EXCLUDED.fours,
         sixes = EXCLUDED.sixes,
         is_out = EXCLUDED.is_out,
         wickets = EXCLUDED.wickets,
         bowled_or_lbw_wickets = EXCLUDED.bowled_or_lbw_wickets,
         maidens = EXCLUDED.maidens,
         dot_balls = EXCLUDED.dot_balls,
         overs_bowled = EXCLUDED.overs_bowled,
         runs_conceded = EXCLUDED.runs_conceded,
         catches = EXCLUDED.catches,
         stumpings = EXCLUDED.stumpings,
         run_outs_direct = EXCLUDED.run_outs_direct,
         run_outs_shared = EXCLUDED.run_outs_shared,
         lineup_status = EXCLUDED.lineup_status,
         fantasy_points_base = EXCLUDED.fantasy_points_base,
         updated_at = NOW()`,
      [
        matchId,
        r.playerId,
        r.runs,
        r.ballsFaced,
        r.fours,
        r.sixes,
        r.isOut,
        r.wickets,
        r.bowledOrLbwWickets,
        r.maidens,
        r.dotBalls,
        r.oversBowled,
        r.runsConceded,
        r.catches,
        r.stumpings,
        r.runOutsDirect,
        r.runOutsShared,
        r.lineupStatus,
        r.fantasyPointsBase,
      ],
    );
  }
}

export async function listPlayerMatchStats(matchId: number): Promise<PlayerMatchStatsRow[]> {
  const result = await query<PlayerMatchStatsRow>(
    `SELECT * FROM player_match_stats WHERE match_id = $1`,
    [matchId],
  );
  return result.rows;
}

export async function listFantasyTeamsForMatch(matchId: number): Promise<
  Array<{
    id: string;
    user_id: string;
    name: string;
    captain_player_id: string;
    vice_captain_player_id: string;
    player_ids: number[];
  }>
> {
  const teams = await query<{
    id: string;
    user_id: string;
    name: string;
    captain_player_id: string;
    vice_captain_player_id: string;
  }>(
    `SELECT id, user_id, name, captain_player_id::text, vice_captain_player_id::text
     FROM fantasy_teams
     WHERE match_id = $1`,
    [matchId],
  );

  const out = [];
  for (const t of teams.rows) {
    const players = await query<{ player_id: string }>(
      `SELECT player_id::text AS player_id FROM fantasy_team_players WHERE fantasy_team_id = $1`,
      [t.id],
    );
    out.push({
      ...t,
      player_ids: players.rows.map((p) => Number(p.player_id)),
    });
  }
  return out;
}

export async function upsertFantasyTeamPoints(input: {
  fantasyTeamId: string;
  matchId: number;
  totalPoints: number;
  playerPoints: unknown;
}): Promise<void> {
  await query(
    `INSERT INTO fantasy_team_points (fantasy_team_id, match_id, total_points, player_points, updated_at)
     VALUES ($1, $2, $3, $4::jsonb, NOW())
     ON CONFLICT (fantasy_team_id) DO UPDATE SET
       match_id = EXCLUDED.match_id,
       total_points = EXCLUDED.total_points,
       player_points = EXCLUDED.player_points,
       updated_at = NOW()`,
    [
      input.fantasyTeamId,
      input.matchId,
      input.totalPoints,
      JSON.stringify(input.playerPoints),
    ],
  );
}

export async function getFantasyTeamPoints(
  fantasyTeamId: string,
): Promise<{ total_points: string; player_points: unknown; updated_at: Date } | null> {
  const result = await query<{
    total_points: string;
    player_points: unknown;
    updated_at: Date;
  }>(
    `SELECT total_points::text, player_points, updated_at
     FROM fantasy_team_points
     WHERE fantasy_team_id = $1
     LIMIT 1`,
    [fantasyTeamId],
  );
  return result.rows[0] ?? null;
}

export async function listFantasyTeamPointsForMatch(
  matchId: number,
): Promise<Array<{ fantasy_team_id: string; total_points: string; updated_at: Date }>> {
  const result = await query<{
    fantasy_team_id: string;
    total_points: string;
    updated_at: Date;
  }>(
    `SELECT fantasy_team_id, total_points::text, updated_at
     FROM fantasy_team_points
     WHERE match_id = $1`,
    [matchId],
  );
  return result.rows;
}
