import { ValidationError } from '../errors/domain-errors.js';
import { isPlainObject } from './helpers.js';

// ══ Validación del login ────────────────────────────────

/**
 * @param {unknown} body Cuerpo de POST /api/auth/login
 * @returns {{ username: string, password: string }}
 * @throws {ValidationError} Si falta el usuario o la contraseña
 */
export function validateLoginBody(body) {
  const { username, password } = isPlainObject(body) ? body : {};

  // La contraseña no se recorta: los espacios forman parte de ella
  if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
    throw new ValidationError('Username and password are required.');
  }

  return { username: username.trim(), password };
}
