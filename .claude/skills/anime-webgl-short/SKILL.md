---
name: "anime-webgl-short"
description: "A theatrical 2D-look anime film on WebGL2: cel G-buffer hero, jump-flood ink lines, raymarched painted clouds with a warp grid, Kuwahara paint post, and a sampled-orchestra score (sfizz + VSCO 2 CE, CC field recordings). Use for an epic sky/sea/creature anime short, \"like Sky Whale\", 1080p48."
origin: "from-code ~/Documents/Learning/sky-whale"
---

# anime-webgl-short

**What it makes:** 100 s 1080p48 film in movements; GPU-rendered cel + painted volumetric clouds; orchestral score at −32 LUFS.

**Engine (the proven code, copied into this skill as `engine/` — start from it, never rewrite it):** `.claude/skills/anime-webgl-short/engine`
Entry: `.claude/skills/anime-webgl-short/engine/render.mjs`. Open the examples in `examples/` first: they are what "good" means for this style.

Engine usage, from its own header:
```
// Headless renderer on the laptop's RTX 3050 (PRIME offload).
//   node render.mjs sheet                 model-sheet views → design/
//   node render.mjs snap <t...>           stills at film times → stills/
//   node render.mjs frames <a> <b>        frames a..b-1 (48 fps) → frames/%05d.png
```

Pipeline: `node render.mjs frames 0 <N>` (PRIME GPU env) → `audio/score.py` (sfizz Docker `sky-sfizz:1.2.3`) → `audio/mix.py` → `./finish.sh`. Debug: `node render.mjs snap|debug|sheet`, `check.py`. Licences in `.claude/skills/anime-webgl-short/engine/CREDITS.md`.

Originally from: ~/Documents/Learning/sky-whale (outputs, frames and sample libraries stay there; `node_modules` is a symlink to the original — `npm install` in `engine/` makes it independent).

## Making a new one
1. Copy the engine folder to `channels/<slug>/content/<date-slug>/engine/` (or a scratch dir), keep its node_modules symlinked.
2. Replace the story: script/timeline first, then shots. Keep the style's look rules — fonts, palette, figure design, camera grammar — they are why the examples look like they do.
3. Iterate on stills and contact sheets (`sc media sheet`) before any full render; render in the render lane.
4. Save the result as a new `examples/<date>-<what>/` and score it; anything the engine taught you goes in LEARNINGS.md.
