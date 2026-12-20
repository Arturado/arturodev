# S2 — Contacto seguro y funcional

## Referencia y alcance

- Base: `main` en `37e311b21d8d58a78a0c664b6437de81361e247a` (merge S1).
- Rama: `fix/s2-contact`.
- Sin migraciones, cambios de dependencias, variables de entorno, credenciales ni cambios visuales.
- Flujo inspeccionado: `Contact.tsx` y `BlogSidebar.tsx` → `frontend/src/app/api/contact/route.ts` → `backend/src/contact` → modelo Prisma `Contact`. Se revisaron el panel `admin/messages`, el guard JWT, `ValidationPipe` global, CORS, limitación global y la integración existente de Resend.

## Cambios y contratos

| Área | Cambio |
| --- | --- |
| Nest `POST /api/contact` | DTO exige `name` (1–120 caracteres no blancos), `email` (válido, ≤254), `message` (1–5000 no blancos) y `recaptchaToken` (1–8192, sin espacios). Rechaza atributos adicionales incluso con el pipe global que elimina campos desconocidos. |
| reCAPTCHA | La verificación pasa a Nest para que también cubra llamadas directas al endpoint. Comprueba éxito, score finito ≥0.7 y ≤1, acción `contact`, hostname permitido por `CORS_ORIGINS` y timeout de 5 s. La solicitud usa `URLSearchParams`; errores rechazan la creación. La misma rutina mantiene la acción `comment` y score ≥0.5 de S1. |
| Prisma | Construye explícitamente `name`, `email` y `message`; `read`, `id` y `createdAt` los establece Prisma. Responde solo `{ok: true, id}` (HTTP 201). La lista y operaciones administrativas conservan JWT y su contrato. Los errores de Prisma en la ruta pública se convierten en 503 genérico para evitar datos personales en logs y respuesta. |
| Límite | `POST /api/contact` acepta como máximo cinco solicitudes por minuto bajo el guard global de Nest. El proxy Next limita el JSON a 16 KiB leyendo el cuerpo en flujo y rechaza campos ajenos. |
| Next `POST /api/contact` | Reenvía el token a Nest, acepta la notificación solo después de HTTP exitoso y el recibo de persistencia. Responde `{ok: true, notified: boolean}` sin datos personales. Errores de validación o captcha dan 400, fallos del backend 503. |
| Resend | Mantiene el proveedor existente, envía correo en texto plano con asunto fijo y `replyTo`, usando la ID persistida como clave de idempotencia. Un fallo o configuración ausente de la notificación produce `notified:false` y HTTP 200: el formulario quedó guardado y el usuario no recibe una invitación a duplicarlo. Los logs son genéricos. |
| Formulario y panel | Las dos superficies públicas ya envían la acción `contact` y muestran `contact.success`/`contact.error` en ES/EN. No se modificaron. El panel conserva lectura, marcado y eliminación por JWT. |

**Compatibilidad:** la respuesta pública directa de Nest deja de incluir el registro personal y devuelve un recibo mínimo. El proxy público de Next mantiene `ok:true` y añade `notified`; los formularios existentes solo comprueban el estado HTTP. La verificación de captcha se ejecuta una vez en Nest para evitar consumir dos veces el mismo token.

## Pruebas y evidencia local

- `npm test -- --runInBand contact.controller.spec.ts contact.service.spec.ts comments.controller.spec.ts` (backend): **48/48**. HTTP real de Nest con Prisma, Google y JWT simulados; incluye campos prohibidos, límites, score/acción/hostname, timeout, persistencia, respuesta sin email, errores de DB y permisos administrativos. La suite de comentarios confirma que el helper compartido conserva S1.
- `npm test` (frontend): **18/18**. El handler de contacto usa callbacks simulados para persistencia y notificación, sin correos ni llamadas a servicios reales; comprueba el orden de operaciones, entradas rechazadas, fallo del backend y fallo de notificación tras una escritura exitosa. Incluye las pruebas heredadas de sanitización y upload.
- `npm run build` en backend y frontend: **aprobados**; el build frontend ejecutó TypeScript. `npx tsc --noEmit` en backend: **aprobado**.
- `npm test -- --runInBand` global backend: **86 aprobadas, 5 fallidas**. Los cinco fallos son los mismos tests heredados de S1 en `experience.controller`, `experience.service`, `config.controller`, `config.service` y `auth.service`, por falta de proveedores en sus módulos de test. En S1 eran siete: los dos de `contact` se repararon como parte de S2. No se observa regresión de Jest.
- ESLint sin `--fix`: backend **99 errores/9 advertencias** frente a **107/9** de S1; frontend **34/2** frente a **34/2** de S1. Todos los archivos nuevos o modificados de S2 pasan lint focalizado. Los diagnósticos restantes están en archivos ajenos a S2, salvo `contact.module.ts`, que no fue modificado.
- `git diff --check`: sin errores. `gitleaks detect --pipe --redact` sobre el diff preparado: sin hallazgos. Las pruebas no contactaron Google, Resend, Neon ni servicios de producción. No se enviaron formularios reales.

## Riesgos y límites

- La entrega a Resend y la configuración real de `RESEND_API_KEY`, `CONTACT_EMAIL`, `RECAPTCHA_SECRET_KEY`, `CORS_ORIGINS` y `API_URL` no pueden probarse sin un envío real. Se reutilizan los nombres ya existentes; no se agregan variables.
- Si la escritura se completa pero la respuesta de Nest se pierde por red, el cliente puede reintentar y crear otro registro. Garantizar deduplicación entre intentos requeriría un identificador único persistido y una migración, fuera del alcance autorizado. La clave de idempotencia de Resend evita duplicar la notificación para un mismo registro.
- `notified:false` indica que el mensaje se guardó pero el correo no salió. El panel administrativo sigue siendo la fuente de consulta para esos mensajes; los formularios muestran el éxito bilingüe por persistencia.
- Los smoke tests de producción deben ser de solo lectura. En particular, no enviar un formulario de prueba ni un token captcha real sin autorización específica.
