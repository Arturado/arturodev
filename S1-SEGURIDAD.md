# S1 — Seguridad de contenido público y permisos del blog

## Base y alcance

- Rama local `fix/s1-content-security`, creada desde `origin/main` tras `git fetch origin main` con el árbol limpio.
- HEAD de partida y actual: `4573b309e2a04fa975276ccfcf134d8020746d3f`.
- La verificación y las pruebas HTTP se hicieron localmente. Prisma se sustituyó por dobles de prueba; la compilación del frontend usó una URL de API local sin servicio. No se accedió a Neon ni se ejecutaron migraciones.

## Hallazgos y decisiones

1. Los listados públicos de proyectos y posts ya filtraban `published: true`, pero la consulta por slug utilizaba únicamente la clave única. Se incorporó la condición de publicación en la misma consulta de Prisma y una respuesta HTTP 404 uniforme cuando el resultado no es visible.
2. El panel reutilizaba los listados públicos, por lo que era imposible recuperar un borrador al volver a cargar la página. Las consultas administrativas se exponen en rutas de dos segmentos para evitar colisiones con slugs legítimos. Requieren el JWT existente y llevan `Cache-Control: private, no-store`. El panel y sus contadores consumen estas rutas con el interceptor de autenticación existente. Los contadores incluyen borradores.
3. El guard combinado de posts aceptaba la clave de Gemini en las operaciones de creación, edición y eliminación. Ahora se utiliza exclusivamente en `POST /posts`. En la ruta de creación, si el guard ha aceptado `x-api-key`, se sobrescribe `published` con `false` después de validar el DTO y antes de llamar al servicio. La ausencia de `published` tampoco puede activar el valor por defecto de Prisma. Las ediciones y eliminaciones requieren el JWT administrativo.
4. `PostDetail` inyectaba HTML directamente en `dangerouslySetInnerHTML`. Se aplica una política de sanitización en ese punto después de seleccionar ES/EN y antes de renderizar, tanto en el servidor como en el navegador. El panel también sanitiza ambas versiones antes de cargarlas en TipTap al editar. Se conserva la estructura de HTML habitual del editor (encabezados, párrafos, listas, negrita, cursiva, tachado, bloques de código, citas, imágenes, enlaces, tablas y alineación). Las etiquetas ejecutables, eventos, URL de protocolos inseguros, atributos de clobbering y CSS arbitrario se eliminan. Los enlaces reciben `rel="noopener noreferrer"`.
5. El detalle público de proyectos también valida `published` durante la generación de metadatos en Next.js, además de la comprobación existente en la página.

La sanitización utiliza las utilidades del ecosistema unified/HAST `hast-util-from-html` (2.1.0, parser basado en parse5), `hast-util-sanitize` (5.0.2, lista positiva de elementos, propiedades y protocolos) y `hast-util-to-html` (9.0.7, serializador). El código de aplicación define el esquema permitido; el análisis y escape HTML los realiza la biblioteca. La única expresión de CSS admite valores de alineación literales dentro del esquema. Se añadieron 36 paquetes directos/transitivos y el lockfile sin cambiar versiones de las dependencias existentes. Referencias: [parser](https://github.com/syntax-tree/hast-util-from-html), [sanitizador](https://github.com/syntax-tree/hast-util-sanitize), [serializador](https://github.com/syntax-tree/hast-util-to-html).

## Contrato API

Todas las rutas de la tabla tienen el prefijo `/api` de la aplicación.

| Ruta | Credencial | Comportamiento |
| --- | --- | --- |
| `GET /projects`, `GET /posts` | Pública | Únicamente publicados. Se conserva `GET /posts?category=slug`. |
| `GET /projects/:slug`, `GET /posts/:slug` | Pública | Publicado: 200. Borrador o inexistente: 404. Antes un borrador podía devolver 200 y un slug inexistente una respuesta vacía. |
| `GET /projects/admin/all`, `GET /posts/admin/all` | JWT | Listado completo, incluye borradores, mismo orden y forma de datos del listado original. Sin JWT válido: 401. |
| `POST /posts` | JWT | Creación administrativa, permite decidir `published` como antes. |
| `POST /posts` | `x-api-key` válida | 201 con `published: false` incluso si se envía `true`, `null` o se omite el campo. Un DTO inválido recibe 400; una clave incorrecta recibe 401. La presencia de una API key conserva la precedencia del guard original sobre JWT en esta ruta. |
| `PUT /posts/:id`, `DELETE /posts/:id` | JWT | Una clave del blog por sí sola recibe 401. |
| Escrituras de proyectos (`POST`, `PUT`, `PUT /reorder`, `DELETE`) | JWT | Conservan el contrato existente. |

Los consumidores administrativos que antes usaban los listados públicos deben utilizar las nuevas rutas. El frontend integrado ya realiza ese cambio. El script `scripts/generate-blog-post.mjs` envía `published: false`, `x-api-key` y `Authorization: Bearer ...`; se verificó esa combinación con un secreto de prueba. El archivo del workflow conserva la ejecución manual, con el calendario desactivado. No se añadieron variables de entorno.

## Archivos modificados

- Backend: `backend/src/projects/projects.controller.ts`, `backend/src/projects/projects.service.ts`, `backend/src/posts/posts.controller.ts`, `backend/src/posts/posts.service.ts`.
- Pruebas backend: `backend/src/projects/projects.controller.spec.ts`, `backend/src/projects/projects.service.spec.ts`, `backend/src/posts/posts.controller.spec.ts`, `backend/src/posts/posts.service.spec.ts`.
- Panel: `frontend/src/app/admin/projects/page.tsx`, `frontend/src/app/admin/posts/page.tsx`, `frontend/src/app/admin/dashboard/page.tsx`.
- Renderizado público: `frontend/src/components/sections/PostDetail.tsx`, `frontend/src/app/(public)/portfolio/[slug]/page.tsx`.
- Sanitización y pruebas: `frontend/src/lib/sanitize-blog-html.mjs`, `frontend/tests/sanitize-blog-html.test.mjs`.
- Dependencias y ejecución de pruebas: `frontend/package.json`, `frontend/package-lock.json`.
- Informe: `S1-SEGURIDAD.md`.

## Verificación

| Comprobación | Resultado |
| --- | --- |
| Backend: `npm test -- --runInBand src/projects src/posts src/auth/jwt-or-api-key.guard.spec.ts` | 30/30 pruebas, 5/5 suites. |
| Backend: `npm test -- --runInBand` | 36 aprobadas, 8 fallidas, 7 suites aprobadas de 15. Base: 15 aprobadas, 12 fallidas, 3 suites aprobadas de 15. |
| Backend: `npm run build` y `tsc --noEmit -p tsconfig.json` | Aprobados. |
| Backend: `eslint '{src,apps,libs,test}/**/*.ts' -f json` | 116 errores, 10 advertencias globales. Base: 131 errores, 10 advertencias. Sin errores en los archivos modificados de S1. |
| Frontend: `npm test` | 5/5 pruebas de sanitización aprobadas. |
| Frontend: `npm run lint -- -f json` | 27 errores, 2 advertencias, mismos resultados que la base. |
| Frontend: `eslint` focalizado en el sanitizador, pruebas, `PostDetail` y página pública de proyecto | Aprobado. |
| Frontend: `npm run build` | Aprobado, incluida la comprobación TypeScript. API local y token de GitHub vacío durante el build. |
| Frontend: `npm audit --omit=dev` | 24 alertas en dependencias existentes (8 moderadas, 15 altas, 1 crítica); ninguna asociada a paquetes nuevos del lockfile. |
| `git diff --check` | Aprobado. |

Las pruebas de seguridad ejercitan los controladores y servicios reales vía HTTP con guard JWT, guard combinado, validación DTO de posts y dobles Prisma. Verifican el filtrado en consultas, acceso anónimo y administrativo, reordenamiento de proyectos, filtrado por categoría, permisos de API key y publicación explícita/omitida. Las pruebas de HTML cubren formato válido, ambos idiomas, entidades, URL ofuscadas, eventos, SVG/MathML, elementos raw-text, HTML malformado y atributos peligrosos.

## Riesgos y pendientes

- Las ocho suites backend ajenas a S1 fallan por proveedores sin resolver en los módulos de prueba de `experience`, `contact`, `config` y `auth`. El lint global mantiene errores previos. Su corrección requiere un alcance adicional.
- La suite e2e antigua importa `AppModule` y abre una conexión Prisma real al inicializar la aplicación. Se dejó sin ejecutar para respetar el aislamiento de producción. Las suites HTTP de S1 sí se ejecutaron con Prisma simulado.
- Los datos históricos permanecen almacenados con su formato original. Los HTML no incluidos en la lista permitida se eliminan al renderizar y al cargar un post para edición. Los consumidores externos de la API deben aplicar una sanitización equivalente si renderizan el campo HTML.
- El panel administrativo y el backend deben publicarse con el contrato coordinado en una futura autorización de despliegue, porque el panel nuevo depende de las nuevas rutas protegidas.
- El audit señala vulnerabilidades preexistentes, incluida una crítica en Next.js. Su gestión se deja para revisión separada de S1.
- `ProjectDetail` conserva un punto de renderizado de HTML de proyectos administrados con JWT. La sanitización solicitada en S1 abarca el blog.

## Estado de entrega

Diff local para revisión, sin commit, push, pull request, merge o despliegue. `main` conserva el HEAD original. Los cambios no incluyen el esquema Prisma, el generador Gemini, calendario, rediseño, CV ni cotizador.
