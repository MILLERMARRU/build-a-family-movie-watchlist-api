// ══ Pruebas del servicio de tokens ──────────────────────

import { test } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { createTokenService, verifyJwt } from '../services/token.service.js';
import { InvalidTokenError } from '../errors/domain-errors.js';

const SECRET = 'secreto-de-prueba';
const tokens = createTokenService({ secret: SECRET, expiresIn: '1h' });
const user = { id: 3, name: 'Jake Miller', username: 'jake_miller', role: 'child', passwordHash: '$2a$10$...' };

test('firma solo id, username y role, y verify los devuelve', () => {
  const payload = tokens.verify(tokens.sign(user));

  assert.equal(payload.id, 3);
  assert.equal(payload.username, 'jake_miller');
  assert.equal(payload.role, 'child');
  assert.equal(payload.passwordHash, undefined);
  assert.equal(payload.name, undefined);
  assert.equal(payload.exp - payload.iat, 3600);
});

test('rechaza tokens mal formados o firmados con otro secreto', () => {
  const otherSecret = jwt.sign({ id: 1, role: 'parent' }, 'otro-secreto');

  for (const token of ['not.a.valid.token', 'abc', otherSecret]) {
    assert.throws(() => tokens.verify(token), InvalidTokenError);
  }
});

test('rechaza tokens caducados', () => {
  const expired = jwt.sign({ id: 1, role: 'parent', exp: Math.floor(Date.now() / 1000) - 60 }, SECRET);

  assert.throws(() => tokens.verify(expired), InvalidTokenError);
});

test('solo acepta HS256: rechaza "none" y otros algoritmos aunque usen el mismo secreto', () => {
  const unsigned = jwt.sign({ id: 1, role: 'parent' }, null, { algorithm: 'none' });
  const hs512 = jwt.sign({ id: 1, role: 'parent' }, SECRET, { algorithm: 'HS512' });

  assert.throws(() => verifyJwt(unsigned, SECRET), InvalidTokenError);
  assert.throws(() => verifyJwt(hs512, SECRET), InvalidTokenError);
});

test('exige un secreto y una duración válida al crearse', () => {
  assert.throws(() => createTokenService({ secret: '', expiresIn: '1h' }), TypeError);
  assert.throws(() => createTokenService({ secret: SECRET, expiresIn: '1 hora' }), TypeError);
  assert.doesNotThrow(() => createTokenService({ secret: SECRET, expiresIn: 3600 }));
});
