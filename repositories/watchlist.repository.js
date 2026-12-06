import * as db from '../utils/db.js';

// ══ Repositorio de listas ───────────────────────────────
// Adapta las funciones de utils/db.js, que guardan las listas en
// data/watchlists.json. Para usar otro almacenamiento basta con otro
// objeto con estos cuatro métodos.

/**
 * @typedef {{ id: number, title: string, genre: string, watched: boolean }} Movie
 */

/**
 * @param {{ store?: Pick<typeof db, 'getWatchlist' | 'addMovie' | 'updateMovie' | 'deleteMovie'> }} [options]
 */
export function createWatchlistRepository({ store = db } = {}) {
  return {
    /** @returns {Movie[] | null} */
    findByUserId: (userId) => store.getWatchlist(userId),

    /** @returns {Movie | null} */
    addMovie: (userId, movie) => store.addMovie(userId, movie),

    /** @returns {Movie | null} null si el usuario o la película no existen */
    updateMovie: (userId, movieId, updates) => store.updateMovie(userId, movieId, updates),

    /** @returns {boolean | null} null si el usuario o la película no existen */
    deleteMovie: (userId, movieId) => store.deleteMovie(userId, movieId),
  };
}
