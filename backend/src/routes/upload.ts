import { Router } from 'express';
import { UploadController, upload } from '../controllers/UploadController';
import { authenticate } from '../middlewares/auth';

const router = Router();
const uploadController = new UploadController();

router.use(authenticate);

/**
 * @openapi
 * /api/upload/image:
 *   post:
 *     tags: [Upload]
 *     summary: Lädt ein Bild hoch
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Upload erfolgreich
 */

router.post('/image', upload.single('image'), uploadController.uploadImage.bind(uploadController));

export default router;

