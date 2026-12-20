// The sunrise boards shared by shots 7, 8 and 9: gold sky, the sun, the sea of
// clouds lit from the low sun, tall cumulus, and the balcony.
import { rng, lerp, clamp, canvas, vgrad, rgrad, alpha, TAU, glow, dab, mix, noise } from './lib.js';
import { paintSky, paintBalcony } from './env.js';
import { toner, puffs, buf, toCanvas, painterly } from './paint.js';
import { cloudSea } from './s1.js';

export const DAWN_TONE = toner([[0, '#9a6a92'], [0.34, '#c98a8e'], [0.52, '#f0aa7e'], [0.7, '#ffcf8c'], [0.86, '#fff0c4']], 0.04);
const DAWN_SKY = { sky: ['#4a76b8', '#86aede', '#f3c79e', '#ffd894', '#fff0c8'] };

let BOARDS = null;
export function dawnBoards() {
  if (BOARDS) return BOARDS;
  const sky = paintSky(2400, 1100, DAWN_SKY, 701);
  const sea = cloudSea(2400, 1100, 600, DAWN_TONE, '#ffd8a8', [-0.35, -0.8, 0.45], 702, { rim: { c: '#fff6dc', k: 0.85 }, near: 280, hazeK: 0.9 });
  // tall far cumulus towers, lit gold on the sun side
  const cu = buf(2400, 1100), r = rng(703), list = [];
  for (const [cx, base, hgt, wid] of [[300, 610, 330, 260], [1900, 610, 420, 300], [2250, 620, 260, 200], [800, 615, 180, 220]]) {
    for (let i = 0; i < 26; i++) { const u = r(), y = base - u * hgt, w = wid * (1 - u * 0.6); list.push({ x: cx + (r() - 0.5) * w, y, r: 30 + r() * 50 * (1 - u * 0.5), z: 5 - u + r() * 0.1, squash: 0.85, tone: DAWN_TONE, haze: 0.38, hazeCol: '#ffe0b8' }); }
  }
  puffs(cu, list, [-0.5, -0.6, 0.5], { seed: 704, rough: 0.16, bump: 0.25, rim: { c: '#fff8e4', k: 0.8 } });
  const cumulus = painterly(toCanvas(cu), [{ size: 5, n: 14000, steps: 3, alpha: 0.55, len: 1.5, edge: 40 }], 705, { fieldBlur: 3 });
  const ledge = paintLedge(2000, 260, 706, { top: 16 });
  BOARDS = { sky, sea, cumulus, ledge };
  return BOARDS;
}

export function sun(g, x, y, k = 1) {
  glow(g, x, y, 1000 * k, '#ffc878', 0.38, 'screen');
  glow(g, x, y, 300 * k, '#fff0c0', 0.5, 'screen');
  g.fillStyle = '#fffcf0'; g.beginPath(); g.arc(x, y, 44 * k, 0, TAU); g.fill();
  glow(g, x, y, 90 * k, '#ffffff', 0.55, 'screen');
}

// Wind-whipped grass tufts growing from the stone joints.
export function windGrass(g, t, seed, tufts, o = {}) {
  const r = rng(seed), tt = Math.floor(t * 8) / 8;
  for (const [x, y, s] of tufts) {
    for (let i = 0; i < 14; i++) {
      const l = (30 + r() * 50) * s, base = -Math.PI / 2 + (r() - 0.5) * 0.6, whip = (o.wind ?? 1) * (0.55 + 0.35 * Math.sin(tt * 7 + i * 1.7 + x)) * (0.6 + r() * 0.5);
      const pts = []; let px = x + (r() - 0.5) * 14 * s, py = y;
      for (let k = 0; k <= 6; k++) { const u = k / 6, a = base + whip * u * u * 1.4 * (o.dir ?? 1); pts.push([px, py]); px += Math.cos(a) * l / 6; py += Math.sin(a) * l / 6; }
      g.strokeStyle = mix(o.dark ?? '#5a6a2a', o.lit ?? '#e4d27a', r()); g.lineWidth = 2 * s; g.lineCap = 'round';
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke();
    }
  }
}

// The balcony floor in perspective: slabs narrowing toward the parapet edge.
export function paintLedge(w, h, seed, o = {}) {
  const c = canvas(w, h), g = c.getContext('2d'), r = rng(seed);
  const vpX = o.vpX ?? w * 0.55, vpY = o.vpY ?? -900, top = o.top ?? 0;
  const stone = ['#d4ac90', '#c09884', '#b08a80', '#cfa08a'], line = '#5a3a34';
  const rows = 7;
  for (let i = 0; i < rows; i++) {
    const y0 = top + (h - top) * Math.pow(i / rows, 1.7), y1 = top + (h - top) * Math.pow((i + 1) / rows, 1.7);
    const k0 = (y0 - vpY) / (h - vpY), k1 = (y1 - vpY) / (h - vpY), cw = 260;
    for (let j = -12; j < 12; j++) {
      const off = (i % 2) * 0.5, xa = vpX + (j + off) * cw * k0, xb = vpX + (j + off + 1) * cw * k0, xc = vpX + (j + off + 1) * cw * k1, xd = vpX + (j + off) * cw * k1;
      if (xb < -50 || xa > w + 50) continue;
      const P = [[xa + 1, y0 + 1], [xb - 1, y0 + 1], [xc - 1, y1 - 1], [xd + 1, y1 - 1]];
      g.fillStyle = stone[(r() * 4) | 0]; g.beginPath(); g.moveTo(...P[0]); for (const p of P) g.lineTo(...p); g.closePath(); g.fill();
      g.save(); g.clip();
      for (let q = 0; q < 26; q++) { const x = lerp(xa, xb, r()), y = lerp(y0, y1, r()); g.strokeStyle = alpha(r() < 0.5 ? '#f6d8b0' : '#8a6a70', 0.25); g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + r() * 60, y + (r() - 0.5) * 4); g.stroke(); }
      g.fillStyle = alpha('#fff0d0', 0.3); g.fillRect(Math.min(xa, xd), y0, Math.abs(xb - xa) + 40, 2.5);
      g.restore();
      g.strokeStyle = line; g.lineWidth = 1.4; g.beginPath(); g.moveTo(...P[0]); for (const p of P) g.lineTo(...p); g.closePath(); g.stroke();
      if (r() < 0.6) for (let m = 0; m < 14; m++) dab(g, lerp(xd, xc, r()), y1 + (r() - 0.5) * 3, 2 + r() * 5, 1.5 + r() * 2.5, mix('#7c9a40', '#c4c86a', r()), r, 6, 0.6);
    }
  }
  // the parapet lip at the far edge, sunlit
  g.fillStyle = '#e8c09a'; g.fillRect(0, top - 14, w, 16); g.fillStyle = '#fff0c8'; g.fillRect(0, top - 14, w, 4);
  g.strokeStyle = line; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, top + 2); g.lineTo(w, top + 2); g.stroke();
  return painterly(c, [{ size: 3, n: 16000, steps: 2, alpha: 0.45, len: 1.3, edge: 35 }], seed + 1, { flow: 0, fieldBlur: 2 });
}
