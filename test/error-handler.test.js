// ══ Pruebas del manejador de errores ────────────────────

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createErrorHandler } from '../middleware/error-handler.js';
import {
  InvalidCredentialsError,
  InvalidTokenError,
  NotFoundError,
  ValidationError,
} from '../errors/domain-errors.js';
import { createMockResponse, createNextSpy } from './support/mock-response.js';

function handle(error, { logger = { error() {} }, res = createMockResponse() } = {}) {
  const next = createNextSpy();
  createErrorHandler({ logger })(error, {}, res, next);
  return { res, next };
}

test('traduce cada error de dominio a su código HTTP con su mensaje', () => {
  const cases = [
    [new ValidationError('title must be a non-empty string.'), 400],
    [new InvalidCredentialsError(), 401],
    [new InvalidTokenError(), 401],
    [new NotFoundError('User not found.'), 404],
  ];

  for (const [error, status] of cases) {
    const { res } = handle(error);
    assert.equal(res.statusCode, status, error.name);
    assert.deepEqual(res.body, { error: error.message });
  }
});

test('un JSON mal formado responde 400 sin el detalle del parser', () => {
  const parseError = Object.assign(new SyntaxError('Unexpected token } in JSON at position 9'), {
    type: 'entity.parse.failed',
    status: 400,
    expose: true,
  });

  assert.deepEqual(handle(parseError).res.body, { error: 'Malformed JSON body.' });
});

test('respeta otros errores 4xx de express.json(), como un cuerpo demasiado grande', () => {
  const tooLarge = Object.assign(new Error('request entity too large'), { status: 413, expose: true });
  const { res } = handle(tooLarge);

  assert.equal(res.statusCode, 413);
  assert.deepEqual(res.body, { error: 'request entity too large' });
});

test('un error inesperado se registra y responde 500 sin detalles', () => {
  const logged = [];
  const { res } = handle(new Error('conexión perdida con el disco'), { logger: { error: (e) => logged.push(e) } });

  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, { error: 'Internal Server Error' });
  assert.equal(logged.length, 1);
});

test('si la respuesta ya empezó, delega en el manejador de Express', () => {
  const res = createMockResponse();
  res.headersSent = true;
  const error = new Error('tarde');

  const { next } = handle(error, { res });

  assert.equal(next.error, error);
});
