#!/usr/bin/env bash
# One-time VPS setup (idempotent). Run as the deploy user, who has sudo:
#   bash setup-vps.sh "<github-actions-public-key>"
# Installs Node 22, Nginx site for lifeline.koro.club, systemd service, HTTPS.
# Code arrives later through the GitHub Actions pipeline (rsync), so the VPS needs no GitHub access.
set -euo pipefail
PUBKEY="${1:-}"
U=$(whoami)
HERE=$(cd "$(dirname "$0")" && pwd)

if ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=13)?0:1)' 2>/dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
command -v nginx >/dev/null || sudo apt-get install -y nginx
command -v certbot >/dev/null || sudo apt-get install -y certbot python3-certbot-nginx
command -v rsync >/dev/null || sudo apt-get install -y rsync

sudo mkdir -p /opt/lifeline/releases /var/lib/lifeline
sudo chown -R "$U":"$U" /opt/lifeline /var/lib/lifeline

if [ -n "$PUBKEY" ]; then
  mkdir -p ~/.ssh && chmod 700 ~/.ssh && touch ~/.ssh/authorized_keys
  grep -qF "$PUBKEY" ~/.ssh/authorized_keys || echo "$PUBKEY" >> ~/.ssh/authorized_keys
  chmod 600 ~/.ssh/authorized_keys
fi

sed "s/User=kali-user/User=$U/" "$HERE/lifeline.service" | sudo tee /etc/systemd/system/lifeline.service >/dev/null
sudo systemctl daemon-reload && sudo systemctl enable lifeline
echo "$U ALL=(root) NOPASSWD: /usr/bin/systemctl restart lifeline, /bin/systemctl restart lifeline" | sudo tee /etc/sudoers.d/lifeline >/dev/null
sudo chmod 440 /etc/sudoers.d/lifeline

sudo cp "$HERE/nginx-lifeline.conf" /etc/nginx/sites-available/lifeline
sudo ln -sf /etc/nginx/sites-available/lifeline /etc/nginx/sites-enabled/lifeline
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d lifeline.koro.club --non-interactive --agree-tos --register-unsafely-without-email --redirect || echo "certbot failed: check that lifeline.koro.club points to this server"
echo "Setup done. The first GitHub Actions deploy will start the app."
