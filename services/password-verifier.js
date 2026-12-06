import bcrypt from 'bcryptjs';

// ══ Verificación de contraseñas ─────────────────────────
// Cuando el usuario no existe se compara igualmente contra un hash de
// relleno. Sin eso, la respuesta llegaría mucho antes que con un usuario
// real y permitiría averiguar qué nombres existen midiendo el tiempo.

// Hash bcrypt (coste 10, igual que data/users.json) de un valor aleatorio descartado
const DUMMY_HASH = '$2b$10$BIRjuUEAc2kWSnWKF6aJ6OEDDlZCe7VxPHi5FiEXBbBe7RZRr45fO';

/**
 * @param {{
 *   compare?: (password: string, hash: string) => Promise<boolean>,
 *   dummyHash?: string,
 * }} [options]
 */
export function createPasswordVerifier({ compare = bcrypt.compare, dummyHash = DUMMY_HASH } = {}) {
  return {
    /**
     * @param {string} password Contraseña recibida
     * @param {string | null} passwordHash Hash guardado, o null si el usuario no existe
     * @returns {Promise<boolean>}
     */
    async verify(password, passwordHash) {
      if (!passwordHash) {
        await compare(password, dummyHash);
        return false;
      }
      return compare(password, passwordHash);
    },
  };
}
