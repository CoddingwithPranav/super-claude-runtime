// Pen: the 2D drawing helpers the spec's creature template is written against (line, poly, ell, dot, stroke,
// shadedFill, inkRing, clip, arc) plus the free functions it uses (curve, ellPts, mul, rad, thickAngle, INK).
// Every character card and creature sprite is drawn with these, so the whole cast shares one ink.

export const INK = '#241726';
export const rad = (d) => (d * Math.PI) / 180;
export const LIGHT = rad(-120); // light from the upper left

const hex = (c) => { const n = parseInt(c.slice(1), 16); return c.length === 4 ? [((n >> 8) & 15) * 17, ((n >> 4) & 15) * 17, (n & 15) * 17] : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
/** Multiply a colour per channel: mul('#a07050', [.7,.7,.75]) is its shade. A number multiplies all three. */
export const mul = (c, k) => { const [r, g, b] = hex(c); const m = typeof k === 'number' ? [k, k, k] : k; return toHex(r * m[0], g * m[1], b * m[2]); };
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
export const rgba = (c, a) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };

/** Quadratic Bezier a -> c with control b, as n+1 points. */
export const curve = (a, b, c, n = 12) => {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]); }
  return out;
};
/** Points on an ellipse from a0 to a1 degrees, rotated by rot degrees, n segments. */
export const ellPts = (cx, cy, rx, ry, a0 = 0, a1 = 360, rot = 0, n = 32) => {
  const out = [], r = rad(rot), cr = Math.cos(r), sr = Math.sin(r);
  for (let i = 0; i <= n; i++) { const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a); out.push([cx + x * cr - y * sr, cy + x * sr + y * cr]); }
  return out;
};
/** Ink is thicker on the side facing away from the light: a width multiplier from a segment's outward normal. */
export const thickAngle = (light = LIGHT) => (normal) => 0.78 + 0.62 * Math.max(0, -Math.cos(normal - light));
/** A superellipse blob, the bean head and body shape. egg > 0 widens the bottom; jit is per-seed asymmetry. */
export const blob = (cx, cy, rx, ry, { n = 2.4, egg = 0.08, seed = 1, jit = 0.025, rot = 0, steps = 72 } = {}) => {
  const out = [], r = rad(rot), cr = Math.cos(r), sr = Math.sin(r);
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const k = 1 + jit * Math.sin(a * 2 + seed * 1.7) + jit * 0.6 * Math.sin(a * 3 + seed * 3.1);
    let x = Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * rx * k * (1 + egg * s), y = Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * ry * k;
    out.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
  }
  return out;
};

export class Pen {
  constructor(g) { this.g = g; g.lineCap = 'round'; g.lineJoin = 'round'; }
  path(pts, close = false) { const g = this.g; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath(); }
  /** A thick limb: ink underlay, colour on top (the spec's "thick inked limbs"). */
  line(pts, col, w, ink = 5) {
    const g = this.g;
    if (ink > 0) { this.path(pts); g.strokeStyle = INK; g.lineWidth = w + ink * 2; g.stroke(); }
    this.path(pts); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  }
  /** A plain stroke, ink by default. */
  stroke(pts, w = 4, col = INK) { const g = this.g; this.path(pts); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
  /** A tapered stroke (brows, hair strands): w0 at the start, w1 at the end. */
  taper(pts, w0, w1, col = INK) { const g = this.g; g.fillStyle = col; for (let i = 0; i < pts.length - 1; i++) { const t = i / (pts.length - 1); g.lineWidth = w0 + (w1 - w0) * t; g.strokeStyle = col; g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke(); } }
  poly(pts, fill, ink = 5) { const g = this.g; this.path(pts, true); if (fill) { g.fillStyle = fill; g.fill(); } if (ink > 0) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(); } }
  ell(x, y, rx, ry, fill, ink = 5, rot = 0) { const g = this.g; g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rad(rot), 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (ink > 0) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(); } }
  dot(x, y, r, col = INK) { const g = this.g; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); }
  /** Elliptical arc stroke from a0 to a1 degrees. */
  arc(x, y, rx, ry, a0, a1, w = 4, col = INK) { const g = this.g; g.beginPath(); g.ellipse(x, y, rx, ry, 0, rad(a0), rad(a1)); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
  /** Base colour plus a soft shade toward the side away from the light. */
  shadedFill(pts, base, dark, light = LIGHT, radius = 100, amt = 0.4) {
    const g = this.g; let cx = 0, cy = 0; for (const p of pts) { cx += p[0]; cy += p[1]; } cx /= pts.length; cy /= pts.length;
    this.path(pts, true); g.fillStyle = base; g.fill();
    const lx = Math.cos(light), ly = Math.sin(light);
    const gr = g.createLinearGradient(cx + lx * radius * 0.15, cy + ly * radius * 0.15, cx - lx * radius * 1.05, cy - ly * radius * 1.05);
    gr.addColorStop(0, rgba(dark, 0)); gr.addColorStop(0.45, rgba(dark, amt * 0.45)); gr.addColorStop(1, rgba(dark, Math.min(1, amt * 1.6)));
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** Closed outline whose width follows thick(normalAngle): heavier away from the light. */
  inkRing(pts, w = 5, thick = thickAngle()) {
    const g = this.g; g.strokeStyle = INK; const n = pts.length;
    let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sgn = area > 0 ? 1 : -1; // outward normal side depends on winding
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n]; if (a[0] === b[0] && a[1] === b[1]) continue;
      const nrm = Math.atan2(-(b[0] - a[0]) * sgn, (b[1] - a[1]) * sgn);
      g.lineWidth = w * thick(nrm); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
  }
  clip(pts, fn) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** Draw fn rotated/scaled about the pivot (x, y); coordinates inside fn stay absolute. */
  with(fn, { x = 0, y = 0, rot = 0, sx = 1, sy = 1, alpha = 1, dy = 0 } = {}) { const g = this.g; g.save(); g.translate(x, y + dy); g.rotate(rad(rot)); g.scale(sx, sy); g.translate(-x, -y); g.globalAlpha *= alpha; fn(); g.restore(); }
  text(s, x, y, { size = 40, font = 'bold {s}px "DejaVu Serif", serif', col = INK, align = 'center', base = 'middle' } = {}) { const g = this.g; g.font = font.replace('{s}', size); g.fillStyle = col; g.textAlign = align; g.textBaseline = base; g.fillText(s, x, y); }
}
