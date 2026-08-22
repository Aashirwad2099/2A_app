import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { runMigrations } from './migrate.js';
import { logger } from '../shared/utils/logger.js';

async function main(): Promise<void> {
  await connectDatabase();
  await runMigrations();
  await disconnectDatabase();
  logger.info('Migrations complete');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
