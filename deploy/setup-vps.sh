#!/usr/bin/env bash
# One-time VPS setup. Run as kali-user with sudo: bash setup-vps.sh <git-clone-url>
set -euo pipefail
REPO="$1"
USER_NAME=$(whoami)

# Node.js 22 (needs >= 22.13 for built-in node:sqlite)
if ! node -e 'process.exit(+process.versions.node.split(".")[0] >= 22 ? 0 : 1)' 2>/dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
sudo apt-get install -y nginx certbot python3-certbot-nginx git

# App + database directories (database lives only on the VPS)
sudo mkdir -p /opt/lifeline /var/lib/lifeline
sudo chown "$USER_NAME":"$USER_NAME" /opt/lifeline /var/lib/lifeline
[ -d /opt/lifeline/.git ] || git clone "$REPO" /opt/lifeline
cd /opt/lifeline && npm ci && npm run build

# Service
sed "s/User=kali-user/User=$USER_NAME/" deploy/lifeline.service | sudo tee /etc/systemd/system/lifeline.service >/dev/null
sudo systemctl daemon-reload && sudo systemctl enable --now lifeline
echo "$USER_NAME ALL=(root) NOPASSWD: /usr/bin/systemctl restart lifeline" | sudo tee /etc/sudoers.d/lifeline >/dev/null
sudo chmod 440 /etc/sudoers.d/lifeline

# Nginx + HTTPS
sudo cp deploy/nginx-lifeline.conf /etc/nginx/sites-available/lifeline
sudo ln -sf /etc/nginx/sites-available/lifeline /etc/nginx/sites-enabled/lifeline
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d lifeline.koro.club --non-interactive --agree-tos --register-unsafely-without-email --redirect || echo "certbot failed: check DNS"
curl -fsS http://127.0.0.1:3000/api/health && echo " Lifeline is up"
