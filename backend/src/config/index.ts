import { env } from './env.js';

export const config = {
  env: env.NODE_ENV,
  port: env.PORT,
  host: env.HOST,
  corsOrigin: env.CORS_ORIGIN,
  database: {
    url: env.DATABASE_URL,
  },
  jwt: {
    secret: env.JWT_SECRET,
    expiresIn: env.JWT_EXPIRES_IN,
  },
  redis: {
    url: env.REDIS_URL,
  },
  smtp: {
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.SMTP_FROM,
  },
  cricbuzz: {
    apiKey: env.RAPIDAPI_KEY,
    host: env.RAPIDAPI_HOST,
    baseUrl: env.CRICBUZZ_BASE_URL,
  },
  matches: {
    cacheTtlSeconds: env.MATCHES_CACHE_TTL_SECONDS,
    liveSyncSeconds: env.MATCHES_LIVE_SYNC_SECONDS,
    upcomingSyncSeconds: env.MATCHES_UPCOMING_SYNC_SECONDS,
    pointsSyncSeconds: env.MATCHES_POINTS_SYNC_SECONDS,
  },
  logLevel: env.LOG_LEVEL,
} as const;
