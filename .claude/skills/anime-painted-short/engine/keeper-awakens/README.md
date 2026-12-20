# The Keeper Awakens

An 80-second, 12-shot anime short drawn entirely in code: Canvas2D, no images, no AI art.
`awakening.html` is the whole film as one self-contained file. Open it and press Play.

- `src/core.js` — seeded RNG, gouache brush dabs, the pressure-ink line, offset cel shading
- `src/robot.js` — the Keeper: hand-placed part outlines, a 2D rig, key poses, moss/vines/weathering
- `src/paint.js` — the five background paintings (valley, clearing, soft forest, canopy sky, looking up)
- `src/shots.js` — camera/parallax, the bird, debris, flames, wind ring, the grade, the 12 shots
- `src/audio.js` — the synthesised score and effects (WebAudio, cued on film time)
- `src/player.js` — load-time painting, 24 fps playback, auto 720p when a machine can't hold 1080p

`node build.mjs` inlines `src/*.js` into `awakening.html`. `node snap.mjs <t>…` writes stills to `out/`. `node render.mjs` writes `out/preview.mp4` (silent).
