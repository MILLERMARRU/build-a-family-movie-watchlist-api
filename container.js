import { createApp } from './app.js';
import { createUserRepository } from './repositories/user.repository.js';
import { createWatchlistRepository } from './repositories/watchlist.repository.js';
import { createPasswordVerifier } from './services/password-verifier.js';
import { createTokenService } from './services/token.service.js';
import { createAuthService } from './services/auth.service.js';
import { createWatchlistService } from './services/watchlist.service.js';
import { createAuthController } from './controllers/auth.controller.js';
import { createWatchlistController } from './controllers/watchlist.controller.js';
import { createAuthRouter } from './routes/auth.js';
import { createWatchlistRouter } from './routes/watchlist.js';
import { createAuthenticate } from './middleware/authenticate.js';
import { authorizeModification } from './middleware/authorize.js';
import { createErrorHandler } from './middleware/error-handler.js';

// ══ Contenedor de dependencias ──────────────────────────
// Único lugar que conoce las implementaciones concretas y las conecta.
// Las pruebas pasan repositorios en memoria para no tocar data/.

/**
 * @param {{
 *   jwtConfig: { secret: string, expiresIn: string | number },
 *   userRepository?: ReturnType<typeof createUserRepository>,
 *   watchlistRepository?: ReturnType<typeof createWatchlistRepository>,
 *   passwordVerifier?: ReturnType<typeof createPasswordVerifier>,
 *   logger?: Pick<Console, 'error'>,
 * }} deps
 */
export function buildApp({
  jwtConfig,
  userRepository = createUserRepository(),
  watchlistRepository = createWatchlistRepository(),
  passwordVerifier = createPasswordVerifier(),
  logger = console,
}) {
  // Un solo servicio de tokens firma en el login y verifica en las rutas
  const tokenService = createTokenService(jwtConfig);

  const authService = createAuthService({ userRepository, passwordVerifier, tokenService });
  const watchlistService = createWatchlistService({ userRepository, watchlistRepository });

  return createApp({
    authRouter: createAuthRouter({
      authController: createAuthController({ authService }),
    }),
    watchlistRouter: createWatchlistRouter({
      watchlistController: createWatchlistController({ watchlistService }),
      authenticate: createAuthenticate({ verifyToken: tokenService.verify }),
      authorizeModification,
    }),
    errorHandler: createErrorHandler({ logger }),
  });
}
