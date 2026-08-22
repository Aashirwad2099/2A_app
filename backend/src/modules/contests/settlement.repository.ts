import type pg from 'pg';
import type { ContestRoomRow } from './join.types.js';

type Queryable = pg.PoolClient;

export interface SettleableRoomRow extends ContestRoomRow {
  match_state: string | null;
  match_is_live: boolean;
}

export interface RankedEntryRow {
  entryId: string;
  userId: string;
  fantasyTeamId: string;
  points: number;
  createdAt: Date;
}

/** Locked/full rooms on completed matches that still have active entries */
export async function listRoomsReadyToSettle(db: Queryable): Promise<SettleableRoomRow[]> {
  const result = await db.query<SettleableRoomRow>(
    `SELECT r.*, m.state AS match_state, m.is_live AS match_is_live
     FROM contest_rooms r
     INNER JOIN cricket_matches m ON m.id = r.match_id
     WHERE r.status IN ('locked', 'full')
       AND r.filled_spots >= 2
       AND (
         LOWER(COALESCE(m.state, '')) LIKE '%complete%'
         OR LOWER(COALESCE(m.state, '')) LIKE '%result%'
       )
       AND LOWER(COALESCE(m.state, '')) NOT LIKE '%cancel%'
       AND LOWER(COALESCE(m.state, '')) NOT LIKE '%abandon%'
       AND LOWER(COALESCE(m.state, '')) NOT LIKE '%wash%'
       AND LOWER(COALESCE(m.state, '')) NOT LIKE '%no result%'
       AND LOWER(COALESCE(m.state, '')) NOT LIKE '%noresult%'
       AND EXISTS (
         SELECT 1 FROM contest_entries e
         WHERE e.room_id = r.id AND e.status = 'active'
       )
     ORDER BY r.updated_at ASC
     LIMIT 50`,
  );
  return result.rows;
}

export async function listActiveEntriesRanked(
  db: Queryable,
  roomId: string,
): Promise<RankedEntryRow[]> {
  const result = await db.query<{
    entry_id: string;
    user_id: string;
    fantasy_team_id: string;
    created_at: Date;
    points: string | null;
  }>(
    `SELECT
       e.id AS entry_id,
       e.user_id,
       e.fantasy_team_id,
       e.created_at,
       COALESCE(ftp.total_points, 0)::text AS points
     FROM contest_entries e
     LEFT JOIN fantasy_team_points ftp ON ftp.fantasy_team_id = e.fantasy_team_id
     WHERE e.room_id = $1 AND e.status = 'active'
     ORDER BY COALESCE(ftp.total_points, 0) DESC, e.created_at ASC`,
    [roomId],
  );

  return result.rows.map((r) => ({
    entryId: r.entry_id,
    userId: r.user_id,
    fantasyTeamId: r.fantasy_team_id,
    points: Number(r.points ?? 0),
    createdAt: r.created_at,
  }));
}

export async function markEntrySettled(
  db: Queryable,
  input: { entryId: string; rank: number; prizeAmount: number },
): Promise<void> {
  await db.query(
    `UPDATE contest_entries
     SET status = 'settled',
         rank = $2,
         prize_amount = $3,
         updated_at = NOW()
     WHERE id = $1 AND status = 'active'`,
    [input.entryId, input.rank, input.prizeAmount],
  );
}

export async function markRoomSettled(db: Queryable, roomId: string): Promise<void> {
  await db.query(
    `UPDATE contest_rooms
     SET status = 'settled', updated_at = NOW()
     WHERE id = $1 AND status IN ('locked', 'full')`,
    [roomId],
  );
}

export async function hasPrizeTransaction(db: Queryable, entryId: string): Promise<boolean> {
  const result = await db.query<{ n: string }>(
    `SELECT COUNT(*)::text AS n
     FROM wallet_transactions
     WHERE reference_type = 'contest_prize'
       AND reference_id = $1`,
    [entryId],
  );
  return parseInt(result.rows[0]?.n ?? '0', 10) > 0;
}
