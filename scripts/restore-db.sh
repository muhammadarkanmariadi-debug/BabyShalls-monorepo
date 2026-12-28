#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# BabyShalls — Safe PostgreSQL Restore & Verification Drill Script
# ==============================================================================
# Usage:
#   bash scripts/restore-db.sh <path-to-dump>                   # Interactive prod restore
#   bash scripts/restore-db.sh <path-to-dump> --test-db scratch # Non-destructive drill
#   bash scripts/restore-db.sh <path-to-dump> --dry-run         # Verify dump contents only
# ==============================================================================

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <dump_file> [--dry-run | --test-db <target_db_name>]" >&2
  exit 1
fi

DUMP_FILE="$1"
shift

MODE="prod"
TEST_DB_NAME=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run)
      MODE="dry-run"
      shift
      ;;
    --test-db)
      MODE="test-db"
      TEST_DB_NAME="${2:-}"
      if [[ -z "${TEST_DB_NAME}" ]]; then
        echo "ERROR: --test-db requires a database name." >&2
        exit 1
      fi
      shift 2
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
  esac
done

if [[ ! -f "${DUMP_FILE}" ]]; then
  echo "ERROR: Dump file not found: ${DUMP_FILE}" >&2
  exit 1
fi

if [[ -f "${DUMP_FILE}.sha256" ]]; then
  echo "==> Verifying SHA-256 checksum"
  sha256sum -c "${DUMP_FILE}.sha256"
fi

echo "==> Inspecting archive contents via pg_restore --list"
pg_restore --list "${DUMP_FILE}" | head -n 40

if [[ "${MODE}" == "dry-run" ]]; then
  echo "==> Dry run complete. Archive is readable and valid."
  exit 0
fi

APP_DIR="${APP_DIR:-/var/www/babyshalls}"
ENV_FILE="${ENV_FILE:-${APP_DIR}/apps/.env}"
if [[ -z "${DATABASE_URL:-}" && -f "${ENV_FILE}" ]]; then
  DATABASE_URL="$(grep -E '^DATABASE_URL=' "${ENV_FILE}" | head -n 1 | cut -d '=' -f 2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//")"
fi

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

if [[ "${MODE}" == "test-db" ]]; then
  if [[ -z "${TEST_DATABASE_URL:-}" ]]; then
    echo "ERROR: Export TEST_DATABASE_URL pointing to scratch database '${TEST_DB_NAME}' before running --test-db." >&2
    exit 1
  fi
  TEST_PG_CONN_URL="$(sanitize_pg_uri "${TEST_DATABASE_URL}")"
  echo "==> Restoring into scratch database '${TEST_DB_NAME}' (non-destructive verification drill)"
  pg_restore --clean --if-exists --no-owner --no-privileges --dbname="${TEST_PG_CONN_URL}" "${DUMP_FILE}"
  echo "==> Verification drill succeeded on '${TEST_DB_NAME}'!"
  exit 0
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL is not set." >&2
  exit 1
fi

PG_CONN_URL="$(sanitize_pg_uri "${DATABASE_URL}")"

echo "=================================================================="
echo " WARNING: You are about to RESTORE into the PRODUCTION database!"
echo " Dump file: ${DUMP_FILE}"
echo "=================================================================="
read -r -p "Type RESTORE to confirm: " CONFIRM
if [[ "${CONFIRM}" != "RESTORE" ]]; then
  echo "Aborted."
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [[ -f "${SCRIPT_DIR}/backup-db.sh" ]]; then
  echo "==> Creating pre-restore safety snapshot first"
  bash "${SCRIPT_DIR}/backup-db.sh" --tag pre-restore --skip-rclone
fi

echo "==> Restoring database from ${DUMP_FILE}"
pg_restore \
  --clean \
  --if-exists \
  --no-owner \
  --no-privileges \
  --dbname="${PG_CONN_URL}" \
  "${DUMP_FILE}"

echo "==> Restore completed successfully! Verify health at http://127.0.0.1:3000/api/health"

