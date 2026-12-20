---
name: gemini-subagent
description: RETIRED (operator 2026-11-11) — do not use. Gemini 4 Carbon as a sub-agent / `sc gemini-loop` made videos below the quality bar; Claude does the work itself. Kept only as a record of how the gateway route works and what was learned.
origin: made
---

# Gemini (web, Carbon + Extended) as a sub-agent — RETIRED

> Operator 2026-11-11: do not use. Do the work yourself (see each style skill). The gateway routes stay but no skill calls them.

`POST /gemini/v1/agent` on the gateway. Free on the operator's Pro accounts (Advanced quota, refreshes every ~5 h).
Default model `gemini-carbon` (Gemini 4 Carbon, the top of the web picker since late Oct 2026; it replaced Argon,
scores higher) and `effort: extended`. A standing `video-director` brief makes it answer with the deliverable only.

## Steps
1. First turn — write the brief tight: what to make, length, format of each line, constraints.
   ```bash
   cat > /tmp/ask.json <<J
   {"prompt":"15 s vertical short, paper boat survives a storm drain. 4 shots, one line each: seconds | camera | action | sound."}
   J
   sc gw POST /gemini/v1/agent @/tmp/ask.json     # ~30 s
   ```
   Reply: `{text, model, effort, account, conversation:[cid,rid,rcid], thoughts:null}`.
2. Follow-ups — send only the change, with the returned `account` **and** `conversation` (history lives on that
   account; without `account` it is a 400):
   `{"prompt":"Rewrite only shot 3 …","account":"<acc>","conversation":["c_…","r_…","rc_…"]}`
3. Claude reviews, fixes and builds. Gemini drafts; Claude owns the final quality and the facts (rule: results are evidence).

## Agent mode — `sc gemini-loop` (code projects, least Claude tokens)
Carbon writes and fixes the code itself; Claude reads one summary line per round and checks stills.
1. First `/v1/agent` turn = the design (bible, layout, cast, shots). Save `{account, conversation}` as `<proj>.state.json`.
2. `sc gemini-loop ask --state S --dir <proj> --files <refs> --apply --prompt "write the code …"` — Python attaches the
   reference files, Carbon returns `=== FILE: … ===` blocks that are written. Files never enter Claude's context.
3. `sc gemini-loop fix --state S --dir D --cwd D --check "npx tsc --noEmit -p ." --match "<folder>"` until clean
   (any command works as the check: a script run, a test, a render).
4. Render stills, LOOK at a small sheet yourself first (rule: Claude oversees quality), then
   `sc gemini-loop review --state S --dir D --images sheet.jpg s_N.jpg --apply --brief "<your must-fix list>"`.
   Repeat until your own score is >= 6, then render, QA, deliver.
`/v1/agent` takes `images` (up to 6) for this. Replies are kept as `S.<n>.txt` if you need to look.

## Options
| field | default | use |
|---|---|---|
| `model` | `gemini-carbon` | always Carbon (operator 2026-11-11); for cheap turns lower `effort`, not the model |
| `effort` | `extended` | `standard` for quick edits — saves Advanced quota |
| `role` | `video-director` | `none` sends the prompt bare (non-video work) |
| `include_thoughts` | `false` | only to debug a bad answer; thoughts are long |
| `account` | primary | pin it on follow-ups |

`/gemini/v1/generate` also defaults to `gemini-carbon` and takes `effort` for single shots.

## Rules
1. Never paste whole files into the prompt to "give context" — that spends the tokens this skill saves. Give the facts it needs.
2. Mark facts Gemini wrote that matter (dates, numbers, names) and check them before they go on screen; the brief asks it to tag `[CHECK]`.
3. A 429 is the account's Advanced quota: try a different `account` for a **new** conversation, or wait. The route never
   silently downgrades the model.
4. Name `gemini-subagent` in the run report when a step used it.

## Traps
- Never Antigravity (`agy`, gemini-helper / `gemini_ask`) — operator 2026-11-11; it is unregistered. It only offered 3.8 Flash on Pro anyway.
- A conversation cannot move accounts. A new `account` means a new conversation (send the brief again).
