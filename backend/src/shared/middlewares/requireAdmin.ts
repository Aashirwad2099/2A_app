import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError.js';
import { USER_ROLES } from '../constants/index.js';

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(AppError.unauthorized('Login required'));
    return;
  }

  if (req.user.role !== USER_ROLES.ADMIN) {
    next(AppError.forbidden('Admin access required'));
    return;
  }

  next();
}
