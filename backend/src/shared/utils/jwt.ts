import jwt from 'jsonwebtoken';
import { config } from '../../config/index.js';
import type { UserRole } from '../constants/index.js';

export interface JwtPayload {
  sub: string;
  email: string;
  username: string;
  role: UserRole;
}

export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, config.jwt.secret) as JwtPayload;
}
