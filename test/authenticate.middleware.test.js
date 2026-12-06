// ══ Pruebas del middleware authenticate ─────────────────

import { describe, test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { authenticate, createAuthenticate, extractBearerToken } from '../middleware/authenticate.js';
import { InvalidTokenError } from '../errors/domain-errors.js';
import { ConfigError } from '../config/index.js';
import { createMockResponse, createNextSpy } from './support/mock-response.js';

const PAYLOAD = { id: 3, username: 'jake_miller', role: 'child' };

/** authenticate con un verificador falso: "valid" es el único token válido */
const fakeAuthenticate = createAuthenticate({
  verifyToken: (token) => {
    if (token === 'valid') return PAYLOAD;
    if (token === 'explode') throw new Error('fallo interno');
    throw new InvalidTokenError();
  },
});

function run(middleware, headers) {
  const req = { headers };
  const res = createMockResponse();
  const next = createNextSpy();
  middleware(req, res, next);
  return { req, res, next };
}

describe('extractBearerToken', () => {
  test('extrae el token del esquema Bearer, sin importar mayúsculas', () => {
    assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
    assert.equal(extractBearerToken('bearer abc'), 'abc');
  });

  test('devuelve null sin header, con otro esquema o sin token', () => {
    for (const header of [undefined, '', 'Bearer', 'Bearer ', 'Basic dXNlcjpwYXNz', 'abc']) {
      assert.equal(extractBearerToken(header), null, `header=${header}`);
    }
  });
});

describe('createAuthenticate', () => {
  test('sin token responde 401 { error: "No token provided." }', () => {
    for (const headers of [{}, { authorization: 'Basic abc' }]) {
      const { res, next } = run(fakeAuthenticate, headers);
      assert.equal(res.statusCode, 401);
      assert.deepEqual(res.body, { error: 'No token provided.' });
      assert.equal(next.called, false);
    }
  });

  test('con un token inválido responde 401 { error: "Invalid or expired token." }', () => {
    const { res, next } = run(fakeAuthenticate, { authorization: 'Bearer invalid' });

    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.body, { error: 'Invalid or expired token.' });
    assert.equal(next.called, false);
  });

  test('con un token válido guarda el contenido en req.user y llama a next()', () => {
    const { req, res, next } = run(fakeAuthenticate, { authorization: 'Bearer valid' });

    assert.deepEqual(req.user, PAYLOAD);
    assert.equal(next.called, true);
    assert.equal(next.error, undefined);
    assert.equal(res.body, undefined);
  });

  test('un fallo que no es del token se pasa a next(error) en lugar de responder 401', () => {
    const { res, next } = run(fakeAuthenticate, { authorization: 'Bearer explode' });

    assert.equal(res.body, undefined);
    assert.equal(next.error.message, 'fallo interno');
  });
});

describe('authenticate (configurado desde el entorno)', () => {
  const originalSecret = process.env.JWT_SECRET;

  afterEach(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  test('verifica con el JWT_SECRET actual, aunque se defina después de importar', () => {
    process.env.JWT_SECRET = 'secreto-definido-despues';
    const token = jwt.sign(PAYLOAD, process.env.JWT_SECRET, { expiresIn: '1h' });

    const { req, next } = run(authenticate, { authorization: `Bearer ${token}` });

    assert.equal(next.called, true);
    assert.equal(req.user.id, 3);
    assert.equal(req.user.role, 'child');
  });

  test('sin JWT_SECRET responde "No token provided." si no hay token, y error de servidor si lo hay', () => {
    delete process.env.JWT_SECRET;

    assert.deepEqual(run(authenticate, {}).res.body, { error: 'No token provided.' });

    const { res, next } = run(authenticate, { authorization: 'Bearer abc' });
    assert.equal(res.body, undefined);
    assert.ok(next.error instanceof ConfigError);
  });
});
