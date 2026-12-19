# S1-FIX — Remediación prioritaria de seguridad

Fecha 2026-12-19 · Rama local `fix/s1-security-remediation` · Base `428c4d3fe856bbb39ab242b3dd87aa05bf2e98cf` (`fix/s1-content-security`). Referencia técnica S1-R04B.

**Resultado. Controles implementados, pruebas de seguridad y compilaciones aprobadas, sin alertas críticas ni altas en los dos lockfiles. Los cambios quedan en commits locales para revisión.**

## 1. Commits por área funcional

| SHA completo | Área |
| --- | --- |
| `dadd67324b9ccf043f70b0f7845a652bae69c212` | Validación de entrada, privacidad, relación publicada y reCAPTCHA de comentarios. |
| `8a3b8411db16d98c43fd6c2710000879a149f39c` | Autenticación del upload, validación de multipart/imagen e integración con el panel. |
| `bcca202cbaf116fcc7de585ce45b77a26a3bd350` | Actualización compatible de dependencias, lockfiles y ajuste de tipos de un doble de Prisma con la nueva herramienta de compilación. |

El informe se incorpora en un commit documental separado. La rama se creó con el árbol inicial limpio desde el SHA autorizado. `main` y `origin/main` permanecen en `4573b309e2a04fa975276ccfcf134d8020746d3f`; la rama de referencia de S1 permanece en el commit de base.

## 2. Controles implementados

### Comentarios públicos

- `CreateCommentDto` y `CommentPostQueryDto` definen explícitamente los campos permitidos. La validación específica de parámetro rechaza campos ajenos con 400 y considera tipos, email y límites. Se evita que el pipe global permisivo elimine silenciosamente atributos antes de la validación estricta del módulo; su configuración en otras rutas se conserva.
- La creación construye la escritura Prisma con `name`, `email`, `content`, `approved: false` y una conexión generada por el servidor usando `id` y `published: true`. El visitante aporta únicamente el identificador de post, no la operación relacional. La condición se evalúa en la conexión de Prisma; una relación inexistente o no elegible devuelve un error, mapeado a 404 cuando Prisma informa P2025. ID y fecha del comentario se generan con los valores habituales del modelo.
- El listado público exige `postId` válido, aprobación del comentario y publicación actual de su post. Tanto la lectura como la respuesta de creación seleccionan `id`, `postId`, `name`, `content`, `approved` y `createdAt`, de modo que el correo no se transmite en estas respuestas o en los props SSR normalizados. El panel conserva el correo y sus operaciones de moderación protegidas por JWT.
- La verificación reCAPTCHA exige secreto configurado, token no vacío, HTTP exitoso, respuesta estructurada, éxito booleano, score numérico finito entre 0.5 y 1, acción `comment` y hostname exactamente incluido entre los hosts HTTP(S) de `CORS_ORIGINS`. Se reutiliza la configuración CORS existente, incluida su lista por defecto. El formulario se serializa con `URLSearchParams`, se rechazan redirecciones y se aplica un timeout de 5 s. Errores del proveedor o una respuesta no conforme rechazan la escritura. No se añadieron variables de entorno.
- El formulario conserva sus cinco campos y ahora expone las mismas cotas de longitud (nombre 120, email 254, contenido 5000). La consulta frontend codifica el identificador y elimina `email` del tipo público. Se conserva el renderizado textual de comentarios.

La autorización y moderación de comentarios sigue utilizando los guards existentes. El límite Throttler global sigue activo (100 solicitudes/60 s por handler/IP). La relación filtrada usa la capacidad de `WhereUniqueInput` de Prisma 5, con identificador único y estado adicional; las consultas públicas siguen ocultando comentarios de un post si posteriormente se despublica. [Referencia de Prisma](https://www.prisma.io/docs/orm/v6/reference/prisma-client-reference) · [reCAPTCHA v3](https://developers.google.com/recaptcha/docs/v3).

### Upload administrativo

- Se añadió `GET /api/auth/verify`, protegido por `JwtAuthGuard`, con HTTP 204 y `Cache-Control: private, no-store`. El servidor de Next comprueba el bearer JWT contra la API Nest usando la URL servidor `API_URL` existente y, como alternativas, `NEXT_PUBLIC_API_URL` y la URL local por defecto. El chequeo solo acepta 204, utiliza `no-store`, un timeout de 5 s y rechaza redirecciones. Ante token ausente/inválido o servicio inaccesible, el upload se deniega; el secreto de firma JWT sigue únicamente en backend.
- Los dos clientes del panel (`ImageUpload` y `RichTextEditor`) usan una función compartida que envía el JWT almacenado por el login existente. Se mantienen el endpoint `/api/upload`, el nombre multipart `file`, la respuesta `{ url }`, la carpeta Cloudinary y la transformación existente.
- El servidor exige un único archivo multipart. Limita el archivo a 4 MiB y la solicitud completa a 4 MiB + 64 KiB, por debajo del límite predeterminado documentado de Vercel. Valida tanto la longitud declarada como los bytes realmente leídos, limita la lectura, rechaza archivos vacíos y formatos no permitidos, y coteja MIME con la firma binaria de JPEG, PNG, WebP o GIF. Otros formatos, incluidos SVG, quedan excluidos. La validación de firma no equivale a decodificar completamente el archivo; el proveedor valida el contenido completo. Las restricciones del cliente acompañan los controles del servidor y no los sustituyen.
- El callback que configura e invoca Cloudinary solo se alcanza después de autenticación y validaciones. Los errores del proveedor se convierten en una respuesta genérica, sin exponer detalles del SDK. No se efectuó subida real. [Límites de Vercel Functions](https://vercel.com/docs/functions/limitations).

### Contratos de API

| Ruta | Contrato |
| --- | --- |
| `POST /api/comments` | Pública con reCAPTCHA válida. Entrada estricta `postId`, `name`, `email`, `content`, `recaptchaToken`; se crea un comentario pendiente solo para un post publicado. 400 por DTO/captcha inválidos, 404 por relación no elegible (P2025), 201 con campos públicos sin email. |
| `GET /api/comments?postId=…` | Requiere postId válido. Solo comentarios aprobados de post publicado, sin email. Un post borrador/inexistente no genera exposición de comentarios. |
| `GET /api/comments/admin`, `PUT /api/comments/:id/approve`, `DELETE /api/comments/:id` | JWT, contrato administrativo existente. |
| `GET /api/auth/verify` | Nuevo chequeo JWT, 204 sin datos, 401 sin credencial válida. |
| `POST /api/upload` | Multipart `file` con Authorization Bearer válido; 200 `{url}`. 400 por formulario/archivo inválido, 401 por credencial ausente/inválida, 413 por tamaño, 415 por formato/firma, 503 si no se puede verificar sesión. |
| Proyectos, posts, Gemini y login | Los contratos de S1 y los permisos del administrador existentes no se modifican. |

## 3. Dependencias

Se resolvieron lockfiles de candidatos fuera del árbol primero, mediante versiones de manifiesto de la misma línea y `npm install --package-lock-only --ignore-scripts`, seguido de `npm audit fix --package-lock-only --ignore-scripts` **sin** `--force`, y una actualización compatible de `brace-expansion` en backend. Se incorporaron los lockfiles verificados y se ejecutó `npm ci --ignore-scripts` en ambos paquetes, generando Prisma localmente con URL ficticia de loopback. No se introdujeron overrides ni saltos major en dependencias directas; los cambios transitivos incluidos tienen los rangos declarados por sus padres actualizados.

| Componente | Base | Remediación |
| --- | --- | --- |
| Next.js y eslint-config-next | 16.2.1 | 16.5.3 |
| Sharp | 0.34.5 | 0.35.6 |
| PostCSS (Next / Tailwind) | 8.4.31 / 8.5.8 | 8.5.23 |
| TipTap (familia alineada) | 3.20.5 | 3.35.3 |
| ProseMirror View | 1.41.7 | 1.44.4 |
| Axios | 1.13.6 | 1.22.0 |
| js-cookie | 3.0.5 | 3.0.8 |
| Nest common/core/platform-express/testing | 11.1.17 | 11.2.14 |
| Nest config | 4.0.3 | 4.0.4 |
| Express | 5.2.1 | 5.2.1 (exacto requerido por Nest, sin alerta propia restante) |
| proxy-addr | 2.0.7 | 2.0.8 |
| body-parser | 2.2.2 | 2.4.0 |
| Multer | 2.1.1 | 2.5.0 |
| path-to-regexp | 8.3.0 | 8.4.2 |
| lodash frontend/backend | 4.17.23 | 4.18.1 |

`next-cloudinary` 6.17.5 (que arrastraba el Zod 3 afectado) se retiró tras verificar ausencia de referencias de uso en todos los archivos frontend versionados. Se conserva el SDK `cloudinary` que sí usa el uploader. Esto elimina la cadena vulnerable sin adoptar next-cloudinary 7 ni introducir Zod 4 en su lugar. React 19.2.4 y Prisma 5.22.0 no cambian. Next y Sharp conservan requisito de Node ≥20.9.0 (verificación en Node 24.14.1, npm 11.11.0). No se cambió la versión de plataforma Vercel.

Se actualizaron también resoluciones compatibles de dependencias transitivas mediante el audit fix, entre ellas `nanoid`, `form-data`, `source-map-js`, `cross-spawn` y `handlebars`. Algunos paquetes de tooling transitivos cambian de major por los rangos de sus padres compatibles. Los lockfiles tienen 143 versiones de entradas existentes cambiadas en frontend (24 entradas añadidas y 28 retiradas) y 172 en backend (32 añadidas y 53 retiradas). Los manifiestos muestran solo las dependencias directas seleccionadas arriba. Esto se mantiene en el commit de dependencias para revisión aislada.

### Auditoría npm (ambos paquetes, completa y runtime)

| Paquete/modo | Base S1 R04B (C/A/M/B; total) | Remediación (C/A/M/B; total) |
| --- | --- | --- |
| Backend completo | 3/13/36/1; 53 | **0/0/19/0; 19** |
| Backend runtime | 1/7/2/0; 10 | **0/0/0/0; 0** |
| Frontend completo | 2/18/16/1; 37 | **0/0/2/0; 2** |
| Frontend runtime | 1/15/8/0; 24 | **0/0/2/0; 2** |

C = críticas, A = altas, M = moderadas, B = bajas. Ejecutadas nuevamente sobre los lockfiles finales con `npm audit --package-lock-only --json` y `npm audit --package-lock-only --omit=dev --json`. Las ejecuciones con alertas retornan 1, runtime backend retorna 0. La base corresponde al mismo SHA aprobado y al audit de S1-R04B. Se verificó que los paquetes prioritarios de R04B ya no aparecen como críticos o altos (Next, Sharp, PostCSS, proxy-addr, body-parser, ProseMirror, Axios, otros). Las cifras pueden variar según el estado de la base de advisories.

#### Riesgos de dependencias pendientes

- **Frontend (2 moderadas):** `@tailwindcss/typography@0.5.20` arrastra `postcss-selector-parser@6.0.10`, [GHSA-rj75-hqrm-r3gf](https://github.com/advisories/GHSA-rj75-hqrm-r3gf) (complejidad de parseo en selectores CSS). El paquete padre fija exactamente 6.0.10 y npm propone retroceder a typography 0.5.4, una resolución incompatible con el rango actual y potencialmente con el formato del portfolio. Se conserva el plugin; su uso identificado es la compilación de CSS propio, no un parser web de CSS aportado por visitantes. Aunque typography figura en devDependencies, su nodo del lockfile no lleva marca dev y la herramienta lo contabiliza en runtime. Revaluar una nueva versión compatible del padre; no se aplica override de la versión fijada ni se altera el diseño.
- **Backend (19 moderadas, todas en desarrollo):** cadena glob/minimatch con avisos [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4), [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c), [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g), [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4). El audit señala `@nestjs/cli` (propone 12.0.15, cambio major), `glob` 13.0.6 y 10.5.0, `minimatch` 10.2.6 y 9.0.9, y `test-exclude` 7.0.2. Los demás avisos son propagación en `@jest/core`, `@jest/expect`, `@jest/globals`, `@jest/reporters`, `@jest/transform`, `babel-jest`, `babel-plugin-istanbul`, `jest`, `jest-circus`, `jest-cli`, `jest-config`, `jest-resolve-dependencies`, `jest-runner`, `jest-runtime` y `jest-snapshot`. Se ejecutó la resolución compatible sin force; no se desplaza Nest CLI a 12 ni se fuerza glob/minimatch fuera de rangos de los padres. Esta cadena es de pruebas/compilación, no se introduce en runtime, y debe abordarse al estar disponible una resolución compatible posterior.

## 4. Evidencia de validación

Se creó un worktree temporal detached en la base exacta, con instalaciones independientes desde sus lockfiles, sin copiar archivos ambientales locales. Los tests no levantaron la aplicación con conexión real a DB. Los dobles de Prisma, JWT de prueba, captchas simulados y el callback de upload ficticio aíslan las comprobaciones. El build frontend usó API loopback y credenciales de proveedores vacías a nivel exclusivo del proceso de prueba. Ni Cloudinary ni reCAPTCHA fueron contactados por las pruebas.

| Verificación | Base | Remediación |
| --- | --- | --- |
| Suite focalizada backend (S1, auth y comentarios) | 30 pruebas S1 | **58/58, 7/7 suites** |
| Suite global backend | 36 aprobadas, 8 fallidas (7/15 suites pasan) | 64 aprobadas, 7 fallidas (9/16 suites pasan) |
| Suite frontend | 5/5 | **13/13** (5 sanitización, 8 upload) |
| Build Nest | Aprobado en R02 | Aprobado |
| TypeScript backend (`tsc --noEmit`) | Aprobado en R02 | Aprobado |
| Build Next | Aprobado en R02 | Aprobado |
| TypeScript frontend (`tsc --noEmit`) | Aprobado en R02 | Aprobado |
| Lint backend | 116 E / 10 W | 107 E / 9 W; 0 diagnósticos nuevos |
| Lint frontend con toolchain de cada referencia | 27 E / 2 W | 34 E / 2 W |
| Lint frontend con **toolchain nuevo en código original** | 34 E / 2 W | 34 E / 2 W; **0 nuevos diagnósticos de código** |
| Gitleaks y `git diff --check` | — | Sin hallazgos ni inconsistencias |

Se comprobó que los siete fallos finales de Jest son los mismos de la base en `experience.controller.spec.ts`, `experience.service.spec.ts`, `contact.controller.spec.ts`, `contact.service.spec.ts`, `config.controller.spec.ts`, `config.service.spec.ts` y `auth.service.spec.ts`. Sus causas son los proveedores Nest faltantes en los módulos de test previos. `auth.controller.spec.ts` era el octavo fallo de base y ahora ejercita login y verificación JWT con su dependencia simulada. Los 26 nuevos casos HTTP de comentarios prueban DTO estricto, rechazo de asociaciones no elegibles mediante la condición de conexión, selección pública, moderación JWT y fallos de reCAPTCHA, reproduciendo el pipe global y filtro de producción sobre controladores/servicios reales y Prisma simulado.

Los siete diagnósticos adicionales del lint frontend original corresponden a `react-hooks/set-state-in-effect` detectados por eslint-config-next y su plugin actualizados, en código previo de categories (2), experience, hero-slides, posts y projects (2). Para comprobarlo se ejecutó **la herramienta actualizada** sobre un snapshot aislado de los archivos frontend de la base; devuelve los mismos 34 errores y 2 advertencias, con igual archivo, regla y mensaje normalizando rutas de worktree. No se alteraron páginas ajenas ni se desactivó ESLint. El lint global sigue retornando error por los diagnósticos anteriores del código.

### Prueba de humo SSR y contrato de rutas

Se inició el servidor standalone generado por Next.js y una API simulada, ambos enlazados exclusivamente a loopback. Se verificaron:

- Post publicado (`/blog/fixture-post`) 200, formato HTML seguro conservado, comentario público visible.
- Proyecto publicado (`/portfolio/fixture-project`) 200 con datos presentes.
- Post y proyecto en borrador, 404 y sin marcadores de contenido privado, incluso cuando la API ficticia suministró el borrador.
- Pantallas `/admin`, `/admin/posts`, `/admin/projects` y `/admin/comments` responden 200. Las pruebas backend focalizadas verifican los contratos administrativos, incluidos listados privados y edición con JWT.
- Ruta Next `/api/upload` integrada: responde 401 sin JWT; con una verificación JWT simulada en la API local, rechaza un formulario no multipart con 400, antes de la llamada a Cloudinary. Los casos de upload válido, MIME/tamaño inválido, múltiples archivos y fallo de proveedor se probaron por separado con un callback ficticio.

La comprobación del servidor standalone no sustituye una prueba del panel hidratado en un navegador con login real, ni de las APIs de proveedores. Las dos instancias locales se cerraron al terminar. No se ejecutó la suite e2e antigua que inicializa AppModule con Prisma real.

### Reproducción de comprobaciones

Comandos aplicados con entorno de prueba aislado (URL local de DB/API, sin secretos reales de proveedor):

```sh
# Ambos paquetes, instalación reproducible
npm ci --ignore-scripts --no-audit --no-fund
# Backend, generar exclusivamente cliente local
./node_modules/.bin/prisma generate
npm run build
./node_modules/.bin/tsc --noEmit -p tsconfig.json
npm test -- --runInBand src/projects src/posts src/auth/jwt-or-api-key.guard.spec.ts src/auth/auth.controller.spec.ts src/comments/comments.controller.spec.ts
npm test -- --runInBand
./node_modules/.bin/eslint '{src,apps,libs,test}/**/*.ts' -f json
# Frontend, API_URL apuntando a loopback y valores de proveedores vacíos
npm test
npm run build
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/eslint . -f json
# Ambos paquetes
npm audit --package-lock-only --json
npm audit --package-lock-only --omit=dev --json
# Desde la raíz
git diff --check 428c4d3fe856bbb39ab242b3dd87aa05bf2e98cf HEAD
gitleaks detect --redact --no-banner --log-opts '428c4d3fe856bbb39ab242b3dd87aa05bf2e98cf..HEAD'
```

## 5. Riesgos residuales y decisiones de despliegue posterior

- Los advisories moderados detallados no tienen corrección completa mediante la resolución compatible actual. Priorizar su revisión según disponibilidad de padres compatibles; no asumir que una versión instalada implica explotación. Sin altas/críticas en el audit final.
- El filtro por asociación y la consulta pública se probaron con dobles Prisma y con los tipos generados. No se comprobó concurrencia contra un motor real; el predicado de conexión se aplica en la escritura y la lectura verifica de nuevo el estado actual del post. No se efectuaron migraciones.
- `CORS_ORIGINS` debe enumerar los dominios legítimos desde los cuales se obtienen tokens de comentarios; el despliegue documentado ya usa los dos hosts públicos principales. Revisar esa configuración si se incorporan otros sitios o previews (no se cambió Vercel). El rate limiting en memoria y el ajuste `trust proxy` conservan las limitaciones recogidas en R04B; no se verifica su eficacia distribuida en producción.
- La política de upload verifica formato por firma, MIME y tamaño, no realiza una decodificación nativa completa propia. Cloudinary es responsable de la decodificación final; no se realizaron llamadas reales. El servidor debe poder consultar el nuevo endpoint `/api/auth/verify` de Nest, de modo que una futura publicación requiere coordinación backend/frontend; con el backend anterior el upload falla cerrado.
- El HTML de proyectos sigue siendo contenido administrativo, tal como se documentó en S1-R04B. No se amplió el alcance a otras rutas, rediseño ni S2.
- No se modificaron variables almacenadas, Cloudinary, reCAPTCHA, Neon, Vercel, main ni la rama remota de S1. No hay commits publicados, PR ni merge de esta rama.

Entregar para revisión local y esperar dictamen/autorización antes de cualquier publicación.
