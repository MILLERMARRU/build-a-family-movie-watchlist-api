import { InvalidCredentialsError } from '../errors/domain-errors.js';

// ══ Servicio de autenticación ───────────────────────────
// Comprueba las credenciales y emite el token. No conoce HTTP ni cómo
// se guardan los usuarios: recibe sus dependencias por parámetro.

/**
 * @param {{
 *   userRepository: { findByUsername: (username: string) => object | null },
 *   passwordVerifier: { verify: (password: string, hash: string | null) => Promise<boolean> },
 *   tokenService: { sign: (user: object) => string },
 * }} deps
 */
export function createAuthService({ userRepository, passwordVerifier, tokenService }) {
  if (!userRepository || !passwordVerifier || !tokenService) {
    throw new TypeError('createAuthService necesita userRepository, passwordVerifier y tokenService');
  }

  return {
    /**
     * @param {{ username: string, password: string }} credentials
     * @returns {Promise<{ token: string, user: { id: number, name: string, username: string, role: string } }>}
     * @throws {InvalidCredentialsError} Si el usuario no existe o la contraseña no coincide
     */
    async login({ username, password }) {
      const user = userRepository.findByUsername(username);
      // Se verifica siempre, también sin usuario, para que ambos casos tarden lo mismo
      const passwordMatches = await passwordVerifier.verify(password, user?.passwordHash ?? null);

      if (!user || !passwordMatches) {
        throw new InvalidCredentialsError();
      }

      return {
        token: tokenService.sign(user),
        user: { id: user.id, name: user.name, username: user.username, role: user.role },
      };
    },
  };
}
