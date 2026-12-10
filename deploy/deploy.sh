#!/usr/bin/env bash
# Runs on the VPS (called by GitHub Actions): activates an uploaded release with automatic rollback.
set -euo pipefail
export PATH=/opt/lifeline/node/bin:$PATH
SHA="$1"
BASE=/opt/lifeline
REL="$BASE/releases/$SHA"
PREV=$(readlink -f "$BASE/current" 2>/dev/null || true)

cd "$REL"
npm ci --omit=dev --no-audit --no-fund
ln -sfn "$REL" "$BASE/current"
sudo systemctl restart lifeline

for i in $(seq 1 10); do
  if curl -fsS http://127.0.0.1:3100/api/health >/dev/null; then
    echo "Deployed ${SHA:0:7}"
    # keep the 5 newest releases
    ls -1dt "$BASE"/releases/*/ | tail -n +6 | xargs -r rm -rf
    exit 0
  fi
  sleep 1
done

echo "Health check failed, rolling back to $PREV"
if [ -n "$PREV" ]; then ln -sfn "$PREV" "$BASE/current"; sudo systemctl restart lifeline; fi
exit 1
