import 'dotenv/config';
import http from 'http';
import { createApp } from './app';
import { connectDatabase } from './utils/database';
import { logger } from './utils/logger';
import { config } from './utils/config';
import { initializeSocket } from './realtime/socket';

const startServer = async () => {
  try {
    await connectDatabase();
    const app = createApp();
    const httpServer = http.createServer(app);
    initializeSocket(httpServer);
    httpServer.listen(config.port, () => {
      logger.info(`Server running on port ${config.port} in ${config.nodeEnv} mode`);
    });
    const shutdown = async () => {
      logger.info('Shutting down gracefully...');
      httpServer.close(() => {
        logger.info('Server closed');
        process.exit(0);
      });

      setTimeout(() => {
        logger.error('Forced shutdown');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

