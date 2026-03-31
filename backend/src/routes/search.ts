import { Router } from 'express';
import { SearchController } from '../controllers/SearchController';
import { authenticate } from '../middlewares/auth';

const router = Router();
const searchController = new SearchController();

router.use(authenticate);

/**
 * @openapi
 * /api/search/users:
 *   get:
 *     tags: [Search]
 *     summary: Sucht Benutzer
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Trefferliste
 * /api/search/messages:
 *   get:
 *     tags: [Search]
 *     summary: Sucht Nachrichten
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Trefferliste
 */

router.get('/users', searchController.searchUsers.bind(searchController));
router.get('/messages', searchController.searchMessages.bind(searchController));

export default router;

