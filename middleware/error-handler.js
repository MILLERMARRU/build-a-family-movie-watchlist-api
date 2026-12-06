import {
  InvalidCredentialsError,
  InvalidTokenError,
  NotFoundError,
  ValidationError,
} from '../errors/domain-errors.js';

// ══ Manejador centralizado de errores ───────────────────
// Traduce los errores de dominio a códigos HTTP. Lo que no reconoce se
// registra en consola y responde 500 sin exponer detalles internos.

const STATUS_BY_ERROR = [
  [ValidationError, 400],
  [InvalidCredentialsError, 401],
  [InvalidTokenError, 401],
  [NotFoundError, 404],
];

/**
 * @param {{ logger?: Pick<Console, 'error'> }} [options]
 */
export function createErrorHandler({ logger = console } = {}) {
  // Express reconoce un manejador de errores por sus cuatro parámetros
  // eslint-disable-next-line no-unused-vars
  return function errorHandler(error, req, res, next) {
    if (res.headersSent) {
      return next(error);
    }

    const status = STATUS_BY_ERROR.find(([ErrorClass]) => error instanceof ErrorClass)?.[1];
    if (status) {
      return res.status(status).json({ error: error.message });
    }

    // Errores de express.json(): JSON mal formado, cuerpo demasiado grande...
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Malformed JSON body.' });
    }
    if (error.expose && error.status >= 400 && error.status < 500) {
      return res.status(error.status).json({ error: error.message });
    }

    logger.error(error);
    return res.status(500).json({ error: 'Internal Server Error' });
  };
}
