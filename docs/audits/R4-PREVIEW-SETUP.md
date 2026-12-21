# R4 — Preparación de Preview (sin activación)

La configuración está en `backend/vercel.json`. **Es solo local hasta publicar la rama**; no hay una tarea creada por este trabajo. La definición usa POST a `/api/contact/internal/process` cada 15 minutos. El controlador exige `Authorization: Bearer <CRON_SECRET>` y rechaza cuerpos con parámetros de solicitudes.

## Condiciones antes de publicar una Preview con envíos habilitados

1. Confirmar en `arturodev-api` el Root Directory `backend`, el plan efectivo, la disponibilidad de Schedules, el enrutamiento de POST a la función NestJS, el tiempo máximo de función y el acceso al historial de ejecuciones. No inferir estas capacidades del plan documentado en `DEPLOY.md`.
2. Usar una base PostgreSQL **aislada de producción**, migrada con el esquema R4. Configurar `DATABASE_URL` y `DIRECT_URL` solo en el ámbito Preview correspondiente. No usar Neon de producción.
3. Configurar en el backend Preview `CRON_SECRET` (aleatorio, mínimo 16 caracteres), `RECAPTCHA_SECRET_KEY` para el hostname Preview y `CORS_ORIGINS` que incluya únicamente los orígenes autorizados. Comprobar presencia y ámbito sin mostrar valores.
4. Configurar en el frontend Preview `API_URL` y `NEXT_PUBLIC_API_URL` hacia **ese backend Preview**; `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` debe corresponder al hostname Preview. `NEXT_PUBLIC_WHATSAPP_NUMBER=56920145138` es público. Confirmar que la rama desplegada sea `feat/r4-conversational-contact`, porque la página y el proxy R4 rechazan otros entornos.
5. Para QA sin correos reales, mantener `RESEND_API_KEY` ausente del backend Preview y del frontend Preview. En ese estado, el procesador responde 503 antes de reclamar trabajos; permite comprobar autenticación y enrutamiento, pero no un envío exitoso. Una prueba de envío recuperable requiere un proveedor simulado o un destino de prueba aprobado, separado de producción.
6. La política `/privacidad` y el consentimiento `r4-v1` están implementados, pero el plazo de 12 meses y la eliminación requieren validación legal antes de publicar la política como definitiva.

## Activación posterior, fuera de este trabajo

Tras confirmar los puntos anteriores, publicar la rama en una fase autorizada. Una nueva tarea está inicialmente **inactiva en una rama Preview**, pero una nueva tarea en Production comienza **activa**. Por ello, no integrar a `main` hasta configurar y verificar las variables y el enrutamiento, o retirar la definición antes de la integración. Comprobar la ruta y el rechazo 401 sin credenciales; después inspeccionar el estado de Schedules para la rama exacta. No invocar manualmente el recuperador con datos reales durante QA.

Referencias: [Configuración de Schedules](https://vercel.com/docs/schedules/configuration), [estado por entorno](https://vercel.com/docs/schedules/concepts), [autenticación de rutas](https://vercel.com/docs/schedules/handle-runs), [límites](https://vercel.com/docs/schedules/limits).
