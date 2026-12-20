// The title, brushed: "Fable 5.5" as real strokes in writing order, each one
// laid down with pressure; the 寓話 seal pressed beside it; one line beneath.
import { spline, alpha, canvas, rng, TAU, clamp, noise } from './lib.js';
import { brush } from './paper.js';

// Strokes in a 1000×300 box, in the order a hand writes them. [points, width]
const S = (pts, w = 1) => [spline(pts, false, 10), w];
export const TITLE = [
  S([[40, 46], [90, 34], [150, 30], [196, 36]], 0.9),                         // F top
  S([[96, 36], [92, 110], [84, 190], [66, 262], [44, 280]], 1.15),            // F stem
  S([[56, 150], [100, 140], [146, 142]], 0.8),                                // F bar
  S([[262, 172], [228, 158], [202, 184], [204, 232], [232, 246], [262, 214], [270, 168], [268, 230], [286, 262], [306, 250]], 0.95),  // a
  S([[352, 40], [344, 130], [338, 210], [340, 258]], 1.1),                   // b stem
  S([[342, 196], [372, 164], [406, 172], [416, 214], [392, 252], [352, 258]], 0.95),                 // b bowl
  S([[466, 34], [458, 130], [456, 214], [468, 256], [492, 258]], 1.05),       // l
  S([[524, 214], [574, 200], [582, 172], [556, 160], [526, 182], [520, 230], [548, 260], [588, 252]], 0.95),  // e
  S([[742, 44], [804, 38], [842, 42]], 0.85),                                 // 5 top
  S([[746, 46], [738, 120]], 1.05),                                           // 5 stem
  S([[738, 122], [784, 110], [826, 130], [838, 184], [812, 240], [762, 262], [722, 248]], 1.05),     // 5 bowl
];
export const DOT = [868, 250];
export const FIVE2 = TITLE.slice(8).map(([pts, w]) => [pts.map(([x, y]) => [x + 182, y]), w]);
export const ALL = [...TITLE, 'dot', ...FIVE2];

// Draw the title written up to progress k (0..1 across all strokes).
export function drawTitle(g, x, y, s, k, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const n = ALL.length, per = 1 / n;
  ALL.forEach((st, i) => {
    const u = clamp((k - i * per) / per);
    if (u <= 0) return;
    if (st === 'dot') { g.fillStyle = '#1a120d'; g.beginPath(); g.ellipse(DOT[0], DOT[1], 11 * Math.min(1, u * 2), 9 * Math.min(1, u * 2), 0.3, 0, TAU); g.fill(); return; }
    const [pts, w] = st;
    brush(g, pts, { w: 25 * w, upto: u < 1 ? 1 - (1 - u) ** 2 : 1, seed: 30 + i, dry: 0.3, taper: [0.05, 0.45], color: o.color ?? '#1a120d' });
  });
  g.restore();
}

// The seal: a red square carved with 寓話, rough-edged, ink uneven.
export function paintSeal(size = 220) {
  const c = canvas(size, size), g = c.getContext('2d'), r = rng(57), m = size * 0.06;
  g.fillStyle = '#b8322a';
  g.beginPath();
  const P = [[m, m], [size - m, m], [size - m, size - m], [m, size - m]];
  for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; for (let k = 0; k <= 10; k++) { const u = k / 10; g.lineTo(a[0] + (b[0] - a[0]) * u + (r() - 0.5) * 4, a[1] + (b[1] - a[1]) * u + (r() - 0.5) * 4); } }
  g.closePath(); g.fill();
  // carved characters: knocked out of the red
  g.globalCompositeOperation = 'destination-out';
  g.font = `900 ${size * 0.4}px "Noto Serif CJK JP", "Noto Serif CJK SC", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('寓', size * 0.5, size * 0.3); g.fillText('話', size * 0.5, size * 0.71);
  g.lineWidth = size * 0.025; g.strokeStyle = '#000'; g.strokeRect(m * 2.1, m * 2.1, size - m * 4.2, size - m * 4.2);
  // the uneven press: specks where the paper did not take the ink
  for (let i = 0; i < 260; i++) { g.globalAlpha = 0.25 + r() * 0.6; g.beginPath(); g.arc(r() * size, r() * size, 0.5 + r() * 2.2, 0, TAU); g.fill(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  return c;
}

// The small line, written with a brush pen: drawn from a serif italic, then
// roughened (ink spread, a slightly wandering baseline) so it reads as written.
export function paintLine(text, px = 44) {
  const w = Math.ceil(px * text.length * 0.56), h = Math.ceil(px * 1.8), c = canvas(w, h), g = c.getContext('2d');
  g.font = `italic 400 ${px}px "Noto Serif", "Liberation Serif", serif`; g.textBaseline = 'middle'; g.fillStyle = '#21160f';
  let x = 6;
  for (const ch of text) { const dy = (noise(x * 0.01, 0, 4) - 0.5) * 3, rot = (noise(x * 0.02, 1, 4) - 0.5) * 0.06; g.save(); g.translate(x, h / 2 + dy); g.rotate(rot); g.fillText(ch, 0, 0); g.restore(); x += g.measureText(ch).width; }
  // brush it: warp every stroke by a slow noise field, thicken where the pen paused,
  // and let the ink density wander so no two letters are the same grey
  const src = g.getImageData(0, 0, w, h).data, s = canvas(w, h), sg = s.getContext('2d'), img = sg.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
    const dx = (noise(xx * 0.06, y * 0.06, 9) - 0.5) * 3.2, dy = (noise(xx * 0.06, y * 0.06, 19) - 0.5) * 3.2;
    const sx = Math.round(xx + dx), sy = Math.round(y + dy);
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
    let a = src[(sy * w + sx) * 4 + 3];
    // a little spread: neighbours bleed in
    if (a < 140) { const n = Math.max(src[(sy * w + Math.min(w - 1, sx + 1)) * 4 + 3], src[(Math.min(h - 1, sy + 1) * w + sx) * 4 + 3]); a = Math.max(a, n * 0.55); }
    const dens = 0.72 + noise(xx * 0.012, 0, 31) * 0.4 - (noise(xx * 0.5, y * 0.5, 7) > 0.78 ? 0.35 : 0);
    const q = (y * w + xx) * 4; d[q] = 33; d[q + 1] = 22; d[q + 2] = 15; d[q + 3] = Math.min(255, a * dens * 1.1);
  }
  sg.putImageData(img, 0, 0);
  return { c: s, w: x + 6 };
}
