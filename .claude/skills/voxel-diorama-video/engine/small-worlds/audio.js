// Small Worlds — the soundtrack, synthesised offline inside the page so it can
// read the page's own timings (h1, SCENE_SECONDS). Every event is placed on the
// scene's time-lapse progress q, converted to film seconds exactly as renderScene does.
window.renderSoundtrack = async () => {
  const SR = 48000, LEN = SCENES.length * SCENE_SECONDS;
  const ctx = new OfflineAudioContext(2, SR * LEN, SR);
  let seed = 9; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const at = (idx, q) => idx * SCENE_SECONDS + SCENE_SECONDS * (FADE_IN * .6 + q * (1 - FADE_IN * .6 - FADE_OUT * .6));
  const mtof = m => 440 * 2 ** ((m - 69) / 12);

  const master = ctx.createGain(); master.gain.value = .85;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
  master.connect(comp).connect(ctx.destination);
  const irBuf = (() => { const b = ctx.createBuffer(2, SR * 2.6, SR); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / d.length, 3); } return b; })();
  const verb = ctx.createConvolver(); verb.buffer = irBuf; const vg = ctx.createGain(); vg.gain.value = .35; verb.connect(vg).connect(master);
  // every scene has its own bus, faded in and out with the picture's dissolve
  const bus = SCENES.map((_, i) => { const g = ctx.createGain(), t0 = i * 10; g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + .4); g.gain.setValueAtTime(1, t0 + 9.6); g.gain.linearRampToValueAtTime(0, t0 + 10); g.connect(master); const w = ctx.createGain(); w.gain.value = .5; g.connect(w).connect(verb); return g; });
  const out = (node, b, gain = 1, pan = 0) => { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); const g = ctx.createGain(); g.gain.value = gain; node.connect(g).connect(p).connect(bus[b]); return g; };

  const nb = (() => { const b = ctx.createBuffer(1, SR * 4, SR), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return b; })();
  const brown = (() => { const b = ctx.createBuffer(1, SR * 4, SR), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = (v + (r() * 2 - 1) * .02) * .998; d[i] = v * 7; } return b; })();
  const noise = (t, dur, buf = nb) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(t, r() * 3); s.stop(t + dur + .05); return s; };
  const env = (p, pts) => { p.setValueAtTime(pts[0][1], pts[0][0]); for (const [t, v, e] of pts.slice(1)) e ? p.exponentialRampToValueAtTime(Math.max(1e-4, v), t) : p.linearRampToValueAtTime(v, t); };
  const filt = (type, f, q = 1) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };

  // ---- instruments ----
  const pluck = (b, t, m, v = .2, len = 1.4, pan = 0, type = 'triangle') => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = mtof(m); const g = ctx.createGain(); env(g.gain, [[t, 0], [t + .005, v], [t + len, .0005, 1]]); const f = filt('lowpass', 2600); o.connect(f).connect(g); out(g, b, 1, pan); o.start(t); o.stop(t + len + .05); };
  const bell = (b, t, m, v = .15, len = 2.5, pan = 0) => { for (const [k, a] of [[1, 1], [2.76, .4], [5.4, .2]]) { const o = ctx.createOscillator(); o.frequency.value = mtof(m) * k; const g = ctx.createGain(); env(g.gain, [[t, 0], [t + .003, v * a], [t + len / k, .0005, 1]]); o.connect(g); out(g, b, 1, pan); o.start(t); o.stop(t + len + .05); } };
  const pad = (b, t0, t1, notes, v = .05, bright = 900) => { for (const m of notes) for (const d of [-6, 6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d; const f = filt('lowpass', bright, .5); const g = ctx.createGain(); env(g.gain, [[t0, 0], [t0 + 1.2, v], [t1 - 1, v], [t1, 0]]); o.connect(f).connect(g); out(g, b, .5, d / 12); o.start(t0); o.stop(t1 + .05); } };
  const ambience = (b, t0, t1, pts, f, q = .7, buf = brown, gain = 1, pan = 0) => { const n = noise(t0, t1 - t0, buf), fl = filt('bandpass', f, q), g = ctx.createGain(); env(g.gain, pts); n.connect(fl).connect(g); out(g, b, gain, pan); };
  const hit = (b, t, f, v, dur = .12, type = 'lowpass', q = 1, pan = 0) => { const n = noise(t, dur), fl = filt(type, f, q), g = ctx.createGain(); env(g.gain, [[t, v], [t + dur, .0005, 1]]); n.connect(fl).connect(g); out(g, b, 1, pan); };
  const boom = (b, t, v = 1, f0 = 80, len = 1.4) => { const o = ctx.createOscillator(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * .4, t + len); const g = ctx.createGain(); env(g.gain, [[t, v], [t + len, .0005, 1]]); o.connect(g); out(g, b, .8); o.start(t); o.stop(t + len + .05); hit(b, t, 400, v * .6, len * .6); };
  const tone = (b, t, f, dur, v, type = 'sine', pan = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const g = ctx.createGain(); env(g.gain, [[t, 0], [t + .01, v], [t + dur - .02, v], [t + dur, 0]]); o.connect(g); out(g, b, 1, pan); o.start(t); o.stop(t + dur + .02); };
  const chirp = (b, t, f, v = .05, pan = 0) => { const o = ctx.createOscillator(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + .05); o.frequency.exponentialRampToValueAtTime(f * .9, t + .1); const g = ctx.createGain(); env(g.gain, [[t, 0], [t + .01, v], [t + .11, .0005, 1]]); o.connect(g); out(g, b, 1, pan); o.start(t); o.stop(t + .15); };
  const gull = (b, t, v = .05, pan = 0) => { for (let k = 0; k < 3; k++) { const s = t + k * .22, o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(1500, s); o.frequency.exponentialRampToValueAtTime(900, s + .18); const f = filt('bandpass', 1800, 3), g = ctx.createGain(); env(g.gain, [[s, 0], [s + .02, v], [s + .18, .0005, 1]]); o.connect(f).connect(g); out(g, b, 1, pan); o.start(s); o.stop(s + .2); } };

  // ================= 1  FOUR SEASONS: a music box through the year =================
  {
    const b = 0, s = q => at(0, q);
    ambience(b, 0, 10, [[0, 0], [.6, .25], [s(.7), .25], [s(.8), .5], [10, .4]], 500);                                   // wind, colder in winter
    pad(b, .3, s(.5), [60, 64, 67], .04, 1200); pad(b, s(.48), s(.74), [57, 60, 64], .04, 1000); pad(b, s(.72), 10, [53, 57, 60, 64], .04, 700);
    const tune = [72, 76, 79, 76, 74, 77, 81, 79, 76, 74, 72, 71, 72, 74, 76, 72, 69, 72, 74, 71];   // spring → winter, falling home
    tune.forEach((m, i) => { const q = i / tune.length; bell(b, s(q) + .05, m + (q > .72 ? -12 : 0), q > .72 ? .09 : .12, 2.2, Math.sin(i) * .3); });
    for (let i = 0; i < 26; i++) { const q = r() * .4; chirp(b, s(q), 2600 + r() * 1800, .03, r() * 2 - 1); chirp(b, s(q) + .12, 3000 + r() * 1500, .025, r() * 2 - 1); }   // spring birds
    ambience(b, s(.49), s(.63), [[s(.49), 0], [s(.51), .35], [s(.61), .35], [s(.63), 0]], 140, 2, brown, 1, .2);           // the combine
    for (let i = 0; i < 7; i++) tone(b, s(.6 + i * .018), 330 + (i % 2) * 40, .14, .025, 'square', -.4 + i * .1);           // geese going south
    for (let i = 0; i < 12; i++) bell(b, s(.78 + i * .017), 96 + (i % 3) * 3, .02, .6, r() - .5);                          // sleigh-bright snow tinkles
  }
  // ================= 2  RISE: the site keeps time =================
  {
    const b = 1, s = q => at(1, q);
    ambience(b, 10, 20, [[10, .15], [20, .25]], 300, .5, brown);                                                             // city air
    for (let i = 0; i < 7; i++) hit(b, s(.05 + i * .006), 200 + r() * 300, .4, .25);                                         // the shack comes down
    boom(b, s(.085), .6, 70, .8);
    ambience(b, s(.06), s(.21), [[s(.06), 0], [s(.07), .4], [s(.2), .4], [s(.21), 0]], 90, 3, brown, 1, -.3);               // excavator
    // a steady clank of steel with a marimba riding on it while the tower climbs
    for (let k = 0; k < 40; k++) { const t = s(.2) + k * .12; if (t > s(.7)) break; if (k % 2 === 0) hit(b, t, 2400, .12, .05, 'bandpass', 8, .3); }
    const ost = [62, 69, 66, 69, 64, 69, 66, 71];
    for (let k = 0; k < 38; k++) { const t = s(.2) + k * .12; if (t > s(.74)) break; pluck(b, t, ost[k % 8] + (k > 24 ? 5 : 0), .1, .5, (k % 2 ? .3 : -.3), 'sine'); }
    pad(b, s(.2), s(.75), [50, 57, 62], .035, 900);
    for (let i = 0; i < 18; i++) { const t = s(.22 + r() * .46); hit(b, t, 5000, .05, .18, 'highpass', 1, .4); }          // welding fizz
    for (let i = 0; i < 4; i++) tone(b, s(.3 + i * .1), 1400, .12, .03, 'square', .5);                                     // crane beeps
    [74, 78, 81, 86].forEach((m, i) => bell(b, s(.9) + i * .18, m, .1, 2.5));                                             // the plaza opens
    for (let i = 0; i < 10; i++) { const t = 10 + 1 + i * .9; ambience(b, t, t + .8, [[t, 0], [t + .4, .2], [t + .8, 0]], 600, 1.5, nb, 1, i % 2 ? .6 : -.6); }   // passing cars
  }
  // ================= 3  HARBOUR NIGHT =================
  {
    const b = 2, s = q => at(2, q);
    ambience(b, 20, 30, [[20, .3], [30, .3]], 380, .6, brown);                                                               // water lapping
    for (let i = 0; i < 4; i++) gull(b, s(r() * .16), .04, r() * 2 - 1);
    tone(b, s(.1), 110, 1.0, .08, 'sawtooth'); tone(b, s(.1), 164.8, 1.0, .05, 'sawtooth');                                  // a boat comes home
    [0, .35, .7].forEach(d => bell(b, s(.28) + d, 55, .12, 3.5, -.5));                                                      // the evening bell
    pad(b, s(.25), s(.88), [45, 52, 57, 61], .04, 700);
    for (let i = 0; i < 70; i++) { const t = s(.33 + r() * .5); tone(b, t, 4200 + r() * 400, .03, .008, 'sine', r() * 2 - 1); }   // crickets
    // fireworks, on the page's own schedule
    for (let i = 0; i < 9; i++) {
      const ft = .552 + i * .019 + h1(i + 700) * .008, pan = (70 + h1(i + 710) * 180) / 360 * 2 - 1;
      const launch = s(ft - .02), burst = s(ft);
      ambience(b, launch, burst, [[launch, 0], [burst, .15]], 2500, 2, nb, 1, pan);                                          // the whistle up
      boom(b, burst, .5, 90, 1.2);
      for (let k = 0; k < 24; k++) hit(b, burst + .25 + r() * .9, 3000 + r() * 3000, .05, .03, 'bandpass', 4, pan + (r() - .5) * .4);   // crackle
    }
    [69, 73, 76, 81].forEach((m, i) => pluck(b, s(.94) + i * .2, m, .1, 1.5, 0, 'sine'));                                    // dawn
    for (let i = 0; i < 3; i++) gull(b, s(.95 + r() * .04), .04, r() * 2 - 1);
  }
  // ================= 4  ERUPTION =================
  {
    const b = 3, s = q => at(3, q);
    ambience(b, 30, 40, [[30, .3], [s(.2), .3], [s(.24), .1], [s(.7), .15], [40, .3]], 350, .6, brown);                     // surf
    for (let i = 0; i < 10; i++) chirp(b, s(r() * .12), 2400 + r() * 1200, .025, r() * 2 - 1);
    ambience(b, s(.12), s(.24), [[s(.12), 0], [s(.22), .9], [s(.24), .2]], 45, 1, brown);                                    // the ground warns
    boom(b, s(.22), 1, 60, 3);                                                                                               // and goes
    ambience(b, s(.22), s(.56), [[s(.22), .9], [s(.3), .7], [s(.5), .5], [s(.56), 0]], 110, .5, brown);                     // the column roars
    ambience(b, s(.26), s(.6), [[s(.26), 0], [s(.3), .12], [s(.55), .1], [s(.6), 0]], 3000, .8, nb, 1, .3);                  // lava hiss
    for (let i = 0; i < 6; i++) { const t = s(.27 + r() * .22); hit(b, t, 1800, .35, .3, 'highpass', 1, r() - .5); boom(b, t + .05, .3, 50, 1.2); }   // ash lightning
    pad(b, s(.2), s(.6), [36, 43, 44], .05, 400);                                                                            // dread
    pad(b, s(.72), 10 + 30, [55, 59, 62, 66], .04, 1200);                                                                    // green again
    [67, 71, 74, 79, 78, 74].forEach((m, i) => bell(b, s(.76 + i * .035), m, .1, 2.5, Math.sin(i) * .4));
    for (let i = 0; i < 16; i++) chirp(b, s(.88 + r() * .1), 2400 + r() * 1600, .03, r() * 2 - 1);
  }
  // ================= 5  LIFT-OFF: real time, T-5 to T+5 =================
  {
    const b = 4, s = q => at(4, q), T = sec => s((sec + 5) / 10);
    ambience(b, 40, 50, [[40, .15], [50, .15]], 600, .6, brown);
    for (let k = 5; k >= 1; k--) tone(b, T(-k), 880, .12, .06, 'sine');                                                    // the count
    tone(b, T(0), 1760, .4, .06, 'sine');
    ambience(b, 40, T(.1), [[40, .05], [T(-.6), .1], [T(.1), 0]], 5000, .5, nb, 1, .4);                                    // oxygen boiling off
    hit(b, T(-3.3), 300, .2, .6); hit(b, T(-1.6), 300, .15, .6);                                                           // the arms swing clear
    ambience(b, T(-1.4), T(1), [[T(-1.4), 0], [T(-1), .2], [T(1), 0]], 2000, .5, nb);                                        // deluge water
    ambience(b, T(-.45), 50, [[T(-.45), 0], [T(.1), 1], [T(2), .9], [T(4), .5], [50, .2]], 70, .5, brown);                  // the roar
    ambience(b, T(-.3), 50, [[T(-.3), 0], [T(.2), .5], [T(3), .3], [50, .05]], 900, .4, nb);                                // the crackle on top
    for (let i = 0; i < 80; i++) hit(b, T(r() * 4.5), 500 + r() * 1500, .1, .04, 'bandpass', 2, r() * 2 - 1);
    boom(b, T(0), 1, 50, 2.5);
    pad(b, T(-.2), 50, [50, 57, 62, 66, 69], .05, 1800);                                                                     // and the sky opens
    [74, 78, 81, 86, 90].forEach((m, i) => bell(b, T(1.5) + i * .35, m, .12, 3, (i - 2) * .2));
  }

  const buf = await ctx.startRendering();
  const ch = 2, n = buf.length, bytes = new Uint8Array(44 + n * ch * 2), v = new DataView(bytes.buffer);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) bytes[o + i] = s.charCodeAt(i); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, SR, true); v.setUint32(28, SR * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * ch * 2, true);
  const L = buf.getChannelData(0), R = buf.getChannelData(1); let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const k = peak > .98 ? .98 / peak : 1; let o = 44;
  for (let i = 0; i < n; i++) { v.setInt16(o, Math.max(-1, Math.min(1, L[i] * k)) * 32767, true); v.setInt16(o + 2, Math.max(-1, Math.min(1, R[i] * k)) * 32767, true); o += 4; }
  let str = ''; for (let i = 0; i < bytes.length; i += 32768) str += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
  return btoa(str);
};
