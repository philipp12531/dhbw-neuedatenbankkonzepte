import { Router } from 'express';
import { z } from 'zod';
import { MessageController } from '../controllers/MessageController';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validation';

const router = Router();
const messageController = new MessageController();

router.use(authenticate);

const editMessageSchema = z.object({
  body: z.object({
    content: z.object({
      text: z.string().optional(),
    }),
  }),
});

/**
 * @openapi
 * /api/messages/byConversation/{id}:
 *   get:
 *     tags: [Messages]
 *     summary: Lädt Nachrichten einer Unterhaltung
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Nachrichtenliste
 * /api/messages/{id}:
 *   patch:
 *     tags: [Messages]
 *     summary: Bearbeitet eine Nachricht
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Nachricht aktualisiert
 */

router.get('/byConversation/:id', messageController.getMessages.bind(messageController));
router.patch('/:id', validate(editMessageSchema), messageController.editMessage.bind(messageController));

export default router;

