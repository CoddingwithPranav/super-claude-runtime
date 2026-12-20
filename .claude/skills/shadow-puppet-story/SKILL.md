---
name: "shadow-puppet-story"
description: "Narrated vertical story as a shadow-puppet play: carved puppets (WebGL) against a lit screen, scenery cut-outs, theatrical light. Use for \"shadow puppets\", \"puppet theatre\", \"wayang style\" story shorts, or another Survive Till Dawn C."
origin: "from-code ~/Documents/Learning/night-runner/short/puppet"
---

# shadow-puppet-story

**What it makes:** Shadow-puppet theatre: carved puppet silhouettes and scenery on a backlit screen, WebGL.

**Engine (the proven code, copied into this skill as `engine/` — start from it, never rewrite it):** `.claude/skills/shadow-puppet-story/engine`
Entry: `.claude/skills/shadow-puppet-story/engine/render.sh`. Open the examples in `examples/` first: they are what "good" means for this style.

Engine usage, from its own header:
```
#!/usr/bin/env bash
cd ~/Documents/Learning/night-runner/refs/lemo-opuscar
node core/render/video.mjs ~/Documents/Learning/night-runner/short/puppet --fps 30 --workers 2 --size 1080x1920 --out .claude/skills/shadow-puppet-story/engine/out/picture.mp4 > .claude/skills/shadow-puppet-story/engine/render.log 2>&1
echo "exit $?" >> .claude/skills/shadow-puppet-story/engine/render.log
```

Shared pipeline (every Zero Night / night-runner style; skill `night-runner-pipeline`):
1. Script → `~/Documents/Learning/night-runner/zombie/SCRIPT.md` style table (voice-over | visual cues), every sentence ≤ 10 words, hook as an open loop.
2. Voice + timeline + mix: `~/Documents/Learning/night-runner/zombie/prep.sh <kokoro_voice>` → `zombie/v/<voice>/` (voice.wav, timeline.json, mix).
3. Picture: this style's engine renders `out/picture.mp4` (1080×1920, 30 fps, silent), timed from that timeline.
4. Finish (captions, overlays, end card, −14 LUFS): `~/Documents/Learning/night-runner/zombie/finish_queue.sh "<V>:<dir>:<voice>:<style>"` → `final/2min/`.

Originally from: ~/Documents/Learning/night-runner/short/puppet (outputs, frames and sample libraries stay there; `node_modules` is a symlink to the original — `npm install` in `engine/` makes it independent).

## Making a new one
1. Copy the engine folder to `channels/<slug>/content/<date-slug>/engine/` (or a scratch dir), keep its node_modules symlinked.
2. Replace the story: script/timeline first, then shots. Keep the style's look rules — fonts, palette, figure design, camera grammar — they are why the examples look like they do.
3. Iterate on stills and contact sheets (`sc media sheet`) before any full render; render in the render lane.
4. Save the result as a new `examples/<date>-<what>/` and score it; anything the engine taught you goes in LEARNINGS.md.
