#!/usr/bin/env bash
# Called by GitHub Actions over SSH: deploy.sh <commit-sha>
set -euo pipefail
APP=/opt/lifeline
SHA="${1:-origin/main}"
cd "$APP"
git fetch --quiet origin main
PREV=$(git rev-parse HEAD)
git reset --hard "$SHA"
npm ci --no-audit --no-fund
if ! npm test; then
  echo "Tests failed on the server, rolling back to $PREV"
  git reset --hard "$PREV"; npm ci --no-audit --no-fund; exit 1
fi
npm run build
sudo systemctl restart lifeline
sleep 2
curl -fsS http://127.0.0.1:3000/api/health && echo " deployed $(git rev-parse --short HEAD)"
