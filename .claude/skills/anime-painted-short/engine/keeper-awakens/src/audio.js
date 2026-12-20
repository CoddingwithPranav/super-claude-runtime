// ───────────────────────── sound: a small synthesised score and effects, scheduled on film time ─────────────────────────
const Sound = (() => {
  let ac, master, verb, nodes = [], on = true, base = 0, t0 = 0, running = false;
  const N = n => 440 * 2 ** ((n - 69) / 12);
  function init() {
    if (ac) return;
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
    // a long soft reverb from decaying noise
    verb = ac.createConvolver(); const len = ac.sampleRate * 3.2, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
    verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = 0.55; verb.connect(vg).connect(master);
  }
  const keep = n => (nodes.push(n), n);
  function out(gain, wet = 0.4) { const g = ac.createGain(); g.gain.value = gain; g.connect(master); const w = ac.createGain(); w.gain.value = wet; g.connect(w).connect(verb); return keep(g); }
  function noiseBuf(sec) { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  let NB; const noise = (when, dur) => { NB = NB || noiseBuf(4); const s = keep(ac.createBufferSource()); s.buffer = NB; s.loop = true; s.start(when); s.stop(when + dur + 0.1); return s; };
  function env(param, when, a, peak, hold, rel) { param.setValueAtTime(0, when); param.linearRampToValueAtTime(peak, when + a); param.setValueAtTime(peak, when + a + hold); param.exponentialRampToValueAtTime(1e-4, when + a + hold + rel); }
  // instruments
  function piano(when, note, vel = 0.25, dest) {
    for (const [h, a] of [[1, 1], [2, 0.35], [3, 0.12], [4, 0.06]]) {
      const o = keep(ac.createOscillator()), g = ac.createGain(); o.frequency.value = N(note) * h * (1 + (h - 1) * 0.0008);
      env(g.gain, when, 0.006, vel * a, 0, 2.6 / h); o.connect(g).connect(dest); o.start(when); o.stop(when + 3);
    }
  }
  function pad(when, notes, dur, vel, dest, bright = 900) {
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = bright; f.connect(dest);
    for (const n of notes) for (const det of [-6, 5]) {
      const o = keep(ac.createOscillator()), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = N(n); o.detune.value = det;
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vel, when + dur * 0.35); g.gain.linearRampToValueAtTime(vel * 0.8, when + dur * 0.8); g.gain.linearRampToValueAtTime(0, when + dur + 1.2);
      o.connect(g).connect(f); o.start(when); o.stop(when + dur + 1.3);
    }
  }
  function chirp(when, dest, k = 1) {   // a small bird: two or three quick upward sweeps
    for (let i = 0; i < 3; i++) {
      const o = keep(ac.createOscillator()), g = ac.createGain(), w = when + i * 0.09 * k;
      o.frequency.setValueAtTime(2900 + i * 300, w); o.frequency.exponentialRampToValueAtTime(4600 + i * 200, w + 0.06);
      env(g.gain, w, 0.005, 0.05, 0.02, 0.05); o.connect(g).connect(dest); o.start(w); o.stop(w + 0.15);
    }
  }
  function rumble(when, dur, vel, dest, freq = 90) { const s = noise(when, dur), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vel, when + dur * 0.3); g.gain.linearRampToValueAtTime(0, when + dur); s.connect(f).connect(g).connect(dest); }
  function groan(when, dur, dest) {   // old metal under load: a slow, wavering, filtered saw
    const o = keep(ac.createOscillator()), lfo = keep(ac.createOscillator()), lg = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(52, when); o.frequency.linearRampToValueAtTime(41, when + dur);
    lfo.frequency.value = 7; lg.gain.value = 4; lfo.connect(lg).connect(o.frequency);
    f.type = 'bandpass'; f.frequency.setValueAtTime(380, when); f.frequency.linearRampToValueAtTime(240, when + dur); f.Q.value = 4;
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.32, when + 0.5); g.gain.linearRampToValueAtTime(0, when + dur);
    o.connect(f).connect(g).connect(dest); o.start(when); o.stop(when + dur); lfo.start(when); lfo.stop(when + dur);
  }
  function whoosh(when, dur, vel, dest, from = 300, to = 2400) { const s = noise(when, dur), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(from, when); f.frequency.exponentialRampToValueAtTime(to, when + dur * 0.6); f.frequency.exponentialRampToValueAtTime(from * 0.6, when + dur); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vel, when + dur * 0.4); g.gain.linearRampToValueAtTime(0, when + dur); s.connect(f).connect(g).connect(dest); }
  function hum(when, dur, dest, f0 = 220) { const o = keep(ac.createOscillator()), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f0; g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.05, when + 0.6); g.gain.linearRampToValueAtTime(0, when + dur); o.connect(g).connect(dest); o.start(when); o.stop(when + dur); }

  // the cue sheet, in film seconds
  function cues() {
    const C = [];
    const P = (at, fn) => C.push([at, fn]);
    // score: D major, slow chords; the melody enters as the light reaches its face
    const prog = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 55, 59, 62], [45, 52, 57, 61, 64]];
    for (let i = 0; i < 10; i++) P(i * 4, (w, d) => pad(w, prog[i % 4], 4.2, 0.022, d.music, 700 + i * 30));
    const mel = [[20, 74], [21, 76], [22, 78], [24, 76], [25.2, 74], [26.5, 71], [28, 73], [29.2, 74], [31, 78], [32, 81], [33.2, 79], [34.5, 78], [36, 76]];
    for (const [at, n] of mel) P(at, (w, d) => piano(w, n, 0.18, d.music));
    for (let i = 0; i < 3; i++) P(40.5 + i * 4, (w, d) => pad(w, prog[(i + 2) % 4].map(n => n - 12), 4.2, 0.03, d.music, 420));
    // the rise: low strings swell
    for (let i = 0; i < 4; i++) P(48 + i * 3, (w, d) => pad(w, [38, 45, 50, 54, 57].map(n => n + [0, -3, -7, -5][i]), 3.2, 0.02 + i * 0.006, d.music, 500 + i * 250));
    // the launch: the theme, full and bright
    for (let i = 0; i < 4; i++) P(62.5 + i * 3.5, (w, d) => pad(w, prog[i].concat(prog[i].map(n => n + 12)), 3.8, 0.026, d.music, 2400));
    for (const [at, n] of [[63, 78], [64, 81], [65, 83], [66.5, 81], [68, 78], [69.5, 86], [71, 85], [72.5, 83], [74, 81]]) P(at, (w, d) => piano(w, n, 0.26, d.music));
    P(76, (w, d) => pad(w, [50, 57, 62, 66, 69, 74], 6, 0.025, d.music, 1200));
    // effects
    for (const at of [1.5, 3.2, 5.5, 8.8, 11.4, 15.2, 16.0, 17.6, 19.4, 33.5]) P(at, (w, d) => chirp(w, d.sfx, 0.8 + Math.random() * 0.4));
    P(0, (w, d) => whoosh(w, 14, 0.04, d.sfx, 200, 500));                                     // morning air
    for (const [at, f] of [[28.2, 180], [28.6, 200], [29.1, 210], [29.5, 220]]) P(at, (w, d) => hum(w, 0.25, d.sfx, f));
    P(29.6, (w, d) => hum(w, 4, d.sfx, 220)); P(32.6, (w, d) => hum(w, 2.5, d.sfx, 330));
    P(36.2, (w, d) => rumble(w, 4.4, 0.6, d.sfx));                                            // the ground trembles
    P(36.8, (w, d) => { for (let i = 0; i < 14; i++) chirp(w + Math.random() * 1.6, d.sfx, 0.6); whoosh(w, 1.6, 0.12, d.sfx, 800, 3000); });
    P(41.2, (w, d) => groan(w, 2.4, d.sfx)); P(43.6, (w, d) => groan(w, 3.8, d.sfx)); P(47.4, (w, d) => groan(w, 3.2, d.sfx));
    P(40.5, (w, d) => rumble(w, 10, 0.5, d.sfx, 70));
    for (const at of [43.9, 46.9, 49.9]) P(at, (w, d) => whoosh(w, 1.8, 0.1, d.sfx, 400, 900));   // soil pouring
    P(49.9, (w, d) => rumble(w, 1.2, 1, d.sfx, 60));                                          // the foot comes down
    P(58.3, (w, d) => { rumble(w, 4.5, 0.5, d.sfx, 120); whoosh(w, 4.2, 0.1, d.sfx, 300, 1400); });   // ignition builds
    P(59.9, (w, d) => whoosh(w, 2.4, 0.4, d.sfx, 600, 4000));                                // the ring of wind
    P(62.8, (w, d) => { rumble(w, 3, 1, d.sfx, 160); whoosh(w, 3.4, 0.5, d.sfx, 250, 5000); }); // launch
    P(66, (w, d) => whoosh(w, 9, 0.06, d.sfx, 900, 300));
    return C.sort((a, b) => a[0] - b[0]);
  }
  let CUES;
  function stopAll() { for (const n of nodes) { try { n.stop?.(0); n.disconnect?.(); } catch {} } nodes = []; }
  function schedule(from) {
    stopAll(); CUES = CUES || cues();
    const d = { music: out(0.9, 0.5), sfx: out(1, 0.25) };
    const now = ac.currentTime + 0.05;
    base = now - from;
    for (const [at, fn] of CUES) if (at >= from - 0.01) fn(base + at, d);
  }
  return {
    start() { try { init(); ac.resume(); running = true; schedule(0); t0 = 0; } catch (e) { console.warn(e); } },
    seek(t) { if (!running) return; schedule(t); },
    update(t, playing) {
      if (!running) return;
      if (!playing && ac.state === 'running') ac.suspend();
      if (playing && ac.state === 'suspended') { ac.resume(); schedule(t); }
      // drift guard: if film time and audio time disagree by more than a frame or two, re-cue
      if (playing && Math.abs((ac.currentTime - base) - t) > 0.25) schedule(t);
    },
    toggle() { on = !on; if (master) master.gain.value = on ? 0.8 : 0; return on; },
  };
})();
