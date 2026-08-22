import { config } from '../../../config/index.js';
import { logger } from '../../../shared/utils/logger.js';
import { syncMatches } from '../../matches/matches.sync.js';
import { syncAllLiveMatchPoints } from './points.sync.js';

let timer: NodeJS.Timeout | null = null;

async function tick(): Promise<void> {
  try {
    await syncMatches('live').catch((err: unknown) => {
      logger.warn(
        'Live match list sync before points failed:',
        err instanceof Error ? err.message : err,
      );
    });
    const result = await syncAllLiveMatchPoints();
    logger.info(
      `Live points tick: matches=${result.matches} players=${result.playersUpdated} teams=${result.teamsUpdated}`,
    );
  } catch (err) {
    logger.warn('Live points scheduler tick failed:', err instanceof Error ? err.message : err);
  }
}

export function startLivePointsScheduler(): void {
  if (!config.cricbuzz.apiKey) {
    logger.warn('RAPIDAPI_KEY missing — live points scheduler not started');
    return;
  }

  const intervalMs = config.matches.pointsSyncSeconds * 1000;
  void tick();
  timer = setInterval(() => void tick(), intervalMs);
  logger.info(
    `Live points scheduler started (every ${config.matches.pointsSyncSeconds}s)`,
  );
}

export function stopLivePointsScheduler(): void {
  if (timer) clearInterval(timer);
  timer = null;
}
