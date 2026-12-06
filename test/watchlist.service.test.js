// ══ Pruebas del servicio de listas ──────────────────────
// Sobre el repositorio en memoria: no se toca data/watchlists.json.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWatchlistService } from '../services/watchlist.service.js';
import { NotFoundError } from '../errors/domain-errors.js';
import { createInMemoryWatchlistRepository } from './support/in-memory-watchlist.repository.js';

const users = [{ id: 1 }, { id: 3 }];

function createService() {
  const watchlistRepository = createInMemoryWatchlistRepository({
    users,
    watchlists: { 1: [{ id: 1, title: 'The Dark Knight', genre: 'Action', watched: true }] },
  });
  const userRepository = { findById: (id) => users.find((user) => user.id === id) ?? null };

  return createWatchlistService({ userRepository, watchlistRepository });
}

/** Comprueba que fn lanza NotFoundError con el mensaje indicado */
function assertNotFound(fn, message) {
  assert.throws(fn, (error) => error instanceof NotFoundError && error.message === message);
}

test('devuelve la lista del usuario, o una vacía si aún no tiene', () => {
  const service = createService();

  assert.equal(service.getWatchlist(1)[0].title, 'The Dark Knight');
  assert.deepEqual(service.getWatchlist(3), []);
});

test('agrega películas sin ver con id consecutivo', () => {
  const service = createService();

  assert.deepEqual(service.addMovie(1, { title: 'Inception', genre: 'Sci-Fi' }), {
    id: 2,
    title: 'Inception',
    genre: 'Sci-Fi',
    watched: false,
  });
});

test('actualiza y elimina películas existentes', () => {
  const service = createService();

  assert.equal(service.updateMovie(1, 1, { watched: false }).watched, false);
  service.removeMovie(1, 1);
  assert.deepEqual(service.getWatchlist(1), []);
});

test('distingue usuario inexistente de película inexistente', () => {
  const service = createService();

  assertNotFound(() => service.getWatchlist(99), 'User not found.');
  assertNotFound(() => service.addMovie(99, { title: 'Up', genre: 'Animation' }), 'User not found.');
  assertNotFound(() => service.updateMovie(1, 99, { watched: true }), 'Movie not found.');
  assertNotFound(() => service.removeMovie(1, 99), 'Movie not found.');
  assertNotFound(() => service.removeMovie(99, 1), 'User not found.');
});

test('lanza un TypeError si le faltan dependencias', () => {
  assert.throws(() => createWatchlistService({}), TypeError);
});
