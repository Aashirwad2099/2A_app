import { getPool, query } from '../../config/database.js';
import type {
  FantasyTeamRow,
  MatchPlayerRow,
  MatchRowForFantasy,
  SquadPlayerDto,
} from './fantasy.types.js';

export async function findMatchForFantasy(matchId: number): Promise<MatchRowForFantasy | null> {
  const result = await query<MatchRowForFantasy>(
    `SELECT
       m.id,
       m.series_name,
       m.match_desc,
       m.state,
       m.is_live,
       m.start_time,
       m.team1_id,
       m.team2_id,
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

export async function countMatchPlayers(matchId: number): Promise<number> {
  const result = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM match_players WHERE match_id = $1`,
    [matchId],
  );
  return parseInt(result.rows[0]?.count ?? '0', 10);
}

export async function getLatestPlayerSyncAt(matchId: number): Promise<Date | null> {
  const result = await query<{ updated_at: Date | null }>(
    `SELECT MAX(updated_at) AS updated_at FROM match_players WHERE match_id = $1`,
    [matchId],
  );
  return result.rows[0]?.updated_at ?? null;
}

export async function replaceMatchPlayers(
  matchId: number,
  players: Array<{
    playerId: number;
    teamId: number;
    name: string;
    role: string;
    roleRaw: string | null;
    imageId: number | null;
    isCaptainReal: boolean;
    raw: unknown;
  }>,
): Promise<void> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query(`DELETE FROM match_players WHERE match_id = $1`, [matchId]);

    for (const p of players) {
      await client.query(
        `INSERT INTO match_players (
          match_id, player_id, team_id, name, role, role_raw, image_id, is_captain_real, raw, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb, NOW())`,
        [
          matchId,
          p.playerId,
          p.teamId,
          p.name,
          p.role,
          p.roleRaw,
          p.imageId,
          p.isCaptainReal,
          JSON.stringify(p.raw),
        ],
      );
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function listMatchPlayers(
  matchId: number,
  options: {
    limit?: number;
    offset?: number;
    teamId?: number;
    role?: string;
  } = {},
): Promise<MatchPlayerRow[]> {
  const params: unknown[] = [matchId];
  let where = 'match_id = $1';

  if (options.teamId != null) {
    params.push(options.teamId);
    where += ` AND team_id = $${params.length}`;
  }

  if (options.role) {
    params.push(options.role);
    where += ` AND role = $${params.length}`;
  }

  let sql = `
    SELECT *
    FROM match_players
    WHERE ${where}
    ORDER BY
      CASE role WHEN 'WK' THEN 1 WHEN 'BAT' THEN 2 WHEN 'AR' THEN 3 WHEN 'BOWL' THEN 4 ELSE 5 END,
      name ASC
  `;

  if (options.limit != null) {
    params.push(options.limit);
    sql += ` LIMIT $${params.length}`;
  }
  if (options.offset != null) {
    params.push(options.offset);
    sql += ` OFFSET $${params.length}`;
  }

  const result = await query<MatchPlayerRow>(sql, params);
  return result.rows;
}

export async function countMatchPlayersFiltered(
  matchId: number,
  options: { teamId?: number; role?: string } = {},
): Promise<number> {
  const params: unknown[] = [matchId];
  let where = 'match_id = $1';

  if (options.teamId != null) {
    params.push(options.teamId);
    where += ` AND team_id = $${params.length}`;
  }
  if (options.role) {
    params.push(options.role);
    where += ` AND role = $${params.length}`;
  }

  const result = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM match_players WHERE ${where}`,
    params,
  );
  return parseInt(result.rows[0]?.count ?? '0', 10);
}

export async function listMatchPlayersByIds(
  matchId: number,
  playerIds: number[],
): Promise<MatchPlayerRow[]> {
  if (!playerIds.length) return [];
  const result = await query<MatchPlayerRow>(
    `SELECT *
     FROM match_players
     WHERE match_id = $1
       AND player_id = ANY($2::bigint[])`,
    [matchId, playerIds],
  );
  return result.rows;
}

export async function countUserFantasyTeams(userId: string, matchId: number): Promise<number> {
  const result = await query<{ count: string }>(
    `SELECT COUNT(*)::text AS count
     FROM fantasy_teams
     WHERE user_id = $1 AND match_id = $2`,
    [userId, matchId],
  );
  return parseInt(result.rows[0]?.count ?? '0', 10);
}

export async function listFantasyTeams(
  userId: string,
  matchId: number,
): Promise<FantasyTeamRow[]> {
  const result = await query<FantasyTeamRow>(
    `SELECT *
     FROM fantasy_teams
     WHERE user_id = $1 AND match_id = $2
     ORDER BY created_at ASC`,
    [userId, matchId],
  );
  return result.rows;
}

export async function findFantasyTeamById(
  userId: string,
  matchId: number,
  teamId: string,
): Promise<FantasyTeamRow | null> {
  const result = await query<FantasyTeamRow>(
    `SELECT *
     FROM fantasy_teams
     WHERE id = $1 AND user_id = $2 AND match_id = $3
     LIMIT 1`,
    [teamId, userId, matchId],
  );
  return result.rows[0] ?? null;
}

export async function listFantasyTeamPlayerIds(fantasyTeamId: string): Promise<number[]> {
  const result = await query<{ player_id: string }>(
    `SELECT player_id FROM fantasy_team_players WHERE fantasy_team_id = $1`,
    [fantasyTeamId],
  );
  return result.rows.map((r) => Number(r.player_id));
}

export async function createFantasyTeam(input: {
  userId: string;
  matchId: number;
  name: string;
  captainPlayerId: number;
  viceCaptainPlayerId: number;
  playerIds: number[];
}): Promise<FantasyTeamRow> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');

    const teamResult = await client.query<FantasyTeamRow>(
      `INSERT INTO fantasy_teams (
         user_id, match_id, name, captain_player_id, vice_captain_player_id, status, updated_at
       ) VALUES ($1, $2, $3, $4, $5, 'submitted', NOW())
       RETURNING *`,
      [input.userId, input.matchId, input.name, input.captainPlayerId, input.viceCaptainPlayerId],
    );

    const team = teamResult.rows[0];
    for (const playerId of input.playerIds) {
      await client.query(
        `INSERT INTO fantasy_team_players (fantasy_team_id, player_id)
         VALUES ($1, $2)`,
        [team.id, playerId],
      );
    }

    await client.query('COMMIT');
    return team;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function updateFantasyTeam(input: {
  teamId: string;
  userId: string;
  matchId: number;
  name?: string;
  captainPlayerId: number;
  viceCaptainPlayerId: number;
  playerIds: number[];
}): Promise<FantasyTeamRow> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');

    const teamResult = await client.query<FantasyTeamRow>(
      `UPDATE fantasy_teams
       SET captain_player_id = $4,
           vice_captain_player_id = $5,
           name = COALESCE($6, name),
           status = 'submitted',
           updated_at = NOW()
       WHERE id = $1 AND user_id = $2 AND match_id = $3
       RETURNING *`,
      [
        input.teamId,
        input.userId,
        input.matchId,
        input.captainPlayerId,
        input.viceCaptainPlayerId,
        input.name ?? null,
      ],
    );

    const team = teamResult.rows[0];
    if (!team) {
      throw new Error('FANTASY_TEAM_NOT_FOUND');
    }

    await client.query(`DELETE FROM fantasy_team_players WHERE fantasy_team_id = $1`, [team.id]);

    for (const playerId of input.playerIds) {
      await client.query(
        `INSERT INTO fantasy_team_players (fantasy_team_id, player_id)
         VALUES ($1, $2)`,
        [team.id, playerId],
      );
    }

    await client.query('COMMIT');
    return team;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export function toSquadPlayerDto(
  row: MatchPlayerRow,
  match: MatchRowForFantasy,
): SquadPlayerDto {
  const teamId = Number(row.team_id);
  const isTeam1 = String(match.team1_id) === String(row.team_id);

  return {
    playerId: Number(row.player_id),
    teamId,
    teamName: isTeam1 ? match.team1_name : match.team2_name,
    teamShortName: isTeam1 ? match.team1_short_name : match.team2_short_name,
    name: row.name,
    role: row.role,
    roleRaw: row.role_raw,
    imageId: row.image_id != null ? Number(row.image_id) : null,
    isRealCaptain: row.is_captain_real,
  };
}
