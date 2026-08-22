import { getPool } from '../../config/database.js';
import { logger } from '../../shared/utils/logger.js';
import { walletService } from '../wallet/index.js';
import { syncMatchLivePoints } from '../fantasy/points/points.sync.js';
import * as settlementRepository from './settlement.repository.js';

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Split prize across N winners (ties). Remainder cents go to first winner.
 */
export function splitPrize(totalPrize: number, winnerCount: number): number[] {
  if (winnerCount <= 0) return [];
  if (winnerCount === 1) return [roundMoney(totalPrize)];

  const each = Math.floor((totalPrize * 100) / winnerCount) / 100;
  const amounts = Array.from({ length: winnerCount }, () => each);
  const paid = roundMoney(each * winnerCount);
  const remainder = roundMoney(totalPrize - paid);
  amounts[0] = roundMoney(amounts[0] + remainder);
  return amounts;
}

export async function settleCompletedMatchRooms(): Promise<{
  roomsSettled: number;
  winnersPaid: number;
  totalPaid: number;
}> {
  const client = await getPool().connect();
  let roomsSettled = 0;
  let winnersPaid = 0;
  let totalPaid = 0;
  const pointsSynced = new Set<number>();

  try {
    const rooms = await settlementRepository.listRoomsReadyToSettle(client);

    for (const room of rooms) {
      const matchId = Number(room.match_id);

      if (!pointsSynced.has(matchId)) {
        try {
          await syncMatchLivePoints(matchId);
        } catch (err) {
          logger.warn(
            `Pre-settle points sync failed for match ${matchId}:`,
            err instanceof Error ? err.message : err,
          );
        }
        pointsSynced.add(matchId);
      }

      try {
        await client.query('BEGIN');

        const lock = await client.query<{ status: string; winning_prize: string }>(
          `SELECT status, winning_prize::text
           FROM contest_rooms
           WHERE id = $1
           FOR UPDATE`,
          [room.id],
        );
        const current = lock.rows[0];
        if (!current || !['locked', 'full'].includes(current.status)) {
          await client.query('ROLLBACK');
          continue;
        }

        const entries = await settlementRepository.listActiveEntriesRanked(client, room.id);
        if (entries.length === 0) {
          await settlementRepository.markRoomSettled(client, room.id);
          await client.query('COMMIT');
          roomsSettled += 1;
          continue;
        }

        const topPoints = entries[0].points;
        const winners = entries.filter((e) => e.points === topPoints);
        const prizePool = Number(current.winning_prize);
        const shares = splitPrize(prizePool, winners.length);

        let nextRank = winners.length + 1;
        const prizeByEntry = new Map<string, { rank: number; prize: number }>();

        winners.forEach((w, i) => {
          prizeByEntry.set(w.entryId, { rank: 1, prize: shares[i] ?? 0 });
        });

        for (const e of entries) {
          if (prizeByEntry.has(e.entryId)) continue;
          prizeByEntry.set(e.entryId, { rank: nextRank, prize: 0 });
          nextRank += 1;
        }

        for (const e of entries) {
          const award = prizeByEntry.get(e.entryId) ?? { rank: nextRank, prize: 0 };

          if (award.prize > 0) {
            const alreadyPaid = await settlementRepository.hasPrizeTransaction(
              client,
              e.entryId,
            );
            if (!alreadyPaid) {
              await walletService.creditWinning(client, {
                userId: e.userId,
                amount: award.prize,
                referenceType: 'contest_prize',
                referenceId: e.entryId,
                note: `Contest prize ${room.type} rank ${award.rank} (${topPoints} pts)`,
              });
              winnersPaid += 1;
              totalPaid += award.prize;
            }
          }

          await settlementRepository.markEntrySettled(client, {
            entryId: e.entryId,
            rank: award.rank,
            prizeAmount: award.prize,
          });
        }

        await settlementRepository.markRoomSettled(client, room.id);
        await client.query('COMMIT');
        roomsSettled += 1;
      } catch (err) {
        await client.query('ROLLBACK');
        logger.warn(
          `Settlement failed for room ${room.id}:`,
          err instanceof Error ? err.message : err,
        );
      }
    }
  } finally {
    client.release();
  }

  return { roomsSettled, winnersPaid, totalPaid: roundMoney(totalPaid) };
}
