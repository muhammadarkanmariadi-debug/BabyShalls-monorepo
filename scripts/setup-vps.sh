#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# BabyShalls Monolith — Idempotent Ubuntu/Debian VPS Bootstrap Script
# ==============================================================================
# Usage (on VPS as root or via sudo):
#   DOMAIN="babyshalls.com" ENABLE_SSL="true" CERTBOT_EMAIL="halo@babyshalls.com" \
#   APP_USER="ubuntu" bash setup-vps.sh
# ==============================================================================

DOMAIN="${DOMAIN:-_}"
APP_DIR="${APP_DIR:-/var/www/babyshalls}"
REPO_URL="${REPO_URL:-https://github.com/muhammadarkanmariadi-debug/BabyShalls-monorepo.git}"
APP_USER="${APP_USER:-${SUDO_USER:-$USER}}"
APP_PORT="${APP_PORT:-3000}"
ENABLE_SSL="${ENABLE_SSL:-false}"
CERTBOT_EMAIL="${CERTBOT_EMAIL:-}"
NODE_MAJOR="${NODE_MAJOR:-20}"

if [[ "${EUID}" -ne 0 ]]; then
  echo "Please run this script with sudo or as root." >&2
  exit 1
fi

echo "==> [1/7] Installing system packages (Nginx, Redis, Certbot, UFW, Git)"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl git ca-certificates gnupg build-essential nginx certbot python3-certbot-nginx ufw redis-server

echo "==> [2/7] Enabling Redis server"
systemctl enable redis-server
systemctl start redis-server

echo "==> [3/7] Installing Node.js ${NODE_MAJOR} LTS & PM2"
if ! command -v node >/dev/null 2>&1 || [[ "$(node -v | sed 's/v\([0-9]*\).*/\1/')" -lt "${NODE_MAJOR}" ]]; then
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
  apt-get install -y nodejs
fi

if ! command -v pm2 >/dev/null 2>&1; then
  npm install -g pm2
fi

echo "==> [4/7] Configuring UFW firewall (OpenSSH + Nginx Full)"
ufw allow OpenSSH || true
ufw allow 'Nginx Full' || true
ufw --force enable || true

echo "==> [5/7] Preparing application directory: ${APP_DIR}"
mkdir -p "${APP_DIR}"
chown -R "${APP_USER}:${APP_USER}" "${APP_DIR}"

if [[ ! -d "${APP_DIR}/.git" ]]; then
  sudo -u "${APP_USER}" git clone "${REPO_URL}" "${APP_DIR}"
else
  sudo -u "${APP_USER}" git -C "${APP_DIR}" remote set-url origin "${REPO_URL}"
fi

sudo -u "${APP_USER}" mkdir -p "${APP_DIR}/apps/public/uploads"

echo "==> [6/7] Configuring Nginx reverse proxy for ${DOMAIN} -> 127.0.0.1:${APP_PORT}"
cat > /etc/nginx/sites-available/babyshalls <<EOF
server {
    listen 80;
    server_name ${DOMAIN};

    client_max_body_size 20M;

    # Security headers (also reinforced by Next.js)
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Immutable static assets
    location /_next/static/ {
        proxy_pass http://127.0.0.1:${APP_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    location /images/ {
        proxy_pass http://127.0.0.1:${APP_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    location /uploads/ {
        alias ${APP_DIR}/apps/public/uploads/;
        expires 30d;
        add_header Cache-Control "public, max-age=2592000";
        try_files \$uri =404;
    }

    location / {
        proxy_pass http://127.0.0.1:${APP_PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 60s;
    }
}
EOF

ln -sf /etc/nginx/sites-available/babyshalls /etc/nginx/sites-enabled/babyshalls
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl enable nginx
systemctl reload nginx

echo "==> [7/7] Configuring PM2 startup service for ${APP_USER}"
APP_USER_HOME="$(getent passwd "${APP_USER}" | cut -d: -f6)"
env PATH="$PATH:/usr/bin:/usr/local/bin" pm2 startup systemd -u "${APP_USER}" --hp "${APP_USER_HOME}" || true

if [[ "${ENABLE_SSL}" == "true" ]]; then
  if [[ "${DOMAIN}" == "_" || -z "${CERTBOT_EMAIL}" ]]; then
    echo "Skipping SSL: DOMAIN and CERTBOT_EMAIL must be set when ENABLE_SSL=true." >&2
  else
    echo "==> Issuing Let's Encrypt SSL certificate for ${DOMAIN}"
    certbot --nginx --non-interactive --agree-tos -m "${CERTBOT_EMAIL}" -d "${DOMAIN}" --redirect
  fi
fi

echo "============================================================"
echo " BabyShalls VPS Bootstrap Complete!"
echo " App Dir    : ${APP_DIR}"
echo " App User   : ${APP_USER}"
echo " Nginx Site : /etc/nginx/sites-available/babyshalls"
echo " Next Step  : Run GitHub CD workflow or sync apps/.env & run 'npm run build'"
echo "============================================================"

