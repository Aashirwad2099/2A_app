import type pg from 'pg';
import type { ContestRow } from './contests.types.js';
import type { ContestEntryRow, ContestRoomRow } from './join.types.js';

type Queryable = pg.PoolClient;

export async function findActiveTemplate(
  db: Queryable,
  contestId: string,
): Promise<ContestRow | null> {
  const result = await db.query<ContestRow>(
    `SELECT * FROM contests WHERE id = $1 AND is_active = TRUE LIMIT 1`,
    [contestId],
  );
  return result.rows[0] ?? null;
}

export async function findMatchStartTime(
  db: Queryable,
  matchId: number,
): Promise<{ id: string; start_time: Date | null } | null> {
  const result = await db.query<{ id: string; start_time: Date | null }>(
    `SELECT id::text AS id, start_time FROM cricket_matches WHERE id = $1 LIMIT 1`,
    [matchId],
  );
  return result.rows[0] ?? null;
}

export async function findFantasyTeamForUserMatch(
  db: Queryable,
  input: { teamId: string; userId: string; matchId: number },
): Promise<{ id: string } | null> {
  const result = await db.query<{ id: string }>(
    `SELECT id FROM fantasy_teams
     WHERE id = $1 AND user_id = $2 AND match_id = $3
     LIMIT 1`,
    [input.teamId, input.userId, input.matchId],
  );
  return result.rows[0] ?? null;
}

/** Active fantasy team id already used by this user for match+contest, if any */
export async function findUserJoinedTeamForMatchContest(
  db: Queryable,
  input: { userId: string; matchId: number; contestId: string },
): Promise<{ fantasy_team_id: string } | null> {
  const result = await db.query<{ fantasy_team_id: string }>(
    `SELECT e.fantasy_team_id
     FROM contest_entries e
     INNER JOIN contest_rooms r ON r.id = e.room_id
     WHERE e.user_id = $1
       AND r.match_id = $2
       AND r.contest_id = $3
       AND e.status = 'active'
       AND r.status <> 'cancelled'
     ORDER BY e.created_at ASC
     LIMIT 1`,
    [input.userId, input.matchId, input.contestId],
  );
  return result.rows[0] ?? null;
}

export async function findOpenRoomForUser(
  db: Queryable,
  input: { matchId: number; contestId: string; userId: string },
): Promise<ContestRoomRow | null> {
  const result = await db.query<ContestRoomRow>(
    `SELECT r.*
     FROM contest_rooms r
     WHERE r.match_id = $1
       AND r.contest_id = $2
       AND r.status = 'open'
       AND r.filled_spots < r.total_spots
       AND NOT EXISTS (
         SELECT 1 FROM contest_entries e
         WHERE e.room_id = r.id AND e.user_id = $3 AND e.status = 'active'
       )
     ORDER BY r.filled_spots DESC, r.created_at ASC
     FOR UPDATE OF r SKIP LOCKED
     LIMIT 1`,
    [input.matchId, input.contestId, input.userId],
  );
  return result.rows[0] ?? null;
}

export async function createRoom(
  db: Queryable,
  input: {
    contestId: string;
    matchId: number;
    type: string;
    entryFee: number;
    winningPrize: number;
    totalSpots: number;
    prizeType: string;
  },
): Promise<ContestRoomRow> {
  const result = await db.query<ContestRoomRow>(
    `INSERT INTO contest_rooms (
      contest_id, match_id, type, entry_fee, winning_prize, total_spots, prize_type, filled_spots, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, 0, 'open')
    RETURNING *`,
    [
      input.contestId,
      input.matchId,
      input.type,
      input.entryFee,
      input.winningPrize,
      input.totalSpots,
      input.prizeType,
    ],
  );
  return result.rows[0];
}

export async function addEntryToRoom(
  db: Queryable,
  input: {
    roomId: string;
    userId: string;
    fantasyTeamId: string;
    entryFee: number;
  },
): Promise<{ room: ContestRoomRow; entry: ContestEntryRow }> {
  const entry = await db.query<ContestEntryRow>(
    `INSERT INTO contest_entries (room_id, user_id, fantasy_team_id, entry_fee, status)
     VALUES ($1, $2, $3, $4, 'active')
     RETURNING *`,
    [input.roomId, input.userId, input.fantasyTeamId, input.entryFee],
  );

  const room = await db.query<ContestRoomRow>(
    `UPDATE contest_rooms
     SET filled_spots = filled_spots + 1,
         status = CASE
           WHEN filled_spots + 1 >= total_spots THEN 'full'
           ELSE status
         END,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [input.roomId],
  );

  return { room: room.rows[0], entry: entry.rows[0] };
}

export async function listUserEntriesForMatch(
  db: Queryable,
  userId: string,
  matchId: number,
): Promise<Array<ContestEntryRow & { room: ContestRoomRow }>> {
  const result = await db.query<ContestEntryRow & Record<string, unknown>>(
    `SELECT
       e.id,
       e.room_id,
       e.user_id,
       e.fantasy_team_id,
       e.entry_fee,
       e.status,
       e.rank,
       COALESCE(e.prize_amount, 0) AS prize_amount,
       e.created_at,
       e.updated_at,
       row_to_json(r.*) AS room
     FROM contest_entries e
     INNER JOIN contest_rooms r ON r.id = e.room_id
     WHERE e.user_id = $1 AND r.match_id = $2
     ORDER BY e.created_at DESC`,
    [userId, matchId],
  );

  return result.rows.map((row) => {
    const room = row.room as ContestRoomRow;
    return {
      id: row.id as string,
      room_id: row.room_id as string,
      user_id: row.user_id as string,
      fantasy_team_id: row.fantasy_team_id as string,
      entry_fee: String(row.entry_fee),
      status: row.status as ContestEntryRow['status'],
      rank: row.rank == null ? null : Number(row.rank),
      prize_amount: String(row.prize_amount ?? 0),
      created_at: row.created_at as Date,
      updated_at: row.updated_at as Date,
      room: {
        ...room,
        created_at: new Date(room.created_at),
        updated_at: new Date(room.updated_at),
      },
    };
  });
}

export async function listRoomsToCancelAtT30(db: Queryable): Promise<ContestRoomRow[]> {
  const result = await db.query<ContestRoomRow>(
    `SELECT r.*
     FROM contest_rooms r
     INNER JOIN cricket_matches m ON m.id = r.match_id
     WHERE r.status = 'open'
       AND r.filled_spots = 1
       AND m.start_time IS NOT NULL
       AND m.start_time <= NOW() + INTERVAL '30 minutes'
     FOR UPDATE OF r SKIP LOCKED`,
  );
  return result.rows;
}

export async function listRoomsToLockAtT30(db: Queryable): Promise<ContestRoomRow[]> {
  const result = await db.query<ContestRoomRow>(
    `SELECT r.*
     FROM contest_rooms r
     INNER JOIN cricket_matches m ON m.id = r.match_id
     WHERE r.status IN ('open', 'full')
       AND r.filled_spots >= 2
       AND m.start_time IS NOT NULL
       AND m.start_time <= NOW() + INTERVAL '30 minutes'
     FOR UPDATE OF r SKIP LOCKED`,
  );
  return result.rows;
}

export async function cancelRoomAndGetActiveEntries(
  db: Queryable,
  roomId: string,
): Promise<ContestEntryRow[]> {
  const cancelled = await db.query<ContestRoomRow>(
    `UPDATE contest_rooms
     SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1 AND status = 'open'
     RETURNING *`,
    [roomId],
  );

  if (!cancelled.rows[0]) {
    return [];
  }

  const entries = await db.query<ContestEntryRow>(
    `UPDATE contest_entries
     SET status = 'refunded', updated_at = NOW()
     WHERE room_id = $1 AND status = 'active'
     RETURNING *`,
    [roomId],
  );
  return entries.rows;
}

/**
 * Cancel a room for match cancellation (open / full / locked — not settled).
 * Returns active entries that were moved to refunded.
 */
export async function cancelRoomForMatchCancel(
  db: Queryable,
  roomId: string,
): Promise<ContestEntryRow[]> {
  const cancelled = await db.query<ContestRoomRow>(
    `UPDATE contest_rooms
     SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1 AND status IN ('open', 'full', 'locked')
     RETURNING *`,
    [roomId],
  );

  if (!cancelled.rows[0]) {
    return [];
  }

  const entries = await db.query<ContestEntryRow>(
    `UPDATE contest_entries
     SET status = 'refunded', updated_at = NOW()
     WHERE room_id = $1 AND status = 'active'
     RETURNING *`,
    [roomId],
  );
  return entries.rows;
}

export async function listRoomsForCancelledMatches(
  db: Queryable,
): Promise<ContestRoomRow[]> {
  const result = await db.query<ContestRoomRow>(
    `SELECT r.*
     FROM contest_rooms r
     INNER JOIN cricket_matches m ON m.id = r.match_id
     WHERE r.status IN ('open', 'full', 'locked')
       AND (
         LOWER(COALESCE(m.state, '')) LIKE '%cancel%'
         OR LOWER(COALESCE(m.state, '')) LIKE '%abandon%'
         OR LOWER(COALESCE(m.state, '')) LIKE '%washout%'
         OR LOWER(COALESCE(m.state, '')) LIKE '%wash out%'
         OR LOWER(COALESCE(m.state, '')) LIKE '%no result%'
         OR LOWER(COALESCE(m.status_text, '')) LIKE '%cancel%'
         OR LOWER(COALESCE(m.status_text, '')) LIKE '%abandon%'
         OR LOWER(COALESCE(m.status_text, '')) LIKE '%no result%'
       )
       AND EXISTS (
         SELECT 1 FROM contest_entries e
         WHERE e.room_id = r.id AND e.status = 'active'
       )
     ORDER BY r.updated_at ASC
     LIMIT 100`,
  );
  return result.rows;
}

export async function hasRefundTransaction(
  db: Queryable,
  entryId: string,
): Promise<boolean> {
  const result = await db.query<{ n: string }>(
    `SELECT COUNT(*)::text AS n
     FROM wallet_transactions
     WHERE reference_type = 'contest_entry_refund'
       AND reference_id = $1`,
    [entryId],
  );
  return parseInt(result.rows[0]?.n ?? '0', 10) > 0;
}

export async function lockRoom(db: Queryable, roomId: string): Promise<void> {
  await db.query(
    `UPDATE contest_rooms
     SET status = 'locked', updated_at = NOW()
     WHERE id = $1 AND status IN ('open', 'full')`,
    [roomId],
  );
}

export async function getMatchContestParticipation(
  db: Queryable,
  matchId: number,
  contestId: string,
): Promise<{
  total_participants: string;
  total_rooms: string;
  open_rooms: string;
  filled_spots: string;
}> {
  const result = await db.query<{
    total_participants: string;
    total_rooms: string;
    open_rooms: string;
    filled_spots: string;
  }>(
    `SELECT
       COUNT(DISTINCT e.user_id) FILTER (WHERE e.status = 'active')::text AS total_participants,
       COUNT(DISTINCT r.id)::text AS total_rooms,
       COUNT(DISTINCT r.id) FILTER (WHERE r.status = 'open')::text AS open_rooms,
       COALESCE(SUM(r.filled_spots), 0)::text AS filled_spots
     FROM contest_rooms r
     LEFT JOIN contest_entries e ON e.room_id = r.id
     WHERE r.match_id = $1 AND r.contest_id = $2
       AND r.status <> 'cancelled'`,
    [matchId, contestId],
  );
  return (
    result.rows[0] ?? {
      total_participants: '0',
      total_rooms: '0',
      open_rooms: '0',
      filled_spots: '0',
    }
  );
}

export async function listMatchContestParticipation(
  db: Queryable,
  matchId: number,
): Promise<
  Array<{
    contest_id: string;
    total_participants: string;
    total_rooms: string;
    filled_spots: string;
  }>
> {
  const result = await db.query<{
    contest_id: string;
    total_participants: string;
    total_rooms: string;
    filled_spots: string;
  }>(
    `SELECT
       r.contest_id,
       COUNT(DISTINCT e.user_id) FILTER (WHERE e.status = 'active')::text AS total_participants,
       COUNT(DISTINCT r.id)::text AS total_rooms,
       COALESCE(SUM(r.filled_spots), 0)::text AS filled_spots
     FROM contest_rooms r
     LEFT JOIN contest_entries e ON e.room_id = r.id
     WHERE r.match_id = $1 AND r.status <> 'cancelled'
     GROUP BY r.contest_id`,
    [matchId],
  );
  return result.rows;
}

export type MyContestListRow = ContestEntryRow & {
  room: ContestRoomRow;
  fantasy_team_name: string;
  match_id: string;
  series_name: string | null;
  match_desc: string | null;
  match_state: string | null;
  match_is_live: boolean;
  match_start_time: Date | null;
  match_status_text: string | null;
  team1_name: string | null;
  team1_short_name: string | null;
  team2_name: string | null;
  team2_short_name: string | null;
};

export async function listAllUserContestEntries(
  db: Queryable,
  userId: string,
): Promise<MyContestListRow[]> {
  const result = await db.query<Record<string, unknown>>(
    `SELECT
       e.id,
       e.room_id,
       e.user_id,
       e.fantasy_team_id,
       e.entry_fee,
       e.status,
       e.rank,
       COALESCE(e.prize_amount, 0) AS prize_amount,
       e.created_at,
       e.updated_at,
       row_to_json(r.*) AS room,
       ft.name AS fantasy_team_name,
       m.id::text AS match_id,
       m.series_name,
       m.match_desc,
       m.state AS match_state,
       m.is_live AS match_is_live,
       m.start_time AS match_start_time,
       m.status_text AS match_status_text,
       t1.name AS team1_name,
       t1.short_name AS team1_short_name,
       t2.name AS team2_name,
       t2.short_name AS team2_short_name
     FROM contest_entries e
     INNER JOIN contest_rooms r ON r.id = e.room_id
     INNER JOIN cricket_matches m ON m.id = r.match_id
     INNER JOIN fantasy_teams ft ON ft.id = e.fantasy_team_id
     LEFT JOIN cricket_teams t1 ON t1.id = m.team1_id
     LEFT JOIN cricket_teams t2 ON t2.id = m.team2_id
     WHERE e.user_id = $1
       AND e.status IN ('active', 'settled', 'refunded')
     ORDER BY e.created_at DESC`,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id as string,
    room_id: row.room_id as string,
    user_id: row.user_id as string,
    fantasy_team_id: row.fantasy_team_id as string,
    entry_fee: String(row.entry_fee),
    status: row.status as ContestEntryRow['status'],
    rank: row.rank == null ? null : Number(row.rank),
    prize_amount: String(row.prize_amount ?? 0),
    created_at: row.created_at as Date,
    updated_at: row.updated_at as Date,
    room: row.room as ContestRoomRow,
    fantasy_team_name: String(row.fantasy_team_name),
    match_id: String(row.match_id),
    series_name: (row.series_name as string | null) ?? null,
    match_desc: (row.match_desc as string | null) ?? null,
    match_state: (row.match_state as string | null) ?? null,
    match_is_live: Boolean(row.match_is_live),
    match_start_time: (row.match_start_time as Date | null) ?? null,
    match_status_text: (row.match_status_text as string | null) ?? null,
    team1_name: (row.team1_name as string | null) ?? null,
    team1_short_name: (row.team1_short_name as string | null) ?? null,
    team2_name: (row.team2_name as string | null) ?? null,
    team2_short_name: (row.team2_short_name as string | null) ?? null,
  }));
}

export type RoomParticipantRow = ContestEntryRow & {
  username: string;
  fantasy_team_name: string;
  captain_player_id: string;
  vice_captain_player_id: string;
};

export async function findUserActiveEntryInRoom(
  db: Queryable,
  userId: string,
  roomId: string,
): Promise<ContestEntryRow | null> {
  const result = await db.query<ContestEntryRow>(
    `SELECT e.*
     FROM contest_entries e
     WHERE e.user_id = $1
       AND e.room_id = $2
       AND e.status IN ('active', 'settled', 'refunded')
     ORDER BY e.created_at DESC
     LIMIT 1`,
    [userId, roomId],
  );
  return result.rows[0] ?? null;
}

export async function findRoomById(
  db: Queryable,
  roomId: string,
): Promise<ContestRoomRow | null> {
  const result = await db.query<ContestRoomRow>(
    `SELECT * FROM contest_rooms WHERE id = $1 LIMIT 1`,
    [roomId],
  );
  return result.rows[0] ?? null;
}

export async function findMatchMetaForRoom(
  db: Queryable,
  matchId: number,
): Promise<{
  id: string;
  series_name: string | null;
  match_desc: string | null;
  state: string | null;
  is_live: boolean;
  start_time: Date | null;
  status_text: string | null;
  team1_id: string | null;
  team2_id: string | null;
  team1_name: string | null;
  team1_short_name: string | null;
  team2_name: string | null;
  team2_short_name: string | null;
} | null> {
  const result = await db.query<{
    id: string;
    series_name: string | null;
    match_desc: string | null;
    state: string | null;
    is_live: boolean;
    start_time: Date | null;
    status_text: string | null;
    team1_id: string | null;
    team2_id: string | null;
    team1_name: string | null;
    team1_short_name: string | null;
    team2_name: string | null;
    team2_short_name: string | null;
  }>(
    `SELECT
       m.id::text AS id,
       m.series_name,
       m.match_desc,
       m.state,
       m.is_live,
       m.start_time,
       m.status_text,
       m.team1_id::text AS team1_id,
       m.team2_id::text AS team2_id,
       t1.name AS team1_name,
       t1.short_name AS team1_short_name,
       t2.name AS team2_name,
       t2.short_name AS team2_short_name
     FROM cricket_matches m
     LEFT JOIN cricket_teams t1 ON t1.id = m.team1_id
     LEFT JOIN cricket_teams t2 ON t2.id = m.team2_id
     WHERE m.id = $1
     LIMIT 1`,
    [matchId],
  );
  return result.rows[0] ?? null;
}

export async function listRoomParticipants(
  db: Queryable,
  roomId: string,
): Promise<RoomParticipantRow[]> {
  const result = await db.query<RoomParticipantRow>(
    `SELECT
       e.*,
       u.username,
       ft.name AS fantasy_team_name,
       ft.captain_player_id::text AS captain_player_id,
       ft.vice_captain_player_id::text AS vice_captain_player_id
     FROM contest_entries e
     INNER JOIN users u ON u.id = e.user_id
     INNER JOIN fantasy_teams ft ON ft.id = e.fantasy_team_id
     WHERE e.room_id = $1 AND e.status IN ('active', 'settled', 'refunded')
     ORDER BY e.created_at ASC`,
    [roomId],
  );
  return result.rows;
}

export async function listPlayersForFantasyTeams(
  db: Queryable,
  matchId: number,
  fantasyTeamIds: string[],
): Promise<
  Array<{
    fantasy_team_id: string;
    player_id: string;
    team_id: string;
    name: string;
    role: string;
    role_raw: string | null;
    image_id: string | null;
    is_captain_real: boolean;
  }>
> {
  if (fantasyTeamIds.length === 0) return [];

  const result = await db.query<{
    fantasy_team_id: string;
    player_id: string;
    team_id: string;
    name: string;
    role: string;
    role_raw: string | null;
    image_id: string | null;
    is_captain_real: boolean;
  }>(
    `SELECT
       ftp.fantasy_team_id::text AS fantasy_team_id,
       mp.player_id::text AS player_id,
       mp.team_id::text AS team_id,
       mp.name,
       mp.role,
       mp.role_raw,
       mp.image_id::text AS image_id,
       mp.is_captain_real
     FROM fantasy_team_players ftp
     INNER JOIN match_players mp
       ON mp.player_id = ftp.player_id AND mp.match_id = $1
     WHERE ftp.fantasy_team_id = ANY($2::uuid[])
     ORDER BY mp.name ASC`,
    [matchId, fantasyTeamIds],
  );
  return result.rows;
}
