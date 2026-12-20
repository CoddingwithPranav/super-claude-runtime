// ───────────────────────── core: rng, colour, brush, ink ─────────────────────────
const DW = 1920, DH = 1080, FPS = 24;
let K = 1;   // pixels per design unit: 1 at 1920×1080, 2/3 when the machine needs 1280×720
const SK = g => g.setTransform(K, 0, 0, K, 0, 0), ID = g => g.setTransform(1, 0, 0, 1, 0, 0);
function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const ease = { inOut: k => k * k * (3 - 2 * k), out: k => 1 - (1 - k) ** 3, in: k => k ** 3, in2: k => k * k, out2: k => 1 - (1 - k) ** 2 };
const hexc = h => h[0] === '#' ? [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] : h.match(/[\d.]+/g).slice(0, 3).map(Number);
const rgb = a => `rgb(${a.map(v => clamp(Math.round(v), 0, 255)).join(',')})`;
const mix = (a, b, k) => { const A = hexc(a), B = hexc(b); return rgb(A.map((v, i) => lerp(v, B[i], k))); };
const jit = (c, r, amt) => rgb(hexc(c).map(v => v + (r() - 0.5) * amt));
const rgba = (c, a) => { const A = hexc(c); return `rgba(${A.join(',')},${a})`; };
// 1-D value noise, smooth, seeded
function noise1(seed) { const r = rng(seed), v = Array.from({ length: 256 }, r); return x => { const i = Math.floor(x), f = x - i, a = v[i & 255], b = v[(i + 1) & 255]; return lerp(a, b, f * f * (3 - 2 * f)); }; }
const N1 = noise1(7), N2 = noise1(19);

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

// irregular lumpy blob — the basic gouache dab
function blob(g, x, y, rx, ry, fill, r, lumps = 9, rough = 0.28) {
  const pts = [];
  for (let i = 0; i < lumps; i++) { const a = (i / lumps) * Math.PI * 2 + r() * 0.4, k = 1 - rough / 2 + r() * rough; pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  if (fill) g.fillStyle = fill;
  g.beginPath();
  for (let i = 0; i <= lumps; i++) { const p = pts[i % lumps], q = pts[(i + 1) % lumps], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; i === 0 ? g.moveTo(mx, my) : g.quadraticCurveTo(p[0], p[1], mx, my); }
  g.closePath(); g.fill();
}
// dry-brush strokes
function hatch(g, x0, y0, x1, y1, n, colors, r, len = 26, alpha = 0.35, tilt = 0.12, width = 2.2, angle = 0) {
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()), l = len * (0.5 + r()), a = angle + (r() - 0.5) * tilt;
    g.globalAlpha = alpha * (0.4 + r() * 0.6); g.strokeStyle = colors[(r() * colors.length) | 0]; g.lineWidth = 1 + r() * width;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * l * 0.1, y + Math.sin(a) * l * 0.5 + (r() - 0.5) * l * 0.1, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.globalAlpha = 1;
}
// re-dab a painted layer with its own colours (the brushy surface)
function repaint(c, n, size, seed, y0 = 0, y1 = c.height, varK = 0.14, x0 = 0, x1 = c.width) {
  const g = c.getContext('2d'), r = rng(seed), d = g.getImageData(0, 0, c.width, c.height).data;
  for (let i = 0; i < n; i++) {
    const x = (x0 + r() * (x1 - x0)) | 0, y = (y0 + r() * (y1 - y0)) | 0, o = (y * c.width + x) * 4;
    if (d[o + 3] < 250) continue;
    const k = 1 + (r() - 0.5) * varK, s = size * (0.4 + r());
    blob(g, x + s * 0.3, y, s, s * (0.35 + r() * 0.5), `rgb(${Math.min(255, d[o] * k) | 0},${Math.min(255, d[o + 1] * k) | 0},${Math.min(255, d[o + 2] * k) | 0})`, r, 7, 0.6);
  }
}
// paper / canvas tooth
function paperTexture(w, h, seed) {
  const c = makeCanvas(w, h), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  const id = g.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const v = 128 + (r() - 0.5) * 26; d[i] = d[i + 1] = d[i + 2] = v; }
  g.putImageData(id, 0, 0);
  hatch(g, 0, 0, w, h, (w * h) / 220, ['#a0a0a0', '#606060'], r, 9, 0.25, 0.8, 1, 0.3);
  return c;
}

// ── splines + hand ink ──
// closed / open Catmull-Rom through control points; a point [x,y,1] is a hard corner
function spline(pts, closed, seg = 7) {
  const out = [], n = pts.length, P = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const c1 = p1[2] ? p1 : p0, c2 = p2[2] ? p2 : p3;     // a corner flattens its tangents
    const s1 = p1[2] ? 0 : 1, s2 = p2[2] ? 0 : 1;
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      const m1x = s1 * (p2[0] - c1[0]) / 2, m1y = s1 * (p2[1] - c1[1]) / 2, m2x = s2 * (c2[0] - p1[0]) / 2, m2y = s2 * (c2[1] - p1[1]) / 2;
      const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      out.push([h00 * p1[0] + h10 * m1x + h01 * p2[0] + h11 * m2x, h00 * p1[1] + h10 * m1y + h01 * p2[1] + h11 * m2y]);
    }
  }
  if (!closed) out.push(pts[n - 1].slice(0, 2));
  return out;
}
function pathOf(pts) { const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); p.closePath(); return p; }
// A brush-ink line: one filled polygon whose width swells and thins with "pressure"
// and tapers at open ends. seed keeps it identical from drawing to drawing (no boil).
function ink(g, pts, w, col, seed = 1, closed = false, taper = 0.35) {
  const n = pts.length; if (n < 2) return;
  const L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[n - 1] || 1, left = [], right = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const u = L[i] / tot;
    let p = 0.62 + 0.55 * N1(seed * 13.7 + L[i] / 38) - 0.12 * N2(seed * 3.1 + L[i] / 9);
    if (!closed) p *= Math.min(1, (u / taper) ** 0.7, ((1 - u) / taper) ** 0.7) * 0.85 + 0.15;
    const hw = Math.max(0.25, w * p * 0.5);
    left.push([pts[i][0] - dy * hw, pts[i][1] + dx * hw]); right.push([pts[i][0] + dy * hw, pts[i][1] - dx * hw]);
  }
  g.fillStyle = col; g.beginPath(); g.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < n; i++) g.lineTo(left[i][0], left[i][1]);
  for (let i = n - 1; i >= 0; i--) g.lineTo(right[i][0], right[i][1]);
  g.closePath(); g.fill();
  if (closed) { g.beginPath(); g.moveTo(left[n - 1][0], left[n - 1][1]); g.lineTo(left[0][0], left[0][1]); g.lineTo(right[0][0], right[0][1]); g.lineTo(right[n - 1][0], right[n - 1][1]); g.fill(); }
}
// a shape in control points → smooth closed outline points (memoised on the array)
function outline(ctrl) { return ctrl._o || (ctrl._o = spline(ctrl, true, 6)); }
function ellipsePts(cx, cy, rx, ry, n = 14, rot = 0, wob = 0, seed = 1) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, k = 1 + (r() - 0.5) * wob; const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k; out.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); }
  return out;
}
// Cel shading by offset: clip to shape; shadow, then base shifted toward the light,
// then a thin highlight on the light edge. Hard edges, two or three tones.
function cel(g, pts, base, shade, hi, L, s, h = 0) {
  const p = pathOf(pts);
  g.save(); g.clip(p);
  g.fillStyle = shade; g.fill(p);
  if (s !== null) { g.translate(L[0] * s, L[1] * s); g.fillStyle = base; g.fill(p); g.translate(-L[0] * s, -L[1] * s); }
  if (hi && h) {
    const q = new Path2D(); q.rect(-1e4, -1e4, 2e4, 2e4);
    const m = new DOMMatrix().translate(-L[0] * h, -L[1] * h); q.addPath(p, m);
    g.fillStyle = hi; g.fill(q, 'evenodd');
  }
  g.restore();
  return p;
}
