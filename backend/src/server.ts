import { createServer } from 'http';
import app from './app.js';
import { config } from './config/index.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { runMigrations } from './db/migrate.js';
import {
  startMatchesSyncScheduler,
  stopMatchesSyncScheduler,
} from './modules/matches/index.js';
import {
  startContestT30Scheduler,
  stopContestT30Scheduler,
  startContestSettlementScheduler,
  stopContestSettlementScheduler,
} from './modules/contests/index.js';
import {
  startLivePointsScheduler,
  stopLivePointsScheduler,
} from './modules/fantasy/points/index.js';
import { logger } from './shared/utils/logger.js';

async function bootstrap(): Promise<void> {
  await connectDatabase();
  await runMigrations();

  const server = createServer(app);

  server.listen(config.port, config.host, () => {
    logger.info(`Server running on http://${config.host}:${config.port} [${config.env}]`);
    startMatchesSyncScheduler();
    startContestT30Scheduler();
    startLivePointsScheduler();
    startContestSettlementScheduler();
  });

  const shutdown = async (signal: string) => {
    logger.info(`${signal} received — shutting down`);
    stopMatchesSyncScheduler();
    stopContestT30Scheduler();
    stopLivePointsScheduler();
    stopContestSettlementScheduler();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled rejection:', reason);
    process.exit(1);
  });

  process.on('uncaughtException', (error) => {
    logger.error('Uncaught exception:', error);
    process.exit(1);
  });
}

void bootstrap();
