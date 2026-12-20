// The reading hall at night, shared by shots 2, 5 and 6: one painted board,
// graded into moonlight, with the shaft and the lantern pool laid on per frame.
import { rng, lerp, clamp, canvas, vgrad, rgrad, alpha, TAU, noise } from './lib.js';
import { paintHall } from './env.js';
import { painterly } from './paint.js';

let HALL = null;
export function hallBoard() {
  if (HALL) return HALL;
  const { c: raw, floorY } = paintHall(301);
  const c = painterly(raw, [{ size: 5, n: 30000, steps: 2, alpha: 0.5, len: 1.3, edge: 45 }, { size: 2.5, n: 40000, steps: 2, alpha: 0.55, len: 1.2, edge: 35 }], 302, { flow: Math.PI / 2, fieldBlur: 2 });
  const g = c.getContext('2d');
  // night: a deep blue multiply, heavier toward the dark of the upper stacks
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = vgrad(g, 0, 0, 0, 1000, [[0, '#14163a'], [0.35, '#2a2e62'], [0.7, '#4a4e8a'], [1, '#5a5a90']]); g.fillRect(0, 0, 2200, 1000);
  g.fillStyle = rgrad(g, 1100, 650, 200, 1300, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(70,70,110,1)']]); g.fillRect(0, 0, 2200, 1000);
  g.globalCompositeOperation = 'source-over';
  // fog of darkness up in the stacks
  g.fillStyle = vgrad(g, 0, 0, 0, 520, [[0, 'rgba(6,6,18,0.92)'], [1, 'rgba(6,6,18,0)']]); g.fillRect(0, 0, 2200, 520);
  // the moonlit patch where the shaft meets the floor and the shelves it crosses
  const shaft = moonShaft();
  g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.55; g.drawImage(shaft, 0, 0); g.globalAlpha = 1;
  g.fillStyle = rgrad(g, 570, 830, 10, 260, [[0, 'rgba(150,170,230,0.55)'], [1, 'rgba(150,170,230,0)']]);
  g.save(); g.translate(570, 830); g.scale(1, 0.32); g.translate(-570, -830); g.fillRect(170, 600, 800, 460); g.restore();
  g.globalCompositeOperation = 'source-over';
  HALL = { c, floorY, shaft };
  return HALL;
}

// A shaft of moonlight from a high window, upper right, falling to the floor at ~x 900.
export function moonShaft() {
  const c = canvas(2200, 1000), g = c.getContext('2d');
  g.filter = 'blur(14px)';
  const grad = vgrad(g, 1500, -40, 900, 840, [[0, 'rgba(170,185,240,0.55)'], [0.6, 'rgba(150,170,230,0.32)'], [1, 'rgba(140,160,225,0.12)']]);
  g.fillStyle = grad; g.beginPath(); g.moveTo(1120, -60); g.lineTo(1340, -60); g.lineTo(720, 850); g.lineTo(420, 850); g.closePath(); g.fill();
  g.filter = 'blur(4px)'; g.fillStyle = 'rgba(200,210,250,0.12)'; g.beginPath(); g.moveTo(1180, -60); g.lineTo(1260, -60); g.lineTo(620, 850); g.lineTo(520, 850); g.closePath(); g.fill();
  g.filter = 'none';
  return c;
}

// Dust adrift in the shaft. Moves on twos; bright only inside the beam.
export function dust(g, t, seed, n = 160, o = {}) {
  const r = rng(seed), tt = Math.floor(t * 12) / 12;
  for (let i = 0; i < n; i++) {
    const u = r(), along = (r() + tt * 0.01 * (0.5 + r())) % 1;
    const cx = lerp(1230, 570, along), cy = lerp(-40, 840, along), wdt = lerp(110, 150, along);
    const x = cx + (u - 0.5) * 2 * wdt + Math.sin(tt * 0.7 + i) * 10, y = cy + Math.cos(tt * 0.5 + i * 1.3) * 12 + (o.fall ?? 0) * tt * 40;
    const s = 0.8 + r() * 1.8, a = (0.25 + r() * 0.5) * (1 - Math.abs(u - 0.5) * 1.6);
    if (a <= 0) continue;
    g.fillStyle = `rgba(220,226,255,${a})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
  }
}

// The lantern's light on the world: warm pool on the floor, warm wash on the nearby shelves.
export function lanternPool(g, x, y, k, flick = 0) {
  const R = 380 * k * (1 + flick * 0.04);
  g.save(); g.globalCompositeOperation = 'screen';
  g.fillStyle = rgrad(g, x, y, 0, R, [[0, `rgba(255,170,80,${0.55 * k})`], [0.3, `rgba(220,120,50,${0.22 * k})`], [1, 'rgba(120,50,20,0)']]); g.fillRect(x - R, y - R, R * 2, R * 2);
  g.translate(x, y + 10); g.scale(1, 0.3);
  g.fillStyle = rgrad(g, 0, 0, 0, R * 0.8, [[0, `rgba(255,190,110,${0.5 * k})`], [1, 'rgba(255,160,80,0)']]); g.fillRect(-R, -R, R * 2, R * 2);
  g.restore();
}
export const flickerAt = t => (noise(Math.floor(t * 12) * 0.7, 0, 5) - 0.5);
