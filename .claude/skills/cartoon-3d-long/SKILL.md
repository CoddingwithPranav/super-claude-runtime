---
name: cartoon-3d-long
description: UNPROVEN (no example yet) — a 3-6 minute 16:9 long-form cartoon story video in the cartoon-3d-short look (flat bean-head cartoon cards in a painted, ink-lined three.js world inside Remotion), told in chapters with a recurring cast per channel, narrated, scored, rendered chapter by chapter so a crash keeps finished work. Use for long-form story episodes on a channel, "long cartoon video", "full episode", or when a goal needs YouTube long-form (not Shorts).
origin: made
---

# Long-form cartoon story (16:9, 3–6 min)

**This builds on `cartoon-3d-short`. Read its SKILL.md and LOCAL.md first.** The look, the toolchain, the stills
loop and the sound engine are all there. This skill changes the format, the story structure and how the render is
organised.

## What changes from the short
| | short | long |
|---|---|---|
| Frame | 1080×1920, export 1440×2560 | **1920×1080**, export 2560×1440 (`--scale 1.3333333333333333`) |
| Length | 55–70 s, one story | **180–360 s**, 4–7 chapters of 35–60 s |
| Cast | per video | **per channel**: `channels/<slug>/series/cast.ts` and `world.md`. Re-use the cast; never redraw it per episode. |
| Render | one composition | **one composition per chapter** + a concat. Each chapter is cached: `content/<ep>/out/ch<N>.mp4` |
| Camera | vertical framing | wide framings: two-shots, establishing pans and parallax are cheap now. Keep the same glide/creep/kick rules. |

## Story structure (retention is the point of long-form)
1. **Cold open, 0–15 s:** the most absurd true moment of the story, then the question it raises. No title card and no "in this video".
2. **Chapters:** each one is a mini-story (setup, escalation, snap) and ends on an open question that the next answers.
   The chapter title is spoken by the narrator, never shown as text (the cartoon rule is no on-screen text).
3. **Mid-point turn** around 45–55 % of the runtime: the fact that changes how the first half reads.
4. **Explanation** through one everyday analogy, as in the short.
5. **Payoff and callback** to the cold open. End within 5 s of the last line. No outro begging.
- Script pace is about 2.6–2.9 words/s for long-form (calmer than the short's 3.7).
- Facts are sourced at the top of `script.md`. The jokes are true facts.

## Pipeline (each step saves its files under `channels/<slug>/content/<date-slug>/`)
1. `facts.md` and `script.md` (with chapter marks), then a self-check: hook strength, one surprise per chapter, nothing told that is already shown.
2. Voice: run Kokoro per chapter (`voice/ch<N>.wav` + `words.json`), with the same voice for the whole channel (set in CHANNEL.md).
3. Shot plan per chapter in `story_ch<N>.ts`, copied from the short's `templates/bridge/story.ts` pattern.
4. Stills check: 6 frames per chapter at 0.5× → contact sheet → fix → only then render.
5. Render chapters in the **render lane**, one at a time, skipping any `ch<N>.mp4` already present and passing QA.
   Record the wall time per chapter in `notes.md`; this is the speed measurement for planning.
6. Sound per chapter (the short's audio engine), then concat with the ffmpeg concat filter (normalise each stream
   first) and run the loudness pass to −14 LUFS.
7. QA with `short_qa.py` (works on any length) and `sc media sheet out/video.mp4` → a contact sheet. Score 1–10 against the
   channel's bar; below 7, fix and re-render only the chapters at fault (at most 2 rounds).
8. Thumbnail: a frame from the cold open, then `gateway-image`'s designed thumbnail, then `sc media thumb` → 1280×720.

## First use = build the template
There is no `templates/long/` yet. On first use:
- copy `cartoon-3d-short/templates/bridge/` to `templates/long/`;
- turn it to 16:9 (the camera FOVs, the `NOINK` card scale, the pixel parameters scale with *height*/1080);
- split `story.ts` per chapter and register the compositions;
- render a 3-minute pilot, and record the render time per minute of video in LEARNINGS.md;
- save the pilot as `examples/<date>-pilot/` (contact sheet + score.json), then remove the UNPROVEN line above.
