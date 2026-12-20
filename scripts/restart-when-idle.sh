#!/bin/bash
# Restart the super-claude service (daemon + gateway) once nothing is running: no queued/running run and the
# gateway idle 3 checks in a row, 60 s apart. Gives up after 8 h. Run detached: systemd-run --user scripts/restart-when-idle.sh
cd "$(dirname "$0")/.."
ok=0
for i in $(seq 1 480); do
  r=$(./bin/sc runs 2>/dev/null | grep -cE " (running|queued) ")
  idle=$(./bin/sc gw GET /admin/idle 2>/dev/null | python3 -c "import json,sys;print(json.load(sys.stdin).get('idle'))" 2>/dev/null)
  if [ "$r" = 0 ] && [ "$idle" = True ]; then ok=$((ok+1)); else ok=0; fi
  if [ $ok -ge 3 ]; then echo "restart $(date)"; systemctl --user restart super-claude.service; exit 0; fi
  sleep 60
done
echo "gave up $(date)"
