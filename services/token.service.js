import jwt from 'jsonwebtoken';
import { InvalidTokenError } from '../errors/domain-errors.js';

// ══ Servicio de tokens JWT ──────────────────────────────
// El algoritmo se fija al firmar y al verificar: así no se acepta un
// token firmado con otro algoritmo distinto al esperado.

export const JWT_ALGORITHM = 'HS256';

/**
 * @typedef {{ id: number, username: string, role: string }} TokenPayload
 */

/**
 * @param {string} token
 * @param {string} secret
 * @returns {TokenPayload & { iat: number, exp: number }}
 * @throws {InvalidTokenError} Si el token está mal formado, su firma no es válida o caducó
 */
export function verifyJwt(token, secret) {
  try {
    return jwt.verify(token, secret, { algorithms: [JWT_ALGORITHM] });
  } catch (error) {
    // TokenExpiredError y NotBeforeError heredan de JsonWebTokenError
    if (error instanceof jwt.JsonWebTokenError) {
      throw new InvalidTokenError();
    }
    throw error;
  }
}

/**
 * @param {{ secret: string, expiresIn: string | number }} options
 * @throws {TypeError} Si el secreto está vacío o expiresIn no es una duración válida
 */
export function createTokenService({ secret, expiresIn }) {
  if (typeof secret !== 'string' || secret === '') {
    throw new TypeError('createTokenService necesita un secreto no vacío');
  }
  assertValidExpiresIn(expiresIn);

  return {
    /**
     * Firma solo los datos necesarios para autorizar: nunca el hash ni
     * otros campos del usuario.
     *
     * @param {TokenPayload} user
     * @returns {string}
     */
    sign({ id, username, role }) {
      return jwt.sign({ id, username, role }, secret, { algorithm: JWT_ALGORITHM, expiresIn });
    },

    /** @param {string} token */
    verify(token) {
      return verifyJwt(token, secret);
    },
  };
}

/** Firma un token de prueba para detectar al arrancar un JWT_EXPIRES_IN inválido */
function assertValidExpiresIn(expiresIn) {
  try {
    jwt.sign({}, 'probe', { expiresIn });
  } catch {
    throw new TypeError(`JWT_EXPIRES_IN no es una duración válida: "${expiresIn}". Usa segundos o valores como "1h" o "30m".`);
  }
}
