# Deploy de arturodev.info

Producción corre en **Vercel** (frontend y backend) con **Neon** como base de datos. Desde 2026-12-01 el proyecto ya no usa VPS.

| Pieza | Servicio | Proyecto / recurso | URL |
|---|---|---|---|
| Frontend (Next.js) | Vercel Hobby | `arturodev-front`, Root Directory `frontend` | https://arturodev.info |
| Backend (NestJS) | Vercel Hobby | `arturodev-api`, Root Directory `backend` | https://arturodev-api.vercel.app/api |
| PostgreSQL | Neon Free | `neon-arturodev-db` | — |
| DNS | Cloudflare (cuenta personal) | zona `arturodev.info` | — |
| Imágenes / email | Cloudinary / Resend | — | — |

## Deploy del día a día

Push a `main` y listo: Vercel construye y publica los dos proyectos. Cada PR o rama genera un preview.

## Migraciones de base de datos

Vercel **no** corre migraciones. Después de crear una migración nueva:

```bash
cd backend
DATABASE_URL="<pooled de Neon>" DIRECT_URL="<directa de Neon>" npx prisma migrate deploy
```

Luego push para que el backend se redepliegue con el cliente Prisma actualizado.

## Variables de entorno

Se administran en Vercel → proyecto → Settings → Environment Variables. El detalle de cada una está en `CLAUDE.md`. Un cambio de variable requiere **Redeploy** para aplicarse.

## DNS (Cloudflare)

| Tipo | Nombre | Destino | Proxy |
|---|---|---|---|
| CNAME | `@` | valor que indica Vercel en Settings → Domains | **DNS only** (gris) |
| CNAME | `www` | mismo valor | **DNS only** (gris) |

Con el proxy naranja activado Vercel no puede emitir el certificado y aparecen bucles de redirección. Los registros MX y TXT (Email Routing de Cloudflare, Resend) no se modifican.

## Respaldo y restauración de la base

La base de producción usa PostgreSQL 18. Use un cliente `pg_dump` 18 o superior compatible con el servidor; no pase la URL con contraseña como argumento. Prepare un directorio privado fuera del repositorio (`chmod 700`) con `PGSERVICEFILE` y `PGPASSFILE` de permisos `0600`. El servicio `production` debe apuntar a la conexión **directa** de Neon con TLS; `isolated` debe apuntar a una base vacía y separada. No incluya estos archivos ni los dumps en Git o logs.

Procedimiento para una intervención **autorizada**, no para ejecutarse durante una revisión de solo lectura:

```bash
# Con cliente PostgreSQL 18 y los archivos libpq protegidos ya configurados:
pg_dump --dbname='service=production' --format=custom --file="$BACKUP_FILE"
sha256sum "$BACKUP_FILE" > "$BACKUP_FILE.sha256"
pg_restore --list "$BACKUP_FILE" > "$BACKUP_FILE.toc"
sha256sum --check "$BACKUP_FILE.sha256"

# Solo en una base aislada, vacía y de versión compatible:
pg_restore --dbname='service=isolated' --no-owner --no-acl --exit-on-error --single-transaction "$BACKUP_FILE"
```

La lista de objetos y el checksum detectan problemas de archivo, pero no sustituyen la restauración de prueba. Compare en la base aislada esquema, tablas, recuentos y registros de control con una lectura de producción del mismo momento. Proteja y elimine el dump según la política de retención aprobada; contiene datos personales. Para rollback productivo, primero determine si basta revertir los registros de Config/CV modificados; una restauración completa requiere una decisión separada porque reemplazaría cambios posteriores.

## GitHub Actions

- `auto-blog.yml` (**cron desactivado** desde 2026-12 por falta de créditos de Gemini; se ejecuta solo manualmente con *Run workflow*): genera con Gemini un **borrador** de post (published: false) y lo envía a `POST /api/posts` con la API key. Secrets requeridos: `GEMINI_API_KEY`, `BACKEND_URL` (`https://arturodev-api.vercel.app/api`) y `BLOG_API_SECRET` (el mismo valor configurado en el backend).
- No hay workflow de deploy: Vercel se encarga.

## Límites del plan gratuito

- **Vercel Hobby:** solo uso personal no comercial. Si el sitio pasa a procesar ventas o pagos, corresponde el plan Pro.
- **Neon Free:** 1 GB de almacenamiento por proyecto; la base se suspende tras unos minutos sin uso y la primera consulta posterior tarda un poco más (cold start).

## Volver a un servidor propio

`docker-compose.prod.yml` y los Dockerfile siguen en el repo. Para volver a un VPS: restaurar la base desde Neon con `pg_dump`, levantar el compose con un `.env.production`, configurar nginx como reverse proxy y apuntar los DNS al servidor.
