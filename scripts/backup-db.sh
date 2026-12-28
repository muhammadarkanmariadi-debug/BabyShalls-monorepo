#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# BabyShalls — Automated PostgreSQL & Uploads Backup Script (Google Drive GFS)
# ==============================================================================
# Usage:
#   bash scripts/backup-db.sh                  # Regular scheduled daily backup
#   bash scripts/backup-db.sh --tag pre-deploy # Tagged pre-migration snapshot
#
# Environment overrides:
#   APP_DIR       (default: /var/www/babyshalls)
#   BACKUP_ROOT   (default: /var/backups/babyshalls)
#   RCLONE_REMOTE (default: gdrive:babyshalls-backups)
#   SKIP_RCLONE   (default: false)
# ==============================================================================

TAG=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --tag)
      TAG="${2:-}"
      shift 2
      ;;
    --skip-rclone)
      SKIP_RCLONE="true"
      shift
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
  esac
done

APP_DIR="${APP_DIR:-/var/www/babyshalls}"
ENV_FILE="${ENV_FILE:-${APP_DIR}/apps/.env}"
BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/babyshalls}"
RCLONE_REMOTE="${RCLONE_REMOTE:-gdrive:babyshalls-backups}"
SKIP_RCLONE="${SKIP_RCLONE:-false}"

if [[ -z "${DATABASE_URL:-}" && -f "${ENV_FILE}" ]]; then
  DATABASE_URL="$(grep -E '^DATABASE_URL=' "${ENV_FILE}" | head -n 1 | cut -d '=' -f 2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//")"
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL is not set and could not be read from ${ENV_FILE}." >&2
  exit 1
fi

# Strip Prisma-only URI query params (e.g. ?schema=public, ?pgbouncer=true)
# because libpq/pg_dump rejects unknown query parameters.
sanitize_pg_uri() {
  local raw="$1"
  if [[ "$raw" != *\?* ]]; then
    printf '%s' "$raw"
    return
  fi
  local base="${raw%%\?*}"
  local query="${raw#*\?}"
  local fragment=""
  if [[ "$query" == *#* ]]; then
    fragment="#${query#*#}"
    query="${query%%#*}"
  fi
  local IFS='&'
  local kept=()
  local param key
  for param in $query; do
    [[ -z "$param" ]] && continue
    key="${param%%=*}"
    case "$key" in
      schema|pgbouncer|connection_limit|pool_timeout|statement_cache_size)
        continue
        ;;
      *)
        kept+=("$param")
        ;;
    esac
  done
  if [[ ${#kept[@]} -eq 0 ]]; then
    printf '%s%s' "$base" "$fragment"
  else
    local joined
    joined="$(IFS='&'; printf '%s' "${kept[*]}")"
    printf '%s?%s%s' "$base" "$joined" "$fragment"
  fi
}

PG_CONN_URL="$(sanitize_pg_uri "${DATABASE_URL}")"

for cmd in pg_dump pg_restore sha256sum tar; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "ERROR: Required command '$cmd' is not installed. Run 'sudo bash scripts/setup-backup-cron.sh'." >&2
    exit 1
  fi
done

TIMESTAMP="$(date -u +%Y%m%d_%H%M%S)"
DAY_OF_WEEK="$(date -u +%u)"   # 7 = Sunday
DAY_OF_MONTH="$(date -u +%d)"  # 01 = First of month

DB_DIR="${BACKUP_ROOT}/db"
UPLOADS_DIR="${BACKUP_ROOT}/uploads"
mkdir -p "${DB_DIR}/daily" "${DB_DIR}/weekly" "${DB_DIR}/monthly" "${DB_DIR}/tagged" "${UPLOADS_DIR}"
chmod 700 "${BACKUP_ROOT}" "${DB_DIR}" "${UPLOADS_DIR}"

if [[ -n "${TAG}" ]]; then
  SAFE_TAG="$(echo "${TAG}" | tr -cd 'A-Za-z0-9_-')"
  TARGET_DIR="${DB_DIR}/tagged"
  DUMP_FILE="${TARGET_DIR}/babyshalls_${TIMESTAMP}_${SAFE_TAG}.dump"
else
  TARGET_DIR="${DB_DIR}/daily"
  DUMP_FILE="${TARGET_DIR}/babyshalls_${TIMESTAMP}.dump"
fi

echo "==> [1/5] Creating compressed PostgreSQL dump: ${DUMP_FILE}"
pg_dump \
  --format=custom \
  --compress=9 \
  --no-owner \
  --no-privileges \
  --file="${DUMP_FILE}" \
  "${PG_CONN_URL}"
chmod 600 "${DUMP_FILE}"

echo "==> [2/5] Verifying dump integrity with pg_restore --list"
pg_restore --list "${DUMP_FILE}" >/dev/null
sha256sum "${DUMP_FILE}" > "${DUMP_FILE}.sha256"
chmod 600 "${DUMP_FILE}.sha256"

# Promote weekly/monthly snapshots when running regular scheduled backups
if [[ -z "${TAG}" ]]; then
  if [[ "${DAY_OF_WEEK}" == "7" ]]; then
    cp -f "${DUMP_FILE}" "${DB_DIR}/weekly/babyshalls_weekly_${TIMESTAMP}.dump"
    cp -f "${DUMP_FILE}.sha256" "${DB_DIR}/weekly/babyshalls_weekly_${TIMESTAMP}.dump.sha256"
  fi
  if [[ "${DAY_OF_MONTH}" == "01" ]]; then
    cp -f "${DUMP_FILE}" "${DB_DIR}/monthly/babyshalls_monthly_${TIMESTAMP}.dump"
    cp -f "${DUMP_FILE}.sha256" "${DB_DIR}/monthly/babyshalls_monthly_${TIMESTAMP}.dump.sha256"
  fi
fi

UPLOADS_SRC="${APP_DIR}/apps/public/uploads"
if [[ -d "${UPLOADS_SRC}" && -z "${TAG}" ]]; then
  UPLOADS_TAR="${UPLOADS_DIR}/uploads_${TIMESTAMP}.tar.gz"
  echo "==> [3/5] Archiving uploaded media: ${UPLOADS_TAR}"
  tar -czf "${UPLOADS_TAR}" -C "${APP_DIR}/apps/public" uploads
  chmod 600 "${UPLOADS_TAR}"
else
  echo "==> [3/5] Skipping uploads tarball (tagged run or directory missing)"
fi

echo "==> [4/5] Applying GFS retention policy (7 daily, 4 weekly, 6 monthly, 7d tagged)"
find "${DB_DIR}/daily" -type f \( -name '*.dump' -o -name '*.sha256' \) -mtime +7 -delete
find "${DB_DIR}/weekly" -type f \( -name '*.dump' -o -name '*.sha256' \) -mtime +30 -delete
find "${DB_DIR}/monthly" -type f \( -name '*.dump' -o -name '*.sha256' \) -mtime +185 -delete
find "${DB_DIR}/tagged" -type f \( -name '*.dump' -o -name '*.sha256' \) -mtime +7 -delete
find "${UPLOADS_DIR}" -type f -name '*.tar.gz' -mtime +14 -delete

echo "==> [5/5] Offsite Google Drive sync via rclone"
if [[ "${SKIP_RCLONE}" == "true" ]]; then
  echo "Skipped rclone sync (--skip-rclone)."
elif ! command -v rclone >/dev/null 2>&1; then
  echo "WARNING: rclone not installed; backup stored locally only." >&2
else
  REMOTE_PREFIX="${RCLONE_REMOTE%%:*}:"
  if rclone listremotes | grep -qxF "${REMOTE_PREFIX}"; then
    rclone sync "${BACKUP_ROOT}" "${RCLONE_REMOTE}" \
      --fast-list \
      --transfers=2 \
      --checkers=4 \
      --stats=0
    echo "Synced backups to ${RCLONE_REMOTE}."
  else
    echo "WARNING: rclone remote '${REMOTE_PREFIX}' not configured yet. Run 'rclone config' to link Google Drive." >&2
  fi
fi

DUMP_SIZE="$(du -h "${DUMP_FILE}" | awk '{print $1}')"
echo "==> Backup completed successfully! (${DUMP_SIZE} -> ${DUMP_FILE})"

