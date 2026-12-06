import { ConfigError, loadConfig } from './config/index.js';
import { buildApp } from './container.js';

// ══ Punto de entrada ────────────────────────────────────

function createServerApp() {
  try {
    const config = loadConfig();
    return { port: config.port, app: buildApp({ jwtConfig: config.jwt }) };
  } catch (error) {
    // Un error de configuración se explica con su mensaje; el resto, con su traza
    console.error(error instanceof ConfigError ? `Error de configuración: ${error.message}` : error);
    process.exit(1);
  }
}

const { port: PORT, app } = createServerApp();

const server = app.listen(PORT, (error) => {
  // En Express 5 los errores al abrir el puerto llegan a este callback
  if (error) {
    console.error(`No se pudo iniciar el servidor: ${error.message}`);
    process.exitCode = 1;
    return;
  }
  console.log(`Server running on port ${PORT}...`);
});

// ══ Cierre ordenado ─────────────────────────────────────
// Deja terminar las peticiones en curso antes de salir (Ctrl+C o SIGTERM)

function shutdown(signal) {
  console.log(`\n${signal} recibido, cerrando el servidor...`);
  server.close(() => process.exit(0));
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
