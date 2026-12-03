#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="apps/.env.production"
REPO=""
ENVIRONMENT="production"
SSH_KEY_FILE=""
DRY_RUN=false

usage() {
  cat <<'EOF'
Usage: ./scripts/import-github-env.sh [options]
  --env-file <path>      Path to .env file (default: apps/.env.production)
  --repo <owner/repo>    GitHub repository (auto-detected from git remote origin)
  --env <name>           GitHub Environment name (default: production; pass "" for repo-level)
  --ssh-key-file <path>  Optional path to SSH private key file for SSH_PRIVATE_KEY secret
  --dry-run              Preview classification without calling GitHub API
  -h, --help             Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file) ENV_FILE="$2"; shift 2 ;;
    --repo) REPO="$2"; shift 2 ;;
    --env) ENVIRONMENT="$2"; shift 2 ;;
    --ssh-key-file) SSH_KEY_FILE="$2"; shift 2 ;;
    --dry-run) DRY_RUN=true; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage; exit 1 ;;
  esac
done

is_secret_key() {
  local key="$1"
  case "$key" in
    DATABASE_URL|REDIS_URL|JWT_SECRET|CRON_SECRET|MIDTRANS_SERVER_KEY|MIDTRANS_CLIENT_KEY|\
    SMTP_USER|SMTP_PASS|RAJAONGKIR_V2_API_KEYS|RAJAONGKIR_API_KEY|BINDERBYTE_API_KEY|\
    KIRIMINAJA_API_KEY|TURNSTILE_SECRET_KEY|GOOGLE_PLACES_API_KEY|SEED_ADMIN_PASSWORD|SSH_PRIVATE_KEY)
      return 0
      ;;
  esac
  if [[ "$key" == NEXT_PUBLIC_* ]]; then
    return 1
  fi
  if [[ "$key" =~ (SECRET|PASSWORD|PASS|TOKEN|PRIVATE_KEY|SERVER_KEY|API_KEY) ]]; then
    return 0
  fi
  return 1
}

if [[ -z "$REPO" ]]; then
  remote_url="$(git remote get-url origin 2>/dev/null || true)"
  if [[ "$remote_url" =~ github\.com[:/](.+?)(\.git)?$ ]]; then
    REPO="${BASH_REMATCH[1]}"
    REPO="${REPO%.git}"
  else
    echo "Could not auto-detect GitHub repo. Pass --repo owner/repo" >&2
    exit 1
  fi
fi

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Env file not found: $ENV_FILE" >&2
  exit 1
fi

if [[ "$DRY_RUN" == false ]]; then
  command -v gh >/dev/null 2>&1 || { echo "GitHub CLI (gh) is required." >&2; exit 1; }
  gh auth status >/dev/null 2>&1 || { echo "Run 'gh auth login' first." >&2; exit 1; }
  if [[ -n "$ENVIRONMENT" ]]; then
    gh api -X PUT "repos/${REPO}/environments/${ENVIRONMENT}" >/dev/null 2>&1 || true
  fi
fi

echo "============================================================"
echo " BabyShalls GitHub Env Importer"
echo " Repo        : $REPO"
echo " Scope       : ${ENVIRONMENT:-Repository-wide}"
echo " EnvFile     : $ENV_FILE"
echo " Mode        : $([[ "$DRY_RUN" == true ]] && echo 'DRY RUN' || echo 'LIVE IMPORT')"
echo "============================================================"

secrets_count=0
vars_count=0
skipped_count=0

while IFS= read -r raw_line || [[ -n "$raw_line" ]]; do
  line="${raw_line%$'\r'}"
  line="${line#"${line%%[![:space:]]*}"}"
  line="${line%"${line##*[![:space:]]}"}"

  [[ -z "$line" || "$line" == \#* ]] && continue
  [[ "$line" == export\ * ]] && line="${line#export }"

  [[ "$line" != *=* ]] && continue
  key="${line%%=*}"
  val="${line#*=}"
  key="${key%"${key##*[![:space:]]}"}"
  val="${val#"${val%%[![:space:]]*}"}"

  [[ ! "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] && continue

  if [[ ${#val} -ge 2 ]]; then
    if [[ ( "${val:0:1}" == '"' && "${val: -1}" == '"' ) || ( "${val:0:1}" == "'" && "${val: -1}" == "'" ) ]]; then
      val="${val:1:${#val}-2}"
    fi
  fi

  if [[ -z "$val" ]]; then
    printf '[SKIP]   %-38s (empty value)\n' "$key"
    skipped_count=$((skipped_count + 1))
    continue
  fi

  if [[ "$key" == "SSH_PRIVATE_KEY" && -n "$SSH_KEY_FILE" ]]; then
    printf '[SKIP]   %-38s (overridden by --ssh-key-file)\n' "$key"
    skipped_count=$((skipped_count + 1))
    continue
  fi

  scope_args=(--repo "$REPO")
  [[ -n "$ENVIRONMENT" ]] && scope_args+=(--env "$ENVIRONMENT")

  if is_secret_key "$key"; then
    printf '[SECRET] %s\n' "$key"
    if [[ "$DRY_RUN" == false ]]; then
      printf '%s' "$val" | gh secret set "$key" "${scope_args[@]}"
    fi
    secrets_count=$((secrets_count + 1))
  else
    printf '[VAR]    %s\n' "$key"
    if [[ "$DRY_RUN" == false ]]; then
      printf '%s' "$val" | gh variable set "$key" "${scope_args[@]}"
    fi
    vars_count=$((vars_count + 1))
  fi
done < "$ENV_FILE"

if [[ -n "$SSH_KEY_FILE" ]]; then
  [[ ! -f "$SSH_KEY_FILE" ]] && { echo "SSH key file not found: $SSH_KEY_FILE" >&2; exit 1; }
  printf '[SECRET] SSH_PRIVATE_KEY (from %s)\n' "$SSH_KEY_FILE"
  if [[ "$DRY_RUN" == false ]]; then
    scope_args=(--repo "$REPO")
    [[ -n "$ENVIRONMENT" ]] && scope_args+=(--env "$ENVIRONMENT")
    gh secret set SSH_PRIVATE_KEY "${scope_args[@]}" < "$SSH_KEY_FILE"
  fi
  secrets_count=$((secrets_count + 1))
fi

echo "------------------------------------------------------------"
echo "Summary: ${secrets_count} secret(s), ${vars_count} variable(s), ${skipped_count} skipped."

