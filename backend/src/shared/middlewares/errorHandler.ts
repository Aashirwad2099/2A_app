import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';
import { sendError } from '../responses/apiResponse.js';
import { logger } from '../utils/logger.js';
import { config } from '../../config/index.js';
import { HTTP_STATUS } from '../constants/index.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): Response {
  if (err instanceof AppError) {
    if (!err.isOperational) {
      logger.error(err);
    }
    return sendError(res, err.message, err.statusCode, err.details);
  }

  logger.error(err);

  if (err instanceof SyntaxError) {
    return sendError(res, 'Invalid JSON payload', HTTP_STATUS.BAD_REQUEST);
  }

  const message =
    config.env === 'production'
      ? 'Internal server error'
      : err instanceof Error
        ? err.message
        : 'Internal server error';

  return sendError(res, message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
}
