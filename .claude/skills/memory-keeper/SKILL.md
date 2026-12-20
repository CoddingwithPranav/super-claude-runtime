---
name: memory-keeper
description: Keep super-claude's memory true and small — save what a session learned, update outdated entries, merge duplicates, delete what is wrong. Use at the end of runs that learned something, and in the weekly memory-garden task.
origin: made
---

# Memory

| Where | Holds |
|---|---|
| `memory/MEMORY.md` | index, one line per file, ≤ 60 lines |
| `memory/operator.md` | the operator's standing preferences and rules (their words, dated) |
| `memory/<topic>.md` | cross-goal knowledge: accounts, platform behaviour, tool traps |
| `goals/<slug>/progress.md` | dated log for that goal |
| `channels/<slug>/memory.md` | ranked what works / what does not for that channel |
| `.claude/skills/<n>/LEARNINGS.md` | method lessons for that skill |

## Saving (end of a session)
Save only what a future fresh session needs and could not rediscover cheaply: a decision and its reason, a measured
number, an operator preference, a trap with its fix. Do not save what the files or git already say, and do not keep
a diary.
- Write each entry dated, with its **why**, and add it to the right file above (not always memory/).
- Before adding, search for an existing entry on the same thing and **update it** instead of adding a second one.

## Gardening (weekly, or when a file passes 2 pages)
- Check each entry still holds: the file or command it names still exists, and the number is still current.
  When newer evidence disagrees, rewrite the entry and keep the date of the change.
- Merge duplicates. Move skill-specific lessons into that skill. Delete what is wrong.
- Keep `channels/*/memory.md` **ranked**, strongest evidence first, each line with its evidence (video ids, numbers).
- Commit: `memory: <what changed>`.
