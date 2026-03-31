import { Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import { randomUUID } from 'crypto';
import { AuthRequest } from '../middlewares/auth';
import { BadRequestError } from '../utils/errors';
import { config } from '../utils/config';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.upload.uploadDir);
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${extension}`);
  },
});

const fileFilter = (req: any, file: any, cb: any) => {
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new BadRequestError('Ungültiger Dateityp. Nur Bilder erlaubt.'), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.upload.maxFileSize,
  },
});

export class UploadController {
  async uploadImage(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.file)
        throw new BadRequestError('Keine Datei hochgeladen');

      const imageId = req.file.filename.split('.')[0];
      const imageUrl = `/api/imaging/${imageId}`;
      res.json({ status: 'success', data: { imageId, imageUrl } });
    } catch (error) {
      next(error);
    }
  }
}

