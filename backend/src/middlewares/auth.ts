import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../utils/config';
import { UnauthorizedError } from '../utils/errors';
import { User } from '../models/User';

export interface AuthRequest extends Request {
  userId?: string;
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer '))
      throw new UnauthorizedError('Kein Token vorhanden');

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, config.jwt.secret) as { userId: string };
    const user = await User.findById(decoded.userId);
    if (!user) {
      throw new UnauthorizedError('Benutzer nicht gefunden');
    }

    req.userId = decoded.userId;
    next();
  } catch (error) {
    next(error);
  }
};

