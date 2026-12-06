import { Router } from 'express';

// ══ Rutas de autenticación ──────────────────────────────

/**
 * @param {{ authController: ReturnType<typeof import('../controllers/auth.controller.js').createAuthController> }} deps
 */
export function createAuthRouter({ authController }) {
  const router = Router();

  router.post('/login', authController.login);

  return router;
}
