---
name: "voxel-diorama-video"
description: "Isometric voxel pixel-art dioramas as video: time-lapse scenes (seasons, a city rising, eruption) or a chaptered story told in one valley (elf-war), rendered from the page's own voxel renderer at 3\u00d7 with a synthesised soundtrack. Use for \"voxel\", \"isometric pixel diorama\", \"small worlds\" videos or a story in that look."
origin: "from-code ~/Documents/Learning/small-worlds, ~/Documents/Learning/elf-war"
---

# voxel-diorama-video

**What it makes:** 50–60 s 1080p30 voxel dioramas with title cards and narration lines, synthesised score.

**Engine (the proven code, copied into this skill as `engine/` — start from it, never rewrite it):** `.claude/skills/voxel-diorama-video/engine/small-worlds`
Entry: `.claude/skills/voxel-diorama-video/engine/small-worlds/render.mjs`. Open the examples in `examples/` first: they are what "good" means for this style.

Engine usage, from its own header:
```
// node render.mjs frames <from> <to> [fps]   -> frames/%05d.png  (1920x1080, the page's own renderer at 3x)
// node render.mjs snap <seconds...>          -> out/snap-<s>.png
// node render.mjs audio                      -> out/soundtrack.wav (audio.js, run inside the page)
```

Story version: edit `.claude/skills/voxel-diorama-video/engine/elf-war/story.js` → `python3 assemble.py` → `node render.mjs frames …` (4 workers) → `node render.mjs audio` → mux as in small-worlds.

Originally from: ~/Documents/Learning/small-worlds, ~/Documents/Learning/elf-war (outputs, frames and sample libraries stay there; `node_modules` is a symlink to the original — `npm install` in `engine/` makes it independent).

## Making a new one
1. Copy the engine folder to `channels/<slug>/content/<date-slug>/engine/` (or a scratch dir), keep its node_modules symlinked.
2. Replace the story: script/timeline first, then shots. Keep the style's look rules — fonts, palette, figure design, camera grammar — they are why the examples look like they do.
3. Iterate on stills and contact sheets (`sc media sheet`) before any full render; render in the render lane.
4. Save the result as a new `examples/<date>-<what>/` and score it; anything the engine taught you goes in LEARNINGS.md.
