---
name: "pixel-directed-story"
description: "Narrated vertical story in pixel art with real film direction: 270\u00d7480 staged shots (close-ups, inserts, crane, top-down), stepped light pools, whole-pixel camera, shown at 4\u00d7 nearest-neighbour. Use for \"pixel art story\", \"retro game look\" shorts, or another ZERO NIGHT Z2 / Survive Till Dawn G."
origin: "from-code ~/Documents/Learning/night-runner/zombie/pixel"
---

# pixel-directed-story

**What it makes:** Pixel art at 270×480 ×4: directed shots, stepped lighting, a camera that only moves in whole pixels.

**Engine (the proven code, copied into this skill as `engine/` — start from it, never rewrite it):** `.claude/skills/pixel-directed-story/engine/pixel`
Entry: `.claude/skills/pixel-directed-story/engine/pixel/film.py`. Open the examples in `examples/` first: they are what "good" means for this style.

Engine usage, from its own header:
```
"""ZERO NIGHT · pixel cut (Z2). Stages the pxl assets (out/) as directed shots — door close-ups, faces, inserts, wides,
a crane up the fire escape, a top-down street — at 270x480, lit with stepped light pools, shown at 4x (nearest
neighbour) = 1080x1920. The camera only moves in whole pixels and zooms in whole steps, so the grid stays clean.
usage: python film.py <timeline.json> <out.mp4> [t ...]   (with times: stills only)"""
```

Shared pipeline (every Zero Night / night-runner style; skill `night-runner-pipeline`):
1. Script → `~/Documents/Learning/night-runner/zombie/SCRIPT.md` style table (voice-over | visual cues), every sentence ≤ 10 words, hook as an open loop.
2. Voice + timeline + mix: `~/Documents/Learning/night-runner/zombie/prep.sh <kokoro_voice>` → `zombie/v/<voice>/` (voice.wav, timeline.json, mix).
3. Picture: this style's engine renders `out/picture.mp4` (1080×1920, 30 fps, silent), timed from that timeline.
4. Finish (captions, overlays, end card, −14 LUFS): `~/Documents/Learning/night-runner/zombie/finish_queue.sh "<V>:<dir>:<voice>:<style>"` → `final/2min/`.

Originally from: ~/Documents/Learning/night-runner/zombie/pixel, ~/Documents/Learning/night-runner/short/pixel (outputs, frames and sample libraries stay there; `node_modules` is a symlink to the original — `npm install` in `engine/` makes it independent).

## Making a new one
1. Copy the engine folder to `channels/<slug>/content/<date-slug>/engine/` (or a scratch dir), keep its node_modules symlinked.
2. Replace the story: script/timeline first, then shots. Keep the style's look rules — fonts, palette, figure design, camera grammar — they are why the examples look like they do.
3. Iterate on stills and contact sheets (`sc media sheet`) before any full render; render in the render lane.
4. Save the result as a new `examples/<date>-<what>/` and score it; anything the engine taught you goes in LEARNINGS.md.
