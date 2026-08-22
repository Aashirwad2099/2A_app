import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../shared/responses/apiResponse.js';
import { AppError } from '../../shared/errors/AppError.js';
import * as joinService from './join.service.js';
import type { JoinContestBody } from './join.validation.js';

function matchIdFromParams(req: Request): number {
  const matchId = Number(req.params.matchId);
  if (!Number.isFinite(matchId) || matchId <= 0) {
    throw AppError.badRequest('Invalid match id');
  }
  return matchId;
}

function contestIdFromParams(req: Request): string {
  const contestId = String(req.params.contestId || '').trim();
  if (!contestId) throw AppError.badRequest('Invalid contest id');
  return contestId;
}

export async function listForMatch(req: Request, res: Response): Promise<Response> {
  if (!req.user?.sub) throw AppError.unauthorized();
  const data = await joinService.listContestsForMatch(matchIdFromParams(req), req.user.sub);
  return sendSuccess(res, data, 'Match contests');
}

export async function detailForMatch(req: Request, res: Response): Promise<Response> {
  if (!req.user?.sub) throw AppError.unauthorized();
  const data = await joinService.getContestDetailForMatch(
    matchIdFromParams(req),
    contestIdFromParams(req),
    req.user.sub,
  );
  return sendSuccess(res, data, 'Contest details');
}

export async function join(req: Request, res: Response): Promise<Response> {
  if (!req.user?.sub) throw AppError.unauthorized();
  const body = req.body as JoinContestBody;
  const data = await joinService.joinContests({
    userId: req.user.sub,
    matchId: matchIdFromParams(req),
    contestId: body.contestId,
    fantasyTeamId: body.fantasyTeamId,
    quantity: body.quantity,
  });
  return sendCreated(res, data, 'Joined contests');
}

export async function myEntries(req: Request, res: Response): Promise<Response> {
  if (!req.user?.sub) throw AppError.unauthorized();
  const data = await joinService.listMyEntries(req.user.sub, matchIdFromParams(req));
  return sendSuccess(res, data, 'My contest entries');
}
