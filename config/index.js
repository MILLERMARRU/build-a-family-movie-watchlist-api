// ══ Configuración ───────────────────────────────────────
// Lee las variables de entorno (cargadas desde .env por npm start) y
// falla al arrancar si falta algo imprescindible, en lugar de hacerlo
// con la primera petición.

export const DEFAULT_PORT = 3000;
export const DEFAULT_JWT_EXPIRES_IN = '1h';

/** Error de configuración: el servidor no puede arrancar */
export class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

/**
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {string}
 * @throws {ConfigError} Si JWT_SECRET falta o está vacía
 */
export function readJwtSecret(env = process.env) {
  const secret = env.JWT_SECRET?.trim();

  if (!secret) {
    throw new ConfigError(
      'JWT_SECRET no está definida. Copia .env.example a .env y asígnale un valor aleatorio.',
    );
  }
  return secret;
}

/**
 * jsonwebtoken lee un texto sin unidad como milisegundos ("3600" serían
 * 3,6 segundos), así que un número suelto se convierte a segundos.
 *
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {string | number}
 */
export function readJwtExpiresIn(env = process.env) {
  const value = env.JWT_EXPIRES_IN?.trim();

  if (!value) {
    return DEFAULT_JWT_EXPIRES_IN;
  }
  return /^\d+$/.test(value) ? Number(value) : value;
}

/**
 * @param {NodeJS.ProcessEnv} [env]
 * @throws {ConfigError}
 */
export function loadConfig(env = process.env) {
  return Object.freeze({
    port: parsePort(env.PORT),
    jwt: Object.freeze({
      secret: readJwtSecret(env),
      expiresIn: readJwtExpiresIn(env),
    }),
  });
}

function parsePort(value) {
  if (value === undefined || value.trim() === '') {
    return DEFAULT_PORT;
  }

  const port = Number(value);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new ConfigError(`PORT no es un puerto válido: "${value}".`);
  }
  return port;
}
