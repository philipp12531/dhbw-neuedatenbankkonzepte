import { Router } from 'express';
import { z } from 'zod';
import { AuthController } from '../controllers/AuthController';
import { validate } from '../middlewares/validation';
import { authenticate } from '../middlewares/auth';

const router = Router();
const authController = new AuthController();

const registerSchema = z.object({
  body: z.object({
    username: z.string().min(3).max(30),
    email: z.string().email(),
    password: z.string().min(6),
  }),
});

const loginSchema = z.object({
  body: z.object({
    usernameOrEmail: z.string(),
    password: z.string(),
  }),
});

const refreshSchema = z.object({
  body: z.object({
    refreshToken: z.string(),
  }),
});

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Registriert einen Benutzer
 *     responses:
 *       200:
 *         description: Registrierung erfolgreich
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Meldet Benutzer an
 *     responses:
 *       200:
 *         description: Login erfolgreich
 * /api/auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Erneuert Access Token
 *     responses:
 *       200:
 *         description: Token erneuert
 * /api/auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Meldet Benutzer ab
 *     responses:
 *       200:
 *         description: Logout erfolgreich
 * /api/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Gibt den angemeldeten Benutzer zurück
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Benutzerprofil
 */

router.post('/register', validate(registerSchema), authController.register.bind(authController));
router.post('/login', validate(loginSchema), authController.login.bind(authController));
router.post('/refresh', validate(refreshSchema), authController.refresh.bind(authController));
router.post('/logout', validate(refreshSchema), authController.logout.bind(authController));
router.get('/me', authenticate, authController.getMe.bind(authController));

export default router;

