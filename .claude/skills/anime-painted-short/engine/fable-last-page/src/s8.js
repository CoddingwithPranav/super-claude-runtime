// Shot 8 — The Great Bird. The flock pulls together into one colossal bird of
// pages; one enormous wingbeat with real weight; then it tears across the sky
// in a sweeping arc, trailing light, mist and loose paper.
import { W, H, rng, lerp, clamp, smooth, twos, key, canvas, rgrad, vgrad, alpha, mix, TAU, glow, easeIn, easeOut, ease } from './lib.js';
import { dawnBoards, sun } from './dawn.js';
import { birdDrawing, smearDrawing } from './greatbird.js';
import { paperBird, loosePage } from './paper.js';

const O = [1700, 1300];
// the sweep: a cubic through the sky, from centre round to the far upper left
const bez = (p0, p1, p2, p3, u) => { const v = 1 - u; return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]]; };
const ARC = [[960, 450], [1700, 160], [900, -100], [-300, 120]];

function birdAt(t) {
  if (t < 3.8) return { pos: [960, lerp(500, 450, smooth(2.3, 3.0, t)) + (t > 3.2 && t < 3.8 ? key(t, [[3.2, 30], [3.8, 0]], 'out') : 0)], s: 0.5, rot: 0 };
  const u = easeIn(clamp((t - 3.8) / 4.2)) * 0.85 + clamp((t - 3.8) / 4.2) * 0.15;
  const p = bez(...ARC, u), q = bez(...ARC, Math.min(1, u + 0.01));
  return { pos: p, s: lerp(0.5, 0.14, u), rot: Math.atan2(q[1] - p[1], q[0] - p[0]) * 0.35 };
}
function drawingAt(t) {
  if (t < 2.5) return 'glide';
  if (t < 3.15) return 'up';
  if (t < 3.25) return 'smear';
  if (t < 3.9) return 'down';
  const c = Math.floor((t - 3.9) * 12 / 3) % 4;     // flapping on threes as it goes
  return ['glide', 'up', 'glide', 'down'][c];
}

export const shot8 = {
  start: 44, end: 52, bloom: 0.3, vignette: 0.3,
  build() {
    const B = dawnBoards();
    const d = { glide: birdDrawing('glide'), up: birdDrawing('up'), down: birdDrawing('down') };
    d.smear = { c: smearDrawing(d.up.c, d.down.c) };
    // targets for the converging flock, sampled from the glide drawing
    const gc = d.glide.c, data = gc.getContext('2d').getImageData(0, 0, gc.width, gc.height).data, r = rng(801), targets = [];
    while (targets.length < 520) { const x = (r() * gc.width) | 0, y = (r() * gc.height) | 0; if (data[(y * gc.width + x) * 4 + 3] > 200) targets.push([x - O[0], y - O[1]]); }
    const flock = targets.map((tg, i) => ({ tg, from: [r() * 2400 - 240, r() * 1100 - 300], ph: r() * TAU, s: 0.4 + r() * 0.5, seed: i * 7 + 3, arrive: 1.2 + r() * 1.1 }));
    const pages = Array.from({ length: 160 }, (_, i) => ({ ang: r() * TAU, sp: 300 + r() * 700, s: 0.6 + r() * 1.0, spin: (r() - 0.5) * 8, seed: i + 100, delay: r() * 0.4 }));
    return { ...B, d, flock, pages };
  },
  draw(g, t, B) {
    const tt = twos(t);
    const shake = t > 3.2 && t < 3.45 ? (Math.floor(t * 24) % 2 ? 12 : -12) : 0;
    g.save(); g.translate(shake * 0.6, shake);
    // the sky, the camera tilted up: the sea sits low, the sun low at left
    const S = 0.85;
    g.drawImage(B.sky, -100, -60, 2400 * S, 1100 * S);
    sun(g, 780, 650, 1.15);
    g.drawImage(B.cumulus, -100, 70, 2400 * S, 1100 * S);
    g.drawImage(B.sea, -100, 150, 2400 * S, 1100 * S);
    g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rgrad(g, 780, 650, 0, 1300, [[0, 'rgba(255,210,140,0.45)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, H); g.restore();

    const b = birdAt(tt), dn = drawingAt(tt), spr = B.d[dn];
    // the trail of light, mist and loose paper behind the sweep
    if (t > 3.8) {
      const pts = []; for (let k = 0; k < 40; k++) { const tk = t - k * 0.045; if (tk < 3.8) break; pts.push(birdAt(tk).pos); }
      g.save(); g.globalCompositeOperation = 'screen'; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [w, a, bl] of [[160, 0.18, 30], [70, 0.35, 12], [18, 0.8, 3]]) {
        g.filter = `blur(${bl}px)`; g.strokeStyle = `rgba(255,236,190,${a})`; g.lineWidth = w * b.s / 0.5;
        g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] - 60, p[1] + 40) : g.moveTo(p[0] - 60, p[1] + 40)); g.stroke();
      }
      g.filter = 'none'; g.restore();
      const r = rng(5);
      for (let i = 0; i < 70; i++) { const age = r() * 1.6, tk = t - age; if (tk < 3.8) continue; const p = birdAt(tk).pos; const x = p[0] - 80 + (r() - 0.5) * 200 + age * 60, y = p[1] + 60 + age * age * 90 + (r() - 0.5) * 120; loosePage(g, x, y, (0.3 + r() * 0.5) * (1 - age * 0.3), tt * (r() - 0.5) * 6, tt * 5 + i, i + 300, { tint: '#fff0cc', line: '#8a5a3a' }); }
    }
    // the bird itself, warm-tinted by the low sun and rimmed in gold
    const appear = t < 2.3 ? smooth(1.5, 2.3, t) : 1;
    if (appear > 0) {
      g.save(); g.globalAlpha = appear; g.translate(b.pos[0], b.pos[1]); g.rotate(b.rot); g.scale(b.s, b.s);
      g.drawImage(spr.c, -O[0], -O[1]);
      g.globalCompositeOperation = 'source-atop';
      g.restore();
      // rim glow on the bird's silhouette, toward the sun
      g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.25 * appear; g.filter = 'blur(18px)'; g.translate(b.pos[0], b.pos[1]); g.rotate(b.rot); g.scale(b.s, b.s); g.drawImage(spr.c, -O[0], -O[1]); g.restore();
    }
    // the flock converging into it
    if (t < 2.5) for (const p of B.flock) {
      const k = clamp(tt / p.arrive), e = easeOut(k) * 0.85 + k * 0.15;
      if (k >= 1 && t > 2.3) continue;
      const tx = b.pos[0] + p.tg[0] * b.s, ty = b.pos[1] + p.tg[1] * b.s;
      const sw = Math.sin(tt * 2 + p.ph) * 120 * (1 - e);
      const x = lerp(p.from[0], tx, e) + sw, y = lerp(p.from[1], ty, e) + Math.cos(tt * 2 + p.ph) * 60 * (1 - e);
      const a = clamp(1 - (k - 0.9) * 10) * (1 - appear * 0.6);
      if (a <= 0) continue;
      g.save(); g.globalAlpha = a; paperBird(g, x, y, p.s * lerp(1, 0.6, e), Math.sin(tt * 15 + p.ph) > 0 ? 1 : -0.6, Math.atan2(ty - p.from[1], tx - p.from[0]), p.seed, { tint: '#fff0cc', shade: '#d8a070', line: '#6a4030', writing: false }); g.restore();
    }
    // the downstroke throws pages off the wings
    if (t > 3.2) for (const p of B.pages) {
      const a = tt - 3.2 - p.delay * 0.3; if (a < 0 || a > 3) continue;
      const x = 960 + Math.cos(p.ang) * p.sp * a, y = 470 + Math.sin(p.ang) * p.sp * a * 0.6 + a * a * 60;
      loosePage(g, x, y, p.s, p.spin * a, a * 6 + p.seed, p.seed, { tint: '#fff2d0', line: '#8a5a3a' });
    }
    // the wingbeat's gust: a pale pressure wave across the sky
    if (t > 3.2 && t < 4.4) { const k = (t - 3.2) / 1.2; g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(16px)'; g.strokeStyle = `rgba(255,244,220,${(1 - k) * 0.55})`; g.lineWidth = 60; g.beginPath(); g.ellipse(960, 520, 200 + k * 1400, 60 + k * 380, 0, 0, TAU); g.stroke(); g.filter = 'none'; g.restore(); }
    g.restore();
  },
};
