import dotenv from 'dotenv';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';
/** Render sets RENDER=true on every service */
const isRender = Boolean(process.env.RENDER);

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('Missing required environment variable: JWT_SECRET');
}

/** Live sync: 12h in development, 20 minutes in production (override with MATCHES_LIVE_SYNC_SECONDS). */
const defaultLiveSyncSeconds = isProduction ? 20 * 60 : 12 * 60 * 60;
const defaultUpcomingSyncSeconds = 12 * 60 * 60;

function parseSeconds(value: string | undefined, fallback: number): number {
  if (value == null || value.trim() === '') return fallback;
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function resolveHost(): string {
  // PaaS (Render) must bind on all interfaces or health checks fail
  if (isRender || isProduction) {
    return '0.0.0.0';
  }
  return process.env.HOST || 'localhost';
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT ?? '3000', 10) || 3000,
  HOST: resolveHost(),
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
  DATABASE_URL: process.env.DATABASE_URL || '',
  JWT_SECRET: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  REDIS_URL: process.env.REDIS_URL || '',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: parseInt(process.env.SMTP_PORT ?? '587', 10) || 587,
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || 'noreply@betting-app.local',
  RAPIDAPI_KEY: process.env.RAPIDAPI_KEY || '',
  RAPIDAPI_HOST: process.env.RAPIDAPI_HOST || 'cricbuzz-cricket.p.rapidapi.com',
  CRICBUZZ_BASE_URL:
    process.env.CRICBUZZ_BASE_URL || 'https://cricbuzz-cricket.p.rapidapi.com',
  MATCHES_CACHE_TTL_SECONDS: parseSeconds(process.env.MATCHES_CACHE_TTL_SECONDS, 300),
  MATCHES_LIVE_SYNC_SECONDS: parseSeconds(
    process.env.MATCHES_LIVE_SYNC_SECONDS,
    defaultLiveSyncSeconds,
  ),
  MATCHES_UPCOMING_SYNC_SECONDS: parseSeconds(
    process.env.MATCHES_UPCOMING_SYNC_SECONDS,
    defaultUpcomingSyncSeconds,
  ),
  /** Fantasy points refresh during live matches — default every 20 minutes */
  MATCHES_POINTS_SYNC_SECONDS: parseSeconds(
    process.env.MATCHES_POINTS_SYNC_SECONDS,
    20 * 60,
  ),
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
} as const;
