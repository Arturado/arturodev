# R2 — Curriculum ES/EN

## Referencia y alcance

- Base: `origin/main` en `f690f480e83d28be4d8405ad9d7a2aaf30e18974` (R1 integrado).
- Rama local: `feat/r2-curriculum`.
- Alcance: `/curriculum`, estilos exclusivos `.cv-r2`, PDF públicos del CV, pruebas e imágenes de revisión. Sin cambios en home, blog, backend, autenticación, contacto ni datos.

## Contenido y decisiones

- La página usa `LanguageProvider`, el mismo control de idioma del navbar y los textos de los PDF R2 aprobados. Presenta perfil, cinco grupos de competencias, cuatro puestos, experiencia anterior, educación e idiomas.
- Acid Labs distingue la evolución de Analista de Sistemas a Software Engineer y describe soporte, coordinación operativa y desarrollo posterior. Las responsabilidades, fechas, tres pilotos de VentaTalk, tecnologías y marcas proceden de los PDF R2 y del contenido aprobado.
- Contacto público: Arturo Vásquez, Santiago, teléfono y correo del dominio arturodev.info, GitHub, sitio y LinkedIn incluido en los PDF aprobados. No se muestra Gmail ni el teléfono anterior en el CV.
- Dos enlaces de descarga llevan a los PDF aprobados con nombres R2 estables. Las URL históricas `/Arturo-Vasquez-CV.pdf` y `/Arturo-Vasquez-Resume.pdf` sirven copias byte idénticas de R2 ES y EN para evitar enlaces rotos y retirar los documentos públicos obsoletos.
- El diseño se limita a `.cv-r2` y mantiene la paleta editorial clara de R1. La estructura usa encabezados y secciones semánticas, enlaces accesibles y un estilo de impresión A4. El idioma del documento se actualiza al alternar ES/EN y se restablece al salir de la ruta.
- Metadatos SEO de `/curriculum` actualizados. No se añadieron dependencias ni variables de entorno.

## Integridad de los PDF

| PDF | SHA-256 | Páginas |
| --- | --- | ---: |
| `Arturo-Vasquez-CV-R2-ES.pdf` | `544419ef24f79b5735e7146182559d2edef5382b3e109e72fb2848ead2f0951b` | 2 |
| `Arturo-Vasquez-CV-R2-EN.pdf` | `8df720fbd0cb4c8db39b1d705787e4c305c4a37d2356a0bad6df17ac20a1d611` | 2 |

Los archivos bajo `frontend/public` coinciden byte por byte con los aprobados por Arturo. Las URL antiguas tienen los mismos hashes que sus equivalentes R2.

## Validación

- `npm test` en frontend: 31/31 pruebas aprobadas, incluidas cuatro nuevas para contenido ES/EN, contacto, experiencia y hashes de PDF.
- `npx tsc --noEmit` y ESLint focalizado en los archivos TS/TSX de Curriculum: aprobados.
- `npm run lint` global: 34 errores y 2 advertencias en archivos fuera de R2 (panel, componentes existentes, contexto de idioma y configuración Tailwind), la misma cifra documentada en R1. Ningún diagnóstico corresponde a los archivos modificados en R2; no se corrigió deuda ajena al alcance.
- `npm run build` de frontend: aprobado. Persisten los avisos previos de múltiples lockfiles y Edge Runtime.
- Navegador local con API pública de solo lectura: 1440×1000, 768×1024 y 390×844. Sin desbordamiento horizontal; ES/EN, cuatro puestos, cinco grupos técnicos y ambos enlaces PDF presentes. El control del navbar alterna el contenido y `html.lang`.
- Solicitudes locales GET: home, `/curriculum`, PDF ES/EN y ambas URL antiguas: HTTP 200. Los cuatro PDF responden como `application/pdf`.
- Impresión local de la página ES: dos páginas A4; navbar, footer y botones de descarga ausentes. No aparecen Gmail, teléfono anterior ni “6 años” en el contenido del CV.
- Evidencia visual: `docs/curriculum/r2-desktop-es.png` y `docs/curriculum/r2-mobile-en.png`.

## Riesgos y límites

- Los PDF aprobados y la versión web son archivos separados; una futura edición profesional deberá actualizar ambos para mantenerlos sincronizados.
- Las pruebas visuales y de descarga se realizaron localmente. No hubo push, PR, merge ni despliegue en R2.

## R2-FIX01 — Correcciones previas a integración

- El footer y la sección pública de contacto usan `hola@arturodev.info` cuando la configuración no entrega un correo. Se eliminó el Gmail de ambos fallbacks visibles; la configuración privada no cambió.
- `/curriculum` conserva español y `/curriculum?lang=en` ofrece inglés. La página selecciona el contenido desde la URL y genera descripción, canonical, alternates y descripciones Open Graph/Twitter para el idioma solicitado. El selector del navbar actualiza la URL únicamente en Curriculum; en otras rutas conserva su comportamiento anterior. El idioma del documento se sincroniza en el cliente como antes.
- Pruebas adicionales: fallback profesional, enlaces y archivos PDF, selección ES/EN desde query y metadatos bilingües. Resultado: **35/35** pruebas frontend; TypeScript, build y ESLint focalizado aprobados. `git diff --check` aprobado. Las alertas de múltiples lockfiles y Edge Runtime en build son anteriores a FIX01.
- Comprobación local de la build: GET `/curriculum` y `/curriculum?lang=en` devolvieron HTTP 200, con descripción y canonical correctos en el HTML de cada URL. No se enviaron formularios ni solicitudes a producción.
- Límite: el `<html lang>` inicial del layout global sigue siendo `es`; en la URL inglesa se actualiza a `en` tras hidratar. Cambiar el idioma del documento en el HTML servido requeriría adaptar el layout global, fuera del ajuste acotado de metadatos. La impresión y responsive se mantienen según la evidencia visual previa; no se añadieron pruebas de navegador automatizadas.
