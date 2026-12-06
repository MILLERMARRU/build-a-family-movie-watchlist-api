import express from 'express';
import helmet from 'helmet';
import { notFoundHandler } from './middleware/not-found.js';

// ══ Aplicación Express ──────────────────────────────────
// Middlewares globales y montaje de rutas. Recibe los routers ya
// construidos, así se puede probar con dependencias falsas.

/**
 * @param {{
 *   authRouter: import('express').Router,
 *   watchlistRouter: import('express').Router,
 *   errorHandler: import('express').ErrorRequestHandler,
 * }} deps
 */
export function createApp({ authRouter, watchlistRouter, errorHandler }) {
  const app = express();

  app.use(helmet());
  app.use(express.json());

  app.get('/', (req, res) => {
    res.send('Family Movie Watchlist API');
  });

  app.use('/api/auth', authRouter);
  app.use('/api/watchlist', watchlistRouter);

  // Siempre al final: primero las rutas inexistentes, luego los errores
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
