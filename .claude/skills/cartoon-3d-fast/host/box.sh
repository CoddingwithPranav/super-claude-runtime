#!/usr/bin/env bash
# Native stand-in for the old Docker box (restored 2026-12-16 after the machine reset): runs the command in
# skill-reels/<project>/ on the host, mapping the container's /sr/bin/chrome-gpu to skill-reels/chrome-gpu.
set -euo pipefail
SR=$(cd "$(dirname "$0")" && pwd); P=$1; shift
cd "$SR/$P"
if [ "${1:-}" = sh ] && [ "${2:-}" = -c ]; then exec sh -c "${3//\/sr\/bin\/chrome-gpu/$SR/chrome-gpu}"; fi
exec "$@"
