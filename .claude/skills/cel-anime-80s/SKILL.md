---
name: cel-anime-80s
description: Narrated vertical story in 80s OVA cel-anime style (neon city, hard cel shadows, impact frames, 80s faces) drawn in code on the lemo-opuscar cel engine. Use for "80s anime", "cel anime", "OVA style", "Akira/neon anime look" story shorts, or another version like ZERO NIGHT version B.
origin: from-code ~/Documents/Learning/night-runner/zombie/cel
---

# cel-anime-80s

**What it makes:** 80s OVA cel anime: neon-lit city plates, cel-shaded figures with 80s heads, hands, impact frames and a post pass.

**Engine (the proven code, copied into this skill as `engine/` — start from it, never rewrite it):** `.claude/skills/cel-anime-80s/engine`
Entry: `.claude/skills/cel-anime-80s/engine/render.mjs`. Open the examples in `examples/` first: they are what "good" means for this style.

Engine usage, from its own header:
```
// node render.mjs stills 1,2,3 outdir | node render.mjs video out.mp4 [fps] [from] [to]
```

Shared pipeline (every Zero Night / night-runner style; skill `night-runner-pipeline`):
1. Script → `~/Documents/Learning/night-runner/zombie/SCRIPT.md` style table (voice-over | visual cues), every sentence ≤ 10 words, hook as an open loop.
2. Voice + timeline + mix: `~/Documents/Learning/night-runner/zombie/prep.sh <kokoro_voice>` → `zombie/v/<voice>/` (voice.wav, timeline.json, mix).
3. Picture: this style's engine renders `out/picture.mp4` (1080×1920, 30 fps, silent), timed from that timeline.
4. Finish (captions, overlays, end card, −14 LUFS): `~/Documents/Learning/night-runner/zombie/finish_queue.sh "<V>:<dir>:<voice>:<style>"` → `final/2min/`.

Originally from: ~/Documents/Learning/night-runner/zombie/cel (outputs, frames and sample libraries stay there; `node_modules` is a symlink to the original — `npm install` in `engine/` makes it independent).

## Making a new one
1. Copy the engine folder to `channels/<slug>/content/<date-slug>/engine/` (or a scratch dir), keep its node_modules symlinked.
2. Replace the story: script/timeline first, then shots. Keep the style's look rules — fonts, palette, figure design, camera grammar — they are why the examples look like they do.
3. Iterate on stills and contact sheets (`sc media sheet`) before any full render; render in the render lane.
4. Save the result as a new `examples/<date>-<what>/` and score it; anything the engine taught you goes in LEARNINGS.md.
