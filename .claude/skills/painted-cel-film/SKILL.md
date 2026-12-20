---
name: "painted-cel-film"
description: "A directed narrated story film in painted 2.5D cel style: static paint baked once to PNG layers, a parallax camera, a 2.5D character rig, one colour script (golden dusk \u2192 teal night with sodium amber \u2192 dawn) and a camera ladder of 20 shots. Use for \"the Z3 film look\", a cinematic painted story short with real shot design."
origin: "from-code ~/Documents/Learning/night-runner/zombie/z3"
---

# painted-cel-film

**What it makes:** Painted 2.5D film: baked paint layers, parallax camera, rigged cast, rain and lights, a deliberate shot ladder.

**Engine (the proven code, copied into this skill as `engine/` — start from it, never rewrite it):** `.claude/skills/painted-cel-film/engine`
Entry: `.claude/skills/painted-cel-film/engine/film.js`. Open the examples in `examples/` first: they are what "good" means for this style.

Engine usage, from its own header:
```
// Z3 · ZERO NIGHT — the film. Twenty shots on a camera ladder (moss-keeper's grammar): an extreme close insert, an
// extreme wide, a push into the eyes, a tracking chase, a top-down, a low angle, a crane, and the last shot rhyming
// with the first wide. One colour script: golden dusk → teal night lit by sodium amber → dawn.
// Static paint is baked once to PNG layers (LAYERS); every frame only moves them (parallax camera) and draws what
// lives — the cast on the 2.5D rig, rain, lights, flashes — so each render is identical and cheap.
```

Shared pipeline (every Zero Night / night-runner style; skill `night-runner-pipeline`):
1. Script → `~/Documents/Learning/night-runner/zombie/SCRIPT.md` style table (voice-over | visual cues), every sentence ≤ 10 words, hook as an open loop.
2. Voice + timeline + mix: `~/Documents/Learning/night-runner/zombie/prep.sh <kokoro_voice>` → `zombie/v/<voice>/` (voice.wav, timeline.json, mix).
3. Picture: this style's engine renders `out/picture.mp4` (1080×1920, 30 fps, silent), timed from that timeline.
4. Finish (captions, overlays, end card, −14 LUFS): `~/Documents/Learning/night-runner/zombie/finish_queue.sh "<V>:<dir>:<voice>:<style>"` → `final/2min/`.

Originally from: ~/Documents/Learning/night-runner/zombie/z3 (outputs, frames and sample libraries stay there; `node_modules` is a symlink to the original — `npm install` in `engine/` makes it independent).

## Making a new one
1. Copy the engine folder to `channels/<slug>/content/<date-slug>/engine/` (or a scratch dir), keep its node_modules symlinked.
2. Replace the story: script/timeline first, then shots. Keep the style's look rules — fonts, palette, figure design, camera grammar — they are why the examples look like they do.
3. Iterate on stills and contact sheets (`sc media sheet`) before any full render; render in the render lane.
4. Save the result as a new `examples/<date>-<what>/` and score it; anything the engine taught you goes in LEARNINGS.md.
