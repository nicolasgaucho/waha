#!/usr/bin/env bash
set -euo pipefail

cd /opt/waha
MSG="${1:-chore: deploy connectapi-waha}"

echo "[deploy] Verificando alterações para commit no GitHub..."
if [ -n "$(git status --porcelain)" ]; then
  git add -A
  git commit -m "$MSG"
fi

CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)
git push -u origin "$CURRENT_BRANCH" 2>&1 || true

echo "[deploy] Reconstruindo e iniciando connectapi-waha..."
docker compose -f docker-compose.vps.yaml up -d --build

echo "[deploy] Aguardando /ping em http://127.0.0.1:3000/ping..."
for i in $(seq 1 45); do
  if curl -fsS http://127.0.0.1:3000/ping >/dev/null 2>&1; then
    echo ""
    curl -fsS http://127.0.0.1:3000/ping
    echo ""
    echo "[deploy] WAHA saudável e no ar!"
    exit 0
  fi
  sleep 2
done

echo "[deploy] Erro: WAHA não respondeu em /ping dentro do tempo limite." >&2
docker compose -f docker-compose.vps.yaml logs --tail 60 >&2 || true
exit 1
