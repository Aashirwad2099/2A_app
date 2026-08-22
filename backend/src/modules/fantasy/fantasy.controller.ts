import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/responses/apiResponse.js';
import { AppError } from '../../shared/errors/AppError.js';
import { parsePagination } from '../../shared/utils/pagination.js';
import * as fantasyService from './fantasy.service.js';
import type { FantasyRole } from './fantasy.types.js';
import type { SaveFantasyTeamBody } from './fantasy.validation.js';

function matchIdFromParams(req: Request): number {
  const matchId = Number(req.params.matchId);
  if (!Number.isFinite(matchId) || matchId <= 0) {
    throw AppError.badRequest('Invalid match id');
  }
  return matchId;
}

function teamIdFromParams(req: Request): string {
  const teamId = String(req.params.teamId || '').trim();
  if (!teamId) throw AppError.badRequest('Invalid team id');
  return teamId;
}

export async function getSquad(req: Request, res: Response): Promise<Response> {
  const { page, limit } = parsePagination(req.query, { limit: 20, maxLimit: 50 });
  const teamId = req.query.teamId != null ? Number(req.query.teamId) : undefined;
  const role = typeof req.query.role === 'string' ? (req.query.role as FantasyRole) : undefined;

  const data = await fantasyService.getMatchSquad(matchIdFromParams(req), {
    page,
    limit,
    teamId: Number.isFinite(teamId) ? teamId : undefined,
    role: role && ['WK', 'BAT', 'AR', 'BOWL'].includes(role) ? role : undefined,
  });
  return sendSuccess(res, data, 'Match squad');
}

export async function syncSquad(req: Request, res: Response): Promise<Response> {
  const force = req.query.force === 'true';
  const data = await fantasyService.syncMatchSquad(matchIdFromParams(req), force);
  return sendSuccess(res, data, 'Squad synced');
}

export async function listMyTeams(req: Request, res: Response): Promise<Response> {
  const userId = req.user?.sub;
  if (!userId) throw AppError.unauthorized();

  const teams = await fantasyService.listMyFantasyTeams(userId, matchIdFromParams(req));
  return sendSuccess(res, { teams }, 'My fantasy teams');
}

export async function getMyTeam(req: Request, res: Response): Promise<Response> {
  const userId = req.user?.sub;
  if (!userId) throw AppError.unauthorized();

  const team = await fantasyService.getMyFantasyTeamById(
    userId,
    matchIdFromParams(req),
    teamIdFromParams(req),
  );
  return sendSuccess(res, team, 'My fantasy team');
}

export async function createMyTeam(req: Request, res: Response): Promise<Response> {
  const userId = req.user?.sub;
  if (!userId) throw AppError.unauthorized();

  const body = req.body as SaveFantasyTeamBody;
  const team = await fantasyService.createMyFantasyTeam(userId, matchIdFromParams(req), body);
  return sendSuccess(res, team, 'Fantasy team created', 201);
}

export async function updateMyTeam(req: Request, res: Response): Promise<Response> {
  const userId = req.user?.sub;
  if (!userId) throw AppError.unauthorized();

  const body = req.body as SaveFantasyTeamBody;
  const team = await fantasyService.updateMyFantasyTeam(
    userId,
    matchIdFromParams(req),
    teamIdFromParams(req),
    body,
  );
  return sendSuccess(res, team, 'Fantasy team saved');
}
