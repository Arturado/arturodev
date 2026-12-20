# R1 — Rediseño editorial claro

## Referencia

- Base: `main` en `101c9041f7208e53f632e660f22b7f390317b3ec` (S2).
- Rama: `feat/r1-editorial-redesign`.
- Alcance: frontend público. Sin backend, Prisma, migraciones, dependencias, variables de entorno ni cambios en datos.

## Decisiones de diseño

- La portada usa `#F7F6F2`, `#191919`, `#E7E5DF` y `#315C50`. Georgia aporta contraste editorial a titulares; Inter y JetBrains Mono existentes conservan la lectura y la jerarquía de datos.
- El hero es estático y bilingüe con el texto aprobado, una marca tipográfica y dos enlaces. La portada deja de consultar y mostrar slides; el componente antiguo, los modelos, endpoints y el panel de slides permanecen disponibles.
- La selección de proyectos usa exclusivamente registros públicos con `published:true`. Se priorizan `skitotal`, `joyeria-bizarro-mexico`, `enex-chile`, `upa-chile` y `unoexpress-panama` cuando están presentes. Las tarjetas muestran campos existentes, sin métricas ni responsabilidades nuevas. El resto del catálogo se abre con un control `details` y todas las páginas de detalle conservan sus enlaces.
- Orden: hero, proyectos, especialidades, experiencia, sobre mí, blog y contacto. Las secciones existentes siguen respetando su configuración de visibilidad. La sección GitHub ya no ocupa espacio en portada; su componente y fuentes no se borraron.
- El tema claro se limita a `.public-site`, fuera del panel administrativo. Se mantienen el formulario y la API de contacto, la autenticación, las preferencias de idioma, el SEO y la navegación. Se añadieron enlaces a “Sobre mí” y etiquetas de navegación/breadcrumb ES/EN.
- `MotionConfig reducedMotion="user"` y una regla CSS para `prefers-reduced-motion` reducen movimiento. Los enlaces y controles tienen foco visible.

## Validación

- `npm run build` y `npx tsc --noEmit` en frontend: aprobados.
- `npm test` en frontend: 18/18 aprobadas, incluidas las regresiones S1/S2.
- ESLint focalizado en todos los TS/TSX modificados: aprobado. ESLint global: 34 errores/2 advertencias, igual que la base S2; los diagnósticos están en otros archivos.
- `git diff --check`: aprobado.
- Navegador local con API pública de solo lectura: 1440×900, 768×1024 y 390×844. Sin desbordamiento horizontal; siete titulares en el orden esperado; cinco proyectos destacados y 18 en el DOM del catálogo completo. El catálogo se abre; el menú móvil muestra siete enlaces. La preferencia de idioma EN actualiza titulares y navegación.
- `prefers-reduced-motion: reduce` aplicado en navegador: las transiciones CSS observadas se reducen a 0.01 ms. Contrastes calculados: texto principal 16.26:1, acento sobre fondo 6.99:1, texto secundario 7.52:1 y blanco sobre acento 7.56:1.
- Se revisaron visualmente la portada en escritorio/tablet/móvil y las páginas móviles de blog y detalle de proyecto. Las capturas de portada están en `docs/redesign/r1-desktop.png` y `docs/redesign/r1-mobile.png`.

## Límites

- Las capturas proceden de una instancia local con lecturas públicas de la API; no son una preview de Vercel ni una prueba de producción del nuevo diseño.
- El contenido, las imágenes y las opciones de visibilidad siguen dependiendo de los registros publicados en la API. Si faltan los cinco candidatos, la portada usa hasta cinco proyectos publicados disponibles; el catálogo completo continúa accesible.
- Las reglas actuales de Vercel cancelan los builds de ramas de revisión. Se solicitará preview solo si la configuración ya la permite; no se cambiará Vercel ni se integrará el PR en R1.
