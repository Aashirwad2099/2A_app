import { logger } from '../../../shared/utils/logger.js';
import { fetchMatchScorecard } from '../../matches/cricbuzz.client.js';
import { scorePlayer } from './points.calculator.js';
import { normalizeMatchFormat } from './points.format.js';
import * as pointsRepo from './points.repository.js';
import { parseScorecardToPlayerStats } from './scorecard.parser.js';
import type { ScorecardResponse } from './scorecard.types.js';
import type { FantasyRole, LineupStatus, PlayerMatchStats } from './points.types.js';

function toStatsInput(row: {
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
}): PlayerMatchStats {
  return {
    runs: row.runs,
    ballsFaced: row.ballsFaced,
    fours: row.fours,
    sixes: row.sixes,
    isOut: row.isOut,
    wickets: row.wickets,
    bowledOrLbwWickets: row.bowledOrLbwWickets,
    maidens: row.maidens,
    dotBalls: row.dotBalls,
    oversBowled: row.oversBowled,
    runsConceded: row.runsConceded,
    catches: row.catches,
    stumpings: row.stumpings,
    runOutsDirect: row.runOutsDirect,
    runOutsShared: row.runOutsShared,
  };
}

export async function syncMatchLivePoints(matchId: number): Promise<{
  matchId: number;
  playersUpdated: number;
  teamsUpdated: number;
}> {
  const matchFormat = await pointsRepo.getMatchFormat(matchId);
  const resolvedFormat = normalizeMatchFormat(matchFormat);
  const knownPlayers = await pointsRepo.listMatchPlayerNames(matchId);
  if (knownPlayers.length === 0) {
    logger.warn(`Live points sync: no squad cached for match ${matchId}`);
  }

  let payload: ScorecardResponse;
  try {
    payload = (await fetchMatchScorecard(matchId)) as ScorecardResponse;
  } catch (err) {
    logger.warn(
      `Live points sync: scorecard fetch failed for ${matchId}:`,
      err instanceof Error ? err.message : err,
    );
    return { matchId, playersUpdated: 0, teamsUpdated: 0 };
  }

  const aggregated = parseScorecardToPlayerStats(payload, knownPlayers);
  const roleByPlayer = new Map(knownPlayers.map((p) => [p.playerId, p.role]));

  const upsertRows = aggregated.map((p) => {
    const role: FantasyRole = roleByPlayer.get(p.playerId) || 'BAT';
    const lineupStatus: LineupStatus = p.appeared ? 'playing_xi' : 'not_playing';
    const scored = scorePlayer({
      format: resolvedFormat,
      role,
      lineupStatus,
      stats: toStatsInput(p),
    });
    return {
      playerId: p.playerId,
      runs: p.runs,
      ballsFaced: p.ballsFaced,
      fours: p.fours,
      sixes: p.sixes,
      isOut: p.isOut,
      wickets: p.wickets,
      bowledOrLbwWickets: p.bowledOrLbwWickets,
      maidens: p.maidens,
      dotBalls: p.dotBalls,
      oversBowled: p.oversBowled,
      runsConceded: p.runsConceded,
      catches: p.catches,
      stumpings: p.stumpings,
      runOutsDirect: p.runOutsDirect,
      runOutsShared: p.runOutsShared,
      lineupStatus,
      fantasyPointsBase: scored.total,
    };
  });

  await pointsRepo.upsertPlayerMatchStats(matchId, upsertRows);

  const statsByPlayer = new Map(upsertRows.map((r) => [r.playerId, r] as const));
  const teams = await pointsRepo.listFantasyTeamsForMatch(matchId);
  let teamsUpdated = 0;

  for (const team of teams) {
    const playerPoints = team.player_ids.map((playerId) => {
      const role: FantasyRole = roleByPlayer.get(playerId) || 'BAT';
      const row = statsByPlayer.get(playerId);
      const lineupStatus: LineupStatus = row ? row.lineupStatus : 'not_playing';
      const stats = row
        ? toStatsInput(row)
        : toStatsInput({
            runs: 0,
            ballsFaced: 0,
            fours: 0,
            sixes: 0,
            isOut: false,
            wickets: 0,
            bowledOrLbwWickets: 0,
            maidens: 0,
            dotBalls: 0,
            oversBowled: 0,
            runsConceded: 0,
            catches: 0,
            stumpings: 0,
            runOutsDirect: 0,
            runOutsShared: 0,
          });

      const scored = scorePlayer({
        format: resolvedFormat,
        role,
        lineupStatus,
        isCaptain: Number(team.captain_player_id) === playerId,
        isViceCaptain: Number(team.vice_captain_player_id) === playerId,
        stats,
      });

      return {
        playerId,
        role,
        lineupStatus,
        points: scored.total,
        breakdown: scored.breakdown,
      };
    });

    const totalPoints = playerPoints.reduce((sum, p) => sum + p.points, 0);
    await pointsRepo.upsertFantasyTeamPoints({
      fantasyTeamId: team.id,
      matchId,
      totalPoints,
      playerPoints,
    });
    teamsUpdated += 1;
  }

  logger.info(
    `Live points sync match=${matchId} format=${resolvedFormat} players=${upsertRows.length} teams=${teamsUpdated}`,
  );

  return {
    matchId,
    playersUpdated: upsertRows.length,
    teamsUpdated,
  };
}

export async function syncAllLiveMatchPoints(): Promise<{
  matches: number;
  playersUpdated: number;
  teamsUpdated: number;
}> {
  const matches = await pointsRepo.listLiveOrRecentlyLiveMatchIds();
  let playersUpdated = 0;
  let teamsUpdated = 0;

  for (const m of matches) {
    const result = await syncMatchLivePoints(m.id);
    playersUpdated += result.playersUpdated;
    teamsUpdated += result.teamsUpdated;
  }

  return { matches: matches.length, playersUpdated, teamsUpdated };
}
