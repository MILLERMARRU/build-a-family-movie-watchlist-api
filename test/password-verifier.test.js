// ══ Pruebas del verificador de contraseñas ──────────────

import { test } from 'node:test';
import assert from 'node:assert/strict';
import users from '../data/users.json' with { type: 'json' };
import { createPasswordVerifier } from '../services/password-verifier.js';

const dad = users.find((user) => user.username === 'dad_miller');

test('compara contra el hash bcrypt real de data/users.json', async () => {
  const verifier = createPasswordVerifier();

  assert.equal(await verifier.verify('parent456', dad.passwordHash), true);
  assert.equal(await verifier.verify('wrong-password', dad.passwordHash), false);
});

test('sin hash compara igualmente contra el de relleno y devuelve false', async () => {
  const calls = [];
  const verifier = createPasswordVerifier({
    compare: async (password, hash) => {
      calls.push(hash);
      return true; // aunque coincidiera, sin usuario nunca es válido
    },
    dummyHash: 'hash-de-relleno',
  });

  assert.equal(await verifier.verify('cualquiera', null), false);
  assert.deepEqual(calls, ['hash-de-relleno']);
});

test('el hash de relleno por defecto es un hash bcrypt válido', async () => {
  // Si no lo fuera, bcrypt respondería al instante y el usuario inexistente se notaría
  const verifier = createPasswordVerifier();
  const start = performance.now();

  assert.equal(await verifier.verify('cualquiera', null), false);
  assert.ok(performance.now() - start > 5, 'la comparación de relleno debería costar como una real');
});
