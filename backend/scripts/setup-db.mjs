/**
 * Creates the application database if it does not exist.
 *
 * Usage:
 *   node --env-file=.env scripts/setup-db.mjs
 *   # or with explicit password:
 *   $env:PGPASSWORD='your-password'; node scripts/setup-db.mjs
 */
import pg from 'pg';

const DATABASE_URL =
  process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/betting_app';

const target = new URL(DATABASE_URL);
const dbName = target.pathname.replace(/^\//, '') || 'betting_app';
const user = decodeURIComponent(target.username || 'postgres');
const password = process.env.PGPASSWORD || decodeURIComponent(target.password || '');
const host = target.hostname || 'localhost';
const port = Number(target.port || 5432);

const adminUrl = `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/postgres`;

async function main() {
  const client = new pg.Client({ connectionString: adminUrl });

  try {
    await client.connect();
    console.log(`Connected to PostgreSQL at ${host}:${port} as "${user}"`);

    const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);

    if (exists.rowCount && exists.rowCount > 0) {
      console.log(`Database "${dbName}" already exists`);
    } else {
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Created database "${dbName}"`);
    }

    await client.end();

    const appClient = new pg.Client({ connectionString: DATABASE_URL });
    await appClient.connect();
    const check = await appClient.query('SELECT current_database() AS db, NOW() AS now');
    console.log(`Verified connection → db="${check.rows[0].db}" at ${check.rows[0].now}`);
    await appClient.end();

    console.log('Done. App DATABASE_URL is ready.');
  } catch (err) {
    console.error('Setup failed:', err instanceof Error ? err.message : err);
    console.error('\nSet your postgres password in .env DATABASE_URL, e.g.');
    console.error('  DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/betting_app');
    process.exit(1);
  }
}

void main();
