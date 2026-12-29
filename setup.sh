#!/usr/bin/env bash
set +x
set -Eeuo pipefail
umask 077

cd "$(dirname "${BASH_SOURCE[0]}")"

command -v docker >/dev/null || { echo 'Docker no está instalado.' >&2; exit 1; }
docker compose version >/dev/null || { echo 'Docker Compose no está disponible.' >&2; exit 1; }

printf 'Email del administrador: '
IFS= read -r admin_email
printf 'Contraseña del administrador (mínimo 12 caracteres): '
IFS= read -rs admin_password
printf '\n'

if [[ ! "$admin_email" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]] ||
   [[ ${#admin_email} -gt 254 ]] ||
   [[ ${#admin_password} -lt 12 || ${#admin_password} -gt 128 ]] ||
   [[ "$admin_password" == *$'\r'* ]]; then
  echo 'Email o contraseña inválidos.' >&2
  exit 1
fi

if [[ -L .env ]]; then
  echo '.env no puede ser un enlace simbólico.' >&2
  exit 1
fi

temp_env=''
trap 'if [[ -n "$temp_env" && -f "$temp_env" ]]; then rm -- "$temp_env"; fi' EXIT
if [[ ! -f .env ]]; then
  command -v openssl >/dev/null || { echo 'OpenSSL no está instalado.' >&2; exit 1; }
  db_name=${DB_NAME:-arturodev}
  db_user=${DB_USER:-arturodev_user}
  compose_name=${COMPOSE_PROJECT_NAME:-arturodev}
  frontend_port=${FRONTEND_PORT:-3000}
  backend_port=${BACKEND_PORT:-4000}
  if [[ ! "$db_name" =~ ^[a-zA-Z_][a-zA-Z0-9_]*$ ]] ||
     [[ ! "$db_user" =~ ^[a-zA-Z_][a-zA-Z0-9_]*$ ]] ||
     [[ ! "$compose_name" =~ ^[a-z0-9][a-z0-9_-]*$ ]] ||
     [[ ! "$frontend_port" =~ ^[0-9]+$ ]] ||
     [[ ! "$backend_port" =~ ^[0-9]+$ ]] ||
     (( 10#$frontend_port < 1 || 10#$frontend_port > 65535 )) ||
     (( 10#$backend_port < 1 || 10#$backend_port > 65535 )); then
    echo 'Nombre de base de datos, proyecto o puerto inválido.' >&2
    exit 1
  fi

  db_password=$(openssl rand -hex 24)
  jwt_secret=$(openssl rand -hex 32)
  database_url="postgresql://${db_user}:${db_password}@postgres:5432/${db_name}"
  temp_env=$(mktemp ./.env.tmp.XXXXXX)
  while IFS= read -r line || [[ -n "$line" ]]; do
    case "$line" in
      DB_NAME=*) printf 'DB_NAME=%s\n' "$db_name" ;;
      DB_USER=*) printf 'DB_USER=%s\n' "$db_user" ;;
      DB_PASSWORD=*) printf 'DB_PASSWORD=%s\n' "$db_password" ;;
      DATABASE_URL=*) printf 'DATABASE_URL=%s\n' "$database_url" ;;
      JWT_SECRET=*) printf 'JWT_SECRET=%s\n' "$jwt_secret" ;;
      COMPOSE_PROJECT_NAME=*) printf 'COMPOSE_PROJECT_NAME=%s\n' "$compose_name" ;;
      FRONTEND_PORT=*) printf 'FRONTEND_PORT=%s\n' "$frontend_port" ;;
      BACKEND_PORT=*) printf 'BACKEND_PORT=%s\n' "$backend_port" ;;
      NEXT_PUBLIC_API_URL=*) printf 'NEXT_PUBLIC_API_URL=http://localhost:%s/api\n' "$backend_port" ;;
      *) printf '%s\n' "$line" ;;
    esac
  done < .env.example > "$temp_env"
  mv -- "$temp_env" .env
  temp_env=''
  echo '.env creado con credenciales aleatorias y permisos restringidos.'
fi

if grep -Eq '^(DB_PASSWORD=(tu_password_segura|changeme)|JWT_SECRET=(un_string_largo_y_seguro|changeme_jwt_secret))$' .env; then
  echo '.env contiene credenciales de ejemplo. Cámbielas antes de continuar.' >&2
  exit 1
fi

docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 120

# printf es un builtin de Bash: las credenciales viajan por stdin, nunca por
# argumentos de docker, node o psql. El script del contenedor hace el upsert.
printf '%s\0%s\0' "$admin_email" "$admin_password" |
  docker compose exec -T backend node scripts/create-admin.cjs
unset admin_password

echo 'Instalación local completa.'
echo 'Consulte los puertos locales con: docker compose ps'
