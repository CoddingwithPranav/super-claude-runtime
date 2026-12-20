---
name: "gpu-cinematic-story"
description: "OPERATOR REJECTED for code films (2026-11-02: no GPU AI stills) \u2014 kept for reference only. A narrated story from locally generated AI stills with depth-based camera moves. Use only if the operator explicitly asks for AI stills."
origin: "from-code ~/Documents/Learning/night-runner/short/gpu"
---

# gpu-cinematic-story

**What it makes:** Locally generated stills (GPU) animated with depth parallax. Not to be used unasked.

**Engine (the proven code, copied into this skill as `engine/` — start from it, never rewrite it):** `.claude/skills/gpu-cinematic-story/engine`
Entry: `.claude/skills/gpu-cinematic-story/engine/shots.py`. Open the examples in `examples/` first: they are what "good" means for this style.

Engine usage, from its own header:
```
"""Version A shot list: one photoreal still per shot (RealVisXL V5 Lightning on the RTX 3050),
later animated with depth-parallax camera moves. Times are local to each chapter."""

ARJUN = "bearded young Indian man, green rain jacket"
GHOST = "faceless ghost, head bowed, face fully hidden behind long wet black hair, white sari"
STYLE = "horror movie still, cinematic, dark teal and amber grade, fog, film grain"
NIGHT = "night, dark rainforest"

SHOTS = [
    ("hook", 0.0, 4.6, f"{NIGHT}, close-up of a terrified {ARJUN} lit by flashlight, a dark silhouette of a ghost in white far behind him in fog", "push"),
    ("hook", 4.6, 4.4, f"{NIGHT}, jungle path between giant trees, far away a pale figure in white, moonlight, wide shot", "push"),
    ("lost", 0.0, 4.6, "aerial view, misty rainforest mountains at sunset, orange sky, fog in valleys, Western Ghats", "drift"),
    ("lost", 4.6, 4.4, f"dusk, {ARJUN} from behind walking alone on a muddy jungle trail, holding a phone, huge trees", "push"),
    ("lost", 9.0, 4.1, "dusk jungle, hand holding a smartphone with a black dead screen, low battery, close-up", "push"),
```

Shared pipeline (every Zero Night / night-runner style; skill `night-runner-pipeline`):
1. Script → `~/Documents/Learning/night-runner/zombie/SCRIPT.md` style table (voice-over | visual cues), every sentence ≤ 10 words, hook as an open loop.
2. Voice + timeline + mix: `~/Documents/Learning/night-runner/zombie/prep.sh <kokoro_voice>` → `zombie/v/<voice>/` (voice.wav, timeline.json, mix).
3. Picture: this style's engine renders `out/picture.mp4` (1080×1920, 30 fps, silent), timed from that timeline.
4. Finish (captions, overlays, end card, −14 LUFS): `~/Documents/Learning/night-runner/zombie/finish_queue.sh "<V>:<dir>:<voice>:<style>"` → `final/2min/`.

Originally from: ~/Documents/Learning/night-runner/short/gpu (outputs, frames and sample libraries stay there; `node_modules` is a symlink to the original — `npm install` in `engine/` makes it independent).

## Making a new one
1. Copy the engine folder to `channels/<slug>/content/<date-slug>/engine/` (or a scratch dir), keep its node_modules symlinked.
2. Replace the story: script/timeline first, then shots. Keep the style's look rules — fonts, palette, figure design, camera grammar — they are why the examples look like they do.
3. Iterate on stills and contact sheets (`sc media sheet`) before any full render; render in the render lane.
4. Save the result as a new `examples/<date>-<what>/` and score it; anything the engine taught you goes in LEARNINGS.md.
