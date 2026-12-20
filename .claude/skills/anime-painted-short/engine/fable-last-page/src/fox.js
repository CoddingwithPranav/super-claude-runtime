// The fox. One design, drawn from three construction views that share every
// proportion and colour: side (walk / sit / hop), front-¾ head, front body.
import { spline, cel, ink, fillPts, pathOf, xform, translate, lerp, clamp, TAU, mix, noise } from './lib.js';

export const FOX = {
  base: '#e46a32', shade: '#b0442c', white: '#f7ecdc', whiteShade: '#cdb7ad',
  dark: '#4b2b23', darkShade: '#2c1813', line: '#3a1a12', iris: '#6b3216', pupil: '#1d0d08',
  earIn: '#f4d9c8', nose: '#24140f', tongue: '#d8706a',
};

const V = (a, b) => [a[0] + b[0], a[1] + b[1]];
const MID = (a, b, k = 0.5) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

// Two-bone reach from a to target with given lengths; bend picks the side.
function reach(a, t, l1, l2, bend) {
  const dx = t[0] - a[0], dy = t[1] - a[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const ang = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const j = ang + bend * k;
  return [a[0] + Math.cos(j) * l1, a[1] + Math.sin(j) * l1];
}

// A tapered limb through joints with widths, as a closed outline.
function limb(joints, widths) {
  const sp = spline(joints, false, 6), n = sp.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = sp[Math.max(0, i - 1)], b = sp[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const u = (i / (n - 1)) * (widths.length - 1), i0 = Math.floor(u), w = lerp(widths[i0], widths[Math.min(widths.length - 1, i0 + 1)], u - i0) / 2;
    L.push([sp[i][0] - ty * w, sp[i][1] + tx * w]); R.push([sp[i][0] + ty * w, sp[i][1] - tx * w]);
  }
  return [...L, ...R.reverse()];
}

// ---------------- side view ----------------
// pose: { C chest, H hip, neck [dx,dy] from chest to head centre, ha head pitch,
// ears [near,far] radians, mouth 0..1, blink 0..1, legs {fn,ff,hn,hf} paw targets,
// lift {fn..} 0..1 per paw (swing), tail {a, curl, puff}, sit 0..1, lantern {...} }
export function standPose(o = {}) {
  return Object.assign({
    C: [24, -54], H: [-28, -52], neck: [24, -38], ha: 0, ears: [0, 0.05], mouth: 0, blink: 0, look: 0,
    legs: { fn: [28, 0], ff: [20, 0], hn: [-26, 0], hf: [-34, 0] }, tail: { a: 0.25, curl: 0.3, wave: 0 }, sit: 0,
  }, o);
}

// The walk: eight drawings, each held for two frames. phase 0..1.
export function walkPose(phase, o = {}) {
  const P = (ph) => { const f = ((ph % 1) + 1) % 1; if (f < 0.62) { const k = f / 0.62; return [lerp(15, -15, k), 0]; } const k = (f - 0.62) / 0.38; return [lerp(-15, 17, k * k * (3 - 2 * k)), -Math.sin(Math.PI * k) * 9]; };
  const fn = P(phase), ff = P(phase + 0.5), hn = P(phase + 0.25), hf = P(phase + 0.75);
  const bob = -Math.cos(phase * TAU * 2) * 2.2;
  return standPose(Object.assign({
    C: [24, -54 + bob], H: [-28, -52 - bob * 0.6], neck: [24, -38 + bob * 0.4],
    legs: { fn: [28 + fn[0], fn[1]], ff: [22 + ff[0], ff[1]], hn: [-26 + hn[0], hn[1]], hf: [-32 + hf[0], hf[1]] },
    tail: { a: 0.32, curl: 0.25, wave: Math.sin(phase * TAU - 1) * 0.12 },
  }, o));
}

function sideHead(p, s) {
  // local head outline, facing +x. Cheek ruff at the back-bottom.
  const m = p.mouth ?? 0;
  const top = [[-24, -6], [-18, -21], [-3, -27], [12, -21], [24, -11], [35, -6], [39, -2], [37, 3]];
  const jaw = [[27, 6 + m * 5], [19, 10 + m * 4], [13, 13], [7, 19], [1, 14], [-5, 21], [-11, 15], [-19, 17], [-22, 8]];
  return { outline: spline([...top, ...jaw], true, 5), m };
}

function drawSideHead(g, p, lw, light) {
  const hp = sideHead(p);
  const toW = pts => xform(pts, p._hc[0], p._hc[1], 1.22, p.ha);
  const out = toW(hp.outline);
  // ears first (far, then near)
  const ear = (base, a, far) => {
    const e = [[-9, 0], [-13, -16], [-7, -34], [0, -41], [7, -27], [9, -11], [7, 0]].map(q => rot(q, a));
    const pts = toW(translate(spline(e, true, 5), base[0], base[1]));
    cel(g, pts, { base: far ? FOX.shade : FOX.base, shade: FOX.dark, light: rot([0, 9], p.ha + a), lw, lineColor: FOX.line, seed: far ? 11 : 12 });
    if (!far) { // inner fur fluff
      const fl = toW(translate(spline([[-4, -4], [-3, -18], [1, -28], [4, -14], [4, -3]].map(q => rot(q, a)), true, 4), base[0], base[1]));
      cel(g, fl, { base: FOX.earIn, shade: FOX.whiteShade, light: [1, -2], line: false });
    }
  };
  ear([2, -21], (p.ears?.[1] ?? 0) - 0.08, true);
  // head fill
  cel(g, out, {
    base: FOX.base, shade: FOX.shade, light: light, lw: lw * 1.1, lineColor: FOX.line, seed: 21,
    extra: gg => {
      // white lower face and cheek
      fillPts(gg, toW(spline([[42, 0], [28, 1], [14, 2], [2, 1], [-12, 5], [-26, 4], [-26, 30], [42, 30]], true, 4)), FOX.white);
      fillPts(gg, toW(spline([[-26, 18], [-6, 22], [8, 24], [20, 16], [20, 30], [-26, 30]], true, 4)), FOX.whiteShade);
    },
  });
  // cheek split line and mouth
  ink(g, toW(spline([[36, 2], [29, 4 + hp.m * 4], [22, 5 + hp.m * 3]], false, 4)), { w: lw * 0.7, color: FOX.line });
  if (hp.m > 0.15) fillPts(g, toW(spline([[35, 3], [25, 5], [21, 7 + hp.m * 4], [30, 6 + hp.m * 5]], true, 4)), '#5a2420');
  // nose
  fillPts(g, toW(spline([[34, -6], [39, -4], [40, 1], [36, 2], [33, -2]], true, 4)), FOX.nose);
  // eye: almond, lids heavier on top
  const bl = clamp(p.blink ?? 0);
  if (bl < 0.85) {
    const eh = 6.5 * (1 - bl);
    const eye = toW(spline([[3, -10], [8, -10 - eh * 0.95], [15, -11 - eh * 0.6], [19, -12], [15, -10 + eh * 0.55], [8, -9 + eh * 0.6]], true, 5));
    fillPts(g, eye, FOX.white);
    g.save(); pathOf(g, eye); g.clip();
    const ec = toW([[11 + (p.look ?? 0) * 2, -11]])[0];
    g.fillStyle = FOX.iris; g.beginPath(); g.ellipse(ec[0], ec[1], 5.6, 7.4, p.ha, 0, TAU); g.fill();
    g.fillStyle = FOX.pupil; g.beginPath(); g.ellipse(ec[0] + 0.6, ec[1], 3.4, 5, p.ha, 0, TAU); g.fill();
    g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(ec[0] - 1.4, ec[1] - 2.6, 2, 0, TAU); g.fill(); g.beginPath(); g.arc(ec[0] + 1.6, ec[1] + 2.4, 0.9, 0, TAU); g.fill();
    if (p.eyeLight) { g.fillStyle = p.eyeLight; g.beginPath(); g.arc(ec[0] + 0.5, ec[1] + 0.8, 1.2, 0, TAU); g.fill(); }
    g.restore();
    ink(g, toW(spline([[2, -9], [8, -10.5 - eh], [15, -11.5 - eh * 0.65], [21, -13.5]], false, 4)), { w: lw * 1.4, color: FOX.line, taper: [0.1, 0.4] });
  } else {
    ink(g, toW(spline([[2, -9], [10, -7], [20, -11]], false, 4)), { w: lw * 1.3, color: FOX.line, taper: [0.15, 0.3] });
  }
  ear([-6, -22], (p.ears?.[0] ?? 0) - 0.12, false);
  return out;
}

function tailOutline(root, p, s = 1) {
  const t = p.tail, a0 = Math.PI - (t.a ?? 0.25), spine = [root];
  let ang = a0, x = root[0], y = root[1];
  for (let i = 1; i <= 7; i++) { ang += (t.curl ?? 0.3) * 0.17 + (t.wave ?? 0) * Math.sin(i * 0.9) * 0.6 * (i / 7); x += Math.cos(ang) * 12 * s; y += Math.sin(ang) * 12 * s; spine.push([x, y]); }
  const sp = spline(spine, false, 5), n = sp.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), a = sp[Math.max(0, i - 1)], b = sp[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    let w = (6 + 19 * Math.sin(Math.PI * Math.min(1, u * 1.04) ** 0.7)) * s * (1 - u ** 3 * 0.92) * (t.puff ?? 1);
    const notch = (i % 5 === 2 ? 1.12 : 1);
    L.push([sp[i][0] - ty * w * notch, sp[i][1] + tx * w * notch]); R.push([sp[i][0] + ty * w, sp[i][1] - tx * w]);
  }
  return { out: [...L, ...R.reverse()], spine: sp };
}

// Draws the side-view fox with its feet at local (0,0), facing +x.
// light: direction toward the key light in local units.
export function drawFoxSide(g, x, y, s, p, o = {}) {
  const light = o.light ?? [5, -6], lw = (o.line ?? 1.7) / s, flip = o.flip ? -1 : 1;
  g.save(); g.translate(x, y); g.scale(s * flip, s);
  const C = p.C, Hp = p.H;
  const sitK = p.sit ?? 0;
  const shoulder = V(C, [2, 4]), hipJ = V(Hp, [2, 2]);
  const legs = p.legs;
  const frontLeg = (paw, far) => {
    const el = reach(shoulder, paw, 24, 30, -1);
    const wrist = MID(el, paw, 0.8);
    const pts = limb([V(shoulder, [0, -6]), el, wrist, paw], [20, 12, 8.5, 8.5]);
    cel(g, pts, { base: far ? FOX.shade : FOX.base, shade: far ? FOX.darkShade : FOX.shade, light, lw, lineColor: FOX.line, seed: far ? 31 : 32,
      extra: gg => { fillPts(gg, [[paw[0] - 30, wrist[1] - 6], [paw[0] + 30, wrist[1] - 10], [paw[0] + 30, paw[1] + 20], [paw[0] - 30, paw[1] + 20]], far ? FOX.darkShade : FOX.dark); } });
    const pw = spline([[paw[0] - 5, paw[1] - 4], [paw[0] + 1, paw[1] - 6], [paw[0] + 8, paw[1] - 3], [paw[0] + 9, paw[1] + 0.5], [paw[0] - 5, paw[1] + 0.5]], true, 4);
    cel(g, pw, { base: far ? FOX.darkShade : FOX.dark, lw: lw * 0.8, lineColor: FOX.line });
  };
  const hindLeg = (paw, far) => {
    if (sitK > 0.5) return;
    const hock = V(paw, [-8, -17]);
    const knee = reach(hipJ, hock, 26, 26, 1);
    const pts = limb([V(hipJ, [-4, -8]), V(hipJ, [6, 6]), knee, hock, paw], [36, 28, 14, 9, 8]);
    cel(g, pts, { base: far ? FOX.shade : FOX.base, shade: far ? FOX.darkShade : FOX.shade, light, lw, lineColor: FOX.line, seed: far ? 33 : 34,
      extra: gg => fillPts(gg, [[hock[0] - 30, hock[1] + 4], [hock[0] + 30, hock[1] + 4], [paw[0] + 30, paw[1] + 20], [paw[0] - 30, paw[1] + 20]], far ? FOX.darkShade : FOX.dark) });
    cel(g, spline([[paw[0] - 5, paw[1] - 4], [paw[0] + 2, paw[1] - 5], [paw[0] + 8, paw[1] - 2], [paw[0] + 8, paw[1] + 0.5], [paw[0] - 5, paw[1] + 0.5]], true, 4), { base: far ? FOX.darkShade : FOX.dark, lw: lw * 0.8, lineColor: FOX.line });
  };

  // far side limbs
  frontLeg(legs.ff, true); hindLeg(legs.hf, true);
  // tail behind the body
  const tl = tailOutline(V(Hp, [-20, sitK > 0.5 ? 2 : -12]), p);
  cel(g, tl.out, { base: FOX.base, shade: FOX.shade, light, lw, lineColor: FOX.line, seed: 41,
    extra: gg => { const tip = tl.spine[Math.floor(tl.spine.length * 0.74)]; gg.fillStyle = FOX.white; gg.beginPath(); gg.arc(tip[0], tip[1], 60, 0, TAU); gg.save(); gg.clip(); gg.restore();
      const n = tl.spine.length; const k = Math.floor(n * 0.72), a = tl.spine[k], b = tl.spine[n - 1];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      fillPts(gg, [[a[0] - dy / l * 40, a[1] + dx / l * 40], [a[0] + dy / l * 40, a[1] - dx / l * 40], [b[0] + dx * 2 + dy / l * 40, b[1] + dy * 2 - dx / l * 40], [b[0] + dx * 2 - dy / l * 40, b[1] + dy * 2 + dx / l * 40]], FOX.white); } });
  // fur strokes inside tail
  for (let i = 3; i < tl.spine.length - 6; i += 7) { const q = tl.spine[i], q2 = tl.spine[i + 3]; ink(g, [q, MID(q, q2, 0.6), q2].map((v, j) => [v[0], v[1] + (j - 1) * 3]), { w: lw * 0.6, color: FOX.line, taper: [0.4, 0.4] }); }

  // body
  let body;
  if (sitK > 0.5) {
    body = spline([V(C, [22, -8]), V(C, [16, 18]), V(Hp, [36, 18]), V(Hp, [20, 20]), V(Hp, [-14, 18]), V(Hp, [-26, 0]), V(Hp, [-20, -24]), MID(C, Hp, 0.5).map((v, i) => v + [-8, -20][i]), V(C, [-6, -26]), V(C, [12, -34])], true, 6);
  } else {
    const mid = MID(C, Hp);
    body = spline([V(C, [22, -4]), V(C, [12, 20]), V(mid, [0, 19]), V(Hp, [4, 18]), V(Hp, [-12, 20]), V(Hp, [-24, 2]), V(Hp, [-16, -20]), V(mid, [0, -25]), V(C, [-8, -26]), V(C, [12, -34])], true, 6);
  }
  cel(g, body, { base: FOX.base, shade: FOX.shade, light, lw: lw * 1.1, lineColor: FOX.line, seed: 51,
    extra: gg => { // chest bib, belly shadow
      fillPts(gg, spline([V(C, [32, -20]), V(C, [26, 4]), V(C, [12, 26]), V(C, [4, 10]), V(C, [14, -18])], true, 5), FOX.white);
      fillPts(gg, spline([V(C, [24, 2]), V(C, [12, 26]), V(C, [6, 18])], true, 4), FOX.whiteShade);
    } });
  if (sitK > 0.5) { // haunch line and a folded hind paw
    ink(g, spline([V(Hp, [-14, -16]), V(Hp, [6, -12]), V(Hp, [22, 2]), V(Hp, [28, 14])], false, 5), { w: lw * 0.9, color: FOX.line });
    cel(g, spline([V(Hp, [14, 14]), V(Hp, [40, 13]), V(Hp, [44, 19]), V(Hp, [14, 21])], true, 4), { base: FOX.dark, lw: lw * 0.8, lineColor: FOX.line });
  }
  // near limbs
  hindLeg(legs.hn, false);
  frontLeg(legs.fn, false);
  // neck tuft + head
  p._hc = V(C, p.neck);
  const neck = spline([V(C, [8, -30]), V(p._hc, [-14, -10]), V(p._hc, [-4, 10]), V(C, [30, -10])], true, 5);
  cel(g, neck, { base: FOX.base, shade: FOX.shade, light, line: false, extra: gg => fillPts(gg, spline([V(p._hc, [0, 8]), V(C, [30, -12]), V(C, [20, -4]), V(p._hc, [-10, 12])], true, 4), FOX.white) });
  const headOut = drawSideHead(g, p, lw, light);
  if (o.after) o.after(g, p);
  g.restore();
  return { head: p._hc, headOut };
}

// ---------------- front / three-quarter head ----------------
// h: { turn -1..1, tilt rad, ears [L,R] swivel rad (+ outward), flat 0..1,
// blink [L,R] 0..1, look [x,y], sniff 0..1, mouth 0..1, eyeLight colour }
export function drawFoxHead(g, x, y, s, h, o = {}) {
  const t = h.turn ?? 0, lw = (o.line ?? 3) / s, light = o.light ?? [6, -7];
  g.save(); g.translate(x, y); g.rotate(h.tilt ?? 0); g.scale(s, s);
  const kl = 1 + 0.22 * t, kr = 1 - 0.38 * t, fx = t * 26;
  const X = (px) => px < 0 ? px * kl + fx * 0.25 : px * kr + fx * 0.25;
  const P = (pts) => pts.map(([px, py]) => [X(px), py]);
  const flat = h.flat ?? 0;
  const ear = (side, sw) => {
    const sg = side; // -1 left, +1 right
    const base = [sg * 26, -34], ang = sg * (0.28 + sw + flat * 1.25), wk = clamp(Math.cos(sw * 1.6) * (side < 0 ? kl : kr), 0.35, 1.2);
    const e = [[-15, 6], [-13, -18], [-6, -46], [0, -58], [7, -44], [14, -16], [15, 6]].map(([ex, ey]) => rot([ex * wk, ey * (1 - flat * 0.18)], ang));
    const pts = spline(e.map(q => [X(base[0]) + q[0], base[1] + q[1]]), true, 5);
    cel(g, pts, { base: FOX.base, shade: FOX.shade, light, lw: lw * 1.05, lineColor: FOX.line, seed: 60 + side,
      extra: gg => { // black tip, cream inner fluff
        const tip = rot([0, -60], ang); gg.fillStyle = FOX.dark; gg.beginPath(); gg.ellipse(X(base[0]) + tip[0], base[1] + tip[1], 18, 18, 0, 0, TAU); gg.fill();
        const inner = spline([[-8, 4], [-7, -16], [-2, -38], [2, -40], [7, -18], [8, 4]].map(([ex, ey]) => rot([ex * wk * Math.max(0.2, Math.cos(sw * 2.2)), ey], ang)).map(q => [X(base[0]) + q[0], base[1] + q[1]]), true, 4);
        fillPts(gg, inner, FOX.earIn);
        for (let i = 0; i < 4; i++) { const a = rot([(i - 1.5) * 3 * wk, -6 - i * 7], ang), b = rot([(i - 1.5) * 4 * wk, -20 - i * 6], ang); ink(gg, [[X(base[0]) + a[0], base[1] + a[1]], [X(base[0]) + b[0], base[1] + b[1]]], { w: lw * 0.55, color: FOX.whiteShade }); }
      } });
  };
  ear(-1, h.ears?.[0] ?? 0); ear(1, h.ears?.[1] ?? 0);
  // head mass with cheek ruffs
  const head = spline(P([[0, -46], [24, -42], [42, -26], [50, -6], [62, 6], [52, 12], [60, 24], [42, 28], [30, 38], [14, 44], [0, 46], [-14, 44], [-30, 38], [-42, 28], [-60, 24], [-52, 12], [-62, 6], [-50, -6], [-42, -26], [-24, -42]]), true, 5);
  cel(g, head, { base: FOX.base, shade: FOX.shade, light, lw: lw * 1.15, lineColor: FOX.line, seed: 70,
    extra: gg => {
      // white cheeks and muzzle, orange bridge of the nose stays
      fillPts(gg, spline(P([[-64, 8], [-40, 6], [-24, 10], [-10, 4], [-6 + fx * 0.6, 14], [6 + fx * 0.6, 14], [10, 4], [24, 10], [40, 6], [64, 8], [60, 60], [-60, 60]]), true, 5), FOX.white);
      fillPts(gg, spline(P([[-60, 26], [-30, 34], [0, 40], [30, 34], [60, 26], [60, 60], [-60, 60]]), true, 4), FOX.whiteShade);
      // muzzle shadow on the turned-away side
      fillPts(gg, spline(P([[t > 0 ? 8 : -8, 8], [t > 0 ? 26 : -26, 18], [t > 0 ? 14 : -14, 34]]), true, 4), FOX.whiteShade);
    } });
  // forehead fur tuft lines
  ink(g, spline(P([[-6, -44], [-2, -36], [-4, -30]]), false, 3), { w: lw * 0.6, color: FOX.line });
  ink(g, spline(P([[6, -44], [3, -38], [5, -33]]), false, 3), { w: lw * 0.6, color: FOX.line });
  // eyes
  const eye = (side, bl) => {
    const cx = X(side * 22), cy = -6, far = (side > 0 && t > 0) || (side < 0 && t < 0);
    const ew = 14 * (side < 0 ? kl : kr), eh = 13 * (1 - bl), lk = h.look ?? [0, 0];
    if (bl > 0.8) { // closed: a soft downward arc and a lash flick
      ink(g, spline([[cx - ew, cy + 1], [cx, cy + 4], [cx + ew, cy - 1]], false, 5), { w: lw * 1.3, color: FOX.line, taper: [0.2, 0.2] });
      ink(g, [[cx + side * ew * 0.9, cy - 0.5], [cx + side * (ew + 5), cy - 4]], { w: lw * 0.9, color: FOX.line, taper: [0.1, 0.6] });
      return;
    }
    const ox = cx + side * ew, ix0 = cx - side * ew;           // outer / inner corners
    const outline = spline([[ix0, cy + 3], [lerp(ix0, ox, 0.3), cy - eh * 0.95], [lerp(ix0, ox, 0.72), cy - eh * 1.02], [ox, cy - 5], [lerp(ix0, ox, 0.7), cy + eh * 0.82], [lerp(ix0, ox, 0.25), cy + eh * 0.8]], true, 6);
    fillPts(g, outline, FOX.white);
    g.save(); pathOf(g, outline); g.clip();
    const ix = cx + lk[0] * ew * 0.35 + t * 3, iy = cy + lk[1] * 3;
    g.fillStyle = FOX.iris; g.beginPath(); g.ellipse(ix, iy, ew * 0.74, 12.5, 0, 0, TAU); g.fill();
    g.fillStyle = mix(FOX.iris, '#e9b05a', 0.55); g.beginPath(); g.ellipse(ix, iy + 5, ew * 0.56, 6, 0, 0, TAU); g.fill();
    g.fillStyle = FOX.pupil; g.beginPath(); g.ellipse(ix, iy - 0.5, ew * 0.42, 8.6, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(60,25,15,0.22)'; g.beginPath(); g.ellipse(cx, cy - eh * 0.95, ew * 1.2, eh * 0.32, 0, 0, TAU); g.fill();
    g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(ix - ew * 0.25, iy - 5, 3.4, 4.2, -0.3, 0, TAU); g.fill();
    g.beginPath(); g.arc(ix + ew * 0.25, iy + 4.5, 1.5, 0, TAU); g.fill();
    if (h.eyeLight) { g.fillStyle = h.eyeLight; g.beginPath(); g.ellipse(ix + ew * 0.12, iy + 1.5, 2.6, 1.9, 0, 0, TAU); g.fill(); }
    g.restore();
    ink(g, spline([[ix0 - side * 1, cy + 4], [lerp(ix0, ox, 0.3), cy - eh - 0.6], [lerp(ix0, ox, 0.72), cy - eh * 1.08], [ox + side * 2, cy - 5.5]], false, 6), { w: lw * 1.7, color: FOX.line, taper: [0.2, 0.15] });
    ink(g, [[ox - side * 1, cy - 5], [ox + side * 5, cy - 8]], { w: lw * 1.0, color: FOX.line, taper: [0.05, 0.7] });
    ink(g, spline([[lerp(ix0, ox, 0.25), cy + eh * 0.82], [lerp(ix0, ox, 0.7), cy + eh * 0.84]], false, 4), { w: lw * 0.6, color: FOX.line, taper: [0.4, 0.4] });
    void far;
  };
  eye(-1, clamp(h.blink?.[0] ?? 0)); eye(1, clamp(h.blink?.[1] ?? 0));
  // nose and mouth
  const sn = h.sniff ?? 0, nx = fx * 1.05, ny = 16 - sn * 2;
  ink(g, spline([[X(-4) + nx * 0.3, -12], [nx * 0.9 - 4, 4]], false, 3), { w: lw * 0.55, color: FOX.shade });
  const nose = spline([[nx - 8 - sn, ny - 3], [nx, ny - 5 - sn], [nx + 8 + sn, ny - 3], [nx + 4, ny + 3], [nx, ny + 4], [nx - 4, ny + 3]], true, 4);
  fillPts(g, nose, FOX.nose); ink(g, nose, { closed: true, w: lw * 0.5, color: FOX.line });
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(nx - 2, ny - 3 - sn, 2.6, 1.2, -0.2, 0, TAU); g.fill();
  const m = h.mouth ?? 0;
  ink(g, spline([[nx, ny + 4], [nx, ny + 9]], false, 2), { w: lw * 0.7, color: FOX.line, taper: [0, 0.4] });
  if (m > 0.1) {
    const mo = spline([[nx - 9, ny + 10], [nx, ny + 9], [nx + 9, ny + 10], [nx + 5, ny + 10 + m * 9], [nx - 5, ny + 10 + m * 9]], true, 4);
    fillPts(g, mo, '#4d1e1a'); fillPts(g, spline([[nx - 5, ny + 11 + m * 6], [nx + 5, ny + 11 + m * 6], [nx + 3, ny + 10 + m * 9], [nx - 3, ny + 10 + m * 9]], true, 3), FOX.tongue);
    ink(g, mo, { closed: true, w: lw * 0.7, color: FOX.line });
  } else {
    ink(g, spline([[nx - 9, ny + 11], [nx - 4, ny + 12], [nx, ny + 9]], false, 4), { w: lw * 0.7, color: FOX.line, taper: [0.3, 0.1] });
    ink(g, spline([[nx + 9, ny + 11], [nx + 4, ny + 12], [nx, ny + 9]], false, 4), { w: lw * 0.7, color: FOX.line, taper: [0.3, 0.1] });
  }
  if (sn > 0.3) { ink(g, [[nx - 7, ny - 9], [nx - 3, ny - 11]], { w: lw * 0.5, color: FOX.shade }); ink(g, [[nx + 7, ny - 9], [nx + 3, ny - 11]], { w: lw * 0.5, color: FOX.shade }); }
  // whisker dots
  g.fillStyle = FOX.whiteShade; for (const d of [[-12, 6], [-15, 10], [12, 6], [15, 10]]) { g.beginPath(); g.arc(nx + d[0], ny + d[1] - 6, 1.1, 0, TAU); g.fill(); }
  g.restore();
}

// ---------------- front sitting body ----------------
// b: { head (as drawFoxHead), neckY, pawLift 0..1 (right paw), pawX, tail flick 0..1, lean }
export function drawFoxFront(g, x, y, s, b, o = {}) {
  const lw = (o.line ?? 2.4) / s, light = o.light ?? [7, -6];
  g.save(); g.translate(x, y); g.scale(s, s);
  // tail around the left side, tip curling toward the front
  const fl = b.flick ?? 0;
  const tail = spline([[30, -12], [78, -30], [112, -10], [110 + fl * 10, 12 - fl * 34], [70 + fl * 30, 24 - fl * 36], [20, 10]], true, 6);
  cel(g, tail, { base: FOX.base, shade: FOX.shade, light, lw, lineColor: FOX.line, seed: 81,
    extra: gg => fillPts(gg, spline([[110, -40], [150, 0], [124, 44], [78 + fl * 30, 34 - fl * 36], [92 + fl * 16, 0 - fl * 24]], true, 4), FOX.white) });
  // torso: haunches wide at the bottom
  const torso = spline([[-26, -100], [-38, -72], [-48, -36], [-60, -12], [-52, 2], [0, 4], [52, 2], [60, -12], [48, -36], [38, -72], [26, -100]], true, 6);
  cel(g, torso, { base: FOX.base, shade: FOX.shade, light, lw: lw * 1.1, lineColor: FOX.line, seed: 82,
    extra: gg => { fillPts(gg, spline([[-24, -108], [24, -108], [30, -76], [18, -44], [0, -34], [-18, -44], [-30, -76]], true, 5), FOX.white);
      fillPts(gg, spline([[-20, -62], [20, -62], [14, -42], [0, -36], [-14, -42]], true, 4), FOX.whiteShade); } });
  ink(g, spline([[-44, -36], [-36, -18], [-38, 0]], false, 4), { w: lw * 0.8, color: FOX.line });
  ink(g, spline([[44, -36], [36, -18], [38, 0]], false, 4), { w: lw * 0.8, color: FOX.line });
  // front legs: two straight columns, dark socks; the right one may lift
  const leg = (side, lift) => {
    const bx = side * 15, top = -62, py = -lift * 30, px = bx + side * 2 + (side > 0 ? (b.pawX ?? 0) * lift : 0);
    const pts = limb([[bx, top], [bx + (px - bx) * 0.4, -30 + py * 0.4], [px, -8 + py]], [19, 14, 13]);
    cel(g, pts, { base: FOX.base, shade: FOX.shade, light, lw, lineColor: FOX.line, seed: 90 + side,
      extra: gg => fillPts(gg, [[px - 20, -22 + py * 0.8], [px + 20, -22 + py * 0.8], [px + 20, 10 + py], [px - 20, 10 + py]], FOX.dark) });
    const paw = spline([[px - 9, -8 + py], [px - 7, -1 + py], [px, 1 + py], [px + 7, -1 + py], [px + 9, -8 + py], [px, -10 + py]], true, 4);
    cel(g, paw, { base: FOX.dark, shade: FOX.darkShade, light: [2, -3], lw: lw * 0.9, lineColor: FOX.line });
    ink(g, [[px - 3, -1 + py], [px - 3, -6 + py]], { w: lw * 0.5, color: '#1a0c08' }); ink(g, [[px + 3, -1 + py], [px + 3, -6 + py]], { w: lw * 0.5, color: '#1a0c08' });
  };
  leg(-1, 0); leg(1, b.pawLift ?? 0);
  // the chest bib falls over the tops of the legs
  const bib = spline([[-26, -104], [26, -104], [30, -78], [22, -52], [8, -40], [0, -44], [-8, -40], [-22, -52], [-30, -78]], true, 5);
  fillPts(g, bib, FOX.white);
  g.save(); pathOf(g, bib); g.clip(); fillPts(g, translate(bib, -6, 8), FOX.whiteShade); fillPts(g, translate(bib, 0, -6), FOX.white); g.restore();
  ink(g, spline([[-24, -56], [-14, -46], [-8, -40], [0, -44], [8, -40], [14, -46], [24, -56]], false, 4), { w: lw * 0.7, color: FOX.line, taper: [0.3, 0.3] });
  // head on top
  drawFoxHead(g, 0, -126 + (b.headDy ?? 0), 1.12, b.head, { line: (o.line ?? 2.4) / s, light });
  g.restore();
}

// ---------------- the paper lantern ----------------
// A small round paper lantern on a short stick. swing rad, glowK brightness.
export function drawLantern(g, x, y, s, swing = 0, glowK = 1, lw = 1.4) {
  g.save(); g.translate(x, y); g.rotate(swing); g.scale(s, s);
  const L = lw / s;
  ink(g, [[0, -34], [0, -18]], { w: L * 1.6, color: '#3b2516', taper: [0, 0] });
  const body = spline([[0, -18], [11, -15], [14, -6], [12, 4], [0, 8], [-12, 4], [-14, -6], [-11, -15]], true, 6);
  const pa = mix('#f6c869', '#fff1c4', glowK * 0.6), pb = mix('#c46a2a', '#f19a3e', glowK);
  cel(g, body, { base: pa, shade: pb, light: [0, 0], lw: L, lineColor: '#5a3216', seed: 7,
    extra: gg => { gg.fillStyle = pb; gg.beginPath(); gg.ellipse(0, -5, 15, 13, 0, 0, TAU); gg.fill(); gg.fillStyle = pa; gg.beginPath(); gg.ellipse(-1, -6, 9.5, 9, 0, 0, TAU); gg.fill();
      gg.fillStyle = mix('#fff6d8', '#ffffff', glowK * 0.5); gg.beginPath(); gg.ellipse(-1, -4, 4, 5, 0, 0, TAU); gg.fill(); } });
  for (const k of [-9, -3.5, 2]) ink(g, spline([[-12.5 + Math.abs(k + 5) * 0.2, k], [0, k + 1.6], [12.5 - Math.abs(k + 5) * 0.2, k]], false, 4), { w: L * 0.55, color: '#9a5524', taper: [0.1, 0.1] });
  cel(g, [[-6, -20], [6, -20], [7, -16], [-7, -16]], { base: '#2e2018', lw: L * 0.7, lineColor: '#1d120c' });
  cel(g, [[-5, 6], [5, 6], [6, 10], [-6, 10]], { base: '#2e2018', lw: L * 0.7, lineColor: '#1d120c' });
  g.restore();
}
