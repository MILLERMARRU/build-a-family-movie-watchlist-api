import { InvalidTokenError } from '../errors/domain-errors.js';
import { readJwtSecret } from '../config/index.js';
import { verifyJwt } from '../services/token.service.js';

// ══ Middleware de autenticación ─────────────────────────
// Exige un header "Authorization: Bearer <token>" válido y deja el
// contenido del token en req.user para los siguientes middlewares.

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

/**
 * @param {unknown} header Valor del header Authorization
 * @returns {string | null} El token, o null si no hay un esquema Bearer
 */
export function extractBearerToken(header) {
  if (typeof header !== 'string') {
    return null;
  }
  return BEARER_PATTERN.exec(header.trim())?.[1] ?? null;
}

/**
 * @param {{ verifyToken: (token: string) => object }} deps
 *   verifyToken lanza InvalidTokenError si el token no es válido
 */
export function createAuthenticate({ verifyToken }) {
  if (typeof verifyToken !== 'function') {
    throw new TypeError('createAuthenticate necesita una función verifyToken');
  }

  return function authenticate(req, res, next) {
    const token = extractBearerToken(req.headers?.authorization);

    if (!token) {
      return res.status(401).json({ error: 'No token provided.' });
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch (error) {
      if (error instanceof InvalidTokenError) {
        return res.status(401).json({ error: 'Invalid or expired token.' });
      }
      // Cualquier otro fallo (p. ej. falta JWT_SECRET) es un error del servidor, no del cliente
      return next(error);
    }

    req.user = payload;
    return next();
  };
}

/**
 * Instancia configurada desde el entorno, la que pide el enunciado.
 * Lee JWT_SECRET en cada petición, así funciona aunque la variable se
 * defina después de importar el módulo. La aplicación usa la instancia
 * que arma container.js con la configuración ya validada.
 */
export const authenticate = createAuthenticate({
  verifyToken: (token) => verifyJwt(token, readJwtSecret(process.env)),
});
