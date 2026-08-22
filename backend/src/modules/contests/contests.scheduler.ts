import { logger } from '../../shared/utils/logger.js';
import * as joinService from './join.service.js';

const INTERVAL_MS = 60_000;

let timer: NodeJS.Timeout | null = null;

async function tick(): Promise<void> {
  try {
    const result = await joinService.processT30Close();
    if (result.cancelled > 0 || result.locked > 0) {
      logger.info(
        `Contest T-30 job: cancelled=${result.cancelled}, locked=${result.locked}`,
      );
    }
  } catch (err) {
    logger.warn(
      'Contest T-30 job failed:',
      err instanceof Error ? err.message : err,
    );
  }

  try {
    const refunds = await joinService.processMatchCancellationRefunds();
    if (refunds.roomsCancelled > 0) {
      logger.info(
        `Match-cancel refunds: rooms=${refunds.roomsCancelled} entries=${refunds.entriesRefunded} total=${refunds.totalRefunded}`,
      );
    }
  } catch (err) {
    logger.warn(
      'Match-cancel refund job failed:',
      err instanceof Error ? err.message : err,
    );
  }
}

export function startContestT30Scheduler(): void {
  if (timer) return;
  void tick();
  timer = setInterval(() => void tick(), INTERVAL_MS);
  logger.info(`Contest T-30 scheduler started (every ${INTERVAL_MS / 1000}s)`);
}

export function stopContestT30Scheduler(): void {
  if (timer) clearInterval(timer);
  timer = null;
}
