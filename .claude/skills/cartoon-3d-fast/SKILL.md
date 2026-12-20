---
name: cartoon-3d-fast
description: FAST mode of the cartoon-3d / RicksClips look (flat bean-head cartoon cards in an ink-lined three.js 3D world, Kokoro narration, word captions, synthesized score + SFX) for daily vertical Shorts - a film is a script.txt + a shots.json (one entry per sentence - set, camera spot, cast, camera move, fx) rendered by ONE command `./make.sh shorts/<slug>` in about 3 minutes of machine time. Reusable set library (street, forest/meadow/farm/field, supermarket), cast presets (adults, kid, farmer, scientist, zombie, crowd) and animal sprites (dog, cow, chicken, bird, bee, fish, beetle, worm). Use for Night Channel daily Shorts, "What if...?" / "What would you do?" / zombie-series / survival-fact Shorts, "make it fast", "cartoon short in the bridge/koepcke look but quick", or any 30-60 s narrated cartoon explainer that does not need a hand-built world.
origin: made
---

# cartoon-3d-fast

Same look and sound as `cartoon-3d-short` / `ricksclips-short` (it is their engine), but the per-film work is **data**:
no story.js, no sets, no cast code. Proven 2026-11-10 on "What if every animal disappeared?" (53.7 s, examples/).
Measured on the RTX 3050: **153 s machine time** per 54 s Short; total wall incl. script, facts and look-checks ~25 min.

## Where things are
- Engine: vendored here in `engine/`; the working copy is `~/Documents/Learning/skill-reels/loo-fast/` (what box.sh
  mounts). Edit there, then `rsync -a --exclude node_modules --exclude shorts loo-fast/ <skill>/engine/`.
- A film = `loo-fast/shorts/<date>-<slug>/` holding `script.txt` + `shots.json`. Template: `engine/shorts/_template/`.
- Fresh or reset machine (no `skill-reels/`, no Kokoro): `.claude/skills/cartoon-3d-fast/host/restore.sh` - copies
  engine/, native `box.sh` (runs on the host, no Docker box) + `chrome-gpu` wrapper (forces NVIDIA EGL; without it ANGLE
  renders on the Intel iGPU), npm install, `.venv` (numpy Pillow scipy), Kokoro CPU container `homelab-dev-kokoro-1`.
  The QA step's `short_qa.py` (cartoon-short project) may be missing - the loudness/freeze/sheet checks still run.

## Steps
1. **Script** (`script.txt`, 120-145 words = 45-55 s at af_heart 1.1): the hook/premise in sentence 1, an open loop
   every ~10 s, beats as their own sentences ("One hour later, ..."), real sourced facts, fiction labelled, last line
   a question for comments. One sentence per line. **Web-check every claim before voicing** (see LEARNINGS).
2. **shots.json**: one entry per sentence, in order (schema below). Pick sets/spots from the table; key pop-ins,
   vanishes and expression changes to words of that sentence.
3. **Look-check**: `STAGES="voice cues stills" ./make.sh shorts/<slug>`, then READ `out/stills-sheet.jpg` (2 stills per
   shot). Fix framing in shots.json (x within +-0.35 m for 9:16, `cam.dist`, another spot). 1-3 rounds, ~4 s each.
4. **Make**: `./make.sh shorts/<slug>` = voice (Kokoro af_heart; a `voice.*` file in the folder -> align.py instead)
   -> cues -> stills -> GPU render 1080x1920 30 fps -> score.py -> mix_voice.py (music -18 dB + ducking, sfx -12 dB,
   -14 LUFS) -> captions.py (Anton word captions, spoken word yellow, beat labels) -> encode -> QA (loudness,
   freeze/black, short_qa.py, `out/sheet.jpg`). `out/timings.json` = seconds per stage. `CAPTIONS=0` = no captions.
5. **Look at `out/sheet.jpg`** (claude-motion-review-loop). Then video-seo -> gateway-youtube -> gateway-facebook.

## shots.json schema
```json
{ "mood": "suspense", "tail": 40, "shots": [
  { "set": "street", "spot": "crossing", "cam": "push", "light": "day", "mood": "suspense", "label": "1 HOUR LATER",
    "cast": [{ "who": "woman", "pose": "hold", "expr": "smile", "x": 0.28, "z": 0.1, "look": [-0.6, 0.2],
               "prop": {"kind": "sign", "text": "9 in 10", "hand": "R"}, "in": "word", "out": "word",
               "then": {"at": "vanished", "expr": "shock", "pose": "shock"} }],
    "animals": [{ "kind": "bird", "fly": 1, "n": 3, "x": 0.1, "y": 2.3, "z": 1, "spread": 1.2, "s": 1.6,
                  "in": "cows", "out": "vanished", "outStagger": 2, "walk": 0.1, "face": -1, "circle": 0.2 }],
    "fx": [{ "kind": "poof", "at": "stop", "x": 0, "z": -2, "y": 1, "size": 1.4, "dur": 16, "sfx": "poof" },
           { "kind": "wind", "loop": 22, "size": 1.8 }],
    "state": {"stock": "grain"}, "then": {"at": "stop", "state": {"produce": 0}},
    "sfx": [{ "at": "vanished", "kind": "boom" }], "s": 3, "w": "chickens" } ] }
```
- One entry = one shot, starting 3 frames before its sentence (`s` overrides the index, `w` starts it on a word).
- `x` = metres to camera-right of the spot's stage point, `z` = metres further from the camera. in/out/at = a word of
  the sentence, a 0..1 fraction, `"end"`, or `{"f": n}`. `out` adds a white poof + sound (the "vanish" beat).
- cam: `push pull pan panL orbit crane closeup shake top static`, or `{"move": "push", "dist": 0.85, "dx": 0.5, "fov": 34}`.
  closeup/shake frame the first cast member's face (`focus` = another index).
- light: `day golden dusk store bleak night storm rain jungle cabin`. mood (score.py): `suspense unease storm fall alone
  grief memory journey resolve hope warm silence`. who: `woman man man2 woman2 kid farmer scientist shopper zombie crowd`
  (+ `"outfit": {...}` overrides; `crowd` takes `n`, `spread`). pose: `stand walk point pointL wave shrug think shock
  cheer hip cross reach zombie hold holdUp front breathe belly sit`. expr: `neutral smile grin laugh shock o worried sad
  calm determined asleep scared stern squint smug nervous pained angry`. prop kinds: `sign bag can suitcase notebook
  binoculars scroll stick knife`. fx: `poof pollen bubbles sparkle wind leaves dust smoke splash burst ripple flies fire
  bolt bang stars`. sfx: `boom pop poof buzz whoosh click thunk crash splash rustle thunder voices`.

## Set library (`web/sets/*.js`; add one = a file + a line in sets/index.js + a row here + a LEARNINGS line)
| Set | Spots | State | Built for |
|---|---|---|---|
| street | sidewalk, crossing, bench, wide | - | What-if #1 (2026-11-10) |
| forest | meadow, flowers, farm, field, trees, floor, wide | wilt 0..1, leaves 0..1 | What-if #1 |
| supermarket | aisle, produce, wide | stock full/grain/empty, produce 0/1 | What-if #1 |
| todo: apartment, open sea/raft, snow field, highway, lab | | | build when a story needs it |

## Rules
- Characters within +-0.35 m of the stage point (9:16 is narrow); a second character goes in depth (`z` 0.6-1.2).
- A set never puts a prop (lamp, tree, stalks) between a spot's camera and stage; check the stills sheet.
- Vertical Shorts: captions ON (Night Channel). One film, one channel. Never edit a published project; fork it.

## Traps
- Words are matched lower-case without punctuation inside the shot's sentence (+1 s); a missing word logs
  `shots.json: word ... not found` in the page console and falls back to the shot start.
- Kokoro speaks sentences of <= 5 words at 0.9x (voice.py SLOW), so short punchy lines run longer than you expect.
- render.mjs serves only `loo-fast/`, so a short's folder must live under `loo-fast/shorts/`.
