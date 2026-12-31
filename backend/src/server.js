import app from './app.js';
import { env } from './config/env.js';
import { closeDatabasePool } from './config/database.js';

const server = app.listen(env.port, () => {
  console.log(
    `[StockPilot Backend] Running in ${env.nodeEnv} mode on http://localhost:${env.port}/api/v1`
  );
});

const shutdown = async (signal) => {
  console.log(`[StockPilot Backend] Received ${signal}. Closing server...`);
  server.close(async () => {
    try {
      await closeDatabasePool();
      console.log('[StockPilot Backend] Database pool closed.');
      process.exit(0);
    } catch (err) {
      console.error('[StockPilot Backend] Error closing database pool:', err);
      process.exit(1);
    }
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
