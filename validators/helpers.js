import { ValidationError } from '../errors/domain-errors.js';

// ══ Utilidades de validación ────────────────────────────

/** true para objetos literales; descarta null, arrays y otros tipos */
export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Exige que el cuerpo de la petición sea un objeto JSON */
export function requireObject(body) {
  if (!isPlainObject(body)) {
    throw new ValidationError('Request body must be a JSON object.');
  }
  return body;
}

/** Rechaza cualquier campo que no esté en la lista permitida */
export function rejectUnknownFields(data, allowedFields) {
  const unknown = Object.keys(data).filter((key) => !allowedFields.includes(key));

  if (unknown.length > 0) {
    throw new ValidationError(`Unknown field: ${unknown[0]}. Allowed fields: ${allowedFields.join(', ')}.`);
  }
}

/**
 * Exige un texto no vacío (tras quitar espacios) de longitud acotada.
 *
 * @returns {string} El texto sin espacios en los extremos
 */
export function requireText(value, field, maxLength) {
  const text = typeof value === 'string' ? value.trim() : '';

  if (!text) {
    throw new ValidationError(`${field} must be a non-empty string.`);
  }
  if (text.length > maxLength) {
    throw new ValidationError(`${field} must be at most ${maxLength} characters.`);
  }
  return text;
}
