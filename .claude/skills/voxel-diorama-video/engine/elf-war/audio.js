// The River Between — the soundtrack, synthesised offline inside the page so it can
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
  const bus = SCENES.map((_, i) => { const g = ctx.createGain(), t0 = i * 10; g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(0, t0); const lv = [1, 1, 1, 1, 1.9, 1.6][i] ?? 1; g.gain.linearRampToValueAtTime(lv, t0 + .4); g.gain.setValueAtTime(lv, t0 + 9.6); g.gain.linearRampToValueAtTime(0, t0 + 10); g.connect(master); const w = ctx.createGain(); w.gain.value = .5; g.connect(w).connect(verb); return g; });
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


  // the valley's theme: a rising elven phrase that falls home. War bends it minor; peace brings it back.
  const THEME = [[0, 74], [.4, 76], [.8, 79], [1.2, 81], [1.8, 79], [2.2, 76], [2.6, 74], [3.4, 71], [3.8, 74]];
  const theme = (b, t0, shift = 0, v = .12, tempo = 1, minor = false, inst = bell) => THEME.forEach(([d, m]) => inst(b, t0 + d * tempo, m + shift + (minor && (m === 76 || m === 81) ? -1 : 0), v, 2.4, (m - 76) * .05));
  const drum = (b, t, v = .4) => { boom(b, t, v, 70, .45); };
  const march = (b, t0, t1, v = .35, beat = .5) => { for (let t = t0, i = 0; t < t1; t += beat, i++) { drum(b, t, v * (i % 4 === 0 ? 1 : .6)); if (i % 2) hit(b, t + beat / 2, 2400, v * .12, .04, 'bandpass', 4); } };
  const clash = (b, t, v = .06) => { hit(b, t, 3600, v, .09, 'bandpass', 6, (r() - .5)); hit(b, t + .01, 5200, v * .7, .05, 'bandpass', 8); };

  // ================= 1  THE BORDER =================
  {
    const b = 0, s = q => at(0, q);
    ambience(b, 0, 10, [[0, 0], [.6, .3], [10, .3]], 480);
    ambience(b, 0, 10, [[0, .15], [10, .15]], 360, .6, brown, 1, .5);                               // the river
    pad(b, .2, 10, [62, 69, 74], .04, 1000);
    theme(b, s(.02), 0, .12, .95);
    for (let i = 0; i < 24; i++) chirp(b, s(r() * .6), 2600 + r() * 1600, .025, r() * 2 - 1);
    // axes, more and closer as the village grows
    for (let i = 0; i < 40; i++) { const q = .18 + Math.pow(r(), .7) * .78; hit(b, s(q), 900 + r() * 400, .05 + q * .1, .06, 'bandpass', 3, -.5 + r() * .4); }
    for (let i = 0; i < 5; i++) { const q = .3 + i * .13; hit(b, s(q), 500, .12, .9, 'lowpass', 1, -.4); boom(b, s(q) + .7, .25, 60, .6); }   // trees coming down
    theme(b, s(.62), -12, .08, 1.1, true, pluck);
  }
  // ================= 2  FIRST FIRE =================
  {
    const b = 1, s = q => at(1, q);
    ambience(b, 10, 20, [[10, .2], [20, .2]], 360, .6, brown, 1, .5);
    for (let i = 0; i < 10; i++) hit(b, s(.06 + i * .018), 600, .1, .08, 'bandpass', 3, -.3);       // planks laid
    for (let i = 0; i < 6; i++) chirp(b, s(r() * .3), 2800 + r() * 1200, .02, r() * 2 - 1);
    ambience(b, s(.3), s(.4), [[s(.3), 0], [s(.32), .12], [s(.4), .12]], 1800, .8, nb);             // campfire
    ambience(b, s(.38), s(.95), [[s(.38), 0], [s(.5), .7], [s(.75), .8], [s(.95), .3]], 900, .5, nb);  // the forest fire roars
    ambience(b, s(.38), s(.95), [[s(.38), 0], [s(.5), .6], [s(.8), .6], [s(.95), .2]], 120, .5, brown);
    for (let i = 0; i < 70; i++) hit(b, s(.4 + r() * .5), 2500 + r() * 3000, .05, .03, 'bandpass', 4, r() * 2 - 1);   // crackle
    for (let i = 0; i < 26; i++) { const t = s(.58 + r() * .22); ambience(b, t, t + .18, [[t, 0], [t + .05, .1], [t + .18, 0]], 3500, 4, nb, 1, r() - .5); }   // arrows hiss past
    pad(b, s(.35), 20, [50, 57, 58], .045, 700);                                                       // dread
    for (let k = 0; k < 4; k++) drum(b, s(.84) + k * .45, .5);
  }
  // ================= 3  THE SIEGE =================
  {
    const b = 2, s = q => at(2, q);
    ambience(b, 20, 30, [[20, .2], [30, .2]], 300, .6, brown);
    for (let i = 0; i < 40; i++) tone(b, s(r() * .9), 4300 + r() * 300, .03, .006, 'sine', r() * 2 - 1);   // crickets under it all
    march(b, s(.04), s(.95), .35, .45);
    pad(b, 20.3, 30, [38, 45, 50, 53], .05, 600);
    theme(b, s(.3), -12, .1, 1.3, true, (bb, t, m, v, len, pan) => tone(bb, t, mtof(m), .5, v * .4, 'sawtooth', pan));   // the theme as a horn call, minor
    // trebuchet whoosh, then the stone strikes the wall on the page's own schedule
    for (let i = 0; i < 11; i++) {
      const tt = .12 + i * .052 + h1(i + 60) * .015, x = 18 + h1(i + 61) * 116, pan = (x - 75) / 75;
      ambience(b, s(tt - .035), s(tt), [[s(tt - .035), 0], [s(tt - .01), .25], [s(tt), 0]], 600, 1, nb, 1, pan * .6);
      boom(b, s(tt), .8, 55, 1.4); for (let k = 0; k < 10; k++) hit(b, s(tt) + .1 + r() * .5, 1500 + r() * 2000, .06, .05, 'bandpass', 3, pan);
    }
    ambience(b, s(.1), s(.66), [[s(.1), 0], [s(.15), .06], [s(.6), .06], [s(.66), 0]], 2200, 8, nb, 1, .3);   // the shield's hum
    for (let i = 0; i < 6; i++) tone(b, s(.6 + i * .01), 1100 - i * 120, .08, .03, 'sine', .3);           // and its failing
    for (let i = 0; i < 40; i++) { const t = s(r() * .9); ambience(b, t, t + .15, [[t, 0], [t + .04, .06], [t + .15, 0]], 3800, 4, nb, 1, r() * 2 - 1); }
    ambience(b, s(.66), 30, [[s(.66), 0], [s(.75), .5], [30, .4]], 900, .5, nb);                          // the gate burning
  }
  // ================= 4  THE GREAT TREE =================
  {
    const b = 3, s = q => at(3, q);
    for (let i = 0; i < 70; i++) clash(b, s(r() * .32), .05 + r() * .04);                                   // the battle
    ambience(b, 30, s(.36), [[30, .3], [s(.3), .3], [s(.36), 0]], 500, .6, nb);                               // shouting
    march(b, 30.1, s(.3), .3, .4);
    ambience(b, s(.2), s(.8), [[s(.2), 0], [s(.3), .9], [s(.58), .8], [s(.8), 0]], 700, .5, nb);           // the tree burning
    boom(b, s(.21), .7, 50, 2.5);
    // the turn: the music stops, then a single held note as the chain forms
    pad(b, s(.36), s(.8), [62, 66, 69], .04, 900);
    for (let i = 0; i < 40; i++) hit(b, s(.42 + r() * .36), 500 + r() * 400, .05, .12, 'lowpass', 1, (r() - .5) * .6);  // water thrown
    theme(b, s(.44), -12, .1, 1.2, false, pluck);
    ambience(b, s(.56), 40, [[s(.56), 0], [s(.66), .7], [40, .55]], 4000, .3, nb);                         // the rain
    boom(b, s(.6), .4, 45, 3); boom(b, s(.83), .3, 40, 3);                                                     // thunder far off
    theme(b, s(.82), 0, .1, 1.1);
  }
  // ================= 5  THE BRIDGE =================
  {
    const b = 4, s = q => at(4, q);
    ambience(b, 40, 50, [[40, .3], [50, .3]], 700, .4, nb);                                                  // winter wind
    ambience(b, 40, 50, [[40, .1], [50, .1]], 360, .6, brown, 1, .5);
    for (let i = 0; i < 24; i++) hit(b, s(.12 + i * .02), 1200 + r() * 600, .08, .06, 'bandpass', 5, (i % 2 ? .3 : -.3));   // stone on stone
    pad(b, 40.2, 50, [55, 62, 67, 71], .04, 1000);
    theme(b, s(.05), -5, .09, 1.2, false, pluck);
    for (let i = 0; i < 8; i++) drum(b, s(.62) + i * .5, .2);                                                // slow steps of the processions
    theme(b, s(.82), 0, .14, 1.0);                                                                           // they meet: the theme whole again
    for (let i = 0; i < 10; i++) bell(b, s(.86) + i * .1, 98 + (i % 3) * 3, .02, .8, r() - .5);
  }
  // ================= 6  NEW SPRING =================
  {
    const b = 5, s = q => at(5, q);
    ambience(b, 50, 60, [[50, .25], [60, .2]], 480);
    ambience(b, 50, 60, [[50, .12], [60, .12]], 360, .6, brown, 1, .5);
    for (let i = 0; i < 36; i++) chirp(b, s(r() * .75), 2600 + r() * 1800, .03, r() * 2 - 1);
    pad(b, 50.2, 60, [62, 66, 69, 74], .045, 1300);
    theme(b, s(.02), 0, .12, .9);
    theme(b, s(.38), 5, .1, .9, false, pluck);
    for (let i = 0; i < 12; i++) hit(b, s(.3 + r() * .4), 3000, .02, .05, 'bandpass', 3, r() - .5);           // children laughing-ish taps
    for (let i = 0; i < 40; i++) tone(b, s(.8 + r() * .18), 4300 + r() * 300, .03, .006, 'sine', r() * 2 - 1);
    theme(b, s(.78), 12, .1, 1.05);                                                                         // the lanterns rise
    [62, 66, 69, 74, 78, 81].forEach((m, i) => bell(b, s(.82) + i * .25, m, .1, 3.5, (i - 2.5) * .2));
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
