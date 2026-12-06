# Family Movie Watchlist API

API HTTP para que una familia gestione sus listas de películas. Cada persona inicia sesión y recibe un JWT. Con él puede leer la lista de cualquiera, pero solo modificar las que su rol le permite: los padres, todas; los hijos, solo la suya.

```bash
# Iniciar sesión y guardar el token
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"jake_miller","password":"child123"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')

# Agregar una película a la propia lista
curl -X POST http://localhost:3000/api/watchlist/3/movies \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"Up","genre":"Animation"}'
```

## Requisitos

- Node.js 22.9 o superior (el script de arranque usa `--env-file-if-exists`)
- npm

## Instalación

```bash
git clone https://github.com/MILLERMARRU/build-a-family-movie-watchlist-api.git
cd build-a-family-movie-watchlist-api
npm install
cp .env.example .env
```

Completa `JWT_SECRET` en `.env` con un valor aleatorio. Este comando genera uno:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

```bash
npm start
# Server running on port 3000...
```

## Configuración

| Variable         | Por defecto | Descripción                                                     |
| ---------------- | ----------- | --------------------------------------------------------------- |
| `PORT`           | `3000`      | Puerto HTTP                                                     |
| `JWT_SECRET`     | (ninguno)   | Secreto con el que se firman los tokens. Obligatoria            |
| `JWT_EXPIRES_IN` | `1h`        | Duración de los tokens: segundos (`3600`) o texto (`30m`, `7d`) |

Sin `JWT_SECRET`, el servidor no arranca y explica qué falta. Un `PORT` o un `JWT_EXPIRES_IN` inválidos también se detectan al arrancar, no con la primera petición.

`.env` está en `.gitignore`: el secreto nunca se sube al repositorio.

## Usuarios de prueba

Vienen en `data/users.json`, con las contraseñas guardadas como hash bcrypt:

| Id | Usuario         | Contraseña  | Rol      |
| -- | --------------- | ----------- | -------- |
| 1  | `dad_miller`    | `parent456` | `parent` |
| 2  | `mom_miller`    | `parent123` | `parent` |
| 3  | `jake_miller`   | `child123`  | `child`  |
| 4  | `sophie_miller` | `child456`  | `child`  |

Las películas se guardan en `data/watchlists.json`. Para volver a los datos iniciales: `git checkout data/watchlists.json`.

## API

### `POST /api/auth/login`

```json
{ "username": "dad_miller", "password": "parent456" }
```

Respuesta `200`:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "id": 1, "name": "David Miller", "username": "dad_miller", "role": "parent" }
}
```

El token contiene `id`, `username` y `role`. Falta el usuario o la contraseña: `400`. Usuario inexistente o contraseña incorrecta: `401` con el mismo mensaje en ambos casos.

### Listas

Todas las rutas exigen el header `Authorization: Bearer <token>`.

| Método   | Ruta                                     | Quién puede                                 | Respuesta                   |
| -------- | ---------------------------------------- | ------------------------------------------- | --------------------------- |
| `GET`    | `/api/watchlist/:userId`                 | Cualquier usuario autenticado               | `200 { userId, watchlist }` |
| `POST`   | `/api/watchlist/:userId/movies`          | `parent`: cualquier lista; `child`: la suya | `201 { movie }`             |
| `PUT`    | `/api/watchlist/:userId/movies/:movieId` | `parent`: cualquier lista; `child`: la suya | `200 { movie }`             |
| `DELETE` | `/api/watchlist/:userId/movies/:movieId` | `parent`: cualquier lista; `child`: la suya | `200 { message }`           |

Una película tiene esta forma:

```json
{ "id": 3, "title": "Up", "genre": "Animation", "watched": false }
```

- `POST` exige `title` (hasta 200 caracteres) y `genre` (hasta 50). Toda película nueva empieza con `watched: false`.
- `PUT` acepta cualquier combinación de `title`, `genre` y `watched` (booleano), con al menos uno de ellos.
- Cualquier otro campo, incluido `id`, se rechaza con `400`.

### Errores

Todas las respuestas de error tienen la forma `{ "error": "<mensaje>" }`.

| Estado | Cuándo                                                                       |
| ------ | ---------------------------------------------------------------------------- |
| `400`  | Cuerpo inválido, JSON mal formado o id que no es un entero positivo          |
| `401`  | `No token provided.` sin token; `Invalid or expired token.` si no es válido  |
| `403`  | `Access denied`: el rol no permite modificar esa lista                       |
| `404`  | Usuario, película o ruta inexistente                                         |
| `500`  | Error inesperado; se registra en consola sin exponer detalles                |

## Seguridad

- **Contraseñas**: se comparan con bcrypt. Cuando el usuario no existe se compara igualmente contra un hash de relleno, para que la respuesta tarde lo mismo y no revele qué nombres existen.
- **Tokens**: el algoritmo HS256 se fija al firmar y al verificar, así que se rechazan los tokens sin firma (`alg: none`) o firmados con otro algoritmo. El token solo lleva lo necesario para autorizar.
- **Roles**: las reglas viven en un `Map`, no en un objeto literal. Un token con un rol como `constructor` o `toString` no hereda permisos de `Object.prototype`.
- **Entrada**: los validadores construyen objetos nuevos con los campos permitidos, de modo que el cliente no puede escribir `id` ni otros campos en `data/watchlists.json`.
- **Cabeceras**: `helmet` añade las cabeceras de seguridad habituales y quita `X-Powered-By`.
- **Dependencias**: Express 5.2.1 arrastraba versiones de `body-parser`, `proxy-addr` y `qs` con avisos de seguridad (uno crítico). `npm audit fix` las actualizó sin cambiar las versiones directas.

## Arquitectura

```
ruta --> authenticate --> authorizeModification --> controlador --> servicio --> repositorio --> utils/db.js
                                   |                     |
                                política             validadores
```

- **Middlewares** (`middleware/`): `authenticate` verifica el token y lo deja en `req.user`; `authorizeModification` aplica la política. También hay respuestas 404 y un manejador central que traduce los errores de dominio a códigos HTTP.
- **Política** (`policies/watchlist.policy.js`): quién puede modificar qué lista según su rol.
- **Validadores** (`validators/`): ids de las rutas, credenciales del login y datos de películas.
- **Controladores** (`controllers/`): leen la petición, llaman al servicio y eligen el código de estado.
- **Servicios** (`services/`): login, tokens, verificación de contraseñas y operaciones sobre listas. No conocen HTTP ni el almacenamiento.
- **Repositorios** (`repositories/`): adaptan las funciones de `utils/db.js`, que se usan tal como las da el curso.
- **Contenedor** (`container.js`): único lugar donde se crean y conectan las piezas.

`middleware/authenticate.js` exporta dos cosas. `authenticate` es la función que pide el enunciado y toma `JWT_SECRET` del entorno en cada petición. `createAuthenticate` es la fábrica que usa el contenedor con la configuración ya validada al arrancar. Las dos comparten el mismo código.

Cómo se reflejan los principios SOLID:

- **Responsabilidad única**: autenticar, autorizar, validar, aplicar reglas de negocio y guardar datos están en módulos separados.
- **Abierto/cerrado**: un rol nuevo es una entrada más en la política, sin tocar el middleware ni las rutas.
- **Sustitución de Liskov**: cualquier objeto con los métodos del repositorio sirve como almacenamiento. Las pruebas usan uno en memoria en lugar de `data/watchlists.json`.
- **Segregación de interfaces**: el servicio de listas solo necesita `findById` del repositorio de usuarios, y `authenticate` solo una función `verifyToken`.
- **Inversión de dependencias**: los servicios reciben repositorios, verificador de contraseñas y servicio de tokens por parámetro, en lugar de importarlos.

## Pruebas

```bash
npm test
```

76 pruebas con el runner nativo `node:test`. No modifican `data/watchlists.json`:

- `test/config.test.js`: valores por defecto, `PORT` inválido y `JWT_SECRET` obligatoria.
- `test/validators.test.js`: ids, login y películas, incluidos campos no permitidos y `__proto__`.
- `test/watchlist.policy.test.js`: permisos por rol y el middleware `authorizeModification`.
- `test/token.service.test.js`: firma, caducidad, otro secreto, `alg: none` y HS512.
- `test/password-verifier.test.js`: bcrypt real y comparación de relleno sin usuario.
- `test/auth.service.test.js`: login con dobles de prueba.
- `test/authenticate.middleware.test.js`: cada caso de `authenticate`, también la versión que lee el entorno.
- `test/watchlist.service.test.js`: operaciones sobre listas y errores de inexistencia.
- `test/error-handler.test.js`: traducción de errores a códigos HTTP.
- `test/api.test.js`: la API completa en un puerto libre, con los usuarios reales y las listas en memoria.

## Estructura

```
.
├── index.js                      # Arranque: configuración, servidor y cierre ordenado
├── app.js                        # Aplicación Express: helmet, JSON, rutas y errores
├── container.js                  # Inyección de dependencias
├── config/index.js
├── errors/domain-errors.js
├── policies/watchlist.policy.js
├── validators/
├── middleware/
│   ├── authenticate.js
│   ├── authorize.js
│   ├── not-found.js
│   └── error-handler.js
├── controllers/
├── services/
├── repositories/
├── routes/
│   ├── auth.js
│   └── watchlist.js
├── utils/db.js                   # Acceso a los datos (del curso)
├── data/                         # Usuarios y listas iniciales (del curso)
└── test/
```

## Contexto

Proyecto de certificación [Build a Family Movie Watchlist API](https://www.freecodecamp.org/espanol/learn/back-end-development-and-apis-v9/lab-family-movie-watchlist-api/build-a-family-movie-watchlist-api) del currículo de desarrollo back-end y APIs de freeCodeCamp. La plantilla inicial (`index.js`, `utils/db.js` y `data/`) proviene del curso.

## Licencia

[MIT](LICENSE)
