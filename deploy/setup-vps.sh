#!/usr/bin/env bash
set -euo pipefail

# Mythos Lane — Automated Ubuntu 22.04 / 24.04 VPS Setup Script
# Recommended VPS: >= 2 vCPU, >= 2 GB RAM (4 GB RAM ideal), 30+ GB SSD NVMe
# Run as root: bash deploy/setup-vps.sh

APP_DIR="/var/www/mythoslane"
REPO_URL="https://github.com/LQuocBao/MythosLane.git"

echo "=== 1. Updating system & installing core packages ==="
apt-get update -y
apt-get install -y curl git nginx certbot python3-certbot-nginx ufw

echo "=== 2. Creating 2GB Swap safety net (if not exists) ==="
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo "Swap 2GB enabled."
fi

echo "=== 3. Installing Node.js 22 LTS & PM2 ==="
if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
npm install -g pm2

echo "=== 4. Cloning repository into ${APP_DIR} ==="
mkdir -p /var/www
if [ ! -d "${APP_DIR}/.git" ]; then
  git clone "${REPO_URL}" "${APP_DIR}"
else
  cd "${APP_DIR}" && git pull origin main
fi
mkdir -p "${APP_DIR}/uploads"

echo "=== 5. Configuring Nginx & Firewall ==="
cp "${APP_DIR}/deploy/nginx-mythoslane.conf" /etc/nginx/sites-available/mythoslane
ln -sf /etc/nginx/sites-available/mythoslane /etc/nginx/sites-enabled/mythoslane
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

SSH_PORT=$(sshd -T 2>/dev/null | awk '/^port / {print $2; exit}')
SSH_PORT=${SSH_PORT:-22}
ufw allow "${SSH_PORT}/tcp"
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo ""
echo "============================================================"
echo "Base VPS setup complete! Next steps:"
echo "1. Create ${APP_DIR}/.env with DATABASE_URL, DIRECT_URL, NEXT_PUBLIC_SITE_URL"
echo "2. cd ${APP_DIR} && npm ci && npx prisma generate"
echo "3. Extract Base64 images to disk: npx tsx scripts/migrate-base64-images.ts"
echo "4. npm run build && pm2 start ecosystem.config.cjs && pm2 save && pm2 startup"
echo "5. Point DNS on PA Viet Nam (A record @ and www -> VPS IP)"
echo "6. Issue free SSL HTTPS: certbot --nginx -d mythoslane.com -d www.mythoslane.com"
echo "============================================================"
