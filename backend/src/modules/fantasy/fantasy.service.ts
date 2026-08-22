import { AppError } from '../../shared/errors/AppError.js';
import { fetchMatchTeamPlayers } from '../matches/cricbuzz.client.js';
import { flattenTeamPlayers, normalizeFantasyRole } from './fantasy.mapper.js';
import * as repo from './fantasy.repository.js';
import type {
  FantasyRole,
  FantasyTeamDto,
  FantasyTeamRow,
  MatchRowForFantasy,
  SaveFantasyTeamInput,
  SquadPlayerDto,
} from './fantasy.types.js';

const SQUAD_STALE_MS = 12 * 60 * 60 * 1000;
const MAX_TEAMS_PER_MATCH = 20;

function assertMatchEditable(match: MatchRowForFantasy): void {
  const state = (match.state || '').toLowerCase();

  if (state.includes('complete') || state.includes('result')) {
    throw AppError.badRequest('Cannot edit team for a completed match');
  }

  if (state.includes('preview') || state.includes('upcoming')) {
    return;
  }

  if (match.start_time && match.start_time.getTime() > Date.now()) {
    return;
  }

  if (
    match.is_live ||
    state.includes('progress') ||
    state.includes('live') ||
    state.includes('stumps') ||
    state.includes('innings')
  ) {
    throw AppError.badRequest('Team changes are locked after the match starts');
  }
}

async function toFantasyTeamDto(
  match: MatchRowForFantasy,
  team: FantasyTeamRow,
): Promise<FantasyTeamDto> {
  const playerIds = await repo.listFantasyTeamPlayerIds(team.id);
  const rows = await repo.listMatchPlayersByIds(Number(match.id), playerIds);

  return {
    id: team.id,
    matchId: Number(match.id),
    name: team.name,
    captainPlayerId: Number(team.captain_player_id),
    viceCaptainPlayerId: Number(team.vice_captain_player_id),
    status: team.status,
    players: rows.map((row) => repo.toSquadPlayerDto(row, match)),
    updatedAt: team.updated_at.toISOString(),
  };
}

async function validateTeamSelection(
  matchId: number,
  input: SaveFantasyTeamInput,
): Promise<void> {
  const uniqueIds = [...new Set(input.playerIds)];
  if (uniqueIds.length !== 11) {
    throw AppError.badRequest('Select exactly 11 unique players');
  }

  if (
    !uniqueIds.includes(input.captainPlayerId) ||
    !uniqueIds.includes(input.viceCaptainPlayerId)
  ) {
    throw AppError.badRequest('Captain and vice-captain must be in your selected XI');
  }

  if (input.captainPlayerId === input.viceCaptainPlayerId) {
    throw AppError.badRequest('Captain and vice-captain must be different');
  }

  let count = await repo.countMatchPlayers(matchId);
  if (count === 0) {
    await syncMatchSquad(matchId, true);
  }

  const selected = await repo.listMatchPlayersByIds(matchId, uniqueIds);
  if (selected.length !== 11) {
    throw AppError.badRequest('One or more selected players are not in this match squad');
  }
}

export async function syncMatchSquad(matchId: number, force = false): Promise<{ synced: number }> {
  const match = await repo.findMatchForFantasy(matchId);
  if (!match) throw AppError.notFound('Match not found');
  if (!match.team1_id || !match.team2_id) {
    throw AppError.badRequest('Match teams are not available yet');
  }

  const existing = await repo.countMatchPlayers(matchId);
  const lastSync = await repo.getLatestPlayerSyncAt(matchId);
  const isFresh =
    existing > 0 && lastSync != null && Date.now() - lastSync.getTime() < SQUAD_STALE_MS;

  if (!force && isFresh) {
    return { synced: existing };
  }

  const [team1Payload, team2Payload] = await Promise.all([
    fetchMatchTeamPlayers(matchId, match.team1_id),
    fetchMatchTeamPlayers(matchId, match.team2_id),
  ]);

  const team1Players = flattenTeamPlayers(team1Payload).map((p) => ({
    playerId: Number(p.id),
    teamId: Number(match.team1_id),
    name: p.name || 'Unknown',
    role: normalizeFantasyRole(p.role, p.keeper),
    roleRaw: p.role ?? null,
    imageId: p.faceimageid ?? p.faceImageId ?? p.imageId ?? null,
    isCaptainReal: Boolean(p.captain),
    raw: p,
  }));

  const team2Players = flattenTeamPlayers(team2Payload).map((p) => ({
    playerId: Number(p.id),
    teamId: Number(match.team2_id),
    name: p.name || 'Unknown',
    role: normalizeFantasyRole(p.role, p.keeper),
    roleRaw: p.role ?? null,
    imageId: p.faceimageid ?? p.faceImageId ?? p.imageId ?? null,
    isCaptainReal: Boolean(p.captain),
    raw: p,
  }));

  const merged = [...team1Players, ...team2Players].filter(
    (p) => Number.isFinite(p.playerId) && p.playerId > 0 && p.name,
  );

  if (merged.length < 11) {
    throw AppError.badRequest('Squad data is incomplete for this match. Try again later.');
  }

  await repo.replaceMatchPlayers(matchId, merged);
  return { synced: merged.length };
}

export async function getMatchSquad(
  matchId: number,
  options: {
    page?: number;
    limit?: number;
    teamId?: number;
    role?: FantasyRole;
  } = {},
): Promise<{
  match: {
    id: number;
    seriesName: string | null;
    matchDesc: string | null;
    startTime: string | null;
    isEditable: boolean;
    team1: { id: number; name: string | null; shortName: string | null } | null;
    team2: { id: number; name: string | null; shortName: string | null } | null;
  };
  players: SquadPlayerDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  const match = await repo.findMatchForFantasy(matchId);
  if (!match) throw AppError.notFound('Match not found');

  const count = await repo.countMatchPlayers(matchId);
  if (count === 0) {
    await syncMatchSquad(matchId, true);
  }

  const page = options.page ?? 1;
  const limit = options.limit ?? 20;
  const offset = (page - 1) * limit;
  const filters = { teamId: options.teamId, role: options.role };

  const [rows, total] = await Promise.all([
    repo.listMatchPlayers(matchId, { ...filters, limit, offset }),
    repo.countMatchPlayersFiltered(matchId, filters),
  ]);
  const players = rows.map((row) => repo.toSquadPlayerDto(row, match));

  let isEditable = true;
  try {
    assertMatchEditable(match);
  } catch {
    isEditable = false;
  }

  return {
    match: {
      id: Number(match.id),
      seriesName: match.series_name,
      matchDesc: match.match_desc,
      startTime: match.start_time ? match.start_time.toISOString() : null,
      isEditable,
      team1: match.team1_id
        ? {
            id: Number(match.team1_id),
            name: match.team1_name,
            shortName: match.team1_short_name,
          }
        : null,
      team2: match.team2_id
        ? {
            id: Number(match.team2_id),
            name: match.team2_name,
            shortName: match.team2_short_name,
          }
        : null,
    },
    players,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 0,
    },
  };
}

export async function listMyFantasyTeams(
  userId: string,
  matchId: number,
): Promise<FantasyTeamDto[]> {
  const match = await repo.findMatchForFantasy(matchId);
  if (!match) throw AppError.notFound('Match not found');

  const teams = await repo.listFantasyTeams(userId, matchId);
  const out: FantasyTeamDto[] = [];
  for (const team of teams) {
    out.push(await toFantasyTeamDto(match, team));
  }
  return out;
}

export async function getMyFantasyTeamById(
  userId: string,
  matchId: number,
  teamId: string,
): Promise<FantasyTeamDto> {
  const match = await repo.findMatchForFantasy(matchId);
  if (!match) throw AppError.notFound('Match not found');

  const team = await repo.findFantasyTeamById(userId, matchId, teamId);
  if (!team) throw AppError.notFound('Fantasy team not found');
  return toFantasyTeamDto(match, team);
}

export async function createMyFantasyTeam(
  userId: string,
  matchId: number,
  input: SaveFantasyTeamInput,
): Promise<FantasyTeamDto> {
  const match = await repo.findMatchForFantasy(matchId);
  if (!match) throw AppError.notFound('Match not found');
  assertMatchEditable(match);
  await validateTeamSelection(matchId, input);

  const existingCount = await repo.countUserFantasyTeams(userId, matchId);
  if (existingCount >= MAX_TEAMS_PER_MATCH) {
    throw AppError.badRequest(`You can create at most ${MAX_TEAMS_PER_MATCH} teams for a match`);
  }

  const name = input.name?.trim() || `Team ${existingCount + 1}`;
  const uniqueIds = [...new Set(input.playerIds)];

  const created = await repo.createFantasyTeam({
    userId,
    matchId,
    name,
    captainPlayerId: input.captainPlayerId,
    viceCaptainPlayerId: input.viceCaptainPlayerId,
    playerIds: uniqueIds,
  });

  return toFantasyTeamDto(match, created);
}

export async function updateMyFantasyTeam(
  userId: string,
  matchId: number,
  teamId: string,
  input: SaveFantasyTeamInput,
): Promise<FantasyTeamDto> {
  const match = await repo.findMatchForFantasy(matchId);
  if (!match) throw AppError.notFound('Match not found');
  assertMatchEditable(match);
  await validateTeamSelection(matchId, input);

  const existing = await repo.findFantasyTeamById(userId, matchId, teamId);
  if (!existing) throw AppError.notFound('Fantasy team not found');

  const uniqueIds = [...new Set(input.playerIds)];

  try {
    const updated = await repo.updateFantasyTeam({
      teamId,
      userId,
      matchId,
      name: input.name?.trim(),
      captainPlayerId: input.captainPlayerId,
      viceCaptainPlayerId: input.viceCaptainPlayerId,
      playerIds: uniqueIds,
    });
    return toFantasyTeamDto(match, updated);
  } catch (err) {
    if (err instanceof Error && err.message === 'FANTASY_TEAM_NOT_FOUND') {
      throw AppError.notFound('Fantasy team not found');
    }
    throw err;
  }
}
