import { ErrorRequestHandler } from 'express';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';

export const errorHandler: ErrorRequestHandler = (
  err,
  _req,
  res,
  next,
) => {
  if (!res || typeof res.status !== 'function') {
    logger.error('Error-Handler ohne gueltiges Response-Objekt aufgerufen', err);
    return next(err);
  }

  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
    });
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      status: 'error',
      message: 'Validierungsfehler',
      details: err.message,
    });
  }

  if (err.name === 'MongoServerError' && (err as any).code === 11000) {
    const field = Object.keys((err as any).keyPattern)[0];
    return res.status(409).json({
      status: 'error',
      message: `${field} existiert bereits`,
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      status: 'error',
      message: 'Ungültiger Token',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      status: 'error',
      message: 'Token ist abgelaufen',
    });
  }

  logger.error('Unerwarteter Fehler:', err);
  return res.status(500).json({
    status: 'error',
    message: 'Interner Serverfehler',
  });
};

