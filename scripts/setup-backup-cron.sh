#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# BabyShalls — VPS Backup Scheduler Installer (systemd timer + rclone GDrive)
# ==============================================================================
# Usage (on VPS as root or via sudo):
#   sudo APP_DIR="/var/www/babyshalls" RCLONE_REMOTE="gdrive:babyshalls-backups" \
#     bash scripts/setup-backup-cron.sh
# ==============================================================================

if [[ "${EUID}" -ne 0 ]]; then
  echo "Please run this script with sudo or as root." >&2
  exit 1
fi

APP_DIR="${APP_DIR:-/var/www/babyshalls}"
BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/babyshalls}"
RCLONE_REMOTE="${RCLONE_REMOTE:-gdrive:babyshalls-backups}"

echo "==> [1/4] Installing postgresql-client and rclone"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y postgresql-client curl unzip rclone

echo "==> [2/4] Preparing backup directory: ${BACKUP_ROOT}"
mkdir -p "${BACKUP_ROOT}/db/daily" "${BACKUP_ROOT}/db/weekly" "${BACKUP_ROOT}/db/monthly" "${BACKUP_ROOT}/db/tagged" "${BACKUP_ROOT}/uploads"
chmod 700 "${BACKUP_ROOT}"
chmod +x "${APP_DIR}/scripts/backup-db.sh" "${APP_DIR}/scripts/restore-db.sh"

echo "==> [3/4] Installing systemd backup service & daily timer (02:00 WIB / 19:00 UTC)"
cat > /etc/systemd/system/babyshalls-backup.service <<EOF
[Unit]
Description=BabyShalls PostgreSQL & Media Backup to Google Drive
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
Environment=APP_DIR=${APP_DIR}
Environment=BACKUP_ROOT=${BACKUP_ROOT}
Environment=RCLONE_REMOTE=${RCLONE_REMOTE}
ExecStart=/usr/bin/env bash ${APP_DIR}/scripts/backup-db.sh
EOF

cat > /etc/systemd/system/babyshalls-backup.timer <<EOF
[Unit]
Description=Run BabyShalls backup daily at 02:00 WIB (19:00 UTC)

[Timer]
OnCalendar=*-*-* 19:00:00 UTC
Persistent=true
RandomizedDelaySec=120

[Install]
WantedBy=timers.target
EOF

echo "==> [4/4] Enabling systemd timer"
systemctl daemon-reload
systemctl enable --now babyshalls-backup.timer

echo "============================================================"
echo " BabyShalls Backup Timer Installed!"
echo " Schedule     : Daily at 02:00 WIB (19:00 UTC)"
echo " Local Path   : ${BACKUP_ROOT}"
echo " GDrive Target: ${RCLONE_REMOTE}"
echo ""
echo " Next Manual Step — Link Google Drive via rclone:"
echo "   1. Run: sudo rclone config"
echo "   2. Choose 'n' (new remote), name it 'gdrive', pick 'drive' (Google Drive)."
echo "   3. Complete headless OAuth flow (paste token from local machine if needed)."
echo "   4. Test backup now:"
echo "      sudo bash ${APP_DIR}/scripts/backup-db.sh"
echo "   5. Check timer status:"
echo "      systemctl list-timers babyshalls-backup.timer"
echo "============================================================"

