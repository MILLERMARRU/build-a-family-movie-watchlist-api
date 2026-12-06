// ══ Pruebas del servicio de autenticación ───────────────
// Con dobles de prueba: no hay bcrypt ni JWT reales.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAuthService } from '../services/auth.service.js';
import { InvalidCredentialsError } from '../errors/domain-errors.js';

const jake = { id: 3, name: 'Jake Miller', username: 'jake_miller', role: 'child', passwordHash: 'hash-de-jake' };

function setup() {
  const verifyCalls = [];
  const service = createAuthService({
    userRepository: { findByUsername: (username) => (username === jake.username ? jake : null) },
    passwordVerifier: {
      verify: async (password, hash) => {
        verifyCalls.push(hash);
        return hash === jake.passwordHash && password === 'child123';
      },
    },
    tokenService: { sign: (user) => `token-de-${user.username}` },
  });
  return { service, verifyCalls };
}

test('con credenciales válidas devuelve el token y los datos públicos del usuario', async () => {
  const { service } = setup();

  assert.deepEqual(await service.login({ username: 'jake_miller', password: 'child123' }), {
    token: 'token-de-jake_miller',
    user: { id: 3, name: 'Jake Miller', username: 'jake_miller', role: 'child' },
  });
});

test('una contraseña incorrecta lanza InvalidCredentialsError', async () => {
  const { service } = setup();

  await assert.rejects(service.login({ username: 'jake_miller', password: 'mal' }), InvalidCredentialsError);
});

test('un usuario inexistente lanza el mismo error y verifica igualmente la contraseña', async () => {
  const { service, verifyCalls } = setup();

  await assert.rejects(service.login({ username: 'ghost_user', password: 'x' }), (error) => {
    assert.ok(error instanceof InvalidCredentialsError);
    assert.equal(error.message, 'Invalid username or password.');
    return true;
  });
  assert.deepEqual(verifyCalls, [null]);
});

test('lanza un TypeError si le faltan dependencias', () => {
  assert.throws(() => createAuthService({}), TypeError);
});
