import type { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../shared/responses/apiResponse.js';
import { AppError } from '../../shared/errors/AppError.js';
import * as contestsService from './contests.service.js';
import * as joinService from './join.service.js';
import type {
  CreateContestBody,
  ListContestsQuery,
  UpdateContestBody,
  UpdateContestStatusBody,
} from './contests.validation.js';

function contestId(req: Request): string {
  return String(req.params.id);
}

export async function listActive(req: Request, res: Response): Promise<Response> {
  const query = req.query as unknown as ListContestsQuery;
  const data = await contestsService.listActiveContests({ type: query.type });
  return sendSuccess(res, data, 'Active contests');
}

export async function getActive(req: Request, res: Response): Promise<Response> {
  const data = await contestsService.getActiveContestById(contestId(req));
  return sendSuccess(res, data, 'Contest details');
}

export async function listMyContests(req: Request, res: Response): Promise<Response> {
  if (!req.user?.sub) throw AppError.unauthorized();
  const data = await joinService.listMyContests(req.user.sub);
  return sendSuccess(res, data, 'My contests');
}

export async function getMyContestRoom(req: Request, res: Response): Promise<Response> {
  if (!req.user?.sub) throw AppError.unauthorized();
  const roomId = String(req.params.roomId || '').trim();
  if (!roomId) throw AppError.badRequest('Invalid room id');
  const data = await joinService.getMyContestRoom(req.user.sub, roomId);
  return sendSuccess(res, data, 'Contest room');
}

export async function listAdmin(req: Request, res: Response): Promise<Response> {
  const query = req.query as unknown as ListContestsQuery;
  const data = await contestsService.listAdminContests({
    type: query.type,
    isActive: query.isActive,
  });
  return sendSuccess(res, data, 'Contests');
}

export async function getAdmin(req: Request, res: Response): Promise<Response> {
  const data = await contestsService.getAdminContestById(contestId(req));
  return sendSuccess(res, data, 'Contest details');
}

export async function create(req: Request, res: Response): Promise<Response> {
  const body = req.body as CreateContestBody;
  const data = await contestsService.createContest(body);
  return sendCreated(res, data, 'Contest created');
}

export async function update(req: Request, res: Response): Promise<Response> {
  const body = req.body as UpdateContestBody;
  const data = await contestsService.updateContest(contestId(req), body);
  return sendSuccess(res, data, 'Contest updated');
}

export async function updateStatus(req: Request, res: Response): Promise<Response> {
  const body = req.body as UpdateContestStatusBody;
  const data = await contestsService.updateContestStatus(contestId(req), body.isActive);
  return sendSuccess(res, data, body.isActive ? 'Contest turned on' : 'Contest turned off');
}
