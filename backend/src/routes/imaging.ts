import { Router } from 'express';
import { z } from 'zod';
import { ImagingController } from '../controllers/ImagingController';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validation';

const router = Router();
const imagingController = new ImagingController();

router.use(authenticate);

const imageParamsSchema = z.object({
  params: z.object({
    uuid: z.string().uuid(),
  }),
});

/**
 * @openapi
 * /api/imaging/{uuid}:
 *   get:
 *     tags: [Imaging]
 *     summary: Gibt ein geschuetztes Bild anhand der UUID zurueck
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: uuid
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Bilddatei
 *       403:
 *         description: Kein Zugriff auf dieses Bild
 *       404:
 *         description: Bild nicht gefunden
 */
router.get('/:uuid', validate(imageParamsSchema), imagingController.getImageByUuid.bind(imagingController));

export default router;

