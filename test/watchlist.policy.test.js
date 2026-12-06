// ══ Pruebas de la política de permisos y authorizeModification ──

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { canModifyWatchlist } from '../policies/watchlist.policy.js';
import { authorizeModification } from '../middleware/authorize.js';
import { createMockResponse, createNextSpy } from './support/mock-response.js';

describe('canModifyWatchlist', () => {
  test('un parent puede modificar cualquier lista', () => {
    assert.equal(canModifyWatchlist({ id: 1, role: 'parent' }, '3'), true);
    assert.equal(canModifyWatchlist({ id: 1, role: 'parent' }, '1'), true);
  });

  test('un child solo puede modificar la suya, aunque un id sea número y otro texto', () => {
    assert.equal(canModifyWatchlist({ id: 3, role: 'child' }, '3'), true);
    assert.equal(canModifyWatchlist({ id: '3', role: 'child' }, 3), true);
    assert.equal(canModifyWatchlist({ id: 3, role: 'child' }, '4'), false);
  });

  test('un rol desconocido no puede modificar nada', () => {
    // Incluye claves que un objeto literal heredaría de Object.prototype
    for (const role of ['admin', 'constructor', 'toString', '__proto__', undefined]) {
      assert.equal(canModifyWatchlist({ id: 1, role }, '1'), false, `role=${role}`);
    }
  });

  test('sin usuario o sin dueño de la lista se deniega', () => {
    assert.equal(canModifyWatchlist(undefined, '1'), false);
    assert.equal(canModifyWatchlist({ id: 1, role: 'parent' }, undefined), false);
  });
});

describe('authorizeModification', () => {
  test('responde 403 { error: "Access denied" } si un child toca otra lista', () => {
    const res = createMockResponse();
    const next = createNextSpy();

    authorizeModification({ user: { id: '3', role: 'child' }, params: { userId: '4' } }, res, next);

    assert.equal(res.statusCode, 403);
    assert.deepEqual(res.body, { error: 'Access denied' });
    assert.equal(next.called, false);
  });

  test('llama a next() para un parent o un child con su propia lista', () => {
    const allowed = [
      { user: { id: '1', role: 'parent' }, params: { userId: '3' } },
      { user: { id: 3, role: 'child' }, params: { userId: '3' } },
    ];

    for (const req of allowed) {
      const next = createNextSpy();
      authorizeModification(req, createMockResponse(), next);
      assert.equal(next.called, true);
      assert.equal(next.error, undefined);
    }
  });
});
