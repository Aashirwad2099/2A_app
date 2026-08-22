import type { Request, Response } from 'express';
import { sendError } from '../responses/apiResponse.js';
import { HTTP_STATUS } from '../constants/index.js';

export function notFoundHandler(req: Request, res: Response): Response {
  return sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, HTTP_STATUS.NOT_FOUND);
}
