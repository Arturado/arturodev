# R1 — Rediseño editorial claro

## Referencia

- Base: `main` en `101c9041f7208e53f632e660f22b7f390317b3ec` (S2).
- Rama: `feat/r1-editorial-redesign`.
- Alcance: frontend público. Sin backend, Prisma, migraciones, dependencias, variables de entorno ni cambios en datos.

## Decisiones de diseño

- La portada usa `#F7F6F2`, `#191919`, `#E7E5DF` y `#315C50`. Georgia aporta contraste editorial a titulares; Inter y JetBrains Mono existentes conservan la lectura y la jerarquía de datos.
- El hero es estático y bilingüe con el texto aprobado y dos enlaces. La portada deja de consultar y mostrar slides; el componente antiguo, los modelos, endpoints y el panel de slides permanecen disponibles.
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
- La configuración temporal de preview se retiró en el cierre de R1. Vercel protegió la URL de preview con SSO durante la revisión.

## R1.1 — Pulido antes del merge

- Se retiraron el monograma AV, el panel verde y la franja de identificación repetida. El navbar mantiene el nombre y el rol profesional; el menú móvil no cambió. El hero centra el titular, la descripción y los dos CTA, con menos espacio antes de proyectos.
- Las capturas de proyectos mantienen proporción 16:10 y se muestran completas con `object-contain`, sin ampliación al pasar el cursor. SkiTotal conserva el puesto principal. Metadatos y etiquetas técnicas tienen mayor tamaño y contraste.
- La selección prioriza los cinco slugs indicados y completa los huecos con otros proyectos publicados hasta llegar a cinco, si hay suficientes. Nunca incorpora borradores y mantiene el resto en el catálogo desplegable.
- `npm run build`, `npx tsc --noEmit`, `npm test` (20/20) y ESLint focalizado en los componentes y la utilidad modificados: aprobados. Dos pruebas nuevas cubren la prioridad, el relleno y la exclusión de borradores.
- Revisión local con lecturas públicas de la API: 1440×1000, 768×1024 y 390×844, sin desbordamiento horizontal; cinco destacados, 18 proyectos en total, siete secciones, ES/EN y menú móvil operativo. Se actualizaron `docs/redesign/r1-desktop.png` y `docs/redesign/r1-mobile.png`.

## R1.2 — Refinamiento editorial y UX

- La portada pública usa DM Sans para lectura y navegación, e Instrument Serif en titulares y acentos, cargadas con `next/font/google`. El panel conserva sus fuentes anteriores.
- Los cinco proyectos destacados comparten una tarjeta de carrusel con controles anterior/siguiente, pausa/reanudación y avance automático cada seis segundos. El avance se pausa al pasar el cursor, enfocar controles o tocar el carrusel; la preferencia de movimiento reducido lo desactiva. El catálogo desplegable incluye todos los proyectos publicados. No se añadió una dependencia.
- Especialidades presenta cuatro capacidades con descripción y tecnologías existentes. La experiencia deja la portada y permanece en `/curriculum`; se eliminó el enlace de ancla de navbar y footer. La portada tiene seis secciones.
- La foto de Sobre mí usa su proporción original 1200×630 y `object-fit: contain`; se redujeron los espacios de la sección.
- `npm run build`, `npx tsc --noEmit`, ESLint focalizado y `npm test` (21/21) aprobaron. En navegador local se verificaron 1440×1000, 768×1024 y 390×844 sin desbordamiento, seis secciones, 18 proyectos publicados, controles anterior/siguiente, avance automático a los seis segundos y ausencia de avance con movimiento reducido. Las capturas de escritorio y móvil se actualizaron.
- La preview de Vercel continúa protegida por SSO; estas capturas provienen de una compilación local con lecturas de la API pública. No se modificaron backend, contacto, CV ni datos.

## R1.3 — Refinamiento visual

- El hero usa Manrope semibold mediante `next/font/google`, con espaciado y altura de línea ajustados para ES/EN. Conserva el texto y los dos CTA; navbar y menú móvil siguen sin cambios.
- El blog de la home toma hasta tres publicaciones públicas existentes. En escritorio dispone tres columnas, en tablet dos y en móvil una. Se mantienen fecha, extracto, imagen, enlace a cada artículo y enlace al blog completo. Hay una publicación pública en la API durante esta revisión; los casos con dos y tres se verificaron con dobles locales.
- Se ajustaron jerarquía y contraste de especialidades y equilibrio del carrusel sin alterar sus controles, pausa, autoplay ni catálogo.
- La imagen configurada en la API medía 1200×630 y ya cortaba la cabeza en origen. Se incorporó la foto completa facilitada por el usuario como `frontend/public/images/arturo-portrait.webp` (640×640; el archivo entregado tenía extensión `.jpg` pero formato WEBP). Solo reemplaza la URL pública recortada actual: una foto posterior configurada en el panel seguirá utilizándose. El contenedor toma la proporción intrínseca al cargar, con `object-fit: contain`, sin recorte ni deformación.
- Validación local: build, TypeScript, lint focalizado y 27/27 pruebas frontend aprobados. Revisados 1440×1000, 768×1024 y 390×844 sin desbordamiento horizontal; seis secciones, carrusel de cinco proyectos, navegación y ES/EN. El retrato servido mantiene proporción 1:1 en escritorio (517×517) y móvil (348×348), sin recorte. Las pruebas comprueban que una futura foto administrativa siga vigente. Capturas de portada y de Sobre mí actualizadas en `docs/redesign/`.

## R1-CLOSE — Integración aprobada

- El propietario aprobó la revisión visual de R1.3. Las mejoras estéticas menores quedan diferidas.
- Se retiró exclusivamente `frontend/vercel.json`, archivo añadido en R1 para habilitar la preview de la rama. No existía en la base del PR.
- Estado final de la portada: seis secciones; hero estático bilingüe, carrusel de cinco proyectos publicados, cuatro capacidades técnicas, Sobre mí con retrato completo, hasta tres artículos y contacto. La experiencia permanece en `/curriculum`.
- Validación previa a la integración: build, TypeScript, 27/27 pruebas frontend y lint focalizado aprobados. Los avisos de múltiples lockfiles y Edge Runtime en build son previos a este cierre.
