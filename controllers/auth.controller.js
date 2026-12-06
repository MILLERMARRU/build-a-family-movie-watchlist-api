import { validateLoginBody } from '../validators/login.validator.js';

// ══ Controlador de autenticación ────────────────────────
// Valida la petición y delega en el servicio. Los errores pasan al
// manejador centralizado (Express 5 propaga los rechazos de promesas).

/**
 * @param {{ authService: ReturnType<typeof import('../services/auth.service.js').createAuthService> }} deps
 */
export function createAuthController({ authService }) {
  return {
    /** POST /api/auth/login */
    async login(req, res) {
      const credentials = validateLoginBody(req.body);
      const result = await authService.login(credentials);

      res.json(result);
    },
  };
}
