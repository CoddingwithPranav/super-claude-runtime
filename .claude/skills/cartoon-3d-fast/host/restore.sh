#!/usr/bin/env bash
# Rebuild the cartoon-3d-fast working copy on a fresh/reset machine (proven 2026-12-16, ~6 min, mostly the Kokoro pull).
set -euo pipefail
SK=$(cd "$(dirname "$0")/.." && pwd); SR=${SR:-$HOME/Documents/Learning/skill-reels}
mkdir -p "$SR"; [ -d "$SR/loo-fast" ] || cp -r "$SK/engine" "$SR/loo-fast"
cp "$SK/host/box.sh" "$SK/host/chrome-gpu" "$SR/"; chmod +x "$SR/box.sh" "$SR/chrome-gpu"
(cd "$SR/loo-fast" && npm install --no-audit --no-fund)
[ -x "$SR/.venv/bin/python" ] || { uv venv -q "$SR/.venv" && uv pip install -q -p "$SR/.venv/bin/python" numpy Pillow scipy; }
docker inspect homelab-dev-kokoro-1 >/dev/null 2>&1 || docker run -d --name homelab-dev-kokoro-1 -p 8880:8880 ghcr.io/remsky/kokoro-fastapi-cpu:latest
echo "ok: $SR (Kokoro first start: wait for 'Uvicorn running' in docker logs)"
