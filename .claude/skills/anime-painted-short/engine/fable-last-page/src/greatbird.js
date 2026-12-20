// The Great Bird: a hundred thousand pages. Built as a construction — wing
// bones per key pose, every feather a page with its own tint, handwriting and
// the odd old illustration — and drawn once per key drawing, like a key animator.
import { rng, lerp, clamp, canvas, spline, ink, fillPts, pathOf, alpha, mix, TAU, noise } from './lib.js';

export const POSES = {
  up:    { a: [-1.95, -2.15, -2.45], far: 0.25, lift: -30 },
  glide: { a: [-2.55, -2.85, -3.0], far: 0.22, lift: 0 },
  down:  { a: [2.35, 2.05, 1.8], far: -0.35, lift: 30 },
};
const LINE = '#4a2e22';
const TINTS = ['#f4e8c8', '#efdcae', '#e9d2a0', '#f7efd8', '#e2c48c', '#f1e2bc', '#d9bb86'];

function page(g, x, y, ang, len, wid, r, o = {}) {
  const c = Math.cos(ang), s = Math.sin(ang), nx = -s, ny = c, curl = (r() - 0.5) * wid * 0.5;
  const P = [[x + nx * wid / 2, y + ny * wid / 2], [x + c * len + nx * (wid / 2 + curl), y + s * len + ny * (wid / 2 + curl)], [x + c * len * 1.04, y + s * len * 1.04], [x + c * len - nx * wid / 2, y + s * len - ny * wid / 2], [x - nx * wid / 2, y - ny * wid / 2]];
  const tint = mix(TINTS[(r() * TINTS.length) | 0], o.shadeCol ?? '#c0906c', o.shade ?? 0);
  fillPts(g, P, tint);
  g.save(); pathOf(g, P); g.clip();
  // handwriting across the page, or now and then an old engraving
  if (len > 30) {
    if (r() < 0.12) { g.strokeStyle = alpha('#5a3a28', 0.55); g.lineWidth = 1.1; const cx = x + c * len * 0.5, cy = y + s * len * 0.5, rr = Math.min(len, wid) * 0.28; g.beginPath(); g.arc(cx, cy, rr, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(cx - rr, cy + rr * 0.3); g.quadraticCurveTo(cx, cy - rr * 1.2, cx + rr, cy + rr * 0.3); g.stroke(); }
    else { g.strokeStyle = alpha('#4a3022', 0.42); g.lineWidth = 0.9; const n = Math.floor(wid / 5); for (let k = 1; k < n; k++) { const off = (k / n - 0.5) * wid; g.beginPath(); for (let u = 0.1; u < 0.9; u += 0.04) { const px = x + c * len * u + nx * off, py = y + s * len * u + ny * off + Math.sin(u * 40 + k) * 0.8; u < 0.12 ? g.moveTo(px, py) : g.lineTo(px, py); } g.stroke(); } }
  }
  g.fillStyle = alpha('#fff8e0', 0.35); g.fillRect(x - 2, y - 2, 4, 4);
  g.restore();
  ink(g, P, { closed: true, w: o.lw ?? 1.6, color: LINE, seed: (r() * 99) | 0 });
}

function wing(g, root, a, scale, r, o = {}) {
  const L = [300, 380, 440].map(v => v * scale);
  const E = [root[0] + Math.cos(a[0]) * L[0], root[1] + Math.sin(a[0]) * L[0]];
  const Wr = [E[0] + Math.cos(a[1]) * L[1], E[1] + Math.sin(a[1]) * L[1]];
  const T = [Wr[0] + Math.cos(a[2]) * L[2], Wr[1] + Math.sin(a[2]) * L[2]];
  const lead = spline([root, E, Wr, T], false, 20), n = lead.length;
  const pref = o.pref ?? [-0.6, 0.8];
  const trail = (i) => { const p = lead[Math.max(0, i - 1)], q = lead[Math.min(n - 1, i + 1)]; let tx = q[0] - p[0], ty = q[1] - p[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; let nx = -ty, ny = tx; if (nx * pref[0] + ny * pref[1] < 0) { nx = -nx; ny = -ny; } return [Math.atan2(ny, nx), tx, ty]; };
  // primaries first (longest, under), then secondaries, then coverts on top
  const rows = [{ from: 0.6, to: 1.0, len: [260, 480], wid: [66, 84], k: 0.1, step: 0.02 }, { from: 0.08, to: 0.7, len: [200, 260], wid: [52, 64], k: 0.5, step: 0.014 }, { from: 0.05, to: 0.75, len: [90, 150], wid: [40, 52], k: 0.75, step: 0.012 }, { from: 0.02, to: 0.6, len: [40, 80], wid: [30, 40], k: 0.9, step: 0.014 }];
  for (const row of rows) {
    for (let u = row.to; u >= row.from; u -= row.step) {
      const i = Math.floor(u * (n - 1)), [ang, tx, ty] = trail(i), p = lead[i];
      let a2 = ang;
      if (row === rows[0]) { const tipA = Math.atan2(ty, tx); const f = clamp((u - 0.62) / 0.38); a2 = lerp(ang, tipA, f * 0.75); }   // primaries fan toward the tip
      const ll = lerp(row.len[0], row.len[1], row === rows[0] ? clamp((u - row.from) / (row.to - row.from)) : r()) * scale * (0.9 + r() * 0.2);
      const off = (1 - row.k) * 30 * scale;
      page(g, p[0] - Math.cos(a2) * off * 0.2, p[1] - Math.sin(a2) * off * 0.2, a2 + (r() - 0.5) * 0.08, ll, lerp(row.wid[0], row.wid[1], r()) * scale, r, { shade: (o.shade ?? 0) + (row === rows[0] ? 0.15 : 0), lw: 1.6 });
    }
  }
  // the leading edge: a thick roll of bound spines
  ink(g, lead, { w: 16 * scale, color: mix('#8a5a3a', '#5a3a28', o.shade ?? 0), taper: [0.02, 0.5] });
  ink(g, lead, { w: 5 * scale, color: alpha('#f0c890', 0.8), taper: [0.05, 0.6] });
  return { tip: T };
}

// Draw one key drawing of the bird into its own canvas. Origin at (1700, 1300).
export function birdDrawing(poseName, seed = 901) {
  const P = POSES[poseName], c = canvas(3200, 2600), g = c.getContext('2d'), r = rng(seed), O = [1700, 1300];
  g.translate(O[0], O[1] + P.lift);
  // far wing, in the body's shadow
  wing(g, [110, -50], P.a.map(v => v + P.far), 0.78, rng(seed + 1), { shade: 0.45 });
  // tail: a fan of long pages
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * 0.13 + (r() - 0.5) * 0.04; page(g, -250, 40, a, 380 + r() * 120 - Math.abs(i - 4) * 30, 70, r, { shade: 0.2 + Math.abs(i - 4) * 0.03, lw: 1.8 }); }
  // body: layered small pages like scales over a solid form
  const body = spline([[-300, 40], [-140, -20], [80, -60], [230, -96], [300, -130], [360, -128], [392, -104], [380, -70], [300, -30], [160, 30], [-60, 80], [-280, 84]], true, 8);
  fillPts(g, body, '#e6cc98');
  g.save(); pathOf(g, body); g.clip();
  for (let k = 0; k < 160; k++) { const u = r(), x = lerp(-300, 360, u), y = lerp(40, -100, u) + (r() - 0.3) * 110; page(g, x, y, Math.PI + (r() - 0.5) * 0.5, 60 + r() * 40, 34 + r() * 14, r, { shade: clamp((y + 40) / 160) * 0.5, lw: 1.2 }); }
  g.restore();
  ink(g, body, { closed: true, w: 3.4, color: LINE, heavy: [0.3, 0.9] });
  // head, beak, the ink eye
  const beak = [[372, -122], [452, -96], [380, -84]];
  fillPts(g, beak, '#c88a4a'); ink(g, beak, { closed: true, w: 2.4, color: LINE });
  g.fillStyle = '#1c120c'; g.beginPath(); g.ellipse(344, -112, 9, 11, 0, 0, TAU); g.fill();
  g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(341, -116, 3, 0, TAU); g.fill();
  ink(g, spline([[318, -96], [340, -98], [362, -94]], false, 4), { w: 2, color: LINE });
  // near wing, in front, lit
  const nw = wing(g, [60, -10], P.a, 1.0, rng(seed + 2), { shade: 0.0 });
  return { c, O, tip: [nw.tip[0] + O[0], nw.tip[1] + O[1] + P.lift] };
}

// The smear drawing for the downstroke: the down pose dragged back along the arc.
export function smearDrawing(up, down) {
  const c = canvas(3200, 2600), g = c.getContext('2d');
  for (let i = 0; i < 6; i++) { g.globalAlpha = 0.18 + i * 0.1; g.save(); g.translate(1760, 1290); g.rotate(-(5 - i) * 0.06); g.translate(-1760, -1290); g.drawImage(i < 3 ? up : down, 0, (5 - i) * -18); g.restore(); }
  g.globalAlpha = 1;
  // speed lines along the wing's sweep
  g.strokeStyle = 'rgba(255,246,220,0.8)'; g.lineCap = 'round';
  const r = rng(77);
  for (let i = 0; i < 40; i++) { const a = 1.9 + r() * 1.4, r0 = 300 + r() * 600; g.lineWidth = 2 + r() * 4; g.beginPath(); g.arc(1760, 1290, r0, a, a + 0.25 + r() * 0.3); g.stroke(); }
  return c;
}
