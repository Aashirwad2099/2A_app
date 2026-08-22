import {
  MATCHES_CACHE_KEYS,
  matchesCache,
} from '../../shared/cache/matchesCache.js';
import { buildPagination } from '../../shared/responses/apiResponse.js';
import { toMatchCard } from './matches.mapper.js';
import * as repo from './matches.repository.js';
import { syncAllMatches, syncMatches } from './matches.sync.js';
import type { HomeMatchesDto, MatchCardDto, MatchSyncType } from './matches.types.js';

export async function getLiveMatches(page = 1, limit = 10) {
  const offset = (page - 1) * limit;
  const cacheKey = `${MATCHES_CACHE_KEYS.live}:p${page}:l${limit}`;
  const cached = matchesCache.get<{
    items: MatchCardDto[];
    pagination: ReturnType<typeof buildPagination>;
  }>(cacheKey);
  if (cached) return cached;

  const [rows, total] = await Promise.all([
    repo.listLiveMatches(limit, offset),
    repo.countLiveMatches(),
  ]);

  const data = {
    items: rows.map(toMatchCard),
    pagination: buildPagination(page, limit, total),
  };
  matchesCache.set(cacheKey, data);
  return data;
}

export async function getUpcomingMatches(page = 1, limit = 10) {
  const offset = (page - 1) * limit;
  const cacheKey = `${MATCHES_CACHE_KEYS.upcoming}:p${page}:l${limit}`;
  const cached = matchesCache.get<{
    items: MatchCardDto[];
    pagination: ReturnType<typeof buildPagination>;
  }>(cacheKey);
  if (cached) return cached;

  const [rows, total] = await Promise.all([
    repo.listUpcomingMatches(limit, offset),
    repo.countUpcomingMatches(),
  ]);

  const data = {
    items: rows.map(toMatchCard),
    pagination: buildPagination(page, limit, total),
  };
  matchesCache.set(cacheKey, data);
  return data;
}

export async function getHomeMatches(): Promise<
  HomeMatchesDto & { liveTotal: number; upcomingTotal: number }
> {
  const cached = matchesCache.get<HomeMatchesDto & { liveTotal: number; upcomingTotal: number }>(
    MATCHES_CACHE_KEYS.home,
  );
  if (cached) return cached;

  const [live, upcoming, liveTotal, upcomingTotal, syncedAt] = await Promise.all([
    repo.listLiveMatches(10, 0),
    repo.listUpcomingMatches(10, 0),
    repo.countLiveMatches(),
    repo.countUpcomingMatches(),
    repo.getLatestSyncedAt(),
  ]);

  const data = {
    sport: 'cricket' as const,
    live: live.map(toMatchCard),
    upcoming: upcoming.map(toMatchCard),
    liveTotal,
    upcomingTotal,
    syncedAt: syncedAt ? syncedAt.toISOString() : null,
  };

  matchesCache.set(MATCHES_CACHE_KEYS.home, data);
  return data;
}

export async function triggerSync(type?: MatchSyncType) {
  if (type) {
    return syncMatches(type);
  }
  return syncAllMatches();
}
