// ZERO NIGHT (80s cel) — the cast and props drawn with the cel tools: Maya running (side), the dead as backlit
// silhouettes (side + front, rim-lit, glowing eyes), a car with hazard lamps, the rooftop door.
// Figure units: feet on y = 0, about 1000 tall at scale 1; forward = +x.
import { cel, line, poly, path, ribbon, flutter, TAU, rgba, mix, LWK } from './cel.js';
import { limb } from './rider.js';
import { head80 } from './head80.js';
import { lamp } from './fx.js';

const S = Math.sin, C = Math.cos;
const at = (p, len, a) => [p[0] + len * S(a), p[1] + len * C(a)];   // angle 0 = straight down, + = forward

// —— Maya, running, side view ——  P: palette, o: { ph, rim, expr, look }
export function runner(g, P, o = {}) {
  const ph = o.ph || 0, w = TAU * ph, rim = o.rim, lean = o.lean ?? .24;
  const hip0 = [0, -500];
  const leg = (q) => {   // q: phase of this leg (o.stand: feet planted)
    const s = o.stand ? .06 * S(TAU * q) : S(TAU * q), a = .78 * s, k = o.stand ? .06 : .3 + 1.25 * Math.max(0, S(TAU * q - 1.9));
    const knee = at(hip0, 250, a), ank = at(knee, 250, a - k);
    return { knee, ank, toe: [ank[0] + 74, ank[1] + 8 * S(a - k)] };
  };
  const L1 = leg(ph), L2 = leg(ph + .5);
  const lift = -Math.max(L1.ank[1], L2.ank[1]) - 30;           // the lower foot touches the ground
  g.save(); g.translate(0, lift);
  const hip = hip0, sh = at(hip, 290, Math.PI - lean), neck = at(sh, 46, Math.PI - lean * .6);
  const SO = { so: [-8, -10] };
  const drawLeg = (L, far) => {
    const pa = far ? { f: P.pants.s, l: P.pants.l } : { f: P.pants.f, s: P.pants.s, ...SO, h: P.pants.h, ho: [3, 4], rim };
    cel(g, limb(hip, L.knee, 104, 76), { ...pa, l: P.pants.l, lw: 2.2 });
    cel(g, limb(L.knee, L.ank, 74, 54), { ...pa, l: P.pants.l, lw: 2.2 });
    const b = far ? { f: P.boot.s, l: P.boot.l } : { f: P.boot.f, s: P.boot.s, so: [-4, -6], h: P.boot.h, ho: [2, 3], l: P.boot.l, rim };
    cel(g, [[L.ank[0] - 30, L.ank[1] - 40], [L.ank[0] + 22, L.ank[1] - 44], [L.toe[0] + 10, L.toe[1] - 14], [L.toe[0] + 6, L.toe[1] + 12, 1], [L.ank[0] - 34, L.ank[1] + 14, 1]], { ...b, lw: 2 });
  };
  const arm = (q, far) => {
    const s = S(TAU * q), c = o.stand ? .08 * s : -.95 * s, el = at(sh, 190, c), wr = at(el, 170, c + (o.stand ? .25 : 1.75));
    const st = far ? { f: P.jacket.s, l: P.jacket.l } : { f: P.jacket.f, s: P.jacket.s, so: [-6, -8], h: P.jacket.h, ho: [3, 3], l: P.jacket.l, rim };
    cel(g, limb(sh, el, 72, 56), { ...st, lw: 2.2 });
    cel(g, limb(el, wr, 56, 44), { ...st, lw: 2.2 });
    const gl = far ? { f: P.glove.s, l: P.glove.l } : { f: P.glove.f, s: P.glove.s, so: [-3, -4], l: P.glove.l };
    const fist = new Path2D(); fist.ellipse(wr[0] + 8, wr[1] - 4, 30, 26, c + 1.75, 0, TAU); cel(g, fist, { ...gl, lw: 2 });
  };
  // scarf tail streaming behind
  for (let k = 0; k < 2; k++) {
    const sp = flutter(neck[0] - 10, neck[1] + 20 + k * 8, Math.PI - .12 + k * .1, 300 - k * 70, 16, 22 + k * 6, 1.4, w * 1.6 + k * 2.1, -20 - k * 16);
    cel(g, ribbon(sp, u => 34 - u * 14 - k * 6), { f: k ? P.scarf.s : P.scarf.f, s: P.scarf.s, so: [0, -9], h: P.scarf.h, ho: [0, 4], l: P.scarf.l, lw: 2, rim });
  }
  arm(ph + .5 + .5, true); drawLeg(L2, true);
  // torso: jacket with stripe, slightly twisted by the stride
  const ax = C(lean), ay = S(lean), tw = S(w) * 6;
  const torso = [[hip[0] - 66, hip[1] + 20], [hip[0] + 58, hip[1] + 22], [hip[0] + 70 + ay * 60, hip[1] - 120], [sh[0] + 70 + tw, sh[1] + 10], [sh[0] + 44, sh[1] - 26], [sh[0] - 50, sh[1] - 30], [sh[0] - 82 - tw, sh[1] + 30], [hip[0] - 80, hip[1] - 140]];
  cel(g, torso, { f: P.jacket.f, s: P.jacket.s, so: [-14, -18], h: P.jacket.h, ho: [5, 7], l: P.jacket.l, lw: 2.4, rim,
    clipFn: gg => { gg.fillStyle = P.stripe.f; gg.fill(poly([[sh[0] - 10, sh[1] - 40], [sh[0] + 6, sh[1] - 40], [hip[0] - 4, hip[1] + 30], [hip[0] - 22, hip[1] + 30]])); } });
  line(g, [[hip[0] - 40, hip[1] - 60], [hip[0] - 6, hip[1] - 40]], P.jacket.l, 1.6);
  cel(g, poly([[hip[0] - 70, hip[1] - 8], [hip[0] + 64, hip[1] - 6], [hip[0] + 62, hip[1] + 16], [hip[0] - 72, hip[1] + 14]]), { f: P.dark.f, l: P.dark.l, lw: 1.8 });   // belt
  drawLeg(L1, false);
  // collar scarf
  cel(g, [[neck[0] - 46, neck[1] + 10], [neck[0] + 40, neck[1] + 4], [neck[0] + 50, neck[1] + 40], [neck[0] - 50, neck[1] + 46]], { f: P.scarf.f, s: P.scarf.s, so: [0, -8], h: P.scarf.h, l: P.scarf.l, lw: 2 });
  // head (side view, the engine's 80s head)
  g.save(); g.translate(neck[0] + 26, neck[1] - 108); g.rotate(.12 + S(w * 2) * .02); g.scale(.82, .82);
  head80(g, P, { view: 'side', expr: o.expr || 'panting', ph, wind: 1, rim, body: false, neckEnd: 112, look: o.look });
  g.restore();
  arm(ph + .5, false);
  g.restore();
}

// —— the dead: silhouettes ——  Z = { f fill, s darker, l line, rim colour, eye colour }
export const DEAD = {
  f: '#1b1129', s: '#120a1d', l: '#07040c', rim: '#7dffb0', eye: '#d8ff6a', cloth: '#26193a',
};
export function deadSide(g, e, o = {}) {
  const Z = { ...DEAD, ...(o.Z || {}) }, ph = o.ph || 0, w = TAU * ph, reach = o.reach ?? 1, rim = o.rimA === 0 ? null : { c: Z.rim, d: [o.rimDx ?? -5, -4] };
  const seed = o.seed || 0, hunch = .45 + .12 * S(seed * 3.1);
  const hip0 = [0, -480];
  const leg = (q) => { const s = S(TAU * q), a = .32 * s, k = .15 + .35 * Math.max(0, -s); const kn = at(hip0, 240, a), an = at(kn, 240, a - k); return { kn, an }; };
  const L1 = leg(ph), L2 = leg(ph + .5), lift = -Math.max(L1.an[1], L2.an[1]) - 22;
  g.save(); g.translate(0, lift);
  const sh = at(hip0, 280, Math.PI - hunch), hd = at(sh, 95, Math.PI - hunch - .5);
  const st = (k = 1) => ({ f: k ? Z.f : Z.s, l: Z.l, lw: 2.4, rim: k ? rim : null });
  const armA = 1.35 * reach + .1 * S(w + seed), drop = .25 * S(w * .5 + seed);
  const arm = (k, d) => { const el = at([sh[0] + d, sh[1]], 185, armA + drop * (k ? 1 : -1)), wr = at(el, 165, armA + .2 + drop); cel(g, limb([sh[0] + d, sh[1]], el, 64, 50), st(k)); cel(g, limb(el, wr, 48, 34), st(k));
    for (let f = 0; f < 3; f++) line(g, [wr, at(wr, 46, armA + .45 - f * .25)], k ? Z.f : Z.s, 11); };
  arm(0, -10);
  for (const [L, k] of [[L2, 0], [L1, 1]]) { cel(g, limb(hip0, L.kn, 96, 72), st(k)); cel(g, limb(L.kn, L.an, 70, 48), st(k)); cel(g, poly([[L.an[0] - 30, L.an[1] - 24], [L.an[0] + 56, L.an[1] - 10], [L.an[0] + 60, L.an[1] + 14], [L.an[0] - 32, L.an[1] + 14]]), st(k)); }
  // torso + torn shirt hem
  const T = [[hip0[0] - 70, hip0[1] + 30], [hip0[0] - 30, hip0[1] + 62], [hip0[0] + 10, hip0[1] + 34], [hip0[0] + 50, hip0[1] + 70], [hip0[0] + 76, hip0[1] + 20], [sh[0] + 66, sh[1] + 34], [sh[0] + 30, sh[1] - 40], [sh[0] - 70, sh[1] - 26], [hip0[0] - 92, hip0[1] - 120]];
  cel(g, T, { ...st(1), f: Z.cloth });
  const H = new Path2D(); H.ellipse(hd[0], hd[1], 62, 74, -.5, 0, TAU); cel(g, H, st(1));
  cel(g, [[hd[0] - 20, hd[1] - 70], [hd[0] + 30, hd[1] - 74], [hd[0] + 10, hd[1] - 92], [hd[0] - 40, hd[1] - 60]], st(1));   // matted hair
  arm(1, 14);
  g.restore();
  if (e && o.eyes !== false) { const m = g.getTransform(); const p = m.transformPoint(new DOMPoint(hd[0] + 40, hd[1] + lift - 6)); e.save(); e.setTransform(1, 0, 0, 1, 0, 0); lamp(null, e, p.x, p.y, 7 * Math.hypot(m.a, m.b), Z.eye, .9); e.restore();
    g.save(); g.fillStyle = Z.eye; g.beginPath(); g.arc(hd[0] + 40, hd[1] + lift - 6, 7, 0, TAU); g.fill(); g.restore(); }
}
export function deadFront(g, e, o = {}) {
  const Z = { ...DEAD, ...(o.Z || {}) }, ph = o.ph || 0, w = TAU * ph, seed = o.seed || 0, sway = S(w) * 10, tilt = .25 * S(seed * 7.7);
  const rim = o.rimA === 0 ? null : { c: Z.rim, d: [o.rimDx ?? 4, 3] };
  const st = { f: Z.f, l: Z.l, lw: 2.6, rim };
  for (const s of [-1, 1]) { const hp = [s * 46 + sway, -470], kn = [s * 56 + sway * .5, -240 + 20 * S(w + (s > 0 ? Math.PI : 0))], an = [s * 50, 0]; cel(g, limb(hp, kn, 92, 70), st); cel(g, limb(kn, an, 70, 50), st); }
  cel(g, [[-100 + sway, -790], [96 + sway, -796], [86 + sway, -470], [40, -430], [0, -470], [-40, -428], [-88 + sway, -476]], { ...st, f: Z.cloth });
  const ar = o.reach ?? 1;
  for (const s of [-1, 1]) {   // arms reach at the viewer: foreshortened, hands big and clawed at chest height
    const sh = [s * 92 + sway, -770], el = [s * (150 + 20 * ar) + sway, -640 + 10 * S(w + s)], wr = [s * (120 - 30 * ar) + sway, -700 + 30 * S(w * 1.3 + s)];
    cel(g, limb(sh, el, 64, 58), st); cel(g, limb(el, wr, 58, 54 + 20 * ar), st);
    const hs = 1 + .5 * ar, Hn = new Path2D(); Hn.ellipse(wr[0], wr[1], 42 * hs, 36 * hs, 0, 0, TAU); cel(g, Hn, st);
    for (let f = 0; f < 4; f++) { const a2 = -Math.PI / 2 + (f - 1.5) * .42 + s * .2, b = [wr[0] + Math.cos(a2) * 30 * hs, wr[1] + Math.sin(a2) * 30 * hs], tp = [b[0] + Math.cos(a2 + s * .5) * 46 * hs, b[1] + Math.sin(a2 + s * .5) * 46 * hs];
      line(g, [b, tp], Z.l, 16 * hs); line(g, [b, tp], Z.f, 11 * hs); if (rim) line(g, [[b[0] + 2, b[1]], [tp[0] + 2, tp[1]]], rgba(Z.rim, .5), 2); }
  }
  g.save(); g.translate(sway, -880); g.rotate(tilt);
  const Hd = new Path2D(); Hd.ellipse(0, 0, 70, 84, 0, 0, TAU); cel(g, Hd, st);
  for (const s of [-1, 1]) { g.fillStyle = Z.eye; g.beginPath(); g.ellipse(s * 26, -4, 10, 7, 0, 0, TAU); g.fill(); }
  g.fillStyle = Z.l; g.beginPath(); g.ellipse(0, 40, 22, 14 + 6 * Math.abs(S(w * 2 + seed)), 0, 0, TAU); g.fill();
  g.restore();
  if (e && o.eyes !== false) { const m = g.getTransform(); e.save(); e.setTransform(1, 0, 0, 1, 0, 0);
    for (const s of [-1, 1]) { const ex = sway + s * 26 * C(tilt), ey = -884 + s * 26 * S(tilt); const p = m.transformPoint(new DOMPoint(ex, ey)); lamp(null, e, p.x, p.y, 8 * Math.hypot(m.a, m.b), Z.eye, .95); }
    e.restore(); }
}
// a crowd as a field of shapes facing camera (cheap: flat silhouettes, glowing eye pairs), back to front
export function crowdFront(g, e, o) {
  const { n, y0, y1, x0, x1, t, seed = 1, turn = 1, rim = DEAD.rim } = o;
  const items = [];
  for (let i = 0; i < n; i++) { const r = Math.abs(S(i * 91.7 + seed * 13.1) * 43758.5) % 1, r2 = Math.abs(S(i * 31.3 + seed) * 12345.6) % 1; items.push([y0 + (y1 - y0) * (i / n), x0 + (x1 - x0) * r, r2]); }
  items.sort((a, b) => a[0] - b[0]);
  for (const [y, x, r] of items) {
    const k = (y - y0) / (y1 - y0), sc = (o.s0 ?? .12) + k * ((o.s1 ?? .5) - (o.s0 ?? .12)), ph = (t * (.5 + r * .4) + r) % 1;
    const on = typeof turn === 'function' ? turn(x, y, r) : turn;
    g.save(); g.translate(x + S(TAU * ph) * 6 * sc, y); g.scale(sc, sc);
    if (on > .5) deadFront(g, e, { ph, seed: r * 9, eyes: true, Z: { rim }, reach: .6 + r * .6 });
    else { g.scale(-1, 1); deadSide(g, null, { ph, seed: r * 9, eyes: false, reach: .7 }); }
    g.restore();
  }
}

// —— car (side view), hazard lamps on the glow layer ——
export function carSide(g, e, P, o = {}) {
  const flash = o.flash || 0;
  cel(g, [[-420, -120], [-400, -230], [-200, -250], [-120, -370], [160, -372], [270, -250], [410, -232], [430, -120], [380, -60, 1], [-380, -60, 1]], { f: '#8a2236', s: '#561528', so: [0, -26], h: '#d0607a', ho: [0, 8], l: '#2a0610', lw: 2.4 });
  cel(g, [[-100, -356], [150, -356], [240, -252], [-180, -252]], { f: '#1a2448', s: '#0e1430', h: '#7fa8ff', hi: [[[-60, -350], [0, -350], [-110, -258], [-150, -258]]], l: '#06081a', lw: 2 });
  line(g, [[40, -356], [36, -252]], '#2a0610', 6);
  for (const x of [-250, 260]) { const W = new Path2D(); W.arc(x, -70, 78, 0, TAU); cel(g, W, { f: '#16131c', h: '#4a4458', ho: [3, 3], l: '#000', lw: 2 }); const R = new Path2D(); R.arc(x, -70, 38, 0, TAU); cel(g, R, { f: '#9a96a8', s: '#5a5668', so: [-4, -4], l: '#000', lw: 1.6 }); }
  const m = g.getTransform(), sc = Math.hypot(m.a, m.b);
  for (const [x, y, c] of [[-418, -200, '#ff5a1a'], [420, -200, '#ffb02a'], [380, -210, '#fff1c8']]) {
    g.fillStyle = flash ? mix(c, '#ffffff', .5) : mix(c, '#000000', .55); g.fillRect(x - 14, y - 14, 28, 28);
    if (flash && e) { const p = m.transformPoint(new DOMPoint(x, y)); e.save(); e.setTransform(1, 0, 0, 1, 0, 0); lamp(null, e, p.x, p.y, 40 * sc * flash, c, 1); e.restore(); }
  }
}

// —— the rooftop door: a stair hut with a steel door, a caged bulb, light leaking under the door ——
export function doorHut(g, e, o = {}) {
  const k = o.knock || 0, bulb = o.bulb ?? 1, handle = o.handle || 0, leak = o.leak || 0;
  cel(g, poly([[-520, -1400], [520, -1400], [520, 0], [-520, 0]]), { f: '#3a2c48', s: '#251a32', sh: [poly([[300, -1400], [520, -1400], [520, 0], [300, 0]])], l: '#120a1c', lw: 3 });
  for (let y = -1360; y < 0; y += 64) for (let x = -500 + ((y / 64) % 2 ? 0 : 60); x < 500; x += 120) { g.strokeStyle = rgba('#120a1c', .5); g.lineWidth = 2; g.strokeRect(x, y, 120, 64); }
  g.save(); g.translate(k * 3, 0);
  cel(g, poly([[-260, -1080], [260, -1080], [260, 0], [-260, 0]]), { f: '#5d6a86', s: '#3a4560', so: [-30, 0], h: '#9fb0d0', ho: [10, 0], l: '#141a2a', lw: 3 });
  for (const y of [-900, -560, -220]) cel(g, poly([[-230, y], [230, y], [230, y + 26], [-230, y + 26]]), { f: '#6c7a98', s: '#3e4a66', so: [0, -8], l: '#141a2a', lw: 2 });
  for (const [x, y] of [[-230, -1050], [230, -1050], [-230, -30], [230, -30]]) { g.fillStyle = '#20283c'; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); }
  g.save(); g.translate(170, -520); g.rotate(-handle);
  cel(g, poly([[-110, -18], [16, -18], [16, 18], [-110, 18]]), { f: '#d8dce6', s: '#80869a', so: [0, -8], h: '#ffffff', ho: [0, 4], l: '#20283c', lw: 2.2 });
  g.restore();
  const R = new Path2D(); R.arc(170, -520, 34, 0, TAU); cel(g, R, { f: '#aab0c0', s: '#6a7084', so: [-6, -6], l: '#20283c', lw: 2.2 });
  g.restore();
  // light under the door (something is out there… with a light)
  if (leak > 0) { g.fillStyle = rgba('#ffd9a0', .8 * leak); g.fillRect(-250, -12, 500, 12); const m = g.getTransform(); if (e) { e.save(); e.setTransform(m); e.fillStyle = rgba('#ffb060', .7 * leak); e.fillRect(-300, -30, 600, 40); e.restore(); } }
  // caged bulb
  const m = g.getTransform();
  g.fillStyle = bulb > .5 ? '#fff4d0' : '#5a5040'; g.beginPath(); g.arc(0, -1210, 34, 0, TAU); g.fill();
  line(g, [[-40, -1210], [40, -1210]], '#141420', 4); line(g, [[0, -1250], [0, -1170]], '#141420', 4);
  if (e && bulb > 0) { e.save(); e.setTransform(m); const gr = e.createRadialGradient(0, -1210, 0, 0, -1210, 520); gr.addColorStop(0, rgba('#ffc070', .95 * bulb)); gr.addColorStop(.25, rgba('#ff9a40', .35 * bulb)); gr.addColorStop(1, rgba('#ff9a40', 0)); e.fillStyle = gr; e.fillRect(-600, -1800, 1200, 1200); e.restore(); }
  if (bulb > 0) { g.save(); const gr = g.createRadialGradient(0, -1210, 0, 0, -1210, 1100); gr.addColorStop(0, rgba('#ffb060', .28 * bulb)); gr.addColorStop(1, rgba('#ffb060', 0)); g.fillStyle = gr; g.fillRect(-700, -1500, 1400, 1500); g.restore(); }
}

// —— a zombie forearm with a soaked bandage (the twist), drawn in one light colour ——
export function bandagedArm(g, col = '#ff3a30') {
  const skin = { f: '#8fa08a', s: '#56664e', l: '#1c2418', lw: 3 };
  cel(g, limb([-700, 260], [-120, 60], 190, 150), { ...skin, so: [0, -30] });
  cel(g, limb([-120, 60], [240, -160], 150, 120), { ...skin, so: [0, -26] });
  for (let i = 0; i < 4; i++) { const x = -40 + i * 60, y = 10 - i * 38; cel(g, poly([[x - 40, y - 90], [x + 30, y - 120], [x + 70, y + 40], [x, y + 70]]), { f: '#e8e0d0', s: '#a8a090', so: [-6, -10], l: '#3a3428', lw: 2.4 }); }
  cel(g, [[40, -60], [110, -90], [140, -30], [90, 10], [50, -10]], { f: '#7a0a14', s: '#4a0408', l: '#2a0206', lw: 2 });
  for (let f = 0; f < 4; f++) { const a = -.7 + f * .22; cel(g, limb([240, -160], [240 + 150 * C(a), -160 + 150 * S(a)], 46, 30), { ...skin }); }
  g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(col, .5); g.fillRect(-2000, -2000, 4000, 4000); g.restore();
}
