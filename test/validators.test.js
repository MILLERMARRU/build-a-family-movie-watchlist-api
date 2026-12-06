// ══ Pruebas de los validadores ──────────────────────────

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { ValidationError } from '../errors/domain-errors.js';
import { parseId } from '../validators/id.validator.js';
import { validateLoginBody } from '../validators/login.validator.js';
import { MOVIE_LIMITS, validateMovieUpdate, validateNewMovie } from '../validators/movie.validator.js';

/** Comprueba que fn lanza ValidationError con el mensaje indicado */
function assertInvalid(fn, message) {
  assert.throws(fn, (error) => error instanceof ValidationError && error.message === message);
}

describe('parseId', () => {
  test('convierte enteros positivos a número', () => {
    assert.equal(parseId('1', 'userId'), 1);
    assert.equal(parseId('42', 'movieId'), 42);
  });

  test('rechaza lo que no es un entero positivo', () => {
    for (const value of ['0', '-1', 'abc', '1.5', '01', '', ' 1', '1e3', '9007199254740993']) {
      assertInvalid(() => parseId(value, 'userId'), 'userId must be a positive integer.');
    }
  });
});

describe('validateLoginBody', () => {
  test('devuelve el usuario sin espacios y la contraseña tal cual', () => {
    assert.deepEqual(validateLoginBody({ username: ' dad_miller ', password: ' parent456 ' }), {
      username: 'dad_miller',
      password: ' parent456 ',
    });
  });

  test('exige usuario y contraseña como texto no vacío', () => {
    const invalidBodies = [
      undefined,
      null,
      [],
      'dad_miller',
      {},
      { username: 'dad_miller' },
      { password: 'parent456' },
      { username: '   ', password: 'parent456' },
      { username: 'dad_miller', password: '' },
      { username: 1, password: 'parent456' },
    ];

    for (const body of invalidBodies) {
      assertInvalid(() => validateLoginBody(body), 'Username and password are required.');
    }
  });
});

describe('validateNewMovie', () => {
  test('devuelve título y género sin espacios', () => {
    assert.deepEqual(validateNewMovie({ title: '  Up ', genre: ' Animation ' }), { title: 'Up', genre: 'Animation' });
  });

  test('exige un objeto JSON', () => {
    for (const body of [undefined, null, [], 'Up']) {
      assertInvalid(() => validateNewMovie(body), 'Request body must be a JSON object.');
    }
  });

  test('exige título y género no vacíos', () => {
    assertInvalid(() => validateNewMovie({ genre: 'Drama' }), 'title must be a non-empty string.');
    assertInvalid(() => validateNewMovie({ title: 'Up', genre: '  ' }), 'genre must be a non-empty string.');
    assertInvalid(() => validateNewMovie({ title: 42, genre: 'Drama' }), 'title must be a non-empty string.');
  });

  test('limita la longitud de título y género', () => {
    const title = 'a'.repeat(MOVIE_LIMITS.title + 1);

    assertInvalid(() => validateNewMovie({ title, genre: 'Drama' }), `title must be at most ${MOVIE_LIMITS.title} characters.`);
  });

  test('rechaza campos que no se pueden fijar al crear', () => {
    assertInvalid(
      () => validateNewMovie({ title: 'Up', genre: 'Animation', watched: true }),
      'Unknown field: watched. Allowed fields: title, genre.',
    );
    // JSON.parse crea "__proto__" como campo propio: también se rechaza
    assertInvalid(
      () => validateNewMovie(JSON.parse('{"title":"Up","genre":"Animation","__proto__":{"admin":true}}')),
      'Unknown field: __proto__. Allowed fields: title, genre.',
    );
  });
});

describe('validateMovieUpdate', () => {
  test('admite cambios parciales', () => {
    assert.deepEqual(validateMovieUpdate({ watched: true }), { watched: true });
    assert.deepEqual(validateMovieUpdate({ title: ' Up ', genre: 'Animation', watched: false }), {
      title: 'Up',
      genre: 'Animation',
      watched: false,
    });
  });

  test('exige al menos un campo', () => {
    assertInvalid(() => validateMovieUpdate({}), 'Provide at least one field to update: title, genre, watched.');
  });

  test('watched debe ser booleano', () => {
    assertInvalid(() => validateMovieUpdate({ watched: 'yes' }), 'watched must be a boolean.');
  });

  test('rechaza campos desconocidos, incluido el id', () => {
    assertInvalid(() => validateMovieUpdate({ id: 99 }), 'Unknown field: id. Allowed fields: title, genre, watched.');
  });
});
