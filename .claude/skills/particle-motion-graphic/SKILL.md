---
name: "particle-motion-graphic"
description: "A 10\u201320 s premium motion graphic from three.js particles with bloom: particles morph between shapes (world \u2192 knot \u2192 door \u2192 handprint \u2192 title). Use for a teaser, title sting, trailer opener or \"particle logo reveal\"."
origin: "from-code ~/Documents/Learning/night-runner/zombie/p3d"
---

# particle-motion-graphic

**What it makes:** 15 s particle morph sequence with bloom, rendered frame-exact from three.js.

**Engine (the proven code, copied into this skill as `engine/` — start from it, never rewrite it):** `.claude/skills/particle-motion-graphic/engine`
Entry: `.claude/skills/particle-motion-graphic/engine/render.mjs`. Open the examples in `examples/` first: they are what "good" means for this style.

Engine usage, from its own header:
```
// Usage:
//   node render.mjs stills 0.5,3,7.2 out_dir      -> PNG stills
//   node render.mjs video out.mp4 [fps] [from] [to] -> frames piped to ffmpeg (no audio)
```

Originally from: ~/Documents/Learning/night-runner/zombie/p3d (outputs, frames and sample libraries stay there; `node_modules` is a symlink to the original — `npm install` in `engine/` makes it independent).

## Making a new one
1. Copy the engine folder to `channels/<slug>/content/<date-slug>/engine/` (or a scratch dir), keep its node_modules symlinked.
2. Replace the story: script/timeline first, then shots. Keep the style's look rules — fonts, palette, figure design, camera grammar — they are why the examples look like they do.
3. Iterate on stills and contact sheets (`sc media sheet`) before any full render; render in the render lane.
4. Save the result as a new `examples/<date>-<what>/` and score it; anything the engine taught you goes in LEARNINGS.md.
