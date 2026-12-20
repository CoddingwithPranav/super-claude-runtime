// Creatures: side-view canvas sprites (600 x 800 design, feet at y = 780), the spec's emu pattern applied to THIS
// story's animals. Shared textures are cached by pose key in main.js, so a herd costs one texture per distinct pose.
// Each entry: { w, h, foot, unit (metres per design unit), draw(p, opts) }. Sprites face right; main.js flips them.
import { INK, rad, mul, curve, ellPts, thickAngle, blob, LIGHT, rgba } from './pen.js';

const TH = thickAngle(LIGHT);
const ik2 = (h, f, L1, L2, back = -1) => {
  const dx = f[0] - h[0], dy = f[1] - h[1], d = Math.min(L1 + L2 - 1, Math.hypot(dx, dy));
  const a = Math.atan2(dy, dx), c = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
  const s = back < 0 ? 1 : -1;
  return [h[0] + Math.cos(a + s * c) * L1, h[1] + Math.sin(a + s * c) * L1];
};
const rot = (pt, c, a) => { const x = pt[0] - c[0], y = pt[1] - c[1]; return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]; };

const PIG = { body: '#f3b2ae', bodyDk: '#cf7f88', snout: '#f8c9c3', hoof: '#6d4a4a', mud: '#9a7656', ghost: '#e6f2ff', ghostDk: '#9fb6d6' };

/** The pig. opts: phase (0..1 run cycle), run (0..1), graze (0..1 head to the ground), blink, expr (calm|smug|side|shock|happy|dead),
 * look (-1..1 pupil), seed, tilt, ghost (0..1), potato (in its mouth), scarf (colour). */
function pigSide(p, o = {}) {
  const { phase = 0, run = 0, graze = 0, blink = 0, expr = 'calm', look = 0.3, seed = 1, tilt = 0, ghost = 0, potato = 0, scarf = null } = o;
  const g = p.g, two = Math.PI * 2, ow = 6;
  const C = ghost ? { ...PIG, body: PIG.ghost, bodyDk: PIG.ghostDk, snout: '#f4f8ff', hoof: '#9fb6d6' } : PIG;
  if (ghost) g.globalAlpha = 0.86;
  const dead = expr === 'dead';
  if (dead) { g.save(); g.translate(300, 560); g.rotate(Math.PI); g.translate(-300, -620); }
  const bob = run * 14 * Math.abs(Math.sin(two * phase)) + (1 - run) * 2 * Math.sin(seed * 3.1);
  const lean = run * 0.06 - graze * 0.12 + tilt;
  const bc = [292, 560 + bob], brx = 178, bry = 112;
  // legs: four, the far pair darker and drawn first
  const hips = [[bc[0] - 112, bc[1] + 70], [bc[0] + 104, bc[1] + 70]];
  const legs = [];
  for (const [i, h0] of hips.entries()) for (const k of [1, 0]) {
    const ph = phase + k * 0.5 + i * 0.25, sx = Math.cos(two * ph), sy = Math.max(0, Math.sin(two * ph));
    const h = rot([h0[0] + (k ? -10 : 10), h0[1]], bc, -lean);
    const foot = ghost ? [h[0] + (k ? -14 : 12) + 8 * Math.sin(seed + i), h[1] + 116] : [h[0] + run * 70 * sx + (k ? -8 : 10), 776 - run * 52 * sy];
    legs.push({ h, foot, knee: ik2(h, foot, 62, 72, i ? -1 : 1), far: k === 1 });
  }
  const drawLeg = (L) => {
    const col = L.far ? mul(C.body, 0.82) : C.body;
    p.line([L.h, L.knee, L.foot], col, 30, 5);
    p.poly([[L.foot[0] - 16, L.foot[1] - 10], [L.foot[0] + 16, L.foot[1] - 10], [L.foot[0] + 15, L.foot[1] + 4], [L.foot[0] - 15, L.foot[1] + 4]], C.hoof, 4);
  };
  legs.filter((L) => L.far).forEach(drawLeg);
  // tail: a curl at the back
  const tb = rot([bc[0] - brx + 6, bc[1] - 36], bc, -lean);
  p.stroke(curve(tb, [tb[0] - 50, tb[1] - 40], [tb[0] - 20, tb[1] - 62], 8), 11, INK);
  p.stroke(curve(tb, [tb[0] - 50, tb[1] - 40], [tb[0] - 20, tb[1] - 62], 8), 6, C.body);
  p.arc(tb[0] - 26, tb[1] - 58, 14, 12, 120, 420, 6, C.body);
  // body blob
  const bp = blob(bc[0], bc[1], brx, bry, { n: 2.2, egg: 0.06, seed, jit: 0.015, rot: -lean * 57.3 });
  p.shadedFill(bp, C.body, C.bodyDk, LIGHT, brx, 0.42);
  if (!ghost) p.clip(bp, () => { for (let i = 0; i < 3; i++) p.ell(bc[0] - 90 + i * 70 + (seed * 13) % 30, bc[1] + 40 - (i % 2) * 50, 26, 16, rgba(PIG.mud, 0.55), 0, 10 * i); });
  p.inkRing(bp, ow, TH);
  legs.filter((L) => !L.far).forEach(drawLeg);
  // head, pushed down when grazing
  let hd = rot([bc[0] + 168, bc[1] - 48], bc, -lean);
  hd = [hd[0] + graze * 30, hd[1] + graze * 150];
  const ha = graze * 0.55 + (dead ? 0 : 0);
  const H = (dx, dy) => [hd[0] + dx * Math.cos(ha) - dy * Math.sin(ha), hd[1] + dx * Math.sin(ha) + dy * Math.cos(ha)];
  // far ear, head, snout, near ear
  p.poly([H(-30, -50), H(-4, -112), H(24, -48)], mul(C.body, 0.85), ow * 0.9);
  const head = blob(hd[0], hd[1], 92, 82, { n: 2.3, egg: 0.1, seed: seed + 4, jit: 0.02, rot: ha * 57.3 });
  p.shadedFill(head, C.body, C.bodyDk, LIGHT, 90, 0.3); p.inkRing(head, ow, TH);
  if (scarf) { const sp = [H(-96, 30), H(-40, 64), H(10, 74), H(-6, 104), H(-60, 90), H(-104, 56)]; p.poly(sp, scarf, ow * 0.8); }
  const sn = H(84, 14);
  p.ell(sn[0], sn[1], 34, 40, C.snout, ow, ha * 57.3 + 8);
  p.dot(sn[0] + 4, sn[1] - 12, 7, mul(C.bodyDk, 0.7)); p.dot(sn[0] + 6, sn[1] + 12, 7, mul(C.bodyDk, 0.7));
  if (potato) { const pt = H(108, 56); p.ell(pt[0], pt[1], 28, 20, '#b88a52', 4, 18); p.dot(pt[0] - 6, pt[1] - 5, 3, '#7a5530'); }
  // mouth
  const m0 = H(30, 42), m1 = H(58, 40);
  if (expr === 'happy' || expr === 'smug') p.stroke(curve(m0, H(46, 52), m1, 6), 5);
  else if (expr === 'shock') p.ell(...H(46, 46), 10, 12, '#5a1f2b', 4);
  else if (dead) { p.stroke([m0, m1], 5); p.ell(...H(52, 54), 9, 14, '#e0707a', 3); }
  else p.stroke([m0, m1], 5);
  p.poly([H(-60, -40), H(-58, -118), H(-14, -54)], C.body, ow * 0.9);
  // the big googly eye
  const ec = H(10, -18), er = expr === 'shock' ? 26 : 21;
  if (dead) { for (const s of [-1, 1]) p.stroke([[ec[0] - 14, ec[1] - 14 * s], [ec[0] + 14, ec[1] + 14 * s]], 6); }
  else {
    p.ell(ec[0], ec[1], er, er * 1.08, '#ffffff', 4);
    const lid = expr === 'side' ? 0.5 : expr === 'smug' ? 0.42 : 0, lk = Math.max(-1, Math.min(1, look));
    if (blink < 0.75) { p.dot(ec[0] + lk * (er - 9), ec[1] + (expr === 'side' ? 4 : 1), expr === 'shock' ? 6 : 8.5, INK); p.dot(ec[0] + lk * (er - 9) - 2, ec[1] - 3, 2.6, '#ffffff'); }
    const L = Math.max(lid, blink);
    if (L > 0.02) { const top = ec[1] - er * 1.08, yb = top + 2 * er * 1.08 * L; p.poly([[ec[0] - er - 1, top - 2], [ec[0] + er + 1, top - 2], [ec[0] + er + 1, yb], [ec[0] - er - 1, yb]], C.body, 0); p.stroke([[ec[0] - er, yb], [ec[0] + er, yb]], 4); }
    if (expr === 'smug' || expr === 'side') p.stroke([H(-12, -48), H(30, -44)], 5);
    if (expr === 'shock') p.arc(ec[0], ec[1] - 34, 16, 6, 200, 340, 4);
  }
  if (dead) g.restore();
  if (ghost) { // halo, drawn upright
    g.globalAlpha = 1;
    p.ell(hd[0] - 10, hd[1] - 130, 54, 14, null, 0);
    p.g.strokeStyle = '#f2c94c'; p.g.lineWidth = 9; p.g.beginPath(); p.g.ellipse(hd[0] - 10, hd[1] - 130, 54, 14, 0, 0, Math.PI * 2); p.g.stroke();
  }
  g.globalAlpha = 1;
}

/** King vulture, side view, facing right. opts: fly (0 perched .. 1 flying), phase (wing beat 0..1), look, blink.
 * White body, black flight feathers, bare orange-red-purple head (the real bird's colours). */
function vultureSide(p, o = {}) {
  const { fly = 0, phase = 0, blink = 0, look = 0.4 } = o, two = Math.PI * 2, ow = 6;
  const bc = [300, 470 - fly * 60];
  if (!fly) { for (const dx of [-20, 24]) { p.line([[bc[0] + dx, bc[1] + 120], [bc[0] + dx + 6, 760]], '#9a9aa0', 14, 4); p.line([[bc[0] + dx - 20, 770], [bc[0] + dx + 34, 770]], '#9a9aa0', 10, 3); } }
  const wing = fly ? Math.sin(two * phase) : 0;
  const far = fly ? [[bc[0] - 40, bc[1] - 20], [bc[0] - 140, bc[1] - 140 - wing * 120], [bc[0] + 60, bc[1] - 160 - wing * 140], [bc[0] + 70, bc[1] - 10]] : null;
  if (far) p.poly(far, '#1e1a22', ow);
  const body = blob(bc[0], bc[1], 130, 120, { n: 2.2, egg: 0.25, seed: 3, jit: 0.02, rot: -20 });
  p.shadedFill(body, '#eeeae2', '#b8b2a8', LIGHT, 120, 0.4); p.inkRing(body, ow, TH);
  const wingPts = fly ? [[bc[0] - 60, bc[1] - 10], [bc[0] - 240, bc[1] - 60 + wing * 160], [bc[0] - 120, bc[1] + 40 + wing * 60], [bc[0] + 40, bc[1] + 40]]
    : [[bc[0] - 100, bc[1] - 50], [bc[0] + 60, bc[1] - 40], [bc[0] + 30, bc[1] + 80], [bc[0] - 210, bc[1] + 170], [bc[0] - 150, bc[1] + 60]];
  p.shadedFill(wingPts, '#2a2430', '#141018', LIGHT, 120, 0.3); p.inkRing(wingPts, ow, TH);
  // grey ruff, bare neck, bright head and wattle
  p.ell(bc[0] + 70, bc[1] - 80, 54, 34, '#8a8a92', ow * 0.8, -20);
  p.line([[bc[0] + 80, bc[1] - 100], [bc[0] + 120, bc[1] - 170]], '#d9763a', 30, 5);
  const hd = [bc[0] + 140, bc[1] - 190];
  p.ell(hd[0], hd[1], 50, 40, '#e8903a', ow);
  p.ell(hd[0] - 18, hd[1] - 8, 26, 22, '#9a5ab0', 0);
  p.poly([[hd[0] + 36, hd[1] - 10], [hd[0] + 84, hd[1] + 6], [hd[0] + 70, hd[1] + 22], [hd[0] + 34, hd[1] + 14]], '#f2d0a0', 4);
  p.ell(hd[0] + 40, hd[1] - 24, 14, 10, '#e04030', 3);
  if (blink < 0.75) { p.ell(hd[0] + 8, hd[1] - 6, 12, 12, '#ffffff', 3.5); p.dot(hd[0] + 8 + look * 4, hd[1] - 6, 5.5, INK); } else p.stroke([[hd[0] - 4, hd[1] - 6], [hd[0] + 20, hd[1] - 6]], 4);
}

/** A small bat, front view, wings spread; phase flaps. */
function batFront(p, o = {}) {
  const { phase = 0 } = o, w = Math.sin(phase * Math.PI * 2), c = [300, 400];
  for (const s of [-1, 1]) { const pts = [[c[0] + s * 30, c[1] - 30], [c[0] + s * 160, c[1] - 90 - w * 90], [c[0] + s * 250, c[1] - 20 - w * 120], [c[0] + s * 200, c[1] + 30 - w * 60], [c[0] + s * 140, c[1] + 10 - w * 40], [c[0] + s * 90, c[1] + 50 - w * 20], [c[0] + s * 30, c[1] + 40]]; p.shadedFill(pts, '#5a4a52', '#3a2e36', LIGHT, 120, 0.3); p.inkRing(pts, 6, TH); }
  p.ell(c[0], c[1], 46, 70, '#7a6258', 6); p.ell(c[0], c[1] - 70, 40, 36, '#7a6258', 6);
  for (const s of [-1, 1]) p.poly([[c[0] + s * 14, c[1] - 96], [c[0] + s * 34, c[1] - 140], [c[0] + s * 38, c[1] - 86]], '#7a6258', 5);
  for (const s of [-1, 1]) p.dot(c[0] + s * 14, c[1] - 72, 6, INK);
}

import { ANIMALS } from './animals.js';
export const CREATURES = {
  ...ANIMALS,
  pig: { w: 600, h: 800, foot: 780, unit: 0.0031, draw: pigSide },
  vulture: { w: 600, h: 800, foot: 780, unit: 0.0012, draw: vultureSide },
  bat: { w: 600, h: 600, foot: 560, unit: 0.0006, draw: batFront },
};

// ---------- 2D fx sprites (cached by kind + quantised progress) ----------
// Each draws into a 256 x 256 canvas centred at (128, 128); t runs 0..1 over the effect's life.
const srand = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
export const FX = {
  // cartoon-3d-fast: an animal (or anything) vanishing - a white puff ring + sparkles
  poof(p, t, seed = 7) { const r = srand(seed * 53 + 9); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + r() * 0.4, d = 20 + t * 80, rr = (26 + r() * 14) * (1 - t * 0.6); p.ell(128 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.8, rr, rr, rgba('#ffffff', 0.95 * (1 - t)), t < 0.5 ? 3 : 0); } if (t < 0.6) for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6, x = 128 + Math.cos(a) * (40 + t * 90), y = 128 + Math.sin(a) * (40 + t * 90); p.stroke([[x - 10, y], [x + 10, y]], 4, '#fff6c8'); p.stroke([[x, y - 10], [x, y + 10]], 4, '#fff6c8'); } },
  pollen(p, t, seed = 3) { const r = srand(seed * 19 + 2); for (let i = 0; i < 14; i++) { const x = r() * 256, y = ((r() * 256 - t * 120) % 256 + 256) % 256; p.dot(x + Math.sin(t * 6 + i) * 10, y, 4 + r() * 3, rgba('#ffe27a', 0.85)); } },
  bubbles(p, t, seed = 5) { const r = srand(seed * 23 + 1); for (let i = 0; i < 9; i++) { const x = r() * 256, y = ((r() * 256 - t * 260) % 256 + 256) % 256; p.ell(x, y, 6 + r() * 8, 6 + r() * 8, rgba('#e8f8ff', 0.4), 3); } },
  dust(p, t, seed = 3) { const r = srand(seed * 97 + 1); for (let i = 0; i < 9; i++) { const a = r() * Math.PI, d = 20 + t * (60 + r() * 50), rr = (16 + r() * 22) * (0.6 + t * 0.9); p.ell(128 + Math.cos(a) * d * 1.4 - 0, 190 - Math.sin(a) * d * 0.7, rr, rr * 0.8, rgba('#d8c7a4', 0.85 * (1 - t)), 0); } },
  smoke(p, t, seed = 5) { const r = srand(seed * 31 + 7); for (let i = 0; i < 7; i++) { const rr = (18 + r() * 20) * (0.5 + t * 1.4); p.ell(128 + (r() - 0.5) * 70 * t, 150 - t * 70 - i * 6, rr, rr, rgba('#f4f1ea', 0.9 * (1 - t)), 0); } },
  bang(p, t) { const s = 1 + t * 0.4, pts = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, rr = (i % 2 ? 60 : 110) * s; pts.push([128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr]); } p.g.globalAlpha = 1 - t * t; p.poly(pts, '#ffd23f', 6); p.text('BANG', 128, 132, { size: 54, col: '#c0392b' }); p.g.globalAlpha = 1; },
  stars(p, t) { for (let i = 0; i < 4; i++) { const a = t * Math.PI * 4 + (i / 4) * Math.PI * 2, x = 128 + Math.cos(a) * 80, y = 128 + Math.sin(a) * 26; const st = []; for (let k = 0; k < 10; k++) { const b = (k / 10) * Math.PI * 2, rr = k % 2 ? 8 : 20; st.push([x + Math.cos(b) * rr, y + Math.sin(b) * rr]); } p.poly(st, '#ffd23f', 3.5); } },
  leaves(p, t, seed = 2) { const r = srand(seed * 13 + 3); for (let i = 0; i < 10; i++) { const x = r() * 256, y = ((r() * 256 + t * 300) % 300) - 20, a = t * 6 + i; p.ell(x + Math.sin(a) * 14, y, 12, 6, ['#d9822b', '#c0392b', '#e3b341'][i % 3], 2.5, a * 40); } },
  splash(p, t, seed = 4) { const r = srand(seed * 7 + 5); for (let i = 0; i < 12; i++) { const a = Math.PI * (0.15 + 0.7 * r()), v = 90 + r() * 70, x = 128 + Math.cos(a) * v * t, y = 220 - Math.sin(a) * v * t * 1.6 + 160 * t * t; p.dot(x, y, 9 * (1 - t) + 2, '#e8f4ff'); } },
  // Night Channel additions: fire on a wing, a lightning bolt, flies, ripples, a burst of leaves, wind streaks
  fire(p, t, seed = 1) { const r = srand(seed * 41 + 3); for (let i = 0; i < 9; i++) { const ph = (t * 3 + r()) % 1, x = 128 + (r() - 0.5) * 90, y = 210 - ph * 170, rr = (34 + r() * 26) * (1 - ph * 0.7); p.ell(x, y, rr * 0.75, rr, ph < 0.4 ? '#ffd23f' : ph < 0.7 ? '#ff8a2a' : 'rgba(80,70,70,0.6)', ph < 0.7 ? 3 : 0); } },
  bolt(p, t, seed = 2) { const r = srand(seed * 17 + 1); let x = 128, y = 0; const pts = [[x, y]]; while (y < 256) { y += 18 + r() * 22; x += (r() - 0.5) * 60; pts.push([x, y]); } p.g.globalAlpha = 1 - t; p.stroke(pts, 14, '#dfe8ff'); p.stroke(pts, 5, '#ffffff'); p.g.globalAlpha = 1; },
  flies(p, t, seed = 6) { for (let i = 0; i < 6; i++) { const a = t * 12 + i * 1.7, x = 128 + Math.cos(a * (1 + i * 0.13)) * (40 + i * 9), y = 128 + Math.sin(a * 1.3 + i) * (26 + i * 5); p.dot(x, y, 5, '#1d1a1f'); p.ell(x - 4, y - 6, 5, 3, 'rgba(230,240,255,0.7)', 0); } },
  ripple(p, t) { for (let k = 0; k < 2; k++) { const u = (t + k * 0.5) % 1; p.g.globalAlpha = 1 - u; p.ell(128, 128, 20 + u * 100, (20 + u * 100) * 0.35, null, 4); p.g.globalAlpha = 1; } },
  burst(p, t, seed = 4) { const r = srand(seed * 29 + 11); for (let i = 0; i < 16; i++) { const a = r() * Math.PI * 2, d = t * (70 + r() * 60), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d + t * t * 60; p.ell(x, y, 14, 7, ['#3f7a3a', '#5a9a44', '#2f5f30'][i % 3], 2.5, a * 57 + t * 200); } },
  wind(p, t, seed = 8) { const r = srand(seed * 13 + 5); for (let i = 0; i < 8; i++) { const x = r() * 256, y0 = ((r() * 256 - t * 400) % 300 + 300) % 300 - 20; p.g.globalAlpha = 0.5; p.stroke([[x, y0], [x, y0 + 50 + r() * 40]], 3, '#ffffff'); p.g.globalAlpha = 1; } },
  sparkle(p, t) { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + t * 2, rr = 40 + t * 60, x = 128 + Math.cos(a) * rr, y = 128 + Math.sin(a) * rr; p.stroke([[x - 12, y], [x + 12, y]], 5, '#fff6c8'); p.stroke([[x, y - 12], [x, y + 12]], 5, '#fff6c8'); } },
};
