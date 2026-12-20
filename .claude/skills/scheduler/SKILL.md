---
name: scheduler
description: Schedule Claude itself — "post at 1 am", "every day at 6", "after the render finishes", "check again in 2 hours". Writes task files the super-claude daemon fires as fresh Claude sessions. Use whenever work must happen later, repeatedly, or after other work; never keep a session open to wait.
origin: made
---

# Scheduling yourself

A **task** is `tasks/<name>.md` (or `tasks/<goal-slug>/<name>.md`). The daemon reads the folder every 20 s.
No restart or registration is needed. Each firing is a **fresh** `claude -p` session in `cwd`. The task body is
its whole prompt, plus a short preamble (run id, time, rules). When the work is done the session ends.

```markdown
---
description: Render and schedule tonight's episode for history-toons
goal: grow-history-toons            # optional: the run reads goals/<goal>/ and logs progress
cron: "0 1 * * *"                   # 5-field cron, local time; or "@every 2h", "@daily"
after: [history-toons/plan-episode] # optional: also run when these tasks succeed
lane: render                        # render = one at a time (CPU heavy); light (default) = up to 3
timeout: 5h                         # default 2h; the whole process group is killed after
cwd: channels/history-toons         # relative to the root; default the root
retries: 1                          # extra attempts after failure (10 min apart); default 1
enabled: true
---
Read CHANNEL.md, memory.md and next.md here. Make the episode with the cartoon-3d-long skill, …
End by updating memory.md and performance.jsonl, then write the summary.
```

## Rules
- **Write the prompt for a stranger.** The next session knows nothing. Name the files it should read. Do not re-explain
  what a skill already says ("use the X skill").
- **One-off later:** a task with a specific cron (`"30 14 9 11 *"`) whose body ends with "then set `enabled: false` in this
  file". Or use `after:` to chain onto something already scheduled.
- **Chains, not marathons.** Split long work into tasks linked with `after:` (plan → render → publish). Each one gets a fresh
  context and its own retry.
- Timezone is the laptop's local time (IST). Note it in the description when it matters.
- **Pause** a task with `enabled: false`; never delete history. The UI's Pause button does the same.
- After writing or changing a task, run `sc tasks` to confirm it parsed (an ERR column means bad frontmatter or cron).
- **Run it now** to test: `sc run <name> --wait` (or the UI's Run now).
- Missed slots (laptop asleep) fire **once** on wake. A slot is skipped while the previous run of the same task is still going.
- Do not schedule anything that publishes more often than the goal or channel allows.
