---
name: "best-of-cut"
description: "Cut one video from several style versions of the same narrated story: for every spoken beat take the version that does it best, retimed cue-to-cue onto one narration. Use when several versions of one script exist and the operator wants \"the best of all of them\"."
origin: "from-code ~/Documents/Learning/night-runner/zombie/combined"
---

# best-of-cut

**What it makes:** A best-of edit: every beat from the strongest version, retimed (setpts) between shared narration cues.

**Engine (the proven code, copied into this skill as `engine/` — start from it, never rewrite it):** `.claude/skills/best-of-cut/engine`
Entry: `.claude/skills/best-of-cut/engine/cut.py`. Open the examples in `examples/` first: they are what "good" means for this style.

Engine usage, from its own header:
```
"""M · the best-of cut. One narration (am_michael, Version E's), and for every spoken beat the matching beat from
the version that does it best. Every version locks its pictures to its own copy of the same line, so a beat maps
cue-to-cue: the source span [cue k, cue k+1) in that version's timeline is retimed (setpts) onto the same span of
M's timeline. Dev's face only comes from the versions where Dev is the hero (E, H, K); B (Maya) and D (Pip) give
the beats with no hero on screen. Writes out/picture.mp4 (1080x1920, 30 fps, silent).
Usage: python3 cut.py"""
```

Originally from: ~/Documents/Learning/night-runner/zombie/combined (outputs, frames and sample libraries stay there; `node_modules` is a symlink to the original — `npm install` in `engine/` makes it independent).

## Making a new one
1. Copy the engine folder to `channels/<slug>/content/<date-slug>/engine/` (or a scratch dir), keep its node_modules symlinked.
2. Replace the story: script/timeline first, then shots. Keep the style's look rules — fonts, palette, figure design, camera grammar — they are why the examples look like they do.
3. Iterate on stills and contact sheets (`sc media sheet`) before any full render; render in the render lane.
4. Save the result as a new `examples/<date>-<what>/` and score it; anything the engine taught you goes in LEARNINGS.md.
