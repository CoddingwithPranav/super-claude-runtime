---
description: Compact and re-rank memory files
cron: "0 3 * * *"
lane: light
timeout: 45m
---
Rewrite memory files so they stay short: merge duplicates, drop what is no longer true.
