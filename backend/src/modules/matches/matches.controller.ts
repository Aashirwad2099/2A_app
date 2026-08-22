import type { Request, Response } from 'express';
import { sendPaginated, sendSuccess } from '../../shared/responses/apiResponse.js';
import { parsePagination } from '../../shared/utils/pagination.js';
import * as matchesService from './matches.service.js';
import type { MatchSyncType } from './matches.types.js';

export async function getHome(_req: Request, res: Response): Promise<Response> {
  const data = await matchesService.getHomeMatches();
  return sendSuccess(res, data, 'Home matches');
}

export async function getLive(req: Request, res: Response): Promise<Response> {
  const { page, limit } = parsePagination(req.query, { limit: 10 });
  const data = await matchesService.getLiveMatches(page, limit);
  return sendPaginated(res, data.items, data.pagination, 'Live matches');
}

export async function getUpcoming(req: Request, res: Response): Promise<Response> {
  const { page, limit } = parsePagination(req.query, { limit: 10 });
  const data = await matchesService.getUpcomingMatches(page, limit);
  return sendPaginated(res, data.items, data.pagination, 'Upcoming matches');
}

export async function sync(req: Request, res: Response): Promise<Response> {
  const type = req.query.type as MatchSyncType | undefined;
  const result = await matchesService.triggerSync(
    type === 'live' || type === 'upcoming' ? type : undefined,
  );
  return sendSuccess(res, result, 'Match sync completed');
}
