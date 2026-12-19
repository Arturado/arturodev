# S1-R02 — Revisión de seguridad y validación final

Fecha de revisión 2026-12-19. Rama `fix/s1-content-security`. Base exacta `4573b309e2a04fa975276ccfcf134d8020746d3f`.

**Resultado técnico de S1: verificaciones focalizadas, compilaciones y comparación con la base satisfactorias. Publicación remota pendiente de autorización y verificación de Vercel.**

## 1. Alcance y estado inicial

La rama local, `main` y la referencia `origin/main` apuntaban a la base indicada antes de la revisión. La consulta de solo lectura `git ls-remote --heads origin main fix/s1-content-security` confirmó que la base seguía siendo el HEAD remoto de `main` y que aún no existía la rama de revisión en GitHub. El repositorio coincide con el solicitado y su remoto es `Arturado/arturodev`.

Se conservó íntegramente el trabajo local anterior. La instantánea de los cambios de S1, antes de añadir este informe, se verificó mediante el SHA-256 de `git diff --binary`:

```text
40ab201ef38557868c874870419e1f158e54bd807645a9ef6d6554fe80329a6c
```

El informe [S1-SEGURIDAD.md](../../S1-SEGURIDAD.md) corresponde a la fase de implementación previa y conserva su registro histórico. Este informe recoge las comprobaciones renovadas.

### Inventario

| Estado | Archivo |
| --- | --- |
| M | `backend/src/posts/posts.controller.ts` |
| M | `backend/src/posts/posts.service.ts` |
| M | `backend/src/posts/posts.controller.spec.ts` |
| M | `backend/src/posts/posts.service.spec.ts` |
| M | `backend/src/projects/projects.controller.ts` |
| M | `backend/src/projects/projects.service.ts` |
| M | `backend/src/projects/projects.controller.spec.ts` |
| M | `backend/src/projects/projects.service.spec.ts` |
| M | `frontend/package.json` |
| M | `frontend/package-lock.json` |
| M | `frontend/src/app/(public)/portfolio/[slug]/page.tsx` |
| M | `frontend/src/app/admin/dashboard/page.tsx` |
| M | `frontend/src/app/admin/posts/page.tsx` |
| M | `frontend/src/app/admin/projects/page.tsx` |
| M | `frontend/src/components/sections/PostDetail.tsx` |
| A | `frontend/src/lib/sanitize-blog-html.mjs` |
| A | `frontend/tests/sanitize-blog-html.test.mjs` |
| A | `S1-SEGURIDAD.md` |
| A | `docs/audits/S1-SECURITY-REVIEW.md` |

19 archivos en la entrega, 15 modificados, cuatro añadidos y cero eliminados.

Se revisó el diff completo, incluidas las pruebas, los cambios de contrato y las entradas del lockfile. Se examinó el inventario para detectar archivos de entorno, credenciales, datos personales y artefactos de compilación. El escaneo del diff con `gitleaks protect --redact --no-banner` devolvió cero hallazgos. Los valores de autenticación contenidos en las pruebas son fixtures sintéticos. No se incluyeron archivos `.env`, datos personales ni artefactos generados. `secret.key`, los esquemas y migraciones Prisma, los scripts y workflows y los lockfiles del backend coinciden con la base. El PR #1 queda fuera de la operación.

## 2. Revisión de controles de seguridad

| Control | Verificación |
| --- | --- |
| Visibilidad pública de proyectos y posts | Los dos servicios aplican `published: true` en la consulta pública a Prisma, tanto en listados como en detalles por slug. La categoría de posts conserva su filtro. Los slugs invisibles o inexistentes obtienen 404. |
| Administración | `GET /projects/admin/all` y `GET /posts/admin/all` aplican el guard JWT existente y `Cache-Control: private, no-store`. La ruta de dos segmentos evita reservar un slug normal. Se verificaron peticiones sin credenciales, JWT inválido y JWT válido. |
| API key del blog | El guard combinado se utiliza solamente en `POST /posts`. Las escrituras de edición/eliminación y los listados protegidos exigen JWT. Se verificó el rechazo usando la clave sola y los encabezados del generador. |
| Publicación mediante clave | El controlador sobreescribe `published` a `false` después de validar el DTO y antes de enviar la creación a Prisma. Las pruebas cubren `true`, `false`, `null`, ausencia del campo y combinación de clave con JWT válido. Clave inválida o DTO inválido reciben 401 o 400, respectivamente. |
| Renderizado del blog | `sanitizeBlogHtml` utiliza análisis de fragmentos HTML, un esquema de etiquetas/atributos/protocolos permitidos y serialización segura. Se aplica después de seleccionar el idioma en `PostDetail` y a ambas versiones al editar posts. Los eventos, scripts, SVG/MathML, protocolos ejecutables y CSS arbitrario se eliminan. El esquema admite las marcas habituales de TipTap, enlaces, imágenes, listas, código, citas, tablas y alineación limitada. |
| Generador Gemini | El script y workflow son idénticos a la base. La prueba HTTP reproduce sus dos encabezados y `published: false` con valores de prueba. El calendario sigue comentado y el workflow solo tiene `workflow_dispatch`. |
| Alcance | Se inspeccionaron guards, DTO, servicios, módulos, clientes públicos, panel, metadatos y otros lectores de proyectos/posts. Los cambios de rutas y permisos están limitados a los dos módulos de contenido. |

### Contrato modificado

Las rutas se montan bajo el prefijo global `/api`.

| Método y ruta | Autorización | Contrato en S1 |
| --- | --- | --- |
| GET `/projects`, `/posts` | Pública | Solo publicados. La forma de respuesta y el filtro de categoría de posts permanecen compatibles. |
| GET `/projects/:slug`, `/posts/:slug` | Pública | 200 para publicado; 404 para borrador o inexistente. Antes la consulta podía devolver un borrador o una respuesta vacía. |
| GET `/projects/admin/all`, `/posts/admin/all` | JWT | Nuevo listado completo, conserva orden y datos, incluidos borradores. 401 sin JWT válido. |
| POST `/posts` | JWT | Administrador puede elegir estado como antes. |
| POST `/posts` | API key válida | 201, siempre borrador. Si existe `x-api-key`, el guard conserva su precedencia original. |
| PUT/DELETE `/posts/:id` | JWT | Retirada efectiva de los permisos de la API key. 401 con esa clave como única credencial. |
| POST/PUT/DELETE `/projects` y PUT `/projects/reorder` | JWT | Contrato existente. |

Se actualizaron las consultas de las listas administrativas y del dashboard. Sus contadores ahora incluyen borradores y las etiquetas lo indican. El detalle de proyecto también verifica el estado al generar metadatos. Los clientes externos que usaran los listados públicos para administrar borradores deben adoptar las rutas protegidas.

## 3. Metodología de comparación aislada

Se crearon dos worktrees temporales detached en la referencia de base; en uno se aplicó la instantánea de S1 con `git diff --binary | git -C <worktree-s1> apply`. Se ejecutaron instalaciones independientes según sus respectivos lockfiles. No se copiaron archivos de entorno locales ni se conectó una base de datos.

Entorno de ejecución Node.js 24.14.1, npm 11.11.0 y Prisma generado localmente en los dos worktrees. Se usaron URL de prueba hacia loopback y valores sintéticos de JWT/API key. Los comandos fueron los mismos en ambas referencias para comparar Jest, ESLint y npm audit.

```sh
git worktree add --detach <worktree-base> 4573b309e2a04fa975276ccfcf134d8020746d3f
git worktree add --detach <worktree-s1> 4573b309e2a04fa975276ccfcf134d8020746d3f
git diff --binary | git -C <worktree-s1> apply

# En backend y frontend de ambos worktrees
npm ci --ignore-scripts --no-audit --no-fund

# En backend: con URL de base de datos exclusivamente local de prueba
./node_modules/.bin/prisma generate
npm test -- --runInBand --json --outputFile=<resultado-jest.json>
./node_modules/.bin/eslint '{src,apps,libs,test}/**/*.ts' -f json

# En frontend
./node_modules/.bin/eslint . -f json

# En ambos paquetes de ambos worktrees
npm audit --package-lock-only --json
npm audit --package-lock-only --omit=dev --json

# En el worktree S1 solamente, siempre con entorno aislado
# backend
npm test -- --runInBand src/projects src/posts src/auth/jwt-or-api-key.guard.spec.ts
npm run build
./node_modules/.bin/tsc --noEmit -p tsconfig.json
# frontend (API_URL y NEXT_PUBLIC_API_URL hacia loopback; sin token de GitHub/Resend)
npm test
npm run build
```

La salida JSON de Jest se comparó por archivo, título y causa de fallo. Las salidas de lint se compararon por archivo relativo, severidad, regla y mensaje, normalizando exclusivamente la ruta absoluta del worktree y sin depender de los desplazamientos de línea. Los resultados de npm audit se compararon por paquete, severidad, rango, paths de nodos y fuentes de advisories.

## 4. Pruebas y validación funcional

| Comprobación | Base | S1 |
| --- | --- | --- |
| Jest global backend | 15 aprobadas, 12 fallidas; 3/15 suites aprobadas | 36 aprobadas, 8 fallidas; 7/15 suites aprobadas |
| Jest focalizado S1 | — | **30/30 pruebas, 5/5 suites** |
| Sanitización frontend | — | **5/5 pruebas** |
| Build backend y comprobación TypeScript | — | Aprobados |
| Build frontend y comprobación TypeScript | — | Aprobados |
| Corpus HTML adicional de ocho casos | — | Aprobado |
| SSR frontend con API local simulada | — | Aprobado |
| Gitleaks sobre los cambios | — | Cero hallazgos |
| Validación del diff | — | Sin errores de espacios de Git |

Las suites HTTP usan los controladores y servicios de S1, Nest, Passport/JWT y el validador de DTO; los delegados Prisma son dobles de prueba. El corpus adicional, ejecutado en el worktree S1 con Node, reanalizó ocho fragmentos sanitizados para comprobar ausencia de etiquetas activas, atributos de evento, URLs ejecutables y estilos fuera de la política, incluidos intentos con entidades y HTML malformado.

En una prueba de humo adicional se levantó temporalmente el servidor standalone del build de Next.js y una API ficticia enlazada exclusivamente a loopback. Se solicitó un post publicado con HTML válido y contenido malicioso sintético, y se reanalizó el contenedor `rich-text` de la respuesta SSR. Se conservaron el encabezado alineado y la negrita y se eliminaron el script, los eventos y la URL ejecutable. Se solicitaron también un post y un proyecto en borrador, incluso simulando que una API anterior los devolviera. Ambas páginas respondieron 404 y omitieron sus marcadores de contenido/metadatos. Se cerraron ambos servidores.

### Fallos de Jest reproducidos en la base

Los ocho siguientes son idénticos en ambos worktrees. Todos fallan en la construcción de `TestingModule`, con `Nest can't resolve dependencies ... RootTestModule`. No alcanzan la lógica funcional de los módulos.

| Archivo relativo a backend | Proveedor faltante | Base | S1 |
| --- | --- | --- | --- |
| `src/auth/auth.controller.spec.ts` | `AuthService` | Falla | Falla |
| `src/auth/auth.service.spec.ts` | `PrismaService` | Falla | Falla |
| `src/config/config.controller.spec.ts` | `ConfigService` | Falla | Falla |
| `src/config/config.service.spec.ts` | `PrismaService` | Falla | Falla |
| `src/contact/contact.controller.spec.ts` | `ContactService` | Falla | Falla |
| `src/contact/contact.service.spec.ts` | `PrismaService` | Falla | Falla |
| `src/experience/experience.controller.spec.ts` | `ExperienceService` | Falla | Falla |
| `src/experience/experience.service.spec.ts` | `PrismaService` | Falla | Falla |

Los cuatro fallos adicionales en la base correspondían a `projects.controller.spec.ts`, `projects.service.spec.ts`, `posts.controller.spec.ts` y `posts.service.spec.ts` por falta de sus servicios o Prisma. Las pruebas de seguridad de S1 suministran esas dependencias mediante dobles adecuados. Las cuatro suites pasan.

**Regresiones de Jest observadas: cero.**

## 5. Comparación del lint

| Paquete | Base (errores / advertencias) | S1 (errores / advertencias) | Nuevos diagnósticos |
| --- | ---: | ---: | ---: |
| Backend | 131 / 10 | 116 / 10 | 0 |
| Frontend | 27 / 2 | 27 / 2 | 0 |

Para backend se utilizó ESLint sin la opción `--fix`, ya que el script habitual de lint modificaría archivos. S1 elimina 15 errores previos de formato Prettier en los cuatro controladores/servicios tocados (2 en `posts.controller.ts`, 2 en `posts.service.ts`, 2 en `projects.controller.ts` y 9 en `projects.service.ts`). Los archivos backend modificados quedan sin diagnósticos. En frontend las 29 incidencias coinciden por archivo, regla y mensaje; los cambios de línea en el panel no constituyen incidencias nuevas.

El inventario siguiente lista todas las incidencias que permanecen. E = error, W = advertencia. Las reglas abreviadas conservan su nombre de ESLint; `ts/` corresponde a `@typescript-eslint/`.

### Backend

| Archivo | Causas | E/W |
| --- | --- | --- |
| `src/about/about.service.ts` | `ts/no-unsafe-assignment` (E2), `prettier/prettier` (E1) | 3/0 |
| `src/app.module.ts` | `prettier/prettier` (E5) | 5/0 |
| `src/auth/auth.controller.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/auth/auth.module.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/auth/auth.service.ts` | `prettier/prettier` (E14) | 14/0 |
| `src/auth/jwt-auth.guard.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/auth/jwt-or-api-key.guard.spec.ts` | `ts/no-unsafe-argument` (W1), `prettier/prettier` (E6) | 6/1 |
| `src/auth/jwt-or-api-key.guard.ts` | `ts/no-unsafe-assignment` (E2), `ts/no-unsafe-member-access` (E1), `prettier/prettier` (E2) | 5/0 |
| `src/auth/jwt.strategy.ts` | `ts/no-unsafe-assignment` (E2), `ts/no-unsafe-member-access` (E2), `ts/require-await` (E1), `prettier/prettier` (E1) | 6/0 |
| `src/categories/categories.controller.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/categories/categories.service.ts` | `ts/no-unsafe-assignment` (E2) | 2/0 |
| `src/comments/comments.controller.ts` | `ts/no-unsafe-argument` (W1), `prettier/prettier` (E1) | 1/1 |
| `src/comments/comments.service.ts` | `ts/no-unsafe-assignment` (E1), `ts/no-unsafe-member-access` (E2), `ts/no-unsafe-return` (E1), `prettier/prettier` (E1) | 5/0 |
| `src/common/all-exceptions.filter.spec.ts` | `ts/no-unsafe-argument` (W7), `ts/no-unsafe-assignment` (E1), `ts/no-unsafe-member-access` (E1), `prettier/prettier` (E15) | 17/7 |
| `src/common/all-exceptions.filter.ts` | `ts/no-unsafe-assignment` (E2), `ts/no-unsafe-call` (E2), `ts/no-unsafe-member-access` (E5), `prettier/prettier` (E5) | 14/0 |
| `src/config/config.controller.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/config/config.module.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/config/config.service.ts` | `prettier/prettier` (E3) | 3/0 |
| `src/contact/contact.controller.ts` | `ts/no-unsafe-member-access` (E2), `prettier/prettier` (E4) | 6/0 |
| `src/contact/contact.module.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/contact/contact.service.ts` | `ts/no-unsafe-assignment` (E1), `prettier/prettier` (E1) | 2/0 |
| `src/experience/experience.controller.ts` | `prettier/prettier` (E2) | 2/0 |
| `src/experience/experience.module.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/experience/experience.service.ts` | `ts/no-unsafe-assignment` (E2), `prettier/prettier` (E2) | 4/0 |
| `src/hero-slides/hero-slides.controller.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/hero-slides/hero-slides.service.ts` | `ts/no-unsafe-assignment` (E2) | 2/0 |
| `src/main.ts` | `ts/no-floating-promises` (W1), `prettier/prettier` (E2) | 2/1 |
| `src/posts/dto/create-post.dto.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/posts/dto/update-post.dto.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/posts/posts.module.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/prisma/prisma.module.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/prisma/prisma.service.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/projects/dto/create-project.dto.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/projects/dto/update-project.dto.ts` | `prettier/prettier` (E1) | 1/0 |
| `src/projects/projects.module.ts` | `prettier/prettier` (E1) | 1/0 |

### Frontend

| Archivo | Causas | E/W |
| --- | --- | --- |
| `src/app/admin/comments/page.tsx` | `react-hooks/set-state-in-effect` (E1) | 1/0 |
| `src/app/admin/dashboard/page.tsx` | `react-hooks/set-state-in-effect` (E1) | 1/0 |
| `src/app/admin/experience/page.tsx` | `ts/no-explicit-any` (E6), `react-hooks/exhaustive-deps` (W1) | 6/1 |
| `src/app/admin/hero-slides/page.tsx` | `ts/no-explicit-any` (E1) | 1/0 |
| `src/app/admin/messages/page.tsx` | `react-hooks/set-state-in-effect` (E1) | 1/0 |
| `src/app/admin/posts/page.tsx` | `ts/no-explicit-any` (E5) | 5/0 |
| `src/app/admin/projects/page.tsx` | `ts/no-explicit-any` (E2) | 2/0 |
| `src/app/admin/settings/page.tsx` | `ts/no-explicit-any` (E3) | 3/0 |
| `src/components/admin/ProtectedRoute.tsx` | `react-hooks/set-state-in-effect` (E1) | 1/0 |
| `src/components/admin/RichTextEditor.tsx` | `ts/no-explicit-any` (E1) | 1/0 |
| `src/components/admin/SortableExperience.tsx` | `ts/no-explicit-any` (E1) | 1/0 |
| `src/components/admin/SortableProject.tsx` | `ts/no-explicit-any` (E1) | 1/0 |
| `src/components/blog/CommentSection.tsx` | `ts/no-unused-vars` (W1) | 0/1 |
| `src/contexts/LanguageContext.tsx` | `react-hooks/set-state-in-effect` (E1) | 1/0 |
| `src/lib/auth-context.tsx` | `react-hooks/set-state-in-effect` (E1) | 1/0 |
| `tailwind.config.ts` | `ts/no-require-imports` (E1) | 1/0 |

## 6. Dependencias y npm audit

Se incorporan tres dependencias directas de frontend, fijadas por versión:

- `hast-util-from-html@2.1.0` para el análisis con parse5.
- `hast-util-sanitize@5.0.2` para aplicar una lista positiva sobre el árbol HTML.
- `hast-util-to-html@9.0.7` para serializar el árbol resultante.

El lockfile añade 36 entradas (tres directas y 33 transitivas), elimina cero y conserva íntegramente cada registro existente salvo el manifiesto raíz que declara las nuevas dependencias. Las tres utilidades permiten usar la misma política en SSR y cliente sin introducir un DOM dependiente de la plataforma. No se añadieron variables de entorno.

Documentación de referencia: [parser](https://github.com/syntax-tree/hast-util-from-html), [sanitizador](https://github.com/syntax-tree/hast-util-sanitize), [serializador](https://github.com/syntax-tree/hast-util-to-html).

### Resultados de npm audit de ambos lockfiles

| Paquete y modalidad | Base | S1 | Nuevas |
| --- | --- | --- | ---: |
| Backend completo | 53 (1 baja, 36 moderadas, 13 altas, 3 críticas) | 53, misma distribución | 0 |
| Backend runtime | 10 (2 moderadas, 7 altas, 1 crítica) | 10, misma distribución | 0 |
| Frontend completo | 37 (1 baja, 16 moderadas, 18 altas, 2 críticas) | 37, misma distribución | 0 |
| Frontend runtime | 24 (8 moderadas, 15 altas, 1 crítica) | 24, misma distribución | 0 |

Las ocho ejecuciones devolvieron código 1 por los avisos detectados. El conjunto de paquetes afectados y las firmas de advisories (severidades, rangos, paths e identificadores de fuente) son iguales en ambas referencias para cada modalidad. En algunos registros backend completos varían únicamente la metadata de dependientes y las propuestas de actualización del audit; el lockfile y los avisos asociados son idénticos. Ninguno de los 36 paths agregados figura entre los nodos afectados. Las cifras de npm audit pueden variar con nuevas publicaciones en el registro.

Paquetes clasificados como críticos por el audit:

- Backend completo: `cross-spawn`, `handlebars`, `proxy-addr`. Runtime: `proxy-addr`.
- Frontend completo: `cross-spawn`, `next`. Runtime: `next`.

Las alertas críticas y altas existentes requieren priorización separada antes de un despliegue productivo. Se mantuvieron las versiones existentes de acuerdo con el alcance autorizado.

## 7. Riesgos residuales y límites

- **Hallazgo anterior a S1 en comentarios.** En `backend/src/comments/comments.controller.ts` y `comments.service.ts` se recibe un cuerpo sin DTO concreto y se propagan propiedades no previstas hacia `prisma.comment.create` tras verificar reCAPTCHA. Al sustituir reCAPTCHA y Prisma por dobles de prueba en ambas referencias, se reprodujo que una propiedad de escritura relacional no prevista llega al delegado Prisma. Los tipos Prisma generados admiten escrituras relacionadas con posts. Esto indica un posible camino independiente de creación no autorizada de contenido relacionado, que requiere una revisión separada. No se probó persistencia ni se modificó la ruta existente.
- Las alertas de dependencias, los ocho fallos de módulos de test y los diagnósticos preexistentes de lint están fuera de S1.
- La protección de HTML del blog se aplica al punto de uso; los datos originales continúan almacenados y otros clientes que rendericen el HTML de la API necesitan aplicar sanitización equivalente. El contenido histórico fuera del esquema permitido puede perder formato al cargarlo para edición. `ProjectDetail` conserva su HTML de proyectos administrado con JWT.
- Las pruebas backend demuestran los permisos y filtros con Prisma simulado y la compilación confirma compatibilidad de tipos. No se ejecutó la suite antigua `backend/test/app.e2e-spec.ts`, que inicializa `AppModule` y una conexión Prisma real. No se realizaron migraciones ni pruebas contra Neon.
- La prueba SSR verifica el resultado HTML del build, con fixtures locales. No se realizó una prueba de hidratación en un navegador real. No se invocó la API de Gemini, ni se consumieron créditos, ni se ejecutó el workflow; se verificó su contrato HTTP.
- Los dos componentes de producción deben actualizarse de forma coordinada en una futura fase autorizada, dado que el panel de S1 utiliza las nuevas rutas administrativas.

## 8. Publicación controlada

Se hicieron comprobaciones de solo lectura de Git y GitHub:

- `gh repo view Arturado/arturodev --json nameWithOwner,defaultBranchRef,url,visibility` confirma repositorio público y rama predeterminada `main`.
- `gh api repos/Arturado/arturodev/commits/<base>/status` devuelve estados exitosos de **Vercel – arturodev-api** y **Vercel – arturodev-front**. Esto confirma que existen integraciones de despliegue. La consulta de check-runs no devolvió entradas adicionales.
- `gh api repos/Arturado/arturodev/environments` muestra un entorno GitHub llamado Production sin política explícita de ramas. Esto no permite determinar la rama de producción configurada en Vercel.
- La consulta de deployments de GitHub devuelve un registro histórico Production, insuficiente para confirmar la configuración actual por proyecto. La única workflow localizada es la generación manual del blog.
- `DEPLOY.md` documenta que un push a `main` despliega ambos proyectos y que los PR o ramas generan preview. La documentación de [entornos Vercel](https://vercel.com/docs/deployments/environments) describe previews automáticos en ramas ajenas a la de producción y permite configurar la rama de producción.

No hay configuración local de proyecto Vercel ni acceso autenticado disponible a sus ajustes mediante CLI. El navegador está inaccesible y la integración de Vercel del catálogo no está instalada. No pudo verificarse la configuración real por proyecto de rama de producción, despliegues preview y aislamiento de recursos para `fix/s1-content-security`.

**Decisión de la revisión: completar el commit local de S1 y detener la publicación antes de cualquier push.** Hace falta confirmar la configuración de los dos proyectos Vercel y autorizar expresamente cualquier preview deseado, garantizando que no afectará producción. No se modifica configuración de GitHub/Vercel, no se inicia PR ni se realiza despliegue.
