// ══ Errores de dominio ──────────────────────────────────
// Describen qué salió mal sin hablar de HTTP. El manejador de errores
// los traduce a códigos de estado. Su mensaje llega tal cual al
// cliente, así que nunca debe incluir detalles internos.

/** Datos de entrada que no cumplen las reglas (400) */
export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

/** Usuario o película inexistente (404) */
export class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NotFoundError';
  }
}

/**
 * Usuario o contraseña incorrectos (401). El mensaje es el mismo en
 * ambos casos para no revelar qué nombres de usuario existen.
 */
export class InvalidCredentialsError extends Error {
  constructor(message = 'Invalid username or password.') {
    super(message);
    this.name = 'InvalidCredentialsError';
  }
}

/** JWT mal formado, con firma inválida o caducado (401) */
export class InvalidTokenError extends Error {
  constructor(message = 'Invalid or expired token.') {
    super(message);
    this.name = 'InvalidTokenError';
  }
}
