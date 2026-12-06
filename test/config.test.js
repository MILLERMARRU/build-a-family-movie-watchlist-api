// ══ Pruebas de la configuración ─────────────────────────

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ConfigError, loadConfig, readJwtExpiresIn, readJwtSecret } from '../config/index.js';

const SECRET = 'un-secreto-de-prueba';

test('usa el puerto 3000 y tokens de 1h por defecto', () => {
  const config = loadConfig({ JWT_SECRET: SECRET });

  assert.equal(config.port, 3000);
  assert.deepEqual(config.jwt, { secret: SECRET, expiresIn: '1h' });
});

test('lee PORT y JWT_EXPIRES_IN del entorno', () => {
  const config = loadConfig({ PORT: '4000', JWT_SECRET: SECRET, JWT_EXPIRES_IN: '30m' });

  assert.equal(config.port, 4000);
  assert.equal(config.jwt.expiresIn, '30m');
});

test('rechaza un PORT que no es un puerto válido', () => {
  for (const PORT of ['abc', '-1', '70000', '3000.5']) {
    assert.throws(() => loadConfig({ PORT, JWT_SECRET: SECRET }), ConfigError, `PORT=${PORT}`);
  }
});

test('exige JWT_SECRET y le quita los espacios', () => {
  for (const JWT_SECRET of [undefined, '', '   ']) {
    assert.throws(() => readJwtSecret({ JWT_SECRET }), ConfigError);
  }
  assert.equal(readJwtSecret({ JWT_SECRET: `  ${SECRET}  ` }), SECRET);
});

test('un JWT_EXPIRES_IN solo numérico se interpreta como segundos', () => {
  assert.equal(readJwtExpiresIn({ JWT_EXPIRES_IN: '3600' }), 3600);
  assert.equal(readJwtExpiresIn({ JWT_EXPIRES_IN: '7d' }), '7d');
  assert.equal(readJwtExpiresIn({ JWT_EXPIRES_IN: '  ' }), '1h');
});

test('la configuración no se puede modificar', () => {
  const config = loadConfig({ JWT_SECRET: SECRET });

  assert.ok(Object.isFrozen(config));
  assert.ok(Object.isFrozen(config.jwt));
});
