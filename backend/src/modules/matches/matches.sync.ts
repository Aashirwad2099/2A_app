import { logger } from '../../shared/utils/logger.js';
import { invalidateMatchesCache } from '../../shared/cache/matchesCache.js';
import { syncMatchSquad } from '../fantasy/fantasy.service.js';
import { countMatchPlayers } from '../fantasy/fantasy.repository.js';
import { fetchMatchesByType } from './cricbuzz.client.js';
import { flattenCricbuzzMatches } from './matches.mapper.js';
import * as repo from './matches.repository.js';
import type { MatchSyncType } from './matches.types.js';

async function syncSquadsForMatches(matchIds: number[]): Promise<number> {
  let synced = 0;

  for (const matchId of matchIds) {
    try {
      const existing = await countMatchPlayers(matchId);
      if (existing > 0) continue;

      const result = await syncMatchSquad(matchId, true);
      synced += 1;
      logger.info(`Squad saved for match ${matchId} (${result.synced} players)`);
    } catch (err) {
      logger.warn(
        `Squad sync skipped for match ${matchId}:`,
        err instanceof Error ? err.message : err,
      );
    }
  }

  return synced;
}

export async function syncMatches(
  type: MatchSyncType,
): Promise<{ upserted: number; squadsSynced: number }> {
  const runId = await repo.createSyncRun(type);

  try {
    const payload = await fetchMatchesByType(type);
    const matches = flattenCricbuzzMatches(payload, type);

    for (const match of matches) {
      await repo.upsertMatch(match);
    }

    if (type === 'live') {
      await repo.markNonLiveAsNotLive(matches.map((m) => m.id));
    }

    const squadsSynced = await syncSquadsForMatches(matches.map((m) => m.id));

    await repo.finishSyncRun(runId, 'success', matches.length);
    invalidateMatchesCache();
    logger.info(
      `Cricbuzz ${type} sync complete — ${matches.length} matches upserted, ${squadsSynced} new squads saved`,
    );
    return { upserted: matches.length, squadsSynced };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown sync error';
    await repo.finishSyncRun(runId, 'failed', 0, message);
    logger.error(`Cricbuzz ${type} sync failed:`, message);
    throw err;
  }
}

export async function syncAllMatches(): Promise<{
  live: number;
  upcoming: number;
  squadsSynced: number;
}> {
  let live = 0;
  let upcoming = 0;
  let squadsSynced = 0;

  try {
    const result = await syncMatches('live');
    live = result.upserted;
    squadsSynced += result.squadsSynced;
  } catch {
    // keep serving DB data if live sync fails
  }

  try {
    const result = await syncMatches('upcoming');
    upcoming = result.upserted;
    squadsSynced += result.squadsSynced;
  } catch {
    // keep serving DB data if upcoming sync fails
  }

  return { live, upcoming, squadsSynced };
}
