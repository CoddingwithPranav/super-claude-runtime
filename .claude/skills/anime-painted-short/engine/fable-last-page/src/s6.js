// Shot 6 — The Pages Burst. Every book flies open; pages tear free and fold into
// birds on hard drawn frames. Then straight up the stairwell: the flock spirals
// toward the dome, the old shutters break, and the first gold light crashes down.
import { W, H, rng, lerp, clamp, smooth, twos, key, noise, canvas, spline, ink, cel, fillPts, pathOf, dab, bristle, vgrad, rgrad, alpha, mix, TAU, glow, easeIn, easeOut } from './lib.js';
import { hallBoard, lanternPool } from './hall.js';
import { book } from './env.js';
import { painterly } from './paint.js';
import { paperBird, loosePage } from './paper.js';
import { drawLantern } from './fox.js';
import { foxAt, drawHallFox } from './s2.js';

// ---- the stairwell, looking straight up ----
const CX = W / 2, CY = H * 0.46;
function paintStairwell() {
  const S = 2400, c = canvas(S, S), g = c.getContext('2d'), r = rng(611), o = S / 2;
  g.fillStyle = '#0d0c1c'; g.fillRect(0, 0, S, S);
  const rings = 7; let R = 1650;
  for (let i = 0; i < rings; i++) {
    const R2 = R * 0.66, k = i / rings;
    // the wall band: books standing radially, their spines facing the centre
    let a = r() * 0.1;
    while (a < TAU) {
      const bw = (14 + r() * 26) / R * 1.0 * (1.3 - k * 0.4), a1 = a + bw;
      const inner = R2 * (1.02 + r() * 0.04), outer = R * (0.82 + r() * 0.06);
      const col = mix(mix(['#7d3a2e', '#4d5c3a', '#2f4260', '#8c6a38', '#5d3a4c', '#6b4c3c', '#3c4e4a', '#9a8662'][(r() * 8) | 0], '#cbb995', r() * 0.3), '#20203e', 0.25 + (1 - k) * 0.25);
      const P = [[o + Math.cos(a) * outer, o + Math.sin(a) * outer], [o + Math.cos(a1) * outer, o + Math.sin(a1) * outer], [o + Math.cos(a1) * inner, o + Math.sin(a1) * inner], [o + Math.cos(a) * inner, o + Math.sin(a) * inner]];
      fillPts(g, P, col);
      const m = (a + a1) / 2;
      g.fillStyle = alpha('#d8b878', 0.5); for (const f of [0.12, 0.2, 0.8]) { const rr = lerp(inner, outer, f); g.fillRect(o + Math.cos(m) * rr - 1, o + Math.sin(m) * rr - 1, 2.5, 2.5); }
      ink(g, P, { closed: true, w: 1, color: '#140c0a' });
      a = a1 + (r() < 0.05 ? 0.02 : 0.002);
    }
    // the gallery floor's underside and its railing: a dark wooden ring, balusters as ticks
    g.lineWidth = R * 0.07; g.strokeStyle = '#2a1a14'; g.beginPath(); g.arc(o, o, R2 * 1.0, 0, TAU); g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#6a4630'; g.beginPath(); g.arc(o, o, R2 * 1.035, 0, TAU); g.stroke();
    for (let b = 0; b < 140; b++) { const aa = b / 140 * TAU; ink(g, [[o + Math.cos(aa) * R2 * 0.97, o + Math.sin(aa) * R2 * 0.97], [o + Math.cos(aa) * R2 * 0.9, o + Math.sin(aa) * R2 * 0.9]], { w: 2.5, color: '#1a100c', taper: [0, 0] }); }
    // light falls off toward us: the near rings are darker
    g.fillStyle = `rgba(8,8,24,${0.55 * (1 - k)})`; g.beginPath(); g.arc(o, o, R, 0, TAU); g.arc(o, o, R2, 0, TAU, true); g.fill();
    R = R2;
  }
  // the spiral stair: a pale band of steps winding inward
  for (let s = 0; s < 420; s++) {
    const u = s / 420, a = u * TAU * 4.2 + 0.6, rr = 1500 * Math.pow(0.66, u * 6.3), w = rr * 0.06;
    const p = [[o + Math.cos(a) * rr, o + Math.sin(a) * rr], [o + Math.cos(a + 0.05) * rr, o + Math.sin(a + 0.05) * rr], [o + Math.cos(a + 0.05) * (rr - w), o + Math.sin(a + 0.05) * (rr - w)], [o + Math.cos(a) * (rr - w), o + Math.sin(a) * (rr - w)]];
    fillPts(g, p, s % 2 ? '#3a2a24' : '#2c1e1a'); ink(g, p, { closed: true, w: 0.8, color: '#120a08' });
  }
  return painterly(c, [{ size: 4, n: 40000, steps: 2, alpha: 0.45, len: 1.3, edge: 40 }], 612, { fieldBlur: 2 });
}
function paintDome(open) {
  const S = 520, c = canvas(S, S), g = c.getContext('2d'), r = rng(621), o = S / 2;
  // ribs of the dome's inside and the oculus with its copper shutters
  g.fillStyle = '#1a2030'; g.beginPath(); g.arc(o, o, 250, 0, TAU); g.fill();
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; ink(g, [[o + Math.cos(a) * 250, o + Math.sin(a) * 250], [o + Math.cos(a) * 92, o + Math.sin(a) * 92]], { w: 6, color: '#0c0f18', taper: [0, 0.3] }); }
  if (!open) {
    for (let i = 0; i < 8; i++) {
      const a0 = i / 8 * TAU, a1 = a0 + TAU / 8;
      const P = [[o, o], [o + Math.cos(a0) * 90, o + Math.sin(a0) * 90], [o + Math.cos(a1) * 90, o + Math.sin(a1) * 90]];
      cel(g, P, { base: '#3f6e6c', shade: '#21404a', light: [Math.cos(a0 + 0.4) * 6, Math.sin(a0 + 0.4) * 6], lw: 2, lineColor: '#0b1014' });
      // hairlines of light leaking through the seams
      g.strokeStyle = 'rgba(255,214,140,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(o, o); g.lineTo(o + Math.cos(a0) * 88, o + Math.sin(a0) * 88); g.stroke();
    }
  } else {
    g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(o, o, 92, 0, TAU); g.fill();
    for (let i = 0; i < 8; i++) { // shutters flung back against the dome, foreshortened
      const a0 = i / 8 * TAU + 0.05, a1 = a0 + TAU / 8 - 0.1;
      const P = [[o + Math.cos(a0) * 96, o + Math.sin(a0) * 96], [o + Math.cos(a1) * 96, o + Math.sin(a1) * 96], [o + Math.cos(a1 - 0.08) * 150, o + Math.sin(a1 - 0.08) * 150], [o + Math.cos(a0 + 0.08) * 150, o + Math.sin(a0 + 0.08) * 150]];
      cel(g, P, { base: '#4a7a72', shade: '#22424a', light: [0, 0], lw: 2, lineColor: '#0b1014' });
    }
  }
  return c;
}

// ---- the burst: pages leaving the shelves, folding into birds ----
function burstParticles(n, seed) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const x = 380 + r() * 1500, y = -120 + r() * 760;       // on the board (2200x1000), from the shelves
    out.push({ x, y, vx: (x - 1100) * (0.3 + r() * 0.6) + (r() - 0.5) * 200, vy: -150 - r() * 400, delay: r() * 0.35, fold: 0.35 + r() * 0.6, s: 0.5 + r() * 0.9, seed: (r() * 1e6) | 0, spin: (r() - 0.5) * 6, ph: r() * TAU });
  }
  return out;
}

export const shot6 = {
  start: 32, end: 39, bloom: 0.34, vignette: 0.5,
  build() {
    return { hall: hallBoard(), well: paintStairwell(), domeShut: paintDome(false), domeOpen: paintDome(true), parts: burstParticles(700, 631), flock: burstParticles(900, 632) };
  },
  draw(g, t, B, T) {
    if (t < 2.5) {
      // a) the hall erupts. A hard camera jolt on the burst, then the storm of paper.
      const tt = twos(t), jolt = t < 0.25 ? (Math.floor(t * 24) % 2 ? 9 : -9) : 0;
      const HS = 0.9;
      g.save(); g.translate(jolt, -jolt * 0.5);
      g.drawImage(B.hall.c, -30, -40, 2200 * HS, 1000 * HS);
      // flash of opening covers: a pale band of fanned pages over every shelf for the first frames
      if (tt < 0.5) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = (0.5 - tt) * 0.9; g.fillStyle = '#c8c8f0'; for (let y = 40; y < 640; y += 101) g.fillRect(250, y, 1450, 22); g.restore(); }
      const f = foxAt(7.0); f.carried = false; f.lampFloor = [-130 + 140 * 4.1 - 18 + 62 * 1.6, 692]; f.pose.ears = [-1, -1]; f.pose.ha = -0.6; f.pose.mouth = 0.4;
      lanternPool(g, f.lampFloor[0], f.lampFloor[1] + 40, 1, 0.3);
      drawHallFox(g, f);
      drawLantern(g, f.lampFloor[0], f.lampFloor[1] - 12, 1.45, -0.3, 1, 1.8);
      for (const p of B.parts) {
        const a = tt - p.delay; if (a < 0) continue;
        const x = -30 + (p.x + p.vx * a + Math.sin(a * 3 + p.ph) * 40) * HS, y = -40 + (p.y + p.vy * a + 120 * a * a * -0.3 + Math.cos(a * 2 + p.ph) * 30) * HS;
        // three drawn states, no inbetween: page, half-fold, bird
        const st = a < p.fold ? 0 : a < p.fold + 0.17 ? 1 : 2;
        const s = p.s * (0.9 + a * 0.4);
        if (st === 0) loosePage(g, x, y, s * 1.1, p.spin * a, a * 5 + p.ph, p.seed, { lw: 1 });
        else if (st === 1) { loosePage(g, x, y, s, p.spin * a + 0.5, 1.2, p.seed, { lw: 1 }); ink(g, [[x - 14 * s, y], [x + 14 * s, y - 4 * s]], { w: 1.5, color: '#3a2e2a' }); }
        else paperBird(g, x, y, s * 0.9, Math.sin(tt * 16 + p.ph) > 0 ? 1 : -0.6, -0.5 + Math.sin(p.ph) * 0.4, p.seed, { lw: 1.1, tint: mix('#e8e0cc', '#a8a8d8', 0.35), shade: '#7a7ab0' });
      }
      g.restore();
      return;
    }
    // b) the low angle: straight up the circular stairwell
    const lt = t - 2.5, tt = twos(lt);
    const spin = lt * 0.06, zoom = lerp(1.3, 1.45, smooth(0, 4.5, lt));
    g.save(); g.translate(CX, CY); g.rotate(spin); g.scale(zoom * 0.62, zoom * 0.62); g.drawImage(B.well, -1200, -1200); g.restore();
    const openAt = 2.3, opened = lt >= openAt;
    g.save(); g.translate(CX, CY); g.rotate(spin); g.scale(zoom * 0.62, zoom * 0.62);
    const ringR = 1650 * Math.pow(0.66, 7);
    g.drawImage(opened ? B.domeOpen : B.domeShut, -ringR * 1.25, -ringR * 1.25, ringR * 2.5, ringR * 2.5);
    g.restore();
    // the flock: a rising vortex, birds smaller as they near the dome
    for (const p of B.flock) {
      const u = ((tt * 0.22 + p.delay * 3 + p.fold) % 1), rr = lerp(900, 70, Math.pow(u, 0.8)) * (0.85 + (p.s - 0.5) * 0.3), a = p.ph + u * TAU * 1.6 + tt * 1.2;
      const x = CX + Math.cos(a) * rr * 1.25, y = CY + Math.sin(a) * rr * 0.95, s = lerp(1.6, 0.12, u) * p.s;
      const gold = opened ? clamp((lt - openAt) * 1.5) * (1 - u * 0.4) : 0;
      paperBird(g, x, y, s, Math.sin(tt * 14 + p.ph * 3) > 0 ? 1 : -0.7, a + Math.PI / 2, p.seed, { lw: 1.1, writing: s > 0.6, tint: mix(mix('#e6dcc4', '#8c8cc0', 0.4 * (1 - gold)), '#ffe2a0', gold), shade: mix('#6a6aa0', '#d49a60', gold), line: '#2a2228' });
    }
    if (opened) {
      // gold light crashing down the shaft: a burst at the oculus and long rays outward
      const k = clamp((lt - openAt) / 0.6), kk = easeOut(k);
      g.save(); g.globalCompositeOperation = 'screen';
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * TAU + noise(i, 0, 3) * 0.3 + spin, len = 1400 * kk, w = 0.04 + noise(i, 1, 3) * 0.07;
        g.fillStyle = vgrad(g, CX, CY, CX + Math.cos(a) * len, CY + Math.sin(a) * len, [[0, `rgba(255,226,150,${0.5 * kk})`], [1, 'rgba(255,200,120,0)']]);
        g.beginPath(); g.moveTo(CX, CY); g.lineTo(CX + Math.cos(a - w) * len, CY + Math.sin(a - w) * len); g.lineTo(CX + Math.cos(a + w) * len, CY + Math.sin(a + w) * len); g.closePath(); g.fill();
      }
      glow(g, CX, CY, 520 * kk + 80, '#ffe6a8', 0.9);
      // the copper fragments of the shutters flung outward
      const r = rng(9);
      for (let i = 0; i < 40; i++) { const a = r() * TAU, d = (lt - openAt) * (300 + r() * 600); if (d <= 0) continue; const x = CX + Math.cos(a) * d, y = CY + Math.sin(a) * d; g.fillStyle = '#3f6e6c'; g.save(); g.translate(x, y); g.rotate(d * 0.02 + i); g.fillRect(-4, -2, 8 + r() * 10, 4 + r() * 4); g.restore(); }
      g.restore();
      // the whole frame floods toward gold-white by the cut
      const wash = smooth(3.2, 4.5, lt);
      if (wash > 0) { g.fillStyle = `rgba(255,236,190,${wash * 0.92})`; g.fillRect(0, 0, W, H); }
    }
  },
  post(g, t) { if (t > 2.5) { const k = clamp((t - 2.5) / 2.3); g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = `rgba(255,190,110,${k * 0.5})`; g.fillRect(0, 0, W, H); g.restore(); } },
};
