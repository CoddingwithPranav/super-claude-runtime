# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
One operator, on their own laptop. They give Claude goals and otherwise leave it alone; they open the dashboard
to glance at what Claude is doing, what is waiting on them, and what got made. They do not operate the system
from it — they talk to Claude for that.

## Product Purpose
super-claude is a local, goal-driven Claude CLI workspace: skills and tools in a store, a scheduler that wakes a
fresh Claude session per task, channel folders that learn from analytics, and a gateway that drives the operator's
signed-in YouTube Studio, Meta Business Suite, Flow, Gemini, ChatGPT and TikTok Ads accounts. The dashboard is its
window: success is the operator understanding the state of everything in a few seconds without reading logs.

## Positioning
Claude is the operator, not the user. The page is a read-only view of a system that runs itself; the only action
a person takes here is signing an account in.

## Operating Context
- Opened at http://127.0.0.1:7777 on the laptop (desktop browser only; no phone layout needed — operator, 2026-11-08).
- First question it must answer: **what is Claude doing right now** — live runs, what is queued or next, anything
  waiting for the operator — then goals, results and analytics (operator, 2026-11-08).
- Data: `GET /api/state` (tasks, runs, goals, inbox, skills, channels, gateway up), `GET /api/gateway` (providers and
  accounts), SSE `/api/runs/{id}/stream` (a run's transcript), `/files/...` (skill examples, channel media).

## Capabilities and Constraints
- View-only by the operator's instruction; the one action is account sign-in (`POST /api/gateway/signin`).
- Single embedded HTML file served by the Go daemon; no frameworks, no build step, no external requests beyond fonts if any.
- Light and dark themes.

## Evidence on Hand
- 57 skills; 29 with a real example (contact sheet + result video) under `.claude/skills/*/examples/`.
- Gateway rosters with real account emails (sensitive: shown locally only).
- No goals, channels or analytics yet — empty states must read as "not started", not broken.

## Product Principles
1. State before history: now, then next, then what happened.
2. Evidence over claims: results are shown as pictures and files, not words.
3. Nothing to operate: no buttons that imply the page controls Claude.
4. Quiet when idle, clear when something needs the operator.
