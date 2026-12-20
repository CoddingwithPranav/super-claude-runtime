---
name: "papercut-motion-canvas"
description: "Narrated vertical story as a papercut diorama in Motion Canvas (layered paper cut-outs with real drop shadows, crowds that flip round, a paper moon). Use for a story video in paper diorama style built on Motion Canvas (papercut-stopmotion is the other papercut skill: its own 12 fps engine and documentary rules)."
origin: "from-code ~/Documents/Learning/night-runner/zombie/mc"
---

# papercut-motion-canvas

**What it makes:** Papercut diorama: layered paper planes with true drop shadows, flip-round crowds, paper sky — Motion Canvas scenes.

**Engine (the proven code, copied into this skill as `engine/` — start from it, never rewrite it):** `.claude/skills/papercut-motion-canvas/engine`
Entry: `.claude/skills/papercut-motion-canvas/engine/render.mjs`. Open the examples in `examples/` first: they are what "good" means for this style.

Engine usage, from its own header:
```
// Headless Motion Canvas render (the e2e test's method): start Vite with the plugin, open the editor in Chromium,
// press Render, wait for the image sequence in output/, then encode it. usage: node render.mjs out.mp4
```

Shared pipeline (every Zero Night / night-runner style; skill `night-runner-pipeline`):
1. Script → `~/Documents/Learning/night-runner/zombie/SCRIPT.md` style table (voice-over | visual cues), every sentence ≤ 10 words, hook as an open loop.
2. Voice + timeline + mix: `~/Documents/Learning/night-runner/zombie/prep.sh <kokoro_voice>` → `zombie/v/<voice>/` (voice.wav, timeline.json, mix).
3. Picture: this style's engine renders `out/picture.mp4` (1080×1920, 30 fps, silent), timed from that timeline.
4. Finish (captions, overlays, end card, −14 LUFS): `~/Documents/Learning/night-runner/zombie/finish_queue.sh "<V>:<dir>:<voice>:<style>"` → `final/2min/`.

Originally from: ~/Documents/Learning/night-runner/zombie/mc (outputs, frames and sample libraries stay there; `node_modules` is a symlink to the original — `npm install` in `engine/` makes it independent).

## Making a new one
1. Copy the engine folder to `channels/<slug>/content/<date-slug>/engine/` (or a scratch dir), keep its node_modules symlinked.
2. Replace the story: script/timeline first, then shots. Keep the style's look rules — fonts, palette, figure design, camera grammar — they are why the examples look like they do.
3. Iterate on stills and contact sheets (`sc media sheet`) before any full render; render in the render lane.
4. Save the result as a new `examples/<date>-<what>/` and score it; anything the engine taught you goes in LEARNINGS.md.
