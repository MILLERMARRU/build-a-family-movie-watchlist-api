// ══ Pruebas de integración de la API ────────────────────
// La aplicación completa en un puerto libre, con los usuarios reales de
// data/users.json (bcrypt incluido) y las listas en memoria, sembradas
// con data/watchlists.json. El archivo de datos no se modifica.

import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import users from '../data/users.json' with { type: 'json' };
import watchlists from '../data/watchlists.json' with { type: 'json' };
import { buildApp } from '../container.js';
import { createUserRepository } from '../repositories/user.repository.js';
import { createInMemoryWatchlistRepository } from './support/in-memory-watchlist.repository.js';

const JWT_CONFIG = { secret: 'secreto-de-integracion', expiresIn: '1h' };
const silentLogger = { error() {} };

async function startServer(overrides = {}) {
  const app = buildApp({
    jwtConfig: JWT_CONFIG,
    userRepository: createUserRepository(),
    watchlistRepository: createInMemoryWatchlistRepository({ users, watchlists }),
    logger: silentLogger,
    ...overrides,
  });
  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(0, (error) => (error ? reject(error) : resolve(instance)));
  });
  return { server, baseUrl: `http://localhost:${server.address().port}` };
}

function stopServer(server) {
  server.closeAllConnections();
  return new Promise((resolve) => server.close(resolve));
}

let server;
let baseUrl;
const tokens = {};

/** Petición JSON que devuelve el estado y el cuerpo ya interpretado */
async function request(method, path, { token, body, rawBody, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...((body !== undefined || rawBody !== undefined) && { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const text = await response.text();
  const isJson = response.headers.get('content-type')?.includes('application/json');

  return { status: response.status, headers: response.headers, body: isJson ? JSON.parse(text) : text };
}

const login = (username, password) => request('POST', '/api/auth/login', { body: { username, password } });

before(async () => {
  ({ server, baseUrl } = await startServer());

  const [parent, child] = await Promise.all([login('dad_miller', 'parent456'), login('jake_miller', 'child123')]);
  tokens.parent = parent.body.token; // dad_miller, id 1
  tokens.child = child.body.token; // jake_miller, id 3
});

after(() => stopServer(server));

describe('GET /', () => {
  test('responde el nombre de la API con las cabeceras de helmet', async () => {
    const { status, body, headers } = await request('GET', '/');

    assert.equal(status, 200);
    assert.equal(body, 'Family Movie Watchlist API');
    assert.equal(headers.get('x-content-type-options'), 'nosniff');
    assert.equal(headers.get('x-powered-by'), null);
  });
});

describe('POST /api/auth/login', () => {
  test('sin usuario o contraseña responde 400', async () => {
    for (const body of [{}, { username: 'dad_miller' }, { password: 'parent456' }]) {
      const response = await request('POST', '/api/auth/login', { body });
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: 'Username and password are required.' });
    }
  });

  test('sin cuerpo JSON responde 400', async () => {
    const response = await request('POST', '/api/auth/login');
    assert.equal(response.status, 400);
  });

  test('un JSON mal formado responde 400', async () => {
    const response = await request('POST', '/api/auth/login', { rawBody: '{"username":' });

    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { error: 'Malformed JSON body.' });
  });

  test('usuario inexistente y contraseña incorrecta responden 401 con el mismo mensaje', async () => {
    const unknown = await login('ghost_user', 'whatever123');
    const wrong = await login('dad_miller', 'wrong-password');

    assert.equal(unknown.status, 401);
    assert.equal(wrong.status, 401);
    assert.deepEqual(unknown.body, wrong.body);
  });

  test('con credenciales válidas responde 200 con el token y sin datos sensibles', async () => {
    const { status, body } = await login('dad_miller', 'parent456');

    assert.equal(status, 200);
    assert.equal(typeof body.token, 'string');
    assert.deepEqual(body.user, { id: 1, name: 'David Miller', username: 'dad_miller', role: 'parent' });
    assert.ok(!JSON.stringify(body).includes('passwordHash'));
    assert.ok(!JSON.stringify(body).includes('parent456'));

    const payload = jwt.verify(body.token, JWT_CONFIG.secret);
    assert.deepEqual([payload.id, payload.username, payload.role], [1, 'dad_miller', 'parent']);
  });
});

describe('autenticación de /api/watchlist', () => {
  test('sin header Authorization responde 401', async () => {
    const response = await request('GET', '/api/watchlist/1');

    assert.equal(response.status, 401);
    assert.deepEqual(response.body, { error: 'No token provided.' });
  });

  test('con un token mal formado, caducado, ajeno o sin firmar responde 401', async () => {
    const expired = jwt.sign({ id: 1, role: 'parent', exp: Math.floor(Date.now() / 1000) - 60 }, JWT_CONFIG.secret);
    const foreign = jwt.sign({ id: 1, role: 'parent' }, 'otro-secreto');
    const unsigned = jwt.sign({ id: 1, role: 'parent' }, null, { algorithm: 'none' });

    for (const token of ['malformed.token.value', expired, foreign, unsigned]) {
      const response = await request('GET', '/api/watchlist/1', { token });
      assert.equal(response.status, 401);
      assert.deepEqual(response.body, { error: 'Invalid or expired token.' });
    }
  });
});

describe('GET /api/watchlist/:userId', () => {
  test('cualquier usuario autenticado puede leer cualquier lista', async () => {
    const { status, body } = await request('GET', '/api/watchlist/1', { token: tokens.child });

    assert.equal(status, 200);
    assert.equal(body.userId, 1);
    assert.ok(body.watchlist.some((movie) => movie.title === 'The Dark Knight'));
  });

  test('responde 404 si el usuario no existe y 400 si el id no es válido', async () => {
    assert.equal((await request('GET', '/api/watchlist/99', { token: tokens.parent })).status, 404);
    assert.equal((await request('GET', '/api/watchlist/abc', { token: tokens.parent })).status, 400);
  });
});

describe('POST /api/watchlist/:userId/movies', () => {
  test('un parent agrega películas a cualquier lista (201)', async () => {
    const { status, body } = await request('POST', '/api/watchlist/3/movies', {
      token: tokens.parent,
      body: { title: 'Parent Movie', genre: 'Drama' },
    });

    assert.equal(status, 201);
    assert.equal(body.movie.title, 'Parent Movie');
    assert.equal(body.movie.watched, false);

    const list = await request('GET', '/api/watchlist/3', { token: tokens.parent });
    assert.ok(list.body.watchlist.some((movie) => movie.id === body.movie.id));
  });

  test('un child agrega a su lista (201) pero no a la de otro (403)', async () => {
    const own = await request('POST', '/api/watchlist/3/movies', {
      token: tokens.child,
      body: { title: 'Child Movie', genre: 'Action' },
    });
    const other = await request('POST', '/api/watchlist/1/movies', {
      token: tokens.child,
      body: { title: 'Blocked Movie', genre: 'Action' },
    });

    assert.equal(own.status, 201);
    assert.equal(other.status, 403);
    assert.deepEqual(other.body, { error: 'Access denied' });
  });

  test('valida el cuerpo antes de guardar (400)', async () => {
    const missingGenre = await request('POST', '/api/watchlist/3/movies', { token: tokens.child, body: { title: 'Up' } });
    const extraField = await request('POST', '/api/watchlist/3/movies', {
      token: tokens.child,
      body: { title: 'Up', genre: 'Animation', id: 1 },
    });

    assert.equal(missingGenre.status, 400);
    assert.equal(extraField.status, 400);
  });
});

describe('PUT /api/watchlist/:userId/movies/:movieId', () => {
  test('un parent actualiza películas de cualquier lista (200)', async () => {
    const { status, body } = await request('PUT', '/api/watchlist/1/movies/2', {
      token: tokens.parent,
      body: { watched: true },
    });

    assert.equal(status, 200);
    assert.deepEqual(body.movie, { id: 2, title: 'Inception', genre: 'Sci-Fi', watched: true });
  });

  test('un child actualiza su lista (200) pero no la de otro (403)', async () => {
    const own = await request('PUT', '/api/watchlist/3/movies/2', { token: tokens.child, body: { watched: true } });
    const other = await request('PUT', '/api/watchlist/1/movies/1', { token: tokens.child, body: { watched: true } });

    assert.equal(own.status, 200);
    assert.equal(own.body.movie.watched, true);
    assert.equal(other.status, 403);
  });

  test('responde 404 si la película no existe y 400 si no hay cambios', async () => {
    assert.equal((await request('PUT', '/api/watchlist/3/movies/999', { token: tokens.child, body: { watched: true } })).status, 404);
    assert.equal((await request('PUT', '/api/watchlist/3/movies/2', { token: tokens.child, body: {} })).status, 400);
  });
});

describe('DELETE /api/watchlist/:userId/movies/:movieId', () => {
  test('un parent elimina películas de cualquier lista (200)', async () => {
    const created = await request('POST', '/api/watchlist/4/movies', { token: tokens.parent, body: { title: 'Temporal', genre: 'Drama' } });
    const { status } = await request('DELETE', `/api/watchlist/4/movies/${created.body.movie.id}`, { token: tokens.parent });

    assert.equal(status, 200);
    const list = await request('GET', '/api/watchlist/4', { token: tokens.parent });
    assert.ok(!list.body.watchlist.some((movie) => movie.title === 'Temporal'));
  });

  test('un child elimina de su lista (200) pero no de la de otro (403)', async () => {
    const created = await request('POST', '/api/watchlist/3/movies', { token: tokens.child, body: { title: 'Para borrar', genre: 'Action' } });
    const own = await request('DELETE', `/api/watchlist/3/movies/${created.body.movie.id}`, { token: tokens.child });
    const other = await request('DELETE', '/api/watchlist/1/movies/1', { token: tokens.child });

    assert.equal(own.status, 200);
    assert.equal(other.status, 403);
  });

  test('responde 404 si la película no existe', async () => {
    assert.equal((await request('DELETE', '/api/watchlist/3/movies/999', { token: tokens.child })).status, 404);
  });
});

describe('errores generales', () => {
  test('una ruta inexistente responde 404 en JSON', async () => {
    const { status, body } = await request('GET', '/api/nada');

    assert.equal(status, 404);
    assert.match(body.error, /Route not found/);
  });

  test('un fallo inesperado responde 500 sin exponer detalles', async () => {
    const broken = await startServer({
      watchlistRepository: {
        findByUserId: () => {
          throw new Error('disco lleno');
        },
      },
    });

    try {
      const response = await fetch(`${broken.baseUrl}/api/watchlist/1`, { headers: { Authorization: `Bearer ${tokens.parent}` } });
      assert.equal(response.status, 500);
      assert.deepEqual(await response.json(), { error: 'Internal Server Error' });
    } finally {
      await stopServer(broken.server);
    }
  });
});
