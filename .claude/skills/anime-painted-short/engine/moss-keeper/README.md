# The Moss Keeper — rebuilt in code

An 80.6 s hand-drawn-style anime short, re-made entirely in code: Canvas2D painting in headless Chromium, a numpy synth for the score and the sound effects, ffmpeg for the edit. There are no AI images, no footage and no samples. It has the same shot list, cut times, frame size and encoding as the reference (`renders/reference.mp4`, extracted from the downloaded self-playing HTML).

```bash
node render.mjs sheet            # one frame per shot → shots/sheet.jpg (look at it)
node render.mjs snap 5 50 62     # stills at those seconds → shots/<t>.png
../night-runner/manim/.venv/bin/python audio/score.py   # music + sfx → audio/{music,sfx,mix}.wav
node render.mjs video            # all 1935 frames → renders/film-master.mp4 (~3 min)
./finish.sh                      # → final/the-moss-keeper.mp4 and final/index.html
```

Open `index.html` in a browser to scrub the film live.

## How a film like this is made

**1. Shot list from the reference.** Hard cuts come from frame-to-frame difference (`scale=96:52,format=gray`, mean absolute difference > 6). Strips of each shot's start, middle and end frames show what moves. The audio spectrogram (`showspectrumpic`) shows the score's arc: melody and pads, then rumble, then broadband thrust, then the theme. Here that gives 18 shots, listed in `shotsA.js` / `shotsB.js` with their exact times.

**2. Paint once, composite every frame.** Every backdrop is painted once into offscreen canvases from a seeded RNG (`lib.js`):
- `blob` is a lumpy brush dab, and `hatch` makes dry-brush strokes.
- `repaint` re-dabs a layer with its own sampled colours. This is what makes flat shapes look painted.
- `cel` is the anime look: a shadow fill, the same path shifted toward the light filled in the lit colour, then an ink outline.
- `moss` builds clumps from many small leaves (dark under, mid, lit top), so close-ups stay detailed.

Each frame then only draws the layers at parallax offsets. That is why it renders at about 11 fps at 1920×1040.

**3. A rig, not a drawing.** `giant.js` paints each body part once (stone, wear, rust bands, moss and flowers baked in), then poses them per frame:
- `arm`: 0 hanging … 1 raised to the fan bar.
- `lamp` and `eyes`: glow levels.
- `look`, `tilt`, `thrust` (foot flames) and `fan`.

One rig serves the 300 px giant on the horizon, the low-angle close-up at 2.2×, the lift-off and the flight.

**4. Motion is small and purposeful.** Most of the motion is small:
- slow camera drifts and push-ins
- one action per shot (a bird lands, a lamp kindles, an arm lowers)
- particles: leaves, debris, dust puffs, birds, motes

Shake is smooth noise, so it never jitters. `draw(t)` is a pure function of time, so any frame can be rendered alone.

**5. The grade sells it.** `film.js` grades every frame the same way:
- a blurred copy screened over the frame (bloom)
- a warm soft-light wash (`#f2c879`)
- a brown vignette
- a fixed paper-tooth overlay

Film grain is added live by the player page, not baked into the video, as in the original.

**6. Sound is placed on the picture.** `audio/score.py` builds the music from additive and subtractive voices: harp plucks, a breathy flute with vibrato, detuned-saw string pads, timpani, cymbal swells and horns. The chords are D–Bm–G–A, one per 2.7 s bar, to match the reference's pad swells. Every effect is placed on the frame of its action:
- the lamp's clunk and rising hum
- stone grinding, footfalls and servo whine
- six thruster ignitions
- the shockwave boom, the launch roar and high wind
- birdsong and wing flutters

A light reverb, ducking under the two big hits, and tanh limiting bring it to about −14 LUFS.

**7. Encode like the reference.** The reference's x264 settings are readable inside the file (`strings moss.mp4 | grep x264`): 2-pass, 3400 kbps, `tune animation`, `-g 48`, AAC 160 kbps at 44.1 kHz. `finish.sh` reproduces them, and `player.py` wraps the MP4 into one self-playing HTML file, as the original was delivered.
