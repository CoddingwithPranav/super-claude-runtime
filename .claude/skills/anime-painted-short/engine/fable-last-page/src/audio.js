// The score and the sound, synthesised offline: wind, felt piano, low strings,
// creaking wood, the roar of paper, an orchestral swell, the wingbeat, the ink.
// Every note is original. Rendered once to a WAV.
const SR = 48000, LEN = 64;

function rngA(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mtof = m => 440 * 2 ** ((m - 69) / 12);

export async function renderScore() {
  const ctx = new OfflineAudioContext(2, SR * LEN, SR);
  const r = rngA(7);
  // ---- buses: dry, a hall reverb, a big reverb for the sky ----
  const master = ctx.createGain(); master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
  master.connect(comp).connect(ctx.destination);
  const ir = (secs, decay, bright = 1) => { const b = ctx.createBuffer(2, SR * secs, SR); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const n = r() * 2 - 1; lp += (n - lp) * (0.2 + 0.7 * bright * Math.exp(-i / SR * 1.5)); d[i] = lp * Math.pow(1 - i / d.length, decay); } } return b; };
  const hall = ctx.createConvolver(); hall.buffer = ir(3.2, 3.2, 0.7); const hallG = ctx.createGain(); hallG.gain.value = 0.55; hall.connect(hallG).connect(master);
  const sky = ctx.createConvolver(); sky.buffer = ir(5, 2.4, 0.9); const skyG = ctx.createGain(); skyG.gain.value = 0.6; sky.connect(skyG).connect(master);
  const out = (node, gain = 1, wet = hall, wetAmt = 0.4, pan = 0) => { const p = ctx.createStereoPanner(); p.pan.value = pan; const g = ctx.createGain(); g.gain.value = gain; node.connect(g).connect(p); p.connect(master); const w = ctx.createGain(); w.gain.value = wetAmt; p.connect(w).connect(wet); return g; };

  const noiseBuf = (() => { const b = ctx.createBuffer(1, SR * 4, SR), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return b; })();
  const brown = (() => { const b = ctx.createBuffer(1, SR * 4, SR), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = (v + (r() * 2 - 1) * 0.02) * 0.998; d[i] = v * 8; } return b; })();
  const noise = (t0, dur, buf = noiseBuf) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(t0, r() * 3); s.stop(t0 + dur + 0.1); return s; };
  const env = (param, pts) => { param.setValueAtTime(pts[0][1], pts[0][0]); for (const [t, v, c] of pts.slice(1)) (c === 'exp' ? param.exponentialRampToValueAtTime(Math.max(1e-4, v), t) : param.linearRampToValueAtTime(v, t)); };

  // ---- wind: two layers of filtered noise, gusting ----
  function wind(t0, t1, level, pts, cut = 500, wet = sky) {
    const n = noise(t0, t1 - t0, brown), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.value = cut;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13; const lg = ctx.createGain(); lg.gain.value = cut * 0.5; lfo.connect(lg).connect(f.frequency); lfo.start(t0); lfo.stop(t1);
    const g = ctx.createGain(); env(g.gain, pts.map(([t, v]) => [t, v * level])); n.connect(f).connect(g); out(g, 1, wet, 0.5);
    const n2 = noise(t0, t1 - t0), f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 2; f2.frequency.value = cut * 3.2; const g2 = ctx.createGain(); env(g2.gain, pts.map(([t, v]) => [t, v * level * 0.08])); n2.connect(f2).connect(g2); out(g2, 1, wet, 0.6, 0.3);
  }
  wind(0, 8, 1, [[0, 0], [1.2, 0.5], [4, 0.75], [6.6, 0.6], [7.4, 0.0]]);
  wind(39, 53, 1.2, [[39, 0], [39.6, 0.8], [41.0, 1.0], [42.0, 1.5], [44, 0.9], [50, 0.7], [52.5, 0.25], [53.5, 0]], 600);
  wind(52, 63.5, 0.5, [[52, 0], [53, 0.35], [60, 0.3], [62.5, 0.15], [63.5, 0]], 400);
  wind(7, 31, 0.35, [[7, 0], [8, 0.4], [24, 0.4], [30.7, 0.55], [30.8, 0]], 160, hall);   // the library's still air

  // ---- felt piano ----
  function piano(t, m, vel = 0.5, len = 3.5, wet = hall, wetAmt = 0.45, pan = 0) {
    const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.4;
    env(lp.frequency, [[t, 900 + vel * 2600], [t + 1.2, 500 + vel * 900, 'exp']]);
    for (const [k, a, det] of [[1, 1, 0], [2, 0.42, 1.5], [3, 0.16, -2], [4.02, 0.08, 3], [1, 0.4, 4]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * k; o.detune.value = det; const og = ctx.createGain(); og.gain.value = a; o.connect(og).connect(lp); o.start(t); o.stop(t + len + 0.2);
    }
    env(g.gain, [[t, 0], [t + 0.006, vel * 0.32], [t + 0.25, vel * 0.18, 'exp'], [t + len, 0.0006, 'exp']]);
    lp.connect(g); out(g, 1, wet, wetAmt, pan);
    const n = noise(t, 0.08), nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 600; const ng = ctx.createGain(); env(ng.gain, [[t, vel * 0.18], [t + 0.06, 0.0005, 'exp']]); n.connect(nf).connect(ng); out(ng, 1, wet, wetAmt);
  }
  // the motif (D major): a rising question that settles home
  const MOTIF = [[0, 69], [0.5, 74], [1.0, 76], [1.5, 78], [2.25, 76], [2.75, 74], [3.25, 71], [4.0, 69]];
  const motif = (t0, oct = 0, vel = 0.45, tempo = 1, wet = hall, wetAmt = 0.45) => MOTIF.forEach(([d, m], i) => piano(t0 + d * tempo, m + oct, vel * (i === 7 ? 0.8 : 1), i === 7 ? 5 : 3, wet, wetAmt, -0.1));
  motif(14.2, 0, 0.42, 0.95);
  piano(14.2, 50, 0.3, 5); piano(16.3, 47, 0.26, 5); piano(17.5, 43, 0.24, 6);
  [[21.0, 78], [21.5, 76], [22.0, 74], [22.6, 81]].forEach(([t, m]) => piano(t, m, 0.32, 3.5));
  piano(21.0, 55, 0.22, 5);

  // ---- strings ----
  function strings(t0, t1, notes, level, attack = 1.5, release = 2, wet = hall, bright = 900) {
    for (const m of notes) for (const det of [-7, 0, 6]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det + (r() - 0.5) * 4;
      const vib = ctx.createOscillator(); vib.frequency.value = 4.6 + r(); const vg = ctx.createGain(); vg.gain.value = 3; vib.connect(vg).connect(o.detune); vib.start(t0); vib.stop(t1 + release);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = bright; f.Q.value = 0.6;
      const g = ctx.createGain(); env(g.gain, [[t0, 0], [t0 + attack, level], [t1, level], [t1 + release, 0]]);
      o.connect(f).connect(g); out(g, 0.08, wet, 0.5, (det / 7) * 0.4); o.start(t0); o.stop(t1 + release + 0.1);
    }
  }
  strings(2.5, 7.0, [38, 45], 0.25, 3, 1.5, sky, 500);
  strings(25.2, 30.75, [26, 33, 38], 0.55, 3.5, 0.05, hall, 700);          // the tremor: low and close
  strings(27.0, 30.75, [44, 45], 0.35, 3.5, 0.05, hall, 900);              // a rub that will not resolve
  strings(32.0, 36.8, [38, 45, 50, 57], 0.45, 2.5, 0.4, hall, 1200);
  strings(36.8, 44.2, [38, 50, 54, 57, 62, 66], 0.75, 1.2, 1.2, sky, 2600);
  strings(44.0, 51.5, [43, 50, 55, 59, 62, 67], 0.8, 0.8, 2.5, sky, 3000);
  strings(48.0, 52.0, [38, 45, 54, 57, 62, 69], 0.7, 1.5, 3.5, sky, 2600);
  strings(52.5, 61.0, [50, 57, 62], 0.22, 2.5, 3, sky, 900);
  function horn(t0, t1, m, level) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; env(f.frequency, [[t0, 300], [t0 + 0.6, 1600], [t1, 1100]]); const g = ctx.createGain(); env(g.gain, [[t0, 0], [t0 + 0.5, level], [t1, level * 0.8], [t1 + 1.5, 0]]); o.connect(f).connect(g); out(g, 0.09, sky, 0.6, 0.2); o.start(t0); o.stop(t1 + 1.6); }
  horn(39.2, 41.5, 62, 0.6); horn(39.2, 41.5, 57, 0.5); horn(41.5, 44.0, 66, 0.6); horn(41.5, 44.0, 62, 0.5); horn(41.5, 44, 50, 0.5);
  function timp(t, m = 38, v = 0.8) { const o = ctx.createOscillator(); o.frequency.setValueAtTime(mtof(m) * 1.5, t); o.frequency.exponentialRampToValueAtTime(mtof(m), t + 0.08); const g = ctx.createGain(); env(g.gain, [[t, v], [t + 1.6, 0.001, 'exp']]); o.connect(g); out(g, 0.5, sky, 0.5); o.start(t); o.stop(t + 1.7); }
  for (let i = 0; i < 18; i++) timp(37.6 + i * 0.075, 38, 0.15 + i * 0.03);
  timp(39.0, 38, 1); timp(44.0, 43, 0.9); timp(47.25, 38, 1.2);

  // the climax: the motif at full scale, in octaves, over the orchestra
  motif(44.3, 0, 0.85, 1.05, sky, 0.6); motif(44.3, 12, 0.6, 1.05, sky, 0.6); motif(44.3, -12, 0.5, 1.05, sky, 0.6);
  [[48.6, 78], [49.1, 81], [49.6, 83], [50.4, 81], [51.0, 78]].forEach(([t, m]) => { piano(t, m, 0.7, 4, sky, 0.6); piano(t, m - 12, 0.45, 4, sky, 0.6); });
  // the end: one soft note as the ink touches the last page
  piano(56.35, 74, 0.38, 7, sky, 0.7); piano(56.35, 62, 0.18, 7, sky, 0.7);

  // ---- foley ----
  function thud(t, v = 0.3, f = 180, wet = hall) { const n = noise(t, 0.12), nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = f; const g = ctx.createGain(); env(g.gain, [[t, v], [t + 0.1, 0.001, 'exp']]); n.connect(nf).connect(g); out(g, 1, wet, 0.35); }
  function tick(t, v = 0.1, f = 3000, q = 4, len = 0.03, wet = hall, pan = 0) { const n = noise(t, len), nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = f; nf.Q.value = q; const g = ctx.createGain(); env(g.gain, [[t, v], [t + len, 0.0005, 'exp']]); n.connect(nf).connect(g); out(g, 1, wet, 0.3, pan); }
  function swish(t, dur, v, f0, f1, q = 1.5, wet = hall, pan = 0) { const n = noise(t, dur), nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.Q.value = q; env(nf.frequency, [[t, f0], [t + dur, f1, 'exp']]); const g = ctx.createGain(); env(g.gain, [[t, 0.0001], [t + dur * 0.35, v], [t + dur, 0.0005, 'exp']]); n.connect(nf).connect(g); out(g, 1, wet, 0.4, pan); }
  function creak(t, dur, v, f) { const o = ctx.createOscillator(); o.type = 'sawtooth'; env(o.frequency, [[t, f], [t + dur * 0.5, f * 1.3], [t + dur, f * 0.9]]); const am = ctx.createOscillator(); am.frequency.value = 23; const amg = ctx.createGain(); amg.gain.value = 0.5; const g = ctx.createGain(); g.gain.value = 0; am.connect(amg).connect(g.gain); env(g.gain, [[t, 0], [t + dur * 0.3, v], [t + dur, 0]]); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 4; bp.Q.value = 3; o.connect(bp).connect(g); out(g, 0.6, hall, 0.6); o.start(t); o.stop(t + dur + 0.1); am.start(t); am.stop(t + dur + 0.1); }
  for (let t = 7.55; t < 11.55; t += 0.27 + r() * 0.05) { thud(t, 0.14 + r() * 0.05, 240); tick(t + 0.01, 0.025, 1800, 2, 0.04); }   // paw steps
  for (let t = 7.6; t < 11.5; t += 0.55 + r() * 0.2) tick(t, 0.03, 900 + r() * 300, 8, 0.06);                                          // lantern handle
  for (let t = 7.5; t < 30.7; t += 0.15 + r() * 0.5) tick(t, 0.012 + r() * 0.012, 3500 + r() * 2500, 2, 0.015);                      // the flame
  thud(11.65, 0.12, 300); tick(11.66, 0.05, 1200, 6, 0.05);
  swish(18.5, 0.4, 0.12, 400, 1500); thud(19.0, 0.22, 220); thud(20.15, 0.12, 300);        // hop, land, paw
  swish(20.75, 1.7, 0.08, 1200, 2600, 0.8); swish(21.2, 1.0, 0.05, 2400, 4200, 1);          // the ink drawing itself
  swish(22.9, 0.4, 0.07, 3000, 5000, 1.2);
  for (let i = 0; i < 9; i++) swish(23.5 + i * 0.16, 0.12, 0.06 * (1 - i / 10), 1500, 900, 1.5, hall, 0.2 + i * 0.05);
  creak(25.4, 1.4, 0.5, 70); creak(26.6, 1.8, 0.6, 55); creak(28.1, 2.2, 0.7, 48); creak(29.3, 1.2, 0.5, 90);
  for (let i = 0; i < 40; i++) tick(25.4 + r() * 5.3, 0.015, 5000 + r() * 3000, 1, 0.08);
  swish(27.0, 2, 0.05, 6000, 7000, 0.6); swish(28.3, 1.2, 0.05, 700, 400, 1);
  {   // silence 30.8 → 32.0, then the roar of paper
    const t0 = 32.0, n = noise(t0, 7.2), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.6; env(bp.frequency, [[t0, 1800], [t0 + 2.5, 1200], [t0 + 7, 2600]]);
    const am = ctx.createOscillator(); am.type = 'square'; am.frequency.value = 31; const amg = ctx.createGain(); amg.gain.value = 0.35; const g = ctx.createGain(); g.gain.value = 0;
    am.connect(amg).connect(g.gain); env(g.gain, [[t0, 0], [t0 + 0.05, 0.9], [t0 + 0.6, 0.6], [t0 + 2.5, 0.5], [t0 + 5, 0.75], [t0 + 7.2, 0]]);
    n.connect(bp).connect(g); out(g, 0.6, hall, 0.6); am.start(t0); am.stop(t0 + 7.3);
    for (let i = 0; i < 160; i++) { const t = t0 + Math.pow(r(), 0.7) * 7, f = 900 + r() * 2500; swish(t, 0.08 + r() * 0.1, 0.03 + r() * 0.03, f, f * 0.7, 2, hall, r() * 1.6 - 0.8); }
    thud(t0, 0.6, 120); swish(t0, 0.5, 0.3, 300, 3000, 0.7);
  }
  thud(36.8, 0.8, 90, sky); swish(36.8, 1.8, 0.35, 5000, 400, 0.5, sky); for (let i = 0; i < 14; i++) tick(36.8 + r() * 0.5, 0.08, 2000 + r() * 4000, 6, 0.12, sky, r() * 2 - 1);
  swish(40.9, 2.6, 0.25, 200, 1400, 0.5, sky);                                              // the ring of wind
  swish(46.6, 0.7, 0.12, 600, 200, 0.8, sky);                                               // the held breath before the beat
  { const t = 47.2; thud(t, 1.0, 70, sky); const o = ctx.createOscillator(); o.frequency.setValueAtTime(55, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.9); const g = ctx.createGain(); env(g.gain, [[t, 0.9], [t + 1.1, 0.001, 'exp']]); o.connect(g); out(g, 0.7, sky, 0.3); o.start(t); o.stop(t + 1.2); swish(t - 0.05, 1.3, 0.5, 300, 2500, 0.5, sky); for (let i = 0; i < 60; i++) swish(t + r() * 1.4, 0.1, 0.04, 1200 + r() * 2000, 900, 2, sky, r() * 2 - 1); }
  for (const [t, p] of [[48.2, -0.4], [49.0, -0.6], [49.8, -0.8], [50.6, -0.9]]) swish(t, 0.9, 0.16, 300, 900, 0.7, sky, p);
  for (let i = 0; i < 26; i++) swish(52.2 + r() * 3.2, 0.25, 0.02, 2500 + r() * 2000, 1500, 1.5, sky, r() * 2 - 1);
  thud(53.8, 0.05, 600, sky); thud(55.75, 0.1, 260, sky);
  swish(56.35, 1.7, 0.05, 1200, 2800, 0.8, sky); thud(58.36, 0.22, 200, sky); tick(58.36, 0.04, 700, 3, 0.05, sky);
  swish(58.85, 1.3, 0.025, 3000, 4000, 1, sky); swish(60.8, 0.5, 0.06, 900, 2400, 0.8, sky, 0.6);

  const buf = await ctx.startRendering();
  return wavBase64(buf);
}

function wavBase64(buf) {
  const ch = buf.numberOfChannels, n = buf.length, bytes = new Uint8Array(44 + n * ch * 2), v = new DataView(bytes.buffer);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) bytes[o + i] = s.charCodeAt(i); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, SR, true); v.setUint32(28, SR * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * ch * 2, true);
  const data = [...Array(ch)].map((_, c) => buf.getChannelData(c));
  let peak = 0; for (const d of data) for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
  const k = peak > 0.98 ? 0.98 / peak : 1;
  let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { v.setInt16(o, Math.max(-1, Math.min(1, data[c][i] * k)) * 32767, true); o += 2; }
  let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
  return btoa(s);
}
