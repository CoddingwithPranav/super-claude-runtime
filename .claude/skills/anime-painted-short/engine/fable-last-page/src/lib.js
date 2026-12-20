// Core drawing kit for "The Last Page".
// Everything is deterministic: a frame is a pure function of time, and every
// random choice is seeded, so a held drawing never boils by accident.

export const W = 1920, H = 816, FPS = 24;

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const easeOut = k => 1 - (1 - k) ** 3;
export const easeIn = k => k ** 3;
export const ease = k => k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
export const TAU = Math.PI * 2;

// Hand-drawn timing: drawings change on twos (12 per second) or threes (8).
export const twos = t => Math.floor(t * 12 + 1e-6) / 12;
export const threes = t => Math.floor(t * 8 + 1e-6) / 8;

// Keyed values with anime spacing: a hold, then a quick move that slows into
// the next key. keys = [[time, value], ...]; value may be a number or an array.
export function key(t, keys, shape = 'out') {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a] = keys[i], [t1, b] = keys[i + 1];
    if (t <= t1) {
      let k = (t - t0) / (t1 - t0);
      k = shape === 'out' ? easeOut(k) : shape === 'in' ? easeIn(k) : shape === 'lin' ? k : ease(k);
      return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], k)) : lerp(a, b, k);
    }
  }
  return keys[keys.length - 1][1];
}

// ---------- noise ----------
function hash2(x, y, s) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function noise(x, y = 0, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
export function fbm(x, y = 0, s = 0, oct = 4) { let v = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { v += noise(x * f, y * f, s + i * 17) * a; n += a; a *= 0.5; f *= 2.03; } return v / n; }

// ---------- colour ----------
const cache = new Map();
export function rgb(c) {
  if (Array.isArray(c)) return c;
  if (cache.has(c)) return cache.get(c);
  let v;
  if (c[0] === '#') v = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  else v = c.match(/[\d.]+/g).slice(0, 3).map(Number);
  cache.set(c, v); return v;
}
export const css = (a, al = 1) => al >= 1 ? `rgb(${a.map(v => Math.round(clamp(v, 0, 255))).join(',')})` : `rgba(${a.map(v => Math.round(clamp(v, 0, 255))).join(',')},${al})`;
export const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return css(A.map((v, i) => lerp(v, B[i], k))); };
export const mixA = (a, b, k) => { const A = rgb(a), B = rgb(b); return A.map((v, i) => lerp(v, B[i], k)); };
export const jit = (c, r, amt, al = 1) => css(rgb(c).map(v => v + (r() - 0.5) * amt), al);
export const shadeC = (c, k) => css(rgb(c).map(v => v * k));
export const alpha = (c, a) => css(rgb(c), a);

// ---------- canvases ----------
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
export const ctx2 = c => c.getContext('2d', { willReadFrequently: false });

// ---------- curves ----------
// Catmull-Rom through points -> dense polyline.
export function spline(pts, closed = false, per = 8) {
  const out = [], n = pts.length;
  const P = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
export function pathOf(g, pts, closed = true) {
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  if (closed) g.closePath();
}
export function fillPts(g, pts, color) { g.fillStyle = color; pathOf(g, pts); g.fill(); }
export function lengthOf(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
export function xform(pts, x, y, s = 1, a = 0, sy = s) { const c = Math.cos(a), si = Math.sin(a); return pts.map(([px, py]) => [x + (px * s) * c - (py * sy) * si, y + (px * s) * si + (py * sy) * c]); }
export function translate(pts, dx, dy) { return pts.map(([x, y]) => [x + dx, y + dy]); }

// The ink line: a filled ribbon whose width follows pen pressure.
// opts: w (px), taper ([start,end] fraction lengths), closed, seed, color,
// heavy (direction [x,y] where the line thickens — the shadow side), upto (0..1 drawn portion).
export function ink(g, pts, o = {}) {
  const w = o.w ?? 2, closed = o.closed ?? false, seed = o.seed ?? 1, n = pts.length;
  if (n < 2) return;
  const taper = o.taper ?? (closed ? [0, 0] : [0.18, 0.25]);
  const cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = cum[n - 1] || 1, upto = (o.upto ?? 1) * L;
  const left = [], right = [];
  for (let i = 0; i < n; i++) {
    if (cum[i] > upto) break;
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const nx = -ty, ny = tx, u = cum[i] / L;
    let p = 1;
    if (!closed) { if (taper[0] > 0) p *= Math.min(1, u / taper[0]) ** 0.7; if (taper[1] > 0) p *= Math.min(1, (1 - u) / taper[1]) ** 0.7; }
    p *= 0.78 + 0.44 * noise(cum[i] * 0.025, 0, seed);
    if (o.heavy) p *= 1 + 0.9 * Math.max(0, nx * o.heavy[0] + ny * o.heavy[1]);
    const hw = Math.max(0.15, (w * p) / 2);
    left.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]); right.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
  }
  if (left.length < 2) return;
  g.fillStyle = o.color ?? '#2a1812';
  g.beginPath(); g.moveTo(left[0][0], left[0][1]);
  for (const p of left) g.lineTo(p[0], p[1]);
  for (let i = right.length - 1; i >= 0; i--) g.lineTo(right[i][0], right[i][1]);
  g.closePath(); g.fill();
}

// A cel-coloured shape: flat base, a hard-edged shadow made by subtracting the
// shape shifted toward the light, then the ink line.
export function cel(g, pts, o) {
  g.save();
  pathOf(g, pts); g.clip();
  g.fillStyle = o.shade ?? o.base; g.fill();
  if (o.shade) { const [lx, ly] = o.light ?? [-6, -6]; fillPts(g, translate(pts, lx, ly), o.base); }
  if (o.extra) o.extra(g);
  g.restore();
  if (o.line !== false) ink(g, pts, { closed: true, w: o.lw ?? 2.2, color: o.lineColor ?? '#2a1812', seed: o.seed ?? 3, heavy: o.heavy ?? [0.5, 0.8] });
}

// ---------- gouache ----------
// An irregular dab: the basic brush mark of the backgrounds.
export function dab(g, x, y, rx, ry, color, r, lumps = 8, rough = 0.35, rot = 0) {
  g.fillStyle = color; g.beginPath();
  const c = Math.cos(rot), s = Math.sin(rot), P = [];
  for (let i = 0; i < lumps; i++) { const a = (i / lumps) * TAU + r() * 0.5, k = 1 - rough / 2 + r() * rough, px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k; P.push([x + px * c - py * s, y + px * s + py * c]); }
  for (let i = 0; i <= lumps; i++) { const p = P[i % lumps], q = P[(i + 1) % lumps]; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; i === 0 ? g.moveTo(mx, my) : g.quadraticCurveTo(p[0], p[1], mx, my); }
  g.closePath(); g.fill();
}
// Dry-brush: short bristle strokes in a direction.
export function bristle(g, x, y, len, ang, wid, color, r, alpha = 0.5, hairs = 5) {
  const c = Math.cos(ang), s = Math.sin(ang), nx = -s, ny = c;
  g.strokeStyle = color; g.lineCap = 'round';
  for (let h = 0; h < hairs; h++) {
    const o = (h / (hairs - 1 || 1) - 0.5) * wid, l = len * (0.55 + r() * 0.45);
    g.globalAlpha = alpha * (0.35 + r() * 0.65); g.lineWidth = 0.8 + r() * 1.6;
    const sx = x + nx * o + c * r() * len * 0.15, sy = y + ny * o + s * r() * len * 0.15;
    g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + c * l * 0.5 + nx * (r() - 0.5) * 3, sy + s * l * 0.5 + ny * (r() - 0.5) * 3, sx + c * l, sy + s * l); g.stroke();
  }
  g.globalAlpha = 1;
}
// Re-dab a painted canvas with its own colours: breaks smooth fills into paint.
export function repaint(c, n, size, seed, region = null, var_ = 0.1) {
  const g = c.getContext('2d'), r = rng(seed), img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  const [x0, y0, x1, y1] = region ?? [0, 0, c.width, c.height];
  for (let i = 0; i < n; i++) {
    const x = (x0 + r() * (x1 - x0)) | 0, y = (y0 + r() * (y1 - y0)) | 0;
    if (x < 0 || y < 0 || x >= c.width || y >= c.height) continue;
    const o = (y * c.width + x) * 4; if (d[o + 3] < 250) continue;
    const k = 1 + (r() - 0.5) * var_;
    g.globalAlpha = 0.55 + r() * 0.45;
    dab(g, x, y, size * (0.5 + r()), size * (0.3 + r() * 0.6), `rgb(${Math.min(255, d[o] * k) | 0},${Math.min(255, d[o + 1] * k) | 0},${Math.min(255, d[o + 2] * k) | 0})`, r, 7, 0.55, r() * TAU);
  }
  g.globalAlpha = 1;
}
// Gouache surface over everything already painted: a soft multiply of noise so
// flat areas carry the unevenness of hand-mixed paint.
export function paintTexture(c, seed, amt = 0.08, scale = 0.012) {
  const g = c.getContext('2d'), img = g.getImageData(0, 0, c.width, c.height), d = img.data, w = c.width;
  for (let y = 0; y < c.height; y += 1) for (let x = 0; x < w; x += 1) {
    const o = (y * w + x) * 4; if (!d[o + 3]) continue;
    const n = fbm(x * scale, y * scale, seed, 3) - 0.5, f = (noise(x * 0.35, y * 0.35, seed + 9) - 0.5) * 0.35;
    const k = 1 + (n + f) * amt * 2;
    d[o] = clamp(d[o] * k, 0, 255); d[o + 1] = clamp(d[o + 1] * k, 0, 255); d[o + 2] = clamp(d[o + 2] * (k * 0.98 + 0.02), 0, 255);
  }
  g.putImageData(img, 0, 0);
}

export function vgrad(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); for (const [k, c] of stops) gr.addColorStop(k, c); return gr; }
export function rgrad(g, x, y, r0, r1, stops) { const gr = g.createRadialGradient(x, y, r0, x, y, r1); for (const [k, c] of stops) gr.addColorStop(k, c); return gr; }
export function glow(g, x, y, r, color, a = 1, op = 'lighter') {
  const C = rgb(color); g.save(); g.globalCompositeOperation = op;
  g.fillStyle = rgrad(g, x, y, 0, r, [[0, css(C, a)], [0.25, css(C, a * 0.45)], [0.6, css(C, a * 0.12)], [1, css(C, 0)]]);
  g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}

// A sprite drawn once at a given scale, reused while its drawing is held.
export function memo(fn) { const m = new Map(); return (k, ...a) => { if (!m.has(k)) m.set(k, fn(...a)); return m.get(k); }; }
