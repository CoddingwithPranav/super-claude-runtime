# super-claude: a goal-driven agent runtime on Claude Code

**Give it a goal and go to sleep.** super-claude turns a goal into a plan and scheduled tasks. Each task wakes a fresh, headless Claude Code session with the skills it needs. The session does the work, writes down what it learned, and exits. When it needs a person it asks through an inbox instead of stalling, and the goal's own rules decide what it may publish.

[![super-claude's dashboard: what is running now, what is waiting for you, goals and recent runs](docs/media/screens/now.jpg)](https://coddingwithpranav.github.io/cv/deep-dive/#walkthrough)

▶ **[Watch it running](https://coddingwithpranav.github.io/cv/deep-dive/#walkthrough)**: a screen recording with chapter timestamps (super-claude starts at 1:39). There's also a 24-second [before-and-after film](https://coddingwithpranav.github.io/cv/media/clip-01-super-claude.mp4).

Built by **[Pranav Mishra](https://coddingwithpranav.github.io/cv/)** in November and December 2026. It ran unattended on my laptop, running content channels end to end: research, scripts, films made in code, publishing, analytics, and notes to itself on how to do better next time.

---

## The idea

Long-running agents tend to fail in the same ways: one session that never ends, context that fills with stale detail, and an agent that blocks waiting for a person who is asleep. super-claude avoids all three with a few rules:

1. **Sessions are short.** A task wakes a fresh Claude Code session, which ends when the work is done. Nothing stays alive to wait: "do it at 1 am" becomes a task file the daemon fires.
2. **Memory is files, and it's rewritten.** Goals, channel memory and skill notes are markdown the next session reads. Outdated notes are corrected or deleted, not piled up.
3. **Skills are proven, not claimed.** A skill counts as proven only with an example on disk: the output, a contact sheet and a score. Something done twice by hand becomes a new skill.
4. **Ask by inbox.** Unattended runs never block on a question. They write it to the inbox and carry on with the work that doesn't depend on the answer.
5. **Goals gate public actions.** Upload, publish and delete happen only as the goal allows (for example, `approve: true` means upload privately and ask first).

The full rules the agent follows are in [CLAUDE.md](CLAUDE.md).

## How it works

```mermaid
flowchart LR
  op([Operator]) -- "sc goal" --> goals[goals/&lt;slug&gt;/<br/>GOAL.md · plan · progress]
  goals --> tasks[tasks/*.md<br/>cron · after · lane]
  daemon[sc daemon<br/>Go · SQLite] -- fires --> tasks
  daemon -- spawns --> cc[Fresh Claude Code session<br/>headless]
  cc -- uses --> skills[.claude/skills/<br/>SKILL.md + engine/]
  cc -- calls --> gw[Gateway<br/>Python · FastAPI]
  cc -- writes --> mem[memory · channels · inbox]
  cc -- ends; transcript + cost --> runs[(runs)]
  ui[UI :7777<br/>view-only] --> daemon
  op -. reads .-> ui
```

| Part | What it does |
|---|---|
| `sc` (Go, `core/`) | The daemon and CLI. It turns goals into plans and scheduled tasks, handling cron, dependencies (`after:`), concurrency lanes, timeouts, retries and catch-up. It records a transcript and a cost for every run in SQLite and serves the UI. |
| `tasks/*.md` | One markdown file per job: frontmatter (`cron`, `after`, `lane`, `timeout`, `goal`) plus the prompt. The agent writes these itself to schedule its own work. |
| `.claude/skills/` | The skill store. Each skill is a `SKILL.md`, and video-style skills carry their own rendering `engine/` (three.js, Motion Canvas, ffmpeg). |
| `gateway/` (Python, FastAPI, Playwright) | Drives signed-in web accounts (Gemini, ChatGPT, Flow, YouTube Studio, Meta Business Suite) through one local API, with OpenAI-compatible endpoints included. |
| `inbox/` | Questions and reports for the operator. |
| UI (`sc daemon`, port 7777) | View-only: what is running now, what is next, what is waiting for you, goals, runs with transcripts, skills with examples, channel analytics. |

A task file looks like this:

```markdown
---
description: Research, script, render and schedule today's papercut Short
cron: "0 18 * * *"
lane: render
timeout: 45m
goal: paper-planet
---
Pick today's topic from channels/paper-planet/ideas.md, write a 30-second script,
render it with the papercut-stopmotion skill, check it against the channel rules
and schedule it.
```

<p>
<img src="docs/media/screens/goals.jpg" width="49%" alt="Goals with measured progress">
<img src="docs/media/screens/inbox.jpg" width="49%" alt="The inbox: an approval waiting for the operator">
</p>

## Try it with sample data

`sc demo` serves the dashboard over a sample workspace ([`demo/`](demo)), with a fictional channel, two goals, tasks, runs and skills. It's read-only, so it never starts a Claude session.

```bash
cd core && go build -o ../bin/sc .   # Go 1.27
cd ../demo && SC_ROOT=$PWD ../bin/sc demo
# open http://127.0.0.1:7777
```

A container version is in [`deploy/demo`](deploy/demo): a distroless image running as non-root, with a read-only filesystem and all capabilities dropped.

## Run it for real

You need Claude Code installed and signed in, Go 1.27, and Python 3.14 with `uv` for the gateway.

```bash
cd core && go build -o ../bin/sc . && cd ..
export PATH="$PWD/bin:$PATH"
sc goal "Publish one 30-second explainer a day about space, and learn what gets watched"
sc daemon            # scheduler + UI on :7777; scripts/install-service.sh makes it a user service
sc tasks             # what it planned
sc runs              # what ran, with cost
sc inbox             # what it needs from you
```

The gateway (`sc gw up`) is optional: skills that don't need a web account work without it.

## The skill store

This repository includes 35 skills I wrote, including:

- **Operations:** `goal-intake`, `scheduler`, `memory-keeper`, `skill-new`, `skill-improve`, `channel-ops`, `analytics-review`, `video-seo`.
- **Gateway:** `gateway-image`, `gateway-video`, `gateway-music`, `gateway-research`, `gateway-youtube`, `gateway-facebook`, `gemini-subagent`.
- **Films made in code:** each one ships its own engine, for example `papercut-motion-canvas`, `voxel-diorama-video`, `cel-anime-80s`, `shadow-puppet-story`, `city-3d-story` and `screenlife-phone-story`.

Example outputs and per-run learning notes stay in my private workspace, along with skills other people wrote and two that draw a character I don't own.

## Stack

Go (daemon, CLI, UI server, SQLite state) · Claude Code (headless sessions, Agent Skills, subagents) · Python 3.14 + FastAPI + Playwright (gateway) · three.js, Motion Canvas and ffmpeg (video engines).

About 3,300 lines of Go and 47,000 lines of Python, with Go tests and 713 gateway tests.

## Notes

- This repository is a fresh public copy of a private workspace: its history starts at publication. My channels, accounts and run logs are not included, and account names in code and tests are placeholders.
- The gateway works through accounts you sign in to yourself. Automating a web app can break its terms of service, so check them first.
- `TestGeminiRoutes` needs a local Gemini helper binary and fails without one.
- No license has been chosen yet, so all rights are reserved. If you'd like to use part of it, open an issue.
