import { Router } from 'express';

// ══ Rutas de listas ─────────────────────────────────────
// Todas exigen autenticación. Leer está permitido a cualquier usuario;
// crear, cambiar y borrar pasan además por authorizeModification.

/**
 * @param {{
 *   watchlistController: ReturnType<typeof import('../controllers/watchlist.controller.js').createWatchlistController>,
 *   authenticate: import('express').RequestHandler,
 *   authorizeModification: import('express').RequestHandler,
 * }} deps
 */
export function createWatchlistRouter({ watchlistController, authenticate, authorizeModification }) {
  const router = Router();

  router.use(authenticate);

  router.get('/:userId', watchlistController.getWatchlist);
  router.post('/:userId/movies', authorizeModification, watchlistController.addMovie);
  router.put('/:userId/movies/:movieId', authorizeModification, watchlistController.updateMovie);
  router.delete('/:userId/movies/:movieId', authorizeModification, watchlistController.removeMovie);

  return router;
}
