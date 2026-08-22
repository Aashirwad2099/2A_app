import NodeCache from 'node-cache';
import { config } from '../../config/index.js';

export const matchesCache = new NodeCache({
  stdTTL: config.matches.cacheTtlSeconds,
  checkperiod: Math.max(10, Math.floor(config.matches.cacheTtlSeconds / 2)),
  useClones: false,
});

export const MATCHES_CACHE_KEYS = {
  home: 'matches:home:cricket',
  live: 'matches:live:cricket',
  upcoming: 'matches:upcoming:cricket',
} as const;

export function invalidateMatchesCache(): void {
  const keys = matchesCache.keys().filter((key) => key.startsWith('matches:'));
  if (keys.length) matchesCache.del(keys);
}
