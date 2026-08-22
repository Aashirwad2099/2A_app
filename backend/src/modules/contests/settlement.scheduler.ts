import { logger } from '../../shared/utils/logger.js';
import * as settlementService from './settlement.service.js';

const INTERVAL_MS = 60_000;

let timer: NodeJS.Timeout | null = null;

async function tick(): Promise<void> {
  try {
    const result = await settlementService.settleCompletedMatchRooms();
    if (result.roomsSettled > 0) {
      logger.info(
        `Contest settlement: rooms=${result.roomsSettled} winnersPaid=${result.winnersPaid} totalPaid=${result.totalPaid}`,
      );
    }
  } catch (err) {
    logger.warn(
      'Contest settlement job failed:',
      err instanceof Error ? err.message : err,
    );
  }
}

export function startContestSettlementScheduler(): void {
  if (timer) return;
  void tick();
  timer = setInterval(() => void tick(), INTERVAL_MS);
  logger.info(`Contest settlement scheduler started (every ${INTERVAL_MS / 1000}s)`);
}

export function stopContestSettlementScheduler(): void {
  if (timer) clearInterval(timer);
  timer = null;
}
