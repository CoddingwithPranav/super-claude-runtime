---
name: "anime-painted-short"
description: "A theatrical 2D anime short (Ghibli-like) painted entirely in Canvas2D \u2014 gouache brush dabs and repaint, pressure-ink lines, offset cel shading, a 2D rig, parallax shots, synthesised score \u2014 as an MP4 and a self-playing HTML. Three engines proven: keeper-awakens (one-file HTML, robot), fable-last-page (per-pixel painted clouds/rock, fox), moss-keeper (recreating a reference film shot-for-shot). Use for \"anime short\", \"Ghibli style\", \"hand-painted anime in code\"."
origin: "from-code ~/Documents/Learning/keeper-awakens, ~/Documents/Learning/fable-last-page, ~/Documents/Learning/moss-keeper"
---

# anime-painted-short

**What it makes:** 60–100 s 16:9 painted anime film at 24 fps: painted backdrops, rigged hero, one action per shot, synthesised score.

**Engine (the proven code, copied into this skill as `engine/` — start from it, never rewrite it):** `.claude/skills/anime-painted-short/engine/keeper-awakens`
Entry: `.claude/skills/anime-painted-short/engine/keeper-awakens/README.md`. Open the examples in `examples/` first: they are what "good" means for this style.

Engines (read the README of the one you start from):
- `.claude/skills/anime-painted-short/engine/keeper-awakens` — `node build.mjs` (inline src/ into awakening.html), `node snap.mjs <t>`, `node render.mjs`.
- `.claude/skills/anime-painted-short/engine/fable-last-page` — `node render.mjs frames A B` (4 workers), `node render.mjs audio`, `./build.sh` → mp4 + html.
- `.claude/skills/anime-painted-short/engine/moss-keeper` — `node render.mjs sheet|snap|video`, `audio/score.py`, `./finish.sh`; method for matching a reference film in its README.

Originally from: ~/Documents/Learning/keeper-awakens, ~/Documents/Learning/fable-last-page, ~/Documents/Learning/moss-keeper (outputs, frames and sample libraries stay there; `node_modules` is a symlink to the original — `npm install` in `engine/` makes it independent).

## Making a new one
1. Copy the engine folder to `channels/<slug>/content/<date-slug>/engine/` (or a scratch dir), keep its node_modules symlinked.
2. Replace the story: script/timeline first, then shots. Keep the style's look rules — fonts, palette, figure design, camera grammar — they are why the examples look like they do.
3. Iterate on stills and contact sheets (`sc media sheet`) before any full render; render in the render lane.
4. Save the result as a new `examples/<date>-<what>/` and score it; anything the engine taught you goes in LEARNINGS.md.
