import * as db from '../utils/db.js';

// ══ Repositorio de usuarios ─────────────────────────────
// Adapta las funciones de utils/db.js. Los servicios dependen de esta
// interfaz y no de dónde estén guardados los usuarios.

/**
 * @typedef {{ id: number, name: string, username: string, role: string, passwordHash: string }} User
 */

/**
 * @param {{ store?: Pick<typeof db, 'findByUsername' | 'findById'> }} [options]
 */
export function createUserRepository({ store = db } = {}) {
  return {
    /** @returns {User | null} */
    findByUsername: (username) => store.findByUsername(username),

    /** @returns {User | null} */
    findById: (id) => store.findById(id),
  };
}
