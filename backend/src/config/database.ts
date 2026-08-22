import pg from 'pg';
import { config } from './index.js';
import { logger } from '../shared/utils/logger.js';

const { Pool } = pg;

let pool: pg.Pool | null = null;

export function getPool(): pg.Pool {
  if (!pool) {
    throw new Error('Database not connected. Call connectDatabase() first.');
  }
  return pool;
}

export async function connectDatabase(): Promise<pg.Pool> {
  if (!config.database.url) {
    throw new Error('DATABASE_URL is not set. Add it to your .env file.');
  }

  if (pool) {
    return pool;
  }

  pool = new Pool({
    connectionString: config.database.url,
    max: 20,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  pool.on('error', (err) => {
    logger.error('Unexpected PostgreSQL pool error:', err);
  });

  const client = await pool.connect();
  try {
    const result = await client.query<{ current_database: string; version: string }>(
      'SELECT current_database(), version()',
    );
    const row = result.rows[0];
    logger.info(`PostgreSQL connected — database "${row.current_database}"`);
    logger.debug(row.version);
  } finally {
    client.release();
  }

  return pool;
}

export async function disconnectDatabase(): Promise<void> {
  if (!pool) {
    return;
  }

  await pool.end();
  pool = null;
  logger.info('PostgreSQL disconnected');
}

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<pg.QueryResult<T>> {
  return getPool().query<T>(text, params);
}
