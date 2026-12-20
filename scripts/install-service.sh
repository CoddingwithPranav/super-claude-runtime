#!/usr/bin/env bash
# Installs super-claude as a systemd user service: starts at boot (with linger), restarts on failure,
# recovers interrupted runs and fires missed schedules once. Run it yourself: it lets Claude run unattended.
# SC_PERMISSION_MODE: acceptEdits (default; Bash etc. allowed by .claude/settings.json) or bypassPermissions.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MODE="${SC_PERMISSION_MODE:-acceptEdits}"
mkdir -p ~/.local/bin ~/.config/systemd/user
ln -sf "$ROOT/bin/sc" ~/.local/bin/sc
cat > ~/.config/systemd/user/super-claude.service <<UNIT
[Unit]
Description=super-claude — scheduler, runner, UI (127.0.0.1:7777) and gateway
After=network-online.target

[Service]
WorkingDirectory=$ROOT
Environment=SC_ROOT=$ROOT
Environment=SC_PERMISSION_MODE=$MODE
Environment=PATH=$PATH
ExecStart=$ROOT/bin/sc daemon
Restart=always
RestartSec=10
KillMode=control-group
TimeoutStopSec=30

[Install]
WantedBy=default.target
UNIT
# stop a hand-started daemon first so the service owns the pid file
[ -f "$ROOT/.sc/daemon.pid" ] && kill "$(cat "$ROOT/.sc/daemon.pid")" 2>/dev/null && sleep 2 || true
systemctl --user daemon-reload
systemctl --user enable --now super-claude.service
loginctl enable-linger "$USER" || echo "linger not enabled: the service starts at login instead of at boot"
systemctl --user --no-pager status super-claude.service | head -5
echo "UI: http://127.0.0.1:7777"
