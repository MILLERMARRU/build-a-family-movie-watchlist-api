import { NotFoundError } from '../errors/domain-errors.js';

// ══ Servicio de listas ──────────────────────────────────
// Operaciones sobre la lista de un usuario. Distingue "el usuario no
// existe" de "la película no existe", algo que utils/db.js no hace
// (devuelve null en ambos casos).

/**
 * @param {{
 *   userRepository: { findById: (id: number) => object | null },
 *   watchlistRepository: ReturnType<typeof import('../repositories/watchlist.repository.js').createWatchlistRepository>,
 * }} deps
 */
export function createWatchlistService({ userRepository, watchlistRepository }) {
  if (!userRepository || !watchlistRepository) {
    throw new TypeError('createWatchlistService necesita userRepository y watchlistRepository');
  }

  function ensureUserExists(userId) {
    if (!userRepository.findById(userId)) {
      throw new NotFoundError('User not found.');
    }
  }

  return {
    getWatchlist(userId) {
      ensureUserExists(userId);
      return watchlistRepository.findByUserId(userId) ?? [];
    },

    addMovie(userId, movie) {
      ensureUserExists(userId);
      return watchlistRepository.addMovie(userId, movie);
    },

    updateMovie(userId, movieId, updates) {
      ensureUserExists(userId);
      const movie = watchlistRepository.updateMovie(userId, movieId, updates);

      if (!movie) {
        throw new NotFoundError('Movie not found.');
      }
      return movie;
    },

    removeMovie(userId, movieId) {
      ensureUserExists(userId);

      if (!watchlistRepository.deleteMovie(userId, movieId)) {
        throw new NotFoundError('Movie not found.');
      }
    },
  };
}
