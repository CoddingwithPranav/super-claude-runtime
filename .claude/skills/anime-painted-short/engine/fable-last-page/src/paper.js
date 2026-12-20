// Paper: the page surface, page birds, loose pages, and brushed ink.
import { rng, lerp, clamp, noise, fbm, mix, alpha, canvas, spline, ink, dab, bristle, TAU, fillPts, pathOf, vgrad, rgrad } from './lib.js';

// An old page: cream at the centre, yellowed toward the edges, fibres, foxing.
export function paintPage(w, h, seed, o = {}) {
  const c = canvas(w, h), g = c.getContext('2d'), r = rng(seed), img = g.createImageData(w, h), d = img.data;
  const base = [236, 224, 194], old = [206, 176, 118];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ex = Math.min(x, w - x) / w, ey = Math.min(y, h - y) / h, edge = clamp(1 - Math.min(ex, ey) * 6.5) ** 1.6;
    const n = fbm(x * 0.006, y * 0.006, seed, 4), f = noise(x * 0.25, y * 0.9, seed + 3) * 0.6 + noise(x * 0.9, y * 0.25, seed + 4) * 0.4;
    const k = clamp(edge * 0.8 + (n - 0.5) * 0.5 + (o.age ?? 0.15));
    const q = (y * w + x) * 4;
    for (let j = 0; j < 3; j++) d[q + j] = lerp(base[j], old[j], k) + (f - 0.5) * 9;
    d[q + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // foxing: small rust spots, and a water stain ring
  for (let i = 0; i < (o.spots ?? 40); i++) { const x = r() * w, y = r() * h; g.globalAlpha = 0.08 + r() * 0.14; dab(g, x, y, 1 + r() * 4, 1 + r() * 3, '#9a6a3a', r, 6, 0.6); }
  g.globalAlpha = 0.07; g.strokeStyle = '#8a6a40'; g.lineWidth = 3; g.beginPath(); g.ellipse(w * 0.72, h * 0.3, w * 0.09, h * 0.07, 0.3, 0, TAU); g.stroke(); g.globalAlpha = 1;
  return c;
}

// Brushed ink with a wet edge and dry-brush break-up at the tail.
export function brush(g, pts, o = {}) {
  const w = o.w ?? 10, up = o.upto ?? 1, col = o.color ?? '#1c1410';
  ink(g, pts, { w: w * 1.08, color: alpha(col, 0.35), taper: o.taper ?? [0.06, 0.35], upto: up, seed: o.seed ?? 2 });   // the bleed
  ink(g, pts, { w, color: col, taper: o.taper ?? [0.06, 0.35], upto: up, seed: o.seed ?? 2 });
  // dry-brush hairs where the stroke speeds up
  const r = rng(o.seed ?? 2), n = Math.floor(pts.length * up);
  for (let i = Math.max(4, Math.floor(pts.length * 0.68)); i < n; i += 2) {   // only where the brush runs dry, at the tail
    if (r() > (o.dry ?? 0.25)) continue;
    const a = pts[i - 3], b = pts[i];
    g.strokeStyle = alpha('#efe2c4', 0.4); g.lineWidth = 0.6 + r() * 0.8; g.beginPath();
    const off = (r() - 0.5) * w * 0.6, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    g.moveTo(a[0] - dy / l * off, a[1] + dx / l * off); g.lineTo(b[0] - dy / l * off, b[1] + dx / l * off); g.stroke();
  }
}

// ---------------- paper birds ----------------
// A folded page-bird: two wings, body, tail; each facet a flat paper tone;
// handwriting and creases on the wings; corners curl. flap: -1 (down) .. 1 (up).
export function paperBird(g, x, y, s, flap, heading, seed, o = {}) {
  const r = rng(seed);
  const tint = o.tint ?? mix('#efe4c8', '#d8bf8a', r() * 0.6), shade = o.shade ?? mix(tint, '#8a7a9a', 0.4), dark = o.dark ?? mix(tint, '#5a4a5a', 0.55);
  const lineC = o.line ?? '#3a2e2a', lw = (o.lw ?? 1.2);
  g.save(); g.translate(x, y); g.rotate(heading); g.scale(s, s);
  const wy = -flap * 26, curl = (r() - 0.5) * 6;
  const body = [[-26, 2], [-6, -4], [24, -2], [34, -6], [30, 2], [6, 6]];
  const far = [[-4, -2], [8, -2], [2 + curl, wy * 0.8 - 6], [-14, wy * 0.75 - 2]];
  const near = [[-6, 1], [10, 1], [6 + curl, -wy + 4 + (flap < 0 ? 10 : 0)], [-18, -wy * 0.9 + 6]];
  fillPts(g, far, shade); ink(g, far, { closed: true, w: lw / s, color: lineC });
  fillPts(g, body, tint); fillPts(g, [[-26, 2], [-6, -4], [6, 6]], shade); ink(g, body, { closed: true, w: lw / s, color: lineC });
  fillPts(g, near, flap > 0 ? tint : mix(tint, shade, 0.4)); ink(g, near, { closed: true, w: lw / s, color: lineC });
  // handwriting on the near wing and a crease
  if (s > 0.35 && o.writing !== false) {
    g.save(); pathOf(g, near); g.clip();
    for (let k = 0; k < 4; k++) { const yy = lerp(near[0][1], near[3][1], 0.2 + k * 0.2); g.strokeStyle = alpha('#3a2a22', 0.45); g.lineWidth = 0.7 / s; g.beginPath(); for (let xx = -18; xx < 10; xx += 2) g.lineTo(xx, yy + Math.sin(xx * 1.3 + k * 5 + seed) * 0.8 + (xx + 18) * (near[2][1] - near[1][1]) / 28 * 0.2); g.stroke(); }
    g.restore();
  }
  ink(g, [[-2, 1], [lerp(-2, near[2][0], 0.5), lerp(1, near[2][1], 0.5)]], { w: lw * 0.6 / s, color: dark });
  g.restore();
}

// A loose page tumbling: a quad that curls; on its face, lines of script.
export function loosePage(g, x, y, s, spin, tilt, seed, o = {}) {
  const r = rng(seed), tint = o.tint ?? mix('#f0e6cc', '#d6bc86', r() * 0.6);
  g.save(); g.translate(x, y); g.rotate(spin); g.scale(s, s * Math.max(0.12, Math.abs(Math.cos(tilt))));
  const bend = Math.sin(tilt * 2) * 6, pts = [[-20, -26], [20, -26 + bend], [20, 26], [-20, 26 - bend]];
  fillPts(g, pts, Math.cos(tilt) > 0 ? tint : mix(tint, '#9a8aa0', 0.35));
  if (o.blank !== true && s > 0.3) for (let k = 0; k < 9; k++) { g.strokeStyle = alpha('#3a2a20', 0.35); g.lineWidth = 0.8 / s; g.beginPath(); g.moveTo(-15, -20 + k * 5); g.lineTo(-15 + 26 * (0.6 + r() * 0.4), -20 + k * 5 + bend * 0.1); g.stroke(); }
  ink(g, pts, { closed: true, w: (o.lw ?? 1) / s, color: o.line ?? '#4a3a30' });
  g.restore();
}
