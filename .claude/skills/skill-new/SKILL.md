---
name: skill-new
description: Make a new skill from anything the operator hands over — a doc or link, notes or info, a rough idea, code or a repo, a pasted prompt (e.g. a "master prompt" for a video style), or a finished job worth repeating — or find one online first. Builds the SKILL.md, scripts and references, runs it for real, and saves a proven example the dashboard shows. Use for "create a skill", "make this a skill", "turn this prompt/doc/code into a skill", "learn how to do X", or when a needed capability is missing from .claude/skills.
origin: made
---

# Making a skill from whatever you are given

A skill is a folder `.claude/skills/<name>/` holding:
- `SKILL.md`;
- `LEARNINGS.md`;
- `scripts/`, for anything that runs;
- `references/`, for detail that is read only when it is needed;
- `examples/<date>-<what>/`, the proof.

The dashboard shows each skill with its examples. **A skill without an example is unproven.**

## 0. Do we already have it?
- `sc skills`, then `grep -il "<keyword>" .claude/skills/*/SKILL.md`. Extending a close skill beats a near-duplicate.
- Online: use `find-skills` (`npx skills find <query>`), and a web search for "<task> claude skill SKILL.md".
  - Read a candidate's SKILL.md and scripts before installing it. Check for secret exfiltration and curl-pipe-sh, and
    check that the licence allows use.
  - Install it into `.claude/skills/<name>/`, set `origin: online <url>`, then continue at step 3.

## 1. Read the input for what it really is
| Given | What to take from it |
|---|---|
| **A doc, link or book notes** | The method: the steps, the rules with their numbers, the traps. Fetch links with WebFetch. Distil the doc rather than pasting it, and keep long source material in `references/source-<name>.md`. |
| **Info, notes or a conversation** | The decisions and their reasons. Ask only about what is truly ambiguous: AskUserQuestion when interactive, the inbox when unattended. |
| **An idea** | A pipeline: input → steps → output. Research how others do it (WebSearch), then choose the simplest route that runs **free and locally** where possible. |
| **Code or a repo** | What it does and how to run it. Vendor what is needed into `scripts/`, or record the exact clone and install, and pin versions. SKILL.md says how to call the code, not how it works inside. |
| **A pasted prompt** (master prompt, prompt pack) | Its stages and rules, kept verbatim in `references/prompt.md`. SKILL.md runs it: which input each stage needs and what it produces. If the prompt targets a paid tool (Flow, ElevenLabs, Higgsfield…), also add a code or gateway route (`gateway-video`, `gateway-image`, Kokoro…). |
| **A finished job or project folder** | The steps that worked, as exact commands, with the dead ends dropped. Its outputs become the first examples. |

## 2. Write it
- **Frontmatter:**
  - `name`;
  - `description`: what the skill makes **and when to use it**, with the phrases a person would actually say. This line
    is what makes Claude pick the skill;
  - `origin`: `made`, `online <url>`, `from-prompt`, `from-doc <src>` or `from-code <path>`.
- **Body**, at most 150 lines:
  - what it makes (format, length, look, cost);
  - numbered steps, each with its exact command;
  - rules with their numbers;
  - traps;
  - where the output goes.
  Detail lives in `references/`.
- **`LEARNINGS.md`:** its first dated line says where the skill came from and why it exists.
- **Operator rules:** respect `memory/operator.md`. A video style owns its fonts, furniture, hero look, transitions and
  sound. A palette swap of another skill is not a new skill.

## 3. Prove it (never skip this)
Run it for real on a small real input, and save the result as `examples/YYYY-MM-DD-<what>/`:
- `result.mp4|png|mp3|html|pdf`. A file over 20 MB stays where it is, with a `result.*` symlink pointing to it.
- `contact-sheet.jpg` for video (`sc media sheet result.mp4 contact-sheet.jpg`). This is the dashboard's thumbnail.
- `notes.md`: the input and the settings, in 2–5 lines.
- `score.json`: `{"score": 0-10, "by": "self|operator|analytics", "why": "…"}`. Judge the result honestly against the
  input's promise. A score under 6 means it gets fixed (`skill-improve`) before the skill counts as done.

If the skill cannot run yet (a missing sign-in, a missing tool), start the description with `UNPROVEN —` and say in the
inbox what is needed. Give it a cover meanwhile: add its pictogram and one-line tagline to `tools/cover/cover.py` (MAP, TAG),
then run `sc cover <name>`. The dashboard shows the cover until a real example exists.

## 4. Finish
Run `sc skills` to reindex (the dashboard then shows the skill with its example), then commit:
`git add -A && git commit -m "skill: <name> — from <input kind>"`. Reply with the skill's name, what it makes, and the
example's path.
