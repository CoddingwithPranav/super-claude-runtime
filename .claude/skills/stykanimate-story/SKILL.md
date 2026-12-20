---
name: stykanimate-story
description: Make a narrated vertical stickman story / news-explainer Short (60-90 s, 1440x2560, 30 fps) drawn by the StykAnimate engine (Pivot-style stick figures, rigs, props, camera, fades) on code-painted backgrounds, with local Kokoro narration, synthesized score + SFX and a voice-first -14 LUFS mix. $0, CPU only, no AI images. Proven on "Jensen Huang - toilets to the top, and the day he walked away" (2026-11-13). Use for "StykAnimate", "Pivot animation", "stickman news", "explain this news with stick figures", "a founder/CEO life story Short", a "from the start" biography + today's headline, or "like the Jensen/Nvidia video".
origin: from-code https://github.com/filippocalippo/StykAnimate-App@6ae56bd (GPL-3.0)
---

# StykAnimate stickman story Short

**What it makes:** a 9:16 Short that tells a real person's or company's story from the start and lands on today's news.
Classic Pivot stick figures (ink lines, filled heads, jacket/hair variants, light tint on dark sets) act out each
sentence in front of flat, code-painted sets (Pillow: gradients, glow, spotlight cones, vignette, grain). Text lives
only *inside* the world (a TV chyron, a calendar, a neon sign, a stock board, the end card): operator rule, no captions.
Picture = the StykAnimate Rust engine's CPU rasterizer (`styk export --cpu`), run inside `box.sh`.
**Cost:** $0. A 75 s film renders in about 7 minutes (126 ms/frame at 2K), preview in about 1 minute.

## Setup (once per machine)
`scripts/setup.sh`: clones the repo at the pinned commit into `~/Documents/Learning/skill-reels/stykanimate/` and
builds `bin/styk` **inside Docker** (rust:1.99.1-slim-bookworm). Third-party code never runs on the host; `styk` itself
runs only through `box.sh` (no network). Needs Docker, `uv`, `ffmpeg`, and the Kokoro server on :8880.

## Steps
Work folder: `~/Documents/Learning/skill-reels/stykanimate/films/<name>/` (copy `examples/*/source/` as the template).
1. **Research the news first** (WebSearch, then WebFetch on a primary report). Write down only verified facts with
   dates. Allegations stay allegations: "amid a scandal over his personal life", no third-party names.
2. **Script** → `work/script.txt`, 150-180 words (≈ 70-80 s). Shape: hook with today's news (one line) → "Go back N
   years" → 8-12 beats of the life story, each one concrete, visual and sourced → back to the news with one hard
   number → a closing question. One paragraph per scene. Write "A-I", not "A.I." (the splitter breaks on dots).
3. **Voice**: `cd <film>; PARA_GAP=0.55 python3 <skill>/scripts/voice.py --voice bm_george --speed 1.12`
   → `work/vo.wav` + `work/phrases.json` (exact sentence and word times).
4. **Film** → `film.py`: cast (`person()`), props (`chain/box/ring`), one painted background per set, and
   `shot(t)` that picks the scene by sentence start `S[i]` and places figures each frame (`pose`, `lerp_pose`,
   `walk`, `joint` for held props, `push` for the camera). Rules below.
5. **Preview**: `scripts/render.sh <name> preview` → `work/sheet.png` (one frame per sentence). Look at it. Fix what
   is unreadable, cropped or overlapping, then preview again.
6. **Sound**: `cues_music.py` (a `pad` chord plan following the story's mood) and `cues_sfx.py` (a whoosh per cut,
   prop sounds, one `impact` on the turn of the story), rendered by the claude-motion sfx engine (skill
   `claude-motion-sound-design`).
7. **Render**: `scripts/render.sh <name>` → stems → `mix.py` (voice-first) → 2K frames → `out/<name>.mp4` + sheet.
8. **Prove/publish**: `examples/<date>-<what>/` (result symlink if > 20 MB, `sc media sheet`, notes, score). Upload
   only to a channel whose GOAL/CHANNEL allows it, with `video-seo` + `gateway-youtube`/`gateway-facebook`.

## Rules (numbers that worked)
- Canvas 1080x1920 document, exported at 1440x2560. Floor line y = 1480; hips at `floor - 128 * scale`.
- Scales: adult hero 2.0, groups 1.6-1.7, a 9-year-old 1.35, a teen 1.7. One hero, max 3 figures in a shot.
- Camera: `push()` on every shot (1.0 → 1.08-1.25); the base 1.1 zoom crops the dead floor. Keep any text ≥ 130 px
  from the side edges.
- Dark set → `tint=LIGHT` (232, 232, 226) on the figures. Ink on dark disappears.
- Furniture that figures sit behind is a prop drawn **after** them, never painted into the background.
- Each scene owns its look: its palette, its set, its prop. The hero keeps a costume (jacket = thicker torso + collar).
- Motion every frame: `breathe()` on standing poses, a walk cycle with `walk_bob` when moving, a scrub/typing loop.
- Mix: voice 0, music gated 18 dB under and ducked 6 dB while speaking, SFX 12 dB under, -14 LUFS / -1.5 dBTP.

## Document traps (handled in scripts/styk.py; see LEARNINGS.md)
`field28` is the transparency the engine reads (0-255). `background_mix` is 0-255. Camera scale = 1/zoom.
`color_override_raw` = packed ARGB. A circle segment's length is its diameter.

## Files
- `scripts/styk.py`: Doc/Frame/Rig, `person()`, POSES, `walk`, `joint`, props → native StykAnimate JSON.
- `scripts/paint.py`: Canvas painter for the sets. `scripts/mix.py`: the voice-first master.
- `scripts/voice.py`: Kokoro narration with timings. `scripts/sheet.py`: the per-sentence contact sheet.
- `scripts/setup.sh`, `scripts/render.sh`: build the engine; render a film end to end.
- `examples/2026-11-13-jensen-huang-nvidia/source/`: a complete film (film.py, cues, script) to copy.
