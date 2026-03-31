import { NextFunction, Response } from 'express';
import path from 'path';
import { AuthRequest } from '../middlewares/auth';
import { config } from '../utils/config';
import { ImagingService } from '../services/ImagingService';
import { UnauthorizedError } from '../utils/errors';

const imagingService = new ImagingService();

export class ImagingController {
  async getImageByUuid(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { uuid } = req.params;
      const userId = req.userId;

      if (!userId)
        return next(new UnauthorizedError('Nicht authentifiziert'));

      await imagingService.ensureImageAccess(userId, uuid);
      const uploadDir = path.resolve(config.upload.uploadDir);
      const absolutePath = await imagingService.resolveImagePath(uploadDir, uuid);
      return imagingService.streamImage(absolutePath, res);
    } catch (error) {
      return next(error);
    }
  }
}
