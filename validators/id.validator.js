import { ValidationError } from '../errors/domain-errors.js';

// ══ Validación de identificadores ───────────────────────
// Los parámetros de ruta llegan como texto ("3"); utils/db.js compara
// los ids con === contra números, así que hay que convertirlos.

const POSITIVE_INTEGER = /^[1-9]\d*$/;

/**
 * @param {unknown} value Valor del parámetro de ruta
 * @param {string} field  Nombre del parámetro, para el mensaje de error
 * @returns {number}
 * @throws {ValidationError}
 */
export function parseId(value, field) {
  const text = String(value);
  const id = Number(text);

  if (!POSITIVE_INTEGER.test(text) || !Number.isSafeInteger(id)) {
    throw new ValidationError(`${field} must be a positive integer.`);
  }
  return id;
}
