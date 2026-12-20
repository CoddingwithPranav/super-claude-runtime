---
name: gateway-dev
description: Change the gateway's own code — it is super-claude's (gateway/, Python/FastAPI, runs natively with uv, no Docker). Fix a broken page-driving flow, add a field or a route, add a provider. Use when a gateway call fails because of the gateway (a selector moved, a site changed, a feature is missing), not because of the input.
origin: made
---

# Working on the gateway

- Code: `gateway/src/wrappers/<provider>/main.py` (routes), `…/client.py`, `studio.py` and `direct.py` (page driving).
  `gateway/src/core/` is shared: nova_browser (the Firefox BiDi driver), media, upload_jobs, errors.
  `gateway/README.md` and `gateway/docs/` explain the conventions. Read them before a non-trivial change.
- Run: `sc gw restart` (after any code change; it reloads and refreshes `openapi.json`). Log: `.sc/gateway.log`.
- Tests: `cd gateway && uv run pytest -q tests/<area>` (the suite never launches a real browser unless marked).
- Look at the live page before you guess a selector:
  - `GET /admin/pages/<page>/snapshot`: the page as text with `[ref=eN]` refs;
  - `GET /admin/pages/<page>/screenshot`;
  - `POST /admin/pages/<page>/act`: act on a ref. `sc gw routes admin` lists them.
- Rules that hold here:
  - Act through the UI, and read results through the site's own JSON.
  - Read every write back.
  - A response body is collected only while a listener is attached (memory).
  - Never renew a Google session in a status read.
  - Every outward write is paced and deduped.
- After a fix:
  1. reproduce the original failing call with `sc gw …`;
  2. add a test from the **captured** response;
  3. append to this skill's LEARNINGS.md;
  4. commit `gateway: <what>`.
- This copy is independent of the home lab's gateway (home-lab-agents/gateway). Port a fix across only if asked.
