import { Router } from 'express';
import { UserController } from '../controllers/UserController';
import { authenticate } from '../middlewares/auth';

const router = Router();
const userController = new UserController();

router.use(authenticate);

/**
 * @openapi
 * /api/users/{id}:
 *   get:
 *     tags: [Users]
 *     summary: Lädt einen Benutzer per ID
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
 *         description: Benutzerdaten
 * /api/users/batch:
 *   post:
 *     tags: [Users]
 *     summary: Lädt mehrere Benutzer
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Benutzerliste
 */

router.get('/:id', userController.getUser.bind(userController));
router.post('/batch', userController.getUsers.bind(userController));

export default router;

