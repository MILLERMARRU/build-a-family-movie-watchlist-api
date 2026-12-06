// ══ Política de permisos de las listas ──────────────────
// Leer cualquier lista está permitido a todo usuario autenticado.
// Modificarla depende del rol:
//   - parent: cualquier lista de la familia
//   - child:  solo la suya
// Un rol que no aparece aquí no puede modificar nada.

/** @typedef {{ id: number | string, role: string }} AuthUser */

/** @type {ReadonlyMap<string, (user: AuthUser, ownerId: number | string) => boolean>} */
const MODIFY_RULES = new Map([
  ['parent', () => true],
  // El id del token es un número y el de la ruta un texto: se comparan como texto
  ['child', (user, ownerId) => String(user.id) === String(ownerId)],
]);

/**
 * @param {AuthUser | undefined} user Usuario autenticado (req.user)
 * @param {number | string | undefined} ownerId Dueño de la lista (req.params.userId)
 * @returns {boolean}
 */
export function canModifyWatchlist(user, ownerId) {
  // Un Map, a diferencia de un objeto literal, no hereda claves como
  // "constructor" o "toString" que un token podría traer como rol
  const rule = MODIFY_RULES.get(user?.role);

  return rule !== undefined && ownerId !== undefined && rule(user, ownerId);
}
