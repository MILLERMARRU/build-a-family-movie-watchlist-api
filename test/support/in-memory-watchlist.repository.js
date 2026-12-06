// ══ Repositorio de listas en memoria (solo pruebas) ─────
// Imita el comportamiento de utils/db.js (null si el usuario no existe,
// id = máximo + 1, watched = false al crear) sin escribir en data/.

/**
 * @param {{ users: { id: number }[], watchlists: Record<string, object[]> }} seed
 */
export function createInMemoryWatchlistRepository({ users, watchlists }) {
  const lists = structuredClone(watchlists);
  const userExists = (userId) => users.some((user) => user.id === userId);
  const listOf = (userId) => (lists[userId] ??= []);

  return {
    findByUserId(userId) {
      return userExists(userId) ? structuredClone(listOf(userId)) : null;
    },

    addMovie(userId, { title, genre }) {
      if (!userExists(userId)) return null;

      const list = listOf(userId);
      const id = list.length > 0 ? Math.max(...list.map((movie) => movie.id)) + 1 : 1;
      const movie = { id, title, genre, watched: false };
      list.push(movie);
      return structuredClone(movie);
    },

    updateMovie(userId, movieId, updates) {
      if (!userExists(userId)) return null;

      const list = listOf(userId);
      const index = list.findIndex((movie) => movie.id === movieId);
      if (index === -1) return null;

      list[index] = { ...list[index], ...updates, id: movieId };
      return structuredClone(list[index]);
    },

    deleteMovie(userId, movieId) {
      if (!userExists(userId)) return null;

      const list = listOf(userId);
      const index = list.findIndex((movie) => movie.id === movieId);
      if (index === -1) return null;

      list.splice(index, 1);
      return true;
    },
  };
}
