import { Router } from 'express';
import { z } from 'zod';
import { ConversationController } from '../controllers/ConversationController';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validation';

const router = Router();
const conversationController = new ConversationController();

router.use(authenticate);
const createDirectSchema = z.object({
  body: z.object({
    userId: z.string(),
  }),
});

const createGroupSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(100),
    memberIds: z.array(z.string()),
    description: z.string().max(500).optional(),
  }),
});

const updateGroupSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    imageUrl: z.string().url().optional(),
  }),
});

const addMemberSchema = z.object({
  body: z.object({
    userId: z.string(),
  }),
});

/**
 * @openapi
 * /api/conversations:
 *   get:
 *     tags: [Conversations]
 *     summary: Listet Unterhaltungen des angemeldeten Benutzers auf
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste von Unterhaltungen
 * /api/conversations/direct:
 *   post:
 *     tags: [Conversations]
 *     summary: Erstellt oder öffnet eine Direktunterhaltung
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Unterhaltung
 * /api/conversations/group:
 *   post:
 *     tags: [Conversations]
 *     summary: Erstellt eine Gruppenunterhaltung
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Unterhaltung
 * /api/conversations/{id}:
 *   patch:
 *     tags: [Conversations]
 *     summary: Aktualisiert eine Gruppe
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
 *         description: Gruppe aktualisiert
 * /api/conversations/{id}/archive:
 *   post:
 *     tags: [Conversations]
 *     summary: Archiviert eine Unterhaltung
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Unterhaltung archiviert
 * /api/conversations/{id}/unarchive:
 *   post:
 *     tags: [Conversations]
 *     summary: Entarchiviert eine Unterhaltung
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Unterhaltung entarchiviert
 * /api/conversations/{id}/members:
 *   post:
 *     tags: [Conversations]
 *     summary: Fügt Mitglied einer Gruppe hinzu
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Mitglied hinzugefügt
 * /api/conversations/{id}/members/{userId}:
 *   delete:
 *     tags: [Conversations]
 *     summary: Entfernt Mitglied aus einer Gruppe
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Mitglied entfernt
 * /api/conversations/{id}/admins/{userId}:
 *   post:
 *     tags: [Conversations]
 *     summary: Macht Mitglied zum Admin
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Admin gesetzt
 *   delete:
 *     tags: [Conversations]
 *     summary: Entfernt Admin-Rechte
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Admin-Rechte entfernt
 */

router.get('/', conversationController.getConversations.bind(conversationController));
router.post('/direct', validate(createDirectSchema), conversationController.createDirectConversation.bind(conversationController));
router.post('/group', validate(createGroupSchema), conversationController.createGroup.bind(conversationController));
router.patch('/:id', validate(updateGroupSchema), conversationController.updateGroup.bind(conversationController));
router.post('/:id/archive', conversationController.archiveConversation.bind(conversationController));
router.post('/:id/unarchive', conversationController.unarchiveConversation.bind(conversationController));
router.delete('/:id/leave', conversationController.leaveGroupConversation.bind(conversationController));
router.post('/:id/members', validate(addMemberSchema), conversationController.addMember.bind(conversationController));
router.delete('/:id/members/:userId', conversationController.removeMember.bind(conversationController));
router.post('/:id/admins/:userId', conversationController.promoteToAdmin.bind(conversationController));
router.delete('/:id/admins/:userId', conversationController.demoteFromAdmin.bind(conversationController));

export default router;

