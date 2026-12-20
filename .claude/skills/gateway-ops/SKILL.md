---
name: gateway-ops
description: Run and fix the local gateway (gateway/, http://127.0.0.1:8010) that drives signed-in YouTube Studio, Meta Business Suite, Google Flow, Gemini and ChatGPT in Firefox. Start/stop, health, sign-in, discovering routes, and diagnosing failures. Use before any sc gw call fails twice, or when a goal needs a new account or channel.
origin: made
---

# The gateway

The gateway is a copy of the home lab's gateway (Python/FastAPI), run locally. It has no API keys: every platform is
reached through a **signed-in Firefox profile**, driven like a person.

- `sc gw up` / `sc gw down` / `sc gw status` (health of youtube, facebook, flow, gemini, chatgpt). Log: `.sc/gateway.log`.
- `sc gw routes [word]` lists every route. `sc gw schema POST /youtube/v1/uploads` shows the exact body. **Read the
  schema before calling a route you have not used**: the gateway drops unknown fields silently.
- Config is in `gateway/.env` (WRAPPER_API_KEY, OUTPUT_DIR=./var/output). Sessions are in `gateway/var/`. Never read them
  or print them.

## Accounts and signing in (the operator does it once per account)
- `sc gw signin <name>` (or the UI → Gateway → *Open sign-in*) opens the desktop Firefox on a profile the gateway owns,
  `gateway/var/accounts/<name>` (FIREFOX_PROFILE_ROOTS). The operator signs in to Google (this covers Flow, Gemini and YouTube
  Studio at once), Facebook and ChatGPT, then closes the window. The gateway restarts and serves that account.
  The session is saved in the gateway, and each account is its own profile.
- The gateway uses **only** its own accounts (`FIREFOX_DESKTOP_PROFILES=false`): the operator's everyday Firefox is never read.
- `sc gw remove <name>` deletes one account. `sc gw reset` is a clean start: stop the gateway and delete all of `gateway/var`.
- Never open a sign-in window yourself, and `FIREFOX_AUTO_OPEN=false` stays off. Only the operator opens one, from the Accounts tab.
- Tuned for this laptop: browsers stay warm for an hour, Gemini runs 4 at a time, and `LAUNCH_HEADROOM_MB` is 1000.
  `sc gw down` also closes the gateway's headless browsers.
- `sc gw accounts` shows each provider's roster: signed in, ready, signed out, detail.
- When a run finds an account signed out, write an inbox item ("please run `sc gw signin <name>`, or use Gateway → Open
  sign-in") and move on. Never loop on it.
- Sign-in through a virtual display (Xvfb + noVNC, `/admin/sessions/*`) also exists, for a headless machine.

## Reading failures
- The `code` is the contract, not the HTTP status:
  - `signed_out` (401) needs a person;
  - `busy` / `provider_unavailable` / `no_account` / `browser` (503) mean wait and retry later;
  - `rate_limited` / `blocked` (429) mean back off for at least 60 s;
  - `timeout` on media may have spent quota, so check before you resubmit.
- A 404 on a job id means the gateway restarted and lost the job (jobs live in memory). Submit once more.
- For a UI-driving failure, look at what the page showed (`/admin/pages/{page}/screenshot`, `…/snapshot`) and fix the
  cause. Never assume the account is bad without that evidence.
- Two gateways (this one and the home lab's on nova) must not drive the **same** profile at the same time.
