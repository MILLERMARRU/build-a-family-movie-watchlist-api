import { ValidationError } from '../errors/domain-errors.js';
import { rejectUnknownFields, requireObject, requireText } from './helpers.js';

// ══ Validación de películas ─────────────────────────────
// Devuelven objetos nuevos con solo los campos permitidos: nada de lo
// que envíe el cliente llega sin filtrar a utils/db.js.

export const MOVIE_LIMITS = Object.freeze({ title: 200, genre: 50 });

const CREATE_FIELDS = Object.freeze(['title', 'genre']);
const UPDATE_FIELDS = Object.freeze(['title', 'genre', 'watched']);

/**
 * @param {unknown} body Cuerpo de POST /api/watchlist/:userId/movies
 * @returns {{ title: string, genre: string }}
 * @throws {ValidationError}
 */
export function validateNewMovie(body) {
  const data = requireObject(body);
  rejectUnknownFields(data, CREATE_FIELDS);

  return {
    title: requireText(data.title, 'title', MOVIE_LIMITS.title),
    genre: requireText(data.genre, 'genre', MOVIE_LIMITS.genre),
  };
}

/**
 * Admite cambios parciales, pero al menos un campo.
 *
 * @param {unknown} body Cuerpo de PUT /api/watchlist/:userId/movies/:movieId
 * @returns {{ title?: string, genre?: string, watched?: boolean }}
 * @throws {ValidationError}
 */
export function validateMovieUpdate(body) {
  const data = requireObject(body);
  rejectUnknownFields(data, UPDATE_FIELDS);

  const updates = {};

  if (Object.hasOwn(data, 'title')) {
    updates.title = requireText(data.title, 'title', MOVIE_LIMITS.title);
  }
  if (Object.hasOwn(data, 'genre')) {
    updates.genre = requireText(data.genre, 'genre', MOVIE_LIMITS.genre);
  }
  if (Object.hasOwn(data, 'watched')) {
    if (typeof data.watched !== 'boolean') {
      throw new ValidationError('watched must be a boolean.');
    }
    updates.watched = data.watched;
  }

  if (Object.keys(updates).length === 0) {
    throw new ValidationError(`Provide at least one field to update: ${UPDATE_FIELDS.join(', ')}.`);
  }
  return updates;
}
