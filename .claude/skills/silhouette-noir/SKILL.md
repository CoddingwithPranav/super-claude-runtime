---
name: "silhouette-noir"
description: "Narrated vertical story in Limbo/Inside-style silhouette noir: black SVG silhouettes, fog layers, backlight, head-on runs, built with HyperFrames + GSAP. Use for \"silhouette\", \"Limbo style\", \"noir shadow\" story shorts, or another ZERO NIGHT version H."
origin: "from-code ~/Documents/Learning/night-runner/zombie/hf"
---

# silhouette-noir

**What it makes:** Silhouette noir: black SVG figures against fogged backlit planes, GSAP-timed, rendered by HyperFrames.

**Engine (the proven code, copied into this skill as `engine/` — start from it, never rewrite it):** `.claude/skills/silhouette-noir/engine`
Entry: `.claude/skills/silhouette-noir/engine/index.html`. Open the examples in `examples/` first: they are what "good" means for this style.

Shared pipeline (every Zero Night / night-runner style; skill `night-runner-pipeline`):
1. Script → `~/Documents/Learning/night-runner/zombie/SCRIPT.md` style table (voice-over | visual cues), every sentence ≤ 10 words, hook as an open loop.
2. Voice + timeline + mix: `~/Documents/Learning/night-runner/zombie/prep.sh <kokoro_voice>` → `zombie/v/<voice>/` (voice.wav, timeline.json, mix).
3. Picture: this style's engine renders `out/picture.mp4` (1080×1920, 30 fps, silent), timed from that timeline.
4. Finish (captions, overlays, end card, −14 LUFS): `~/Documents/Learning/night-runner/zombie/finish_queue.sh "<V>:<dir>:<voice>:<style>"` → `final/2min/`.

Originally from: ~/Documents/Learning/night-runner/zombie/hf (outputs, frames and sample libraries stay there; `node_modules` is a symlink to the original — `npm install` in `engine/` makes it independent).

## Making a new one
1. Copy the engine folder to `channels/<slug>/content/<date-slug>/engine/` (or a scratch dir), keep its node_modules symlinked.
2. Replace the story: script/timeline first, then shots. Keep the style's look rules — fonts, palette, figure design, camera grammar — they are why the examples look like they do.
3. Iterate on stills and contact sheets (`sc media sheet`) before any full render; render in the render lane.
4. Save the result as a new `examples/<date>-<what>/` and score it; anything the engine taught you goes in LEARNINGS.md.
