import type { Response } from 'express';
import { HTTP_STATUS } from '../constants/index.js';
import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  PaginatedData,
  PaginationMeta,
} from '../../types/api.js';

export type { ApiErrorResponse, ApiSuccessResponse, PaginatedData, PaginationMeta };

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Success',
  statusCode: number = HTTP_STATUS.OK,
): Response {
  const body: ApiSuccessResponse<T> = {
    success: true,
    message,
    data,
  };
  return res.status(statusCode).json(body);
}

export function sendCreated<T>(
  res: Response,
  data: T,
  message = 'Created successfully',
): Response {
  return sendSuccess(res, data, message, HTTP_STATUS.CREATED);
}

export function sendPaginated<T>(
  res: Response,
  items: T[],
  pagination: PaginationMeta,
  message = 'Success',
): Response {
  const data: PaginatedData<T> = { items, pagination };
  return sendSuccess(res, data, message);
}

export function sendError(
  res: Response,
  message: string,
  statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR,
  details?: unknown,
): Response {
  const body: ApiErrorResponse = {
    success: false,
    message,
    ...(details != null ? { details } : {}),
  };
  return res.status(statusCode).json(body);
}

export function buildPagination(page: number, limit: number, total: number): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 0,
  };
}
