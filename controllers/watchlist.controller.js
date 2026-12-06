import { parseId } from '../validators/id.validator.js';
import { validateMovieUpdate, validateNewMovie } from '../validators/movie.validator.js';

// ══ Controlador de listas ───────────────────────────────
// Convierte parámetros y cuerpo en datos validados, llama al servicio y
// elige el código de estado. Los errores pasan al manejador centralizado.

/**
 * @param {{ watchlistService: ReturnType<typeof import('../services/watchlist.service.js').createWatchlistService> }} deps
 */
export function createWatchlistController({ watchlistService }) {
  return {
    /** GET /api/watchlist/:userId */
    getWatchlist(req, res) {
      const userId = parseId(req.params.userId, 'userId');

      res.json({ userId, watchlist: watchlistService.getWatchlist(userId) });
    },

    /** POST /api/watchlist/:userId/movies */
    addMovie(req, res) {
      const userId = parseId(req.params.userId, 'userId');
      const movie = watchlistService.addMovie(userId, validateNewMovie(req.body));

      res.status(201).json({ movie });
    },

    /** PUT /api/watchlist/:userId/movies/:movieId */
    updateMovie(req, res) {
      const userId = parseId(req.params.userId, 'userId');
      const movieId = parseId(req.params.movieId, 'movieId');
      const movie = watchlistService.updateMovie(userId, movieId, validateMovieUpdate(req.body));

      res.json({ movie });
    },

    /** DELETE /api/watchlist/:userId/movies/:movieId */
    removeMovie(req, res) {
      const userId = parseId(req.params.userId, 'userId');
      const movieId = parseId(req.params.movieId, 'movieId');
      watchlistService.removeMovie(userId, movieId);

      res.json({ message: 'Movie removed from watchlist.' });
    },
  };
}
