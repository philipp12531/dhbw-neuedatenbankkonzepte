import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { errorHandler } from './middlewares/errorHandler';
import authRoutes from './routes/auth';
import conversationRoutes from './routes/conversations';
import messageRoutes from './routes/messages';
import searchRoutes from './routes/search';
import uploadRoutes from './routes/upload';
import imagingRoutes from './routes/imaging';
import userRoutes from './routes/users';
import { config } from './utils/config';
import { swaggerSpec } from './docs/swagger';

export const createApp = () => {
  const app = express();
  app.use(
    helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin)
          return callback(null, true);
        if (config.cors.origin.includes(origin))
          return callback(null, true);
        return callback(new Error(`CORS blockiert für Origin: ${origin}`));
      },
      credentials: true,
    })
  );

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    handler: (req, res) => {
      res.status(429).json({
        status: 'error',
        message: 'Zu viele Authentifizierungsversuche. Bitte versuchen Sie es später erneut.',
      });
    },
  });

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.get('/api/docs.json', (req, res) => {
    res.json(swaggerSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));

  /**
   * @openapi
   * /health:
   *   get:
   *     tags: [Health]
   *     summary: Prüft den Status
   *     responses:
   *       200:
   *         description: Dienst ist erreichbar
   */
  app.get('/', () => {
    return  'Chat-API Final';
  });
  app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/conversations', conversationRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/search', searchRoutes);
  app.use('/api/upload', uploadRoutes);
  app.use('/api/imaging', imagingRoutes);
  app.use('/api/users', userRoutes);
  app.use(errorHandler);
  return app;
};

