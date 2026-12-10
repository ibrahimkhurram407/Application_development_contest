#!/usr/bin/env bash
# One-time VPS setup (idempotent). Run as the deploy user, who has sudo:
#   bash setup-vps.sh "<github-actions-public-key>"
# - Private Node 22 in /opt/lifeline/node (other apps keep the system Node)
# - systemd service 'lifeline' on 127.0.0.1:3100
# - Apache site lifeline.koro.club -> 3100, HTTPS via certbot --apache
# Code arrives through the GitHub Actions pipeline (rsync), so the VPS needs no GitHub access.
set -euo pipefail
PUBKEY="${1:-}"
U=$(whoami)
HERE=$(cd "$(dirname "$0")" && pwd)

sudo mkdir -p /opt/lifeline/releases /var/lib/lifeline
sudo chown -R "$U":"$U" /opt/lifeline /var/lib/lifeline

if [ ! -x /opt/lifeline/node/bin/node ]; then
  TAR=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/ | grep -o 'node-v22[0-9.]*-linux-x64.tar.xz' | head -1)
  curl -fsSL "https://nodejs.org/dist/latest-v22.x/$TAR" -o /tmp/node22.tar.xz
  mkdir -p /opt/lifeline/node && tar -xJf /tmp/node22.tar.xz -C /opt/lifeline/node --strip-components=1 && rm /tmp/node22.tar.xz
fi
/opt/lifeline/node/bin/node -v
command -v rsync >/dev/null || sudo apt-get install -y rsync

if [ -n "$PUBKEY" ]; then
  mkdir -p ~/.ssh && chmod 700 ~/.ssh && touch ~/.ssh/authorized_keys
  grep -qF "$PUBKEY" ~/.ssh/authorized_keys || echo "$PUBKEY" >> ~/.ssh/authorized_keys
  chmod 600 ~/.ssh/authorized_keys
fi

sed "s/User=kali-user/User=$U/" "$HERE/lifeline.service" | sudo tee /etc/systemd/system/lifeline.service >/dev/null
sudo systemctl daemon-reload && sudo systemctl enable lifeline
echo "$U ALL=(root) NOPASSWD: /usr/bin/systemctl restart lifeline, /bin/systemctl restart lifeline" | sudo tee /etc/sudoers.d/lifeline >/dev/null
sudo chmod 440 /etc/sudoers.d/lifeline

sudo a2enmod -q proxy proxy_http headers
sudo cp "$HERE/apache-lifeline.conf" /etc/apache2/sites-available/lifeline.conf
sudo a2ensite -q lifeline
sudo apache2ctl configtest && sudo systemctl reload apache2
command -v certbot >/dev/null || sudo apt-get install -y certbot python3-certbot-apache
dpkg -s python3-certbot-apache >/dev/null 2>&1 || sudo apt-get install -y python3-certbot-apache
sudo certbot --apache -d lifeline.koro.club --non-interactive --agree-tos --register-unsafely-without-email --redirect || echo "certbot failed: check DNS for lifeline.koro.club"
echo "Setup done. The first GitHub Actions deploy will start the app."
