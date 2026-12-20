---
name: skill-improve
description: Improve a skill when its result was not good — a low review score, weak analytics, a failure, or the operator's criticism. Diagnoses whether the skill or the input was at fault, edits SKILL.md/scripts, records why in LEARNINGS.md, and proves the change. Use after any disappointing result.
origin: made
---

# Improving a skill from a bad result

1. **Evidence:** gather the output, the run log (`sc log <id>`), the review notes, the analytics against the channel
   median, and the operator's words. Quote them. Never improve from a vague feeling.
2. **Blame correctly.** Was it the **skill** (method, defaults, missing step), the **input** (a weak topic or idea), or the
   **environment** (account, quota, crash)? Only the first needs a skill change. Put input lessons into channel/goal
   memory instead.
3. **Change the smallest thing that explains the failure.** That can be a default, a rule with the number that matters
   ("hook ≤ 1.5 s"), a new check, or a removed step. Put rules where they are read (SKILL.md). Never bury them in
   LEARNINGS only.
4. **LEARNINGS.md:** append a dated entry:
   ```
   ## 2026-11-09 — retention fell at 0:04 on 3 of 4 episodes
   Evidence: … Change: … Expect: avg view % above 45 next episode. Revert if not.
   ```
5. **Prune.** If an older entry or rule is contradicted by the new evidence, delete it or mark it superseded. A skill
   that only grows becomes noise.
6. **Prove it.** The next real use is the test. Record its result next to the claim ("Expect: …" → "Result: …").
7. Commit: `skill-improve: <skill> — <one line>`. A bad change is reverted with git, not argued over.
