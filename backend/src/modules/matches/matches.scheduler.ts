import { config } from '../../config/index.js';
import { logger } from '../../shared/utils/logger.js';
import { syncMatches } from './matches.sync.js';

let liveTimer: NodeJS.Timeout | null = null;
let upcomingTimer: NodeJS.Timeout | null = null;

async function safeSync(type: 'live' | 'upcoming'): Promise<void> {
  try {
    await syncMatches(type);
  } catch (err) {
    logger.warn(`Scheduled ${type} sync skipped/failed:`, err instanceof Error ? err.message : err);
  }
}

export function startMatchesSyncScheduler(): void {
  if (!config.cricbuzz.apiKey) {
    logger.warn('RAPIDAPI_KEY missing — match sync scheduler not started');
    return;
  }

  void safeSync('live');
  void safeSync('upcoming');

  liveTimer = setInterval(
    () => void safeSync('live'),
    config.matches.liveSyncSeconds * 1000,
  );

  upcomingTimer = setInterval(
    () => void safeSync('upcoming'),
    config.matches.upcomingSyncSeconds * 1000,
  );

  logger.info(
    `Match sync scheduler started (live=${config.matches.liveSyncSeconds}s, upcoming=${config.matches.upcomingSyncSeconds}s)`,
  );
}

export function stopMatchesSyncScheduler(): void {
  if (liveTimer) clearInterval(liveTimer);
  if (upcomingTimer) clearInterval(upcomingTimer);
  liveTimer = null;
  upcomingTimer = null;
}
