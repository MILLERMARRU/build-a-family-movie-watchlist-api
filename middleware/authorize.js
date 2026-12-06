import { canModifyWatchlist } from '../policies/watchlist.policy.js';

// ══ Middleware de autorización ──────────────────────────
// Va después de authenticate en las rutas que modifican una lista. La
// regla de quién puede hacer qué vive en policies/watchlist.policy.js.

/**
 * Permite seguir si req.user puede modificar la lista de req.params.userId;
 * si no, responde 403.
 */
export function authorizeModification(req, res, next) {
  if (!canModifyWatchlist(req.user, req.params?.userId)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  return next();
}
