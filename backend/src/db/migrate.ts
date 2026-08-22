import fs from 'fs/promises';
import path from 'path';
import { getPool, query } from '../config/database.js';
import { logger } from '../shared/utils/logger.js';

function resolveMigrationsDir(): string {
  return path.join(process.cwd(), 'src', 'db', 'migrations');
}

export async function runMigrations(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const migrationsDir = resolveMigrationsDir();
  const files = (await fs.readdir(migrationsDir))
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const existing = await query<{ name: string }>(
      'SELECT name FROM schema_migrations WHERE name = $1',
      [file],
    );

    if (existing.rowCount && existing.rowCount > 0) {
      logger.debug(`Migration already applied: ${file}`);
      continue;
    }

    const sql = await fs.readFile(path.join(migrationsDir, file), 'utf8');
    const client = await getPool().connect();

    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
      await client.query('COMMIT');
      logger.info(`Applied migration: ${file}`);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
