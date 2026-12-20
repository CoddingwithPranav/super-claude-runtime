// The sky-whale: one model definition that every shot and every pod member is generated from.
// Geometry is rebuilt every frame from a pose (swim phase, fin spread, head lift, ...);
// the drawing style (plates, ink, kage) lives in the shaders, keyed on the surface coordinates this emits.
import { add, sub, mul, dot, cross, norm, len, curve, clamp, smooth, rotAxis, hash, rng, lerp } from './math.js';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- designs (the model sheet)
const BASE = {
  name: 'Old Whale', L: 120, girth: 1, height: 1, seed: 7,
  // side/top profile in metres for a 120 m whale (scaled by L/120): top, bottom, half-width, centre offset
  // side profile as absolute top/bottom lines (rorqual: flat sloping rostrum, deep pleated throat), and half-width
  top: [[0, -0.4], [0.01, 2.0], [0.04, 4.4], [0.09, 6.6], [0.15, 8.7], [0.23, 10.6], [0.33, 11.8], [0.45, 11.8], [0.57, 10.6], [0.67, 8.8], [0.75, 6.8], [0.82, 5.2], [0.875, 4.2], [0.93, 3.3], [1, 2.4]],
  bot: [[0, -1.6], [0.01, -4.6], [0.04, -8.8], [0.09, -12.0], [0.15, -13.6], [0.23, -14.1], [0.33, -13.8], [0.45, -12.6], [0.57, -10.2], [0.67, -7.2], [0.75, -4.8], [0.82, -3.0], [0.875, -2.2], [0.93, -1.6], [1, -1.0]],
  W: [[0, 0.7], [0.01, 4.2], [0.04, 8.2], [0.09, 11.0], [0.15, 12.5], [0.23, 13.3], [0.33, 13.4], [0.45, 12.6], [0.57, 10.6], [0.67, 7.6], [0.75, 4.7], [0.82, 2.7], [0.875, 1.9], [0.93, 1.45], [1, 0.8]],
  hull: ['#3f7f79', '#45887e', '#4d9082', '#3b7773', '#539585'], keel: '#e6d6b4', rust: 0.55, patches: 0.16,
  fin: { s: 0.275, th: 0.6, spars: [30, 36, 39, 37, 32, 26, 19], open: 1.15, closed: 0.62, scale: 1 },
  fluke: { span: 19.5, chord: 11 },
  mast: { s: 0.405, h: 23, lean: 0.12 },
  pennants: [{ len: 42, w: 3.4, col: '#b8473a', band: '#ecd9b0' }, { len: 34, w: 2.6, col: '#d6a64e', band: '#a8483a' }, { len: 28, w: 2.2, col: '#4f6292', band: '#ecd9b0' }],
  pine: { s: 0.535, th: 0.05, h: 19, bend: 0.5, pads: 5 },
  shrubs: 9, sods: 10, flowers: 170,
  eye: { s: 0.098, th: 0.47, r: 2.4 },
  motion: { period: 6.2, amp: 1 },
};

export const DESIGNS = {
  old: BASE,
  drover: { ...BASE, name: 'Drover', L: 138, girth: 1.12, height: 1.08, seed: 21, hull: ['#2f6a6a', '#3a7a76', '#2c5f63', '#457f78', '#356f6c'], rust: 0.35, patches: 0.08,
    fin: { ...BASE.fin, spars: [36, 44, 48, 46, 40, 32, 24], scale: 1.15 }, mast: { s: 0.4, h: 30, lean: 0.06 }, pine: { s: 0.56, th: -0.06, h: 13, bend: 0.3, pads: 3 }, shrubs: 6, flowers: 90, motion: { period: 7.4, amp: 0.85 } },
  pip: { ...BASE, name: 'Pip', L: 58, girth: 1.12, height: 1.1, seed: 33, hull: ['#5aa39a', '#6fb5a3', '#62ab9a', '#7cbcaa', '#55998f'], rust: 0.08, patches: 0.02,
    top: BASE.top.map(([s, v]) => [s, v * (s < 0.25 ? 1.1 : 1)]), fin: { ...BASE.fin, spars: [26, 31, 33, 31, 27, 21, 16], scale: 1 }, mast: null, pennants: [{ len: 20, w: 2.0, col: '#d6a64e', band: '#a8483a' }],
    pine: { s: 0.5, th: 0.0, h: 7, bend: 0.25, pads: 2 }, shrubs: 3, sods: 4, flowers: 60, eye: { s: 0.105, th: 0.47, r: 2.9 }, motion: { period: 3.6, amp: 1.25 } },
  elder: { ...BASE, name: 'Elder', L: 128, girth: 1.04, height: 1.02, seed: 47, hull: ['#4d7a6e', '#5b8574', '#6b8c78', '#43706a', '#7a9580'], rust: 0.95, patches: 0.22,
    pine: { s: 0.5, th: 0.03, h: 30, bend: 0.7, pads: 7 }, shrubs: 16, sods: 18, flowers: 260, mast: { s: 0.37, h: 18, lean: 0.25 }, motion: { period: 8.2, amp: 0.7 } },
  mend: { ...BASE, name: 'Mend', L: 108, girth: 1.0, seed: 59, hull: ['#3f7d84', '#4c8d8f', '#3a7279', '#5a989a', '#46837f'], rust: 0.45, patches: 0.5,
    patchCols: ['#c99a4f', '#b4644a', '#d8c9a3', '#8a9a6a'], pine: { s: 0.52, th: 0.1, h: 11, bend: 0.4, pads: 3 }, shrubs: 7, motion: { period: 6.0, amp: 0.9 } },
  swift: { ...BASE, name: 'Swift', L: 112, girth: 0.8, height: 0.86, seed: 71, hull: ['#2f6f86', '#3b7f93', '#2b6278', '#4a8ea0', '#336f80'], rust: 0.2, patches: 0.05,
    fin: { ...BASE.fin, spars: [26, 33, 36, 33, 26, 19, 13], scale: 0.95 }, mast: { s: 0.42, h: 15, lean: 0.35 }, pine: null, shrubs: 4, sods: 5, flowers: 70, motion: { period: 4.2, amp: 1.2 } },
};

// ---------------------------------------------------------------- rig (fixed per design)
const NS = 168, NT = 72; // body sections, points around each section

export function makeRig(design, index = 0) {
  const d = design, k = d.L / 120;
  const TOP = curve(d.top), BOT = curve(d.bot), W = curve(d.W);
  const R = rng(d.seed * 7919);
  const rig = { d, index, k, idBase: index * 32 };
  rig.prof = s => { const t = TOP(s), b = BOT(s), h = (t - b) / 2; return { t: h * k * d.height, b: h * k * d.height, w: W(s) * k * d.girth, y: (t + b) / 2 * k }; };
  // section stations: denser at the snout and at the tail stock
  rig.ss = Array.from({ length: NS }, (_, i) => { const x = i / (NS - 1); return 0.003 + 0.997 * (x < 0.5 ? 0.5 * Math.pow(2 * x, 1.35) : 1 - 0.5 * Math.pow(2 * (1 - x), 1.15)); });
  // garden layout on the back (s along, th around: 0 = dorsal, + = right)
  const g = [];
  const place = (n, s0, s1, thMax, f) => { for (let i = 0; i < n; i++) g.push(f(lerp(s0, s1, R()), (R() * 2 - 1) * thMax, R)); };
  place(d.shrubs, 0.2, 0.66, 0.2, (s, th, r) => ({ kind: 'shrub', s, th, size: (2.2 + r() * 2.6) * k, blobs: 4 + (r() * 4 | 0), seed: r() * 100, col: r() < 0.3 ? 1 : 0 }));
  place(d.sods, 0.18, 0.7, 0.24, (s, th, r) => ({ kind: 'sod', s, th, size: (1.6 + r() * 2.2) * k, blobs: 2 + (r() * 3 | 0), seed: r() * 100 }));
  place(d.flowers, 0.19, 0.68, 0.17, (s, th, r) => ({ kind: 'flower', s, th, size: (0.16 + r() * 0.12) * k, col: r() < 0.5 ? 0 : r() * 4 | 0, seed: r() * 100 }));
  // keep the mast's footing and the pine's footing clear
  rig.garden = g.filter(it => !(d.mast && Math.abs(it.s - d.mast.s) < 0.02 && Math.abs(it.th) < 0.05) && !(d.pine && Math.abs(it.s - d.pine.s) < 0.025 && Math.abs(it.th - d.pine.th) < 0.06));
  if (d.pine) {
    // a wind-bent pine: pads reach mostly downwind, alternating sides, a broad flat crown on top
    const p = d.pine, H = p.h * k, pads = [], n = p.pads;
    for (let i = 0; i < n; i++) {
      const top = i === n - 1;
      pads.push({
        u: top ? 1.0 : 0.36 + 0.56 * i / Math.max(1, n - 1) + (R() - 0.5) * 0.05,
        az: top ? 0.15 : (i % 2 ? 1 : -1) * (0.45 + R() * 0.75),
        out: top ? 0.12 * H : (0.2 + 0.16 * R()) * H * (1 - 0.35 * i / n),
        size: (top ? 0.21 : 0.15 + 0.05 * R()) * H, seed: R() * 100, blobs: top ? 7 : 4 + (R() * 3 | 0),
      });
    }
    rig.pads = pads;
  }
  // hull patches (overlay plates) and their colours
  rig.patchCols = d.patchCols || ['#4f8b7c', '#9a5a3c', '#7aa08a'];
  return rig;
}

// ---------------------------------------------------------------- pose → geometry
// state: { pos, fwd, up, phase, amp, finSpread, finStroke, headLift, bank, fluke, eye, unfurl, sway:{x,z}, wind:[...] , t }
export function poseWhale(rig, st) {
  const d = rig.d, L = d.L, k = rig.k;
  const ss = rig.ss;
  const amp = (st.amp ?? 1) * d.motion.amp;
  const lam = 1.05;
  // spine: pitch wave (dorsoventral), head lift, gentle rest curvature; integrated from the snout so length is kept
  const alpha = s => {
    const env = Math.pow(smooth(0.22, 1.0, s), 1.25) * 0.24 + 0.012;
    let a = amp * env * Math.sin(st.phase - TAU * s / lam);
    a += (st.headLift || 0) * (1 - smooth(0.0, 0.42, s));
    a += (st.arch || 0) * Math.sin(Math.PI * s);
    a += -0.05 * smooth(0.7, 1, s); // the tail stock droops a little at rest
    if (st.bend) a += st.bend(s).pitch;
    return a;
  };
  const beta = s => (st.yawBend || 0) * Math.sin(Math.PI * s * 0.9) * s + (st.bend ? st.bend(s).yaw : 0);
  const sp = [], tg = [];
  let p = [0, 0, 0];
  const steps = 600;
  const spineAt = [];
  for (let i = 0; i <= steps; i++) {
    const s = i / steps, a = alpha(s), b = beta(s);
    const t = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
    spineAt.push({ p, t });
    p = sub(p, mul(t, L / steps));
  }
  // recentre: hold the mid-body still (whales recoil around their centre of mass)
  let c = [0, 0, 0], m = [0, 0, 0], wsum = 0;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps, pr = rig.prof(s), w = pr.w * (pr.t + pr.b);
    c = add(c, mul(spineAt[i].p, w)); wsum += w;
    if (s > 0.2 && s < 0.62) m = add(m, spineAt[i].t);
  }
  c = mul(c, 1 / wsum); m = norm(m);
  // rotation that takes mean mid-body tangent m back to +X (rotation in the x-y plane and x-z plane)
  const pitch0 = Math.asin(clamp(m[1], -1, 1)), yaw0 = Math.atan2(m[2], m[0]);
  const fix = v => { let r = rotAxis(v, [0, 1, 0], yaw0); r = rotAxis(r, [0, 0, 1], -pitch0); return r; };
  const spine = s => {
    const f = clamp(s, 0, 1) * steps, i = Math.min(steps - 1, Math.floor(f)), u = f - i;
    const a = spineAt[i], b = spineAt[i + 1];
    return { p: fix(sub(add(mul(a.p, 1 - u), mul(b.p, u)), c)), t: norm(fix(add(mul(a.t, 1 - u), mul(b.t, u)))) };
  };
  // world frame
  const F = norm(st.fwd), U0 = st.up || [0, 1, 0];
  let Rt = norm(cross(F, U0)); const Up = norm(cross(Rt, F));
  // bank: roll about the forward axis
  const bank = st.bank || 0;
  const U = norm(rotAxis(Up, F, bank)); Rt = norm(cross(F, U));
  const toWorld = v => add(st.pos, add(add(mul(F, v[0]), mul(U, v[1])), mul(Rt, v[2])));
  const dirWorld = v => add(add(mul(F, v[0]), mul(U, v[1])), mul(Rt, v[2]));

  // section frames
  const frame = s => {
    const sp = spine(s);
    const t = sp.t;
    let up = norm(sub([0, 1, 0], mul(t, t[1])));
    const right = norm(cross(t, up));
    return { p: sp.p, t, up, right };
  };
  const section = (s, th, fr, pr) => {
    // superellipse section; th = 0 dorsal, + toward the right flank
    const cy = Math.cos(th), sz = Math.sin(th), n = cy > 0 ? 2.35 + 0.9 * (1 - smooth(0.03, 0.24, s)) : 2.3;
    const ey = Math.sign(cy) * Math.pow(Math.abs(cy), 2 / n), ez = Math.sign(sz) * Math.pow(Math.abs(sz), 2 / n);
    let y = (cy > 0 ? pr.t : pr.b) * ey, z = pr.w * ez;
    // keel: a slight ridge along the belly centre
    if (cy < 0) y -= 0.9 * k * Math.exp(-Math.pow(sz / 0.22, 2)) * Math.pow(-cy, 3) * smooth(0.04, 0.2, s) * (1 - smooth(0.6, 0.8, s));
    return add(add(fr.p, mul(fr.up, pr.y + y)), mul(fr.right, z));
  };
  const surface = (s, th, off = 0) => {
    const fr = frame(s), pr = rig.prof(s);
    const p0 = section(s, th, fr, pr);
    const p1 = section(s, th + 0.01, fr, pr), p2 = section(Math.min(1, s + 0.002), th, frame(Math.min(1, s + 0.002)), rig.prof(Math.min(1, s + 0.002)));
    let n = norm(cross(sub(p2, p0), sub(p1, p0)));
    if (dot(n, sub(p0, add(fr.p, mul(fr.up, pr.y)))) < 0) n = mul(n, -1);
    return { p: add(p0, mul(n, off)), n, fr };
  };

  const out = { parts: [], blobs: [], lines: [], eyes: [], vents: [], world: toWorld, dir: dirWorld, F, U, R: Rt, rig, surface, frame };
  const id = n => rig.idBase + n;

  // ---- body (hull): rings (with a duplicated seam column so v runs 0..1) + snout cap; surf = (u, v, s_m, circumference)
  {
    const NC = NT + 1, nv = NS * NC + 1;
    const P = new Float32Array(nv * 3), S = new Float32Array(nv * 4);
    for (let i = 0; i < NS; i++) {
      const s = ss[i], fr = frame(s), pr = rig.prof(s);
      const ring = [];
      for (let j = 0; j < NT; j++) ring.push(section(s, j / NT * TAU, fr, pr));
      let C = 0; for (let j = 0; j < NT; j++) C += len(sub(ring[(j + 1) % NT], ring[j]));
      for (let j = 0; j < NC; j++) {
        const o = i * NC + j;
        P.set(toWorld(ring[j % NT]), o * 3);
        S.set([s, j / NT, s * L, C], o * 4);
      }
    }
    const tip = spine(0).p, tipw = toWorld(add(tip, mul(frame(0).up, rig.prof(0).y)));
    P.set(tipw, (nv - 1) * 3); S.set([0, 0, 0, 0.01], (nv - 1) * 4);
    const I = [];
    for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NT; j++) {
      const a = i * NC + j, b = a + 1, c2 = a + NC, d2 = c2 + 1;
      I.push(a, c2, b, b, c2, d2);
    }
    for (let j = 0; j < NT; j++) I.push(nv - 1, j, j + 1);
    const tc = (NS - 1) * NC;
    for (let j = 1; j < NT - 1; j++) I.push(tc, tc + j + 1, tc + j);
    out.parts.push({ P, S, I, mat: 0, id: id(1), weight: 1.0, ringSeam: NC });
  }

  // ---- fluke: a swept plate at the tail, pitching with the stroke
  {
    const fs = 1.0, fr = frame(0.985), pr = rig.prof(0.985);
    const root = add(fr.p, mul(fr.up, pr.y));
    const pitch = (st.flukePitch ?? 0.12) + amp * 0.42 * Math.sin(st.phase - TAU * 1.0 / lam - 1.25);
    const axis = fr.right;
    const tdir = norm(rotAxis(mul(fr.t, -1), axis, -pitch)); // chordwise, toward the trailing edge
    const nrm = norm(cross(tdir, axis)); // dorsal side of the fluke
    const span = d.fluke.span * k, chord = d.fluke.chord * k;
    const NZ = 41, NC = 12;
    const P = new Float32Array(NZ * NC * 2 * 3), S = new Float32Array(NZ * NC * 2 * 4);
    const I = [];
    let o = 0;
    for (let side = 0; side < 2; side++) for (let a = 0; a < NZ; a++) {
      const z = (a / (NZ - 1)) * 2 - 1, az = Math.abs(z);
      const le = -0.12 * chord + 0.62 * chord * Math.pow(az, 1.6); // leading edge sweeps back
      const notch = 0.18 * chord * Math.exp(-Math.pow(z / 0.07, 2));
      const scal = 0.05 * chord * Math.abs(Math.sin(az * Math.PI * 5.5)) * smooth(0.15, 0.9, az);
      const te = chord * (1.0 - 0.38 * Math.pow(az, 2.2)) + 0.62 * chord * Math.pow(az, 1.6) * 0.62 - notch - scal;
      const tipRound = Math.sqrt(Math.max(0, 1 - Math.pow(az, 12)));
      for (let b = 0; b < NC; b++) {
        const c = b / (NC - 1);
        const x = lerp(le, Math.max(le + 0.4, te), c);
        const th = (0.55 * k) * (1 - 0.7 * az) * Math.sin(Math.PI * Math.min(1, c * 1.15 + 0.02)) * tipRound + 0.08 * k;
        const q = add(add(root, mul(axis, z * span * tipRound + (z === 0 ? 0 : 0))), add(mul(tdir, x), mul(nrm, side ? -th : th)));
        P.set(toWorld(q), o * 3);
        S.set([1 + c * 0.06, side ? 0.5 : 0.0, L + x, z * span], o * 4);
        o++;
      }
    }
    for (let side = 0; side < 2; side++) for (let a = 0; a < NZ - 1; a++) for (let b = 0; b < NC - 1; b++) {
      const base = side * NZ * NC;
      const i0 = base + a * NC + b, i1 = i0 + 1, i2 = i0 + NC, i3 = i2 + 1;
      if (side) I.push(i0, i2, i1, i1, i2, i3); else I.push(i0, i1, i2, i1, i3, i2);
    }
    // stitch the two skins along leading/trailing edges
    for (let a = 0; a < NZ - 1; a++) {
      const t0 = a * NC, t1 = (a + 1) * NC, b0 = NZ * NC + a * NC, b1 = NZ * NC + (a + 1) * NC;
      I.push(t0, b0, t1, t1, b0, b1);
      I.push(t0 + NC - 1, t1 + NC - 1, b0 + NC - 1, t1 + NC - 1, b1 + NC - 1, b0 + NC - 1);
    }
    out.parts.push({ P, S, I, mat: 0, id: id(1), weight: 1.0, flag: 1 });
  }

  // ---- pectoral fins: junk-sail fans of spars and striped sailcloth
  for (const side of [1, -1]) {
    const f = d.fin, sc = k * f.scale;
    const th0 = side * f.th * Math.PI;
    const base = surface(f.s, th0, -0.4 * k);
    const fr = base.fr;
    const spread = lerp(f.closed, f.open, clamp(st.finSpread ?? 1));
    const stroke = (st.finStroke ?? 0) + (st.finRow ?? 0.16) * Math.sin(st.phase - 0.9 + side * 0.15);
    // fan plane: starts pointing back-out-down, rotated by the stroke about the body's long axis
    let back = norm(add(add(mul(fr.t, -0.72), mul(fr.right, 0.52 * side)), mul(fr.up, -0.46)));
    let pn = norm(cross(back, fr.t)); if (dot(pn, fr.up) < 0) pn = mul(pn, -1);
    const strokeAxis = norm(add(fr.t, mul(fr.up, 0.15)));
    back = rotAxis(back, strokeAxis, -stroke * side); pn = rotAxis(pn, strokeAxis, -stroke * side);
    // a gentle twist (feathering) with the stroke
    const lead = norm(cross(pn, back));
    const nsp = f.spars.length;
    const sparDir = j => { const a = (j / (nsp - 1) - 0.42) * spread; return norm(add(mul(back, Math.cos(a)), mul(lead, Math.sin(a) * side * -1))); };
    const sparLen = j => f.spars[j] * sc * (0.94 + 0.06 * spread / f.open);
    const NB = (nsp - 1) * 8 + 1, NR = 20;
    const P = new Float32Array(NB * NR * 3), S = new Float32Array(NB * NR * 4);
    let o = 0;
    for (let a = 0; a < NB; a++) {
      const fj = a / 8, j = Math.min(nsp - 2, Math.floor(fj)), u = fj - j;
      const dA = sparDir(j), dB = sparDir(j + 1);
      const dir = norm(add(mul(dA, 1 - u), mul(dB, u)));
      const lA = sparLen(j), lB = sparLen(j + 1);
      const scallop = 1 - 0.16 * Math.sin(Math.PI * u) * spread / f.open - 0.05;
      const rmax = lerp(lA, lB, u) * scallop;
      for (let b = 0; b < NR; b++) {
        const r = (b / (NR - 1)) * rmax;
        const billow = 0.9 * sc * Math.sin(Math.PI * u) * Math.pow(r / Math.max(1, rmax), 0.8) * (0.6 + 0.4 * spread);
        const flex = 0.035 * r * r / 40 * Math.sin(st.phase - 1.6 - r * 0.05) * (st.finRow ?? 0.16) * 5;
        const q = add(add(base.p, mul(dir, r)), mul(pn, -billow + flex));
        P.set(toWorld(q), o * 3);
        S.set([r, fj / (nsp - 1), u, r / rmax], o * 4);
        o++;
      }
    }
    const I = [];
    for (let a = 0; a < NB - 1; a++) for (let b = 0; b < NR - 1; b++) {
      const i0 = a * NR + b, i1 = i0 + 1, i2 = i0 + NR, i3 = i2 + 1;
      I.push(i0, i2, i1, i1, i2, i3);
    }
    out.parts.push({ P, S, I, mat: 1, id: id(side > 0 ? 2 : 3), weight: 0.85, twoSided: true });
    // spars: wooden tubes slightly proud of the cloth, tips a little past the scallop
    for (let j = 0; j < nsp; j++) {
      const dir = sparDir(j), l = sparLen(j) * 1.0 + 0.35 * sc;
      const pts = [];
      for (let b = 0; b <= 10; b++) {
        const r = l * b / 10;
        const flex = 0.035 * r * r / 40 * Math.sin(st.phase - 1.6 - r * 0.05) * (st.finRow ?? 0.16) * 5;
        pts.push(add(add(base.p, mul(dir, r)), mul(pn, flex - 0.1 * sc)));
      }
      out.parts.push(tube(pts, b => (j === 0 ? 0.55 : 0.38) * sc * (1 - 0.55 * b), 6, toWorld, 2, id(4), 0.55));
    }
  }

  // ---- mast, yard, rigging, pennants
  if (d.mast) {
    const m = d.mast, foot = surface(m.s, 0, -0.5 * k);
    const fr = foot.fr;
    const top = add(foot.p, add(mul(fr.up, m.h * k), mul(fr.t, -m.lean * m.h * k)));
    const mp = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10; mp.push(add(add(foot.p, mul(sub(top, foot.p), u)), mul(fr.t, -0.6 * k * Math.sin(Math.PI * u) * 0.5))); }
    out.parts.push(tube(mp, u => (0.62 - 0.3 * u) * k, 8, toWorld, 2, id(5), 0.6));
    const yardC = add(foot.p, mul(sub(top, foot.p), 0.86));
    const yard = [add(yardC, mul(fr.right, -5.5 * k)), yardC, add(yardC, mul(fr.right, 5.5 * k))];
    out.parts.push(tube([yard[0], add(yard[0], mul(sub(yard[2], yard[0]), 0.5)), yard[2]].map((p, i) => add(p, mul(fr.up, -0.25 * k * (i === 1 ? 0 : 1)))), u => 0.3 * k, 6, toWorld, 2, id(5), 0.55));
    // rigging: masthead → hull, with a little sag
    const stays = [surface(0.2, 0, 0), surface(0.6, 0, 0), surface(m.s - 0.03, 0.34 * Math.PI, 0), surface(m.s - 0.03, -0.34 * Math.PI, 0), surface(m.s + 0.04, 0.3 * Math.PI, 0), surface(m.s + 0.04, -0.3 * Math.PI, 0)];
    stays.forEach((h, i) => {
      const from = i < 2 ? top : yard[i % 2 === 0 ? 2 : 0];
      const pts = [];
      for (let q = 0; q <= 12; q++) { const u = q / 12; const p = add(mul(from, 1 - u), mul(h.p, u)); pts.push(toWorld(add(p, mul(fr.up, -0.8 * k * Math.sin(Math.PI * u))))); }
      out.lines.push({ pts, w: 1.0 });
    });
    // pennants stream back from the masthead and the yard arms
    const anchors = [top, yard[0], yard[2]];
    d.pennants.forEach((pd, i) => pennant(out, pd, toWorld(anchors[i % 3]), st, i, k, id(6 + i)));
  } else if (d.pennants?.length) {
    const foot = surface(0.32, 0, 0);
    const top = add(foot.p, mul(foot.fr.up, 4 * k));
    out.parts.push(tube([foot.p, top], u => 0.25 * k, 6, toWorld, 2, id(5), 0.5));
    pennant(out, d.pennants[0], toWorld(top), st, 0, k, id(6));
  }

  // ---- the pine: a wind-bent trunk with layered foliage pads that lag behind its sway
  if (d.pine) {
    const p = d.pine, foot = surface(p.s, p.th * Math.PI, -0.4 * k), fr = foot.fr, H = p.h * k;
    const sx = st.sway?.x || 0, sz = st.sway?.z || 0;
    const back = mul(fr.t, -1);
    const trunkAt = (u, lag = 1) => add(foot.p, add(mul(fr.up, H * u * (1 - 0.12 * p.bend * u * u)),
      add(mul(back, H * (p.bend * 0.5 * u * u - 0.07 * Math.sin(Math.PI * u)) + sx * lag * H * 0.45 * u * u), mul(fr.right, sz * lag * H * 0.35 * u * u + 0.05 * H * Math.sin(u * 4.2)))));
    const tp = []; for (let i = 0; i <= 14; i++) tp.push(trunkAt(i / 14));
    const tr = Math.sqrt(p.h / 19) * k;
    out.parts.push(tube(tp, u => (1.25 - 0.95 * u) * tr, 9, toWorld, 2, id(9), 0.6));
    rig.pads.forEach((pad, i) => {
      const at = trunkAt(Math.min(pad.u, 0.97));
      // pads lag the trunk's sway a little more the further out they reach (overlapping action)
      const lag = 1 + 0.6 * pad.u;
      const dir = norm(add(add(mul(back, Math.cos(pad.az)), mul(fr.right, Math.sin(pad.az))), mul(fr.up, 0.12)));
      const c = add(add(at, mul(dir, pad.out)), add(mul(back, sx * (lag - 1) * pad.size * 0.8), mul(fr.right, sz * (lag - 1) * pad.size * 0.8)));
      if (pad.out > 0.6 * k) out.parts.push(tube([at, add(add(at, mul(dir, pad.out * 0.55)), mul(fr.up, 0.04 * H)), c], v => 0.42 * tr * (1 - 0.6 * v), 6, toWorld, 2, id(9), 0.5));
      const side = norm(cross(fr.up, dir));
      const Rr = rng((pad.seed * 1000) | 0);
      for (let b = 0; b < pad.blobs; b++) {
        const x = (b / Math.max(1, pad.blobs - 1) * 2 - 1) * 0.75 + (Rr() - 0.5) * 0.25;
        const q = add(c, add(add(mul(dir, x * pad.size), mul(side, (Rr() - 0.5) * 0.7 * pad.size)), mul(fr.up, ((Rr() - 0.5) * 0.18 + 0.08 * (1 - x * x)) * pad.size)));
        const r = pad.size * (0.55 + 0.25 * (1 - x * x) + Rr() * 0.12);
        out.blobs.push({ c: toWorld(q), r: [r * 1.1, r * 0.46, r * 0.95], up: dirWorld(fr.up), fwd: dirWorld(dir), col: 0, id: id(10), w: 0.6, seed: pad.seed + b * 7.1, lump: 0.2 });
      }
    });
  }

  // ---- shrubs, sod clumps, wildflowers
  for (const it of rig.garden) {
    const sf = surface(it.s, it.th * Math.PI, 0);
    const up = dirWorld(sf.n), fwd = dirWorld(sf.fr.t);
    if (it.kind === 'shrub') {
      const R = rng((it.seed * 1000) | 0);
      for (let b = 0; b < it.blobs; b++) {
        const a = R() * TAU, rr = it.size * 0.55 * R();
        const q = add(sf.p, add(mul(sf.n, it.size * (0.45 + 0.4 * R())), add(mul(sf.fr.t, Math.cos(a) * rr), mul(sf.fr.right, Math.sin(a) * rr))));
        const r = it.size * (0.5 + R() * 0.3);
        out.blobs.push({ c: toWorld(q), r: [r, r * 0.82, r], up, fwd, col: it.col ? 2 : 1, id: id(11 + (rig.garden.indexOf(it) % 7)), w: 0.55, seed: it.seed + b, lump: 0.2 });
      }
    } else if (it.kind === 'sod') {
      const R = rng((it.seed * 1000) | 0);
      for (let b = 0; b < it.blobs; b++) {
        const a = R() * TAU, rr = it.size * 0.6 * R();
        const q = add(sf.p, add(mul(sf.n, it.size * 0.12), add(mul(sf.fr.t, Math.cos(a) * rr), mul(sf.fr.right, Math.sin(a) * rr))));
        const r = it.size * (0.5 + R() * 0.25);
        out.blobs.push({ c: toWorld(q), r: [r * 1.2, r * 0.42, r], up, fwd, col: 3, id: id(19), w: 0.5, seed: it.seed + b, lump: 0.25 });
      }
    } else {
      const q = add(sf.p, mul(sf.n, it.size * 0.6));
      out.blobs.push({ c: toWorld(q), r: [it.size, it.size * 0.8, it.size], up, fwd, col: 4 + it.col, id: id(20), w: 0, seed: it.seed, lump: 0.1, flower: 1 });
    }
  }

  // ---- eyes and blowhole vents, for glow and vapour
  for (const side of [1, -1]) {
    const e = surface(d.eye.s, side * d.eye.th * Math.PI, 0);
    out.eyes.push({ p: toWorld(e.p), n: dirWorld(e.n), r: d.eye.r * k });
  }
  {
    const v = surface(0.17, 0, 0.3 * k);
    out.vents.push({ p: toWorld(v.p), n: dirWorld(v.n), t: dirWorld(v.fr.t) });
  }
  out.headTip = toWorld(add(spine(0).p, mul(frame(0).up, rig.prof(0).y)));
  out.center = st.pos;
  return out;
}

// a tube along local points; radius(u) for u in [0,1]; emits a hull-less part (material mat)
function tube(pts, radius, around, toWorld, mat, id, weight) {
  const n = pts.length, P = new Float32Array(n * around * 3 + 6), S = new Float32Array(n * around * 4 + 8);
  let prevN = null;
  let lenAcc = 0;
  for (let i = 0; i < n; i++) {
    const t = norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
    if (i > 0) lenAcc += len(sub(pts[i], pts[i - 1]));
    let nn = prevN ? norm(sub(prevN, mul(t, dot(prevN, t)))) : norm(Math.abs(t[1]) < 0.9 ? cross(t, [0, 1, 0]) : cross(t, [1, 0, 0]));
    prevN = nn;
    const bn = cross(t, nn), r = radius(i / (n - 1));
    for (let j = 0; j < around; j++) {
      const a = j / around * TAU;
      const q = add(pts[i], add(mul(nn, Math.cos(a) * r), mul(bn, Math.sin(a) * r)));
      P.set(toWorld(q), (i * around + j) * 3);
      S.set([lenAcc, j / around, i / (n - 1), r], (i * around + j) * 4);
    }
  }
  // end caps
  P.set(toWorld(pts[0]), n * around * 3); P.set(toWorld(pts[n - 1]), n * around * 3 + 3);
  S.set([0, 0, 0, 0], n * around * 4); S.set([lenAcc, 0, 1, 0], n * around * 4 + 4);
  const I = [];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < around; j++) {
    const a = i * around + j, b = i * around + (j + 1) % around, c = a + around, d = b + around;
    I.push(a, b, c, b, d, c);
  }
  for (let j = 0; j < around; j++) { I.push(n * around, (j + 1) % around, j); I.push(n * around + 1, (n - 1) * around + j, (n - 1) * around + (j + 1) % around); }
  return { P, S, I, mat, id, weight, smoothNormals: true, seam: 0 };
}

// a pennant: a tapering ribbon streaming downwind with travelling waves that grow toward the tip
function pennant(out, pd, anchorW, st, i, k, id) {
  const wind = st.wind || mul(norm(st.fwd), -1);
  const ws = len(wind) || 1;
  const wd = norm(wind);
  const unfurl = clamp(st.unfurl ?? 1);
  const L = pd.len * k * (0.25 + 0.75 * unfurl);
  const side = norm(cross(wd, [0, 1, 0]));
  const upv = norm(cross(side, wd));
  const N = 44, t = st.t || 0;
  const P = new Float32Array(N * 2 * 3), S = new Float32Array(N * 2 * 4);
  let p = anchorW, prev = null;
  const droop = (1 - unfurl) * 0.9 + 0.08;
  const pts = [];
  for (let a = 0; a < N; a++) {
    const u = a / (N - 1);
    const ph = t * (2.1 + 0.25 * i) * (0.6 + 0.4 * Math.min(2, ws / 12)) - u * 7.5 + i * 1.7;
    const ampS = (0.06 + 0.22 * u) * unfurl, ampU = (0.04 + 0.12 * u) * unfurl;
    const dir = norm(add(add(wd, mul(side, ampS * Math.sin(ph) + 0.18 * (st.swayWind || 0))), add(mul(upv, ampU * Math.sin(ph * 0.83 + 1.1)), [0, -droop * u, 0])));
    if (a > 0) p = add(p, mul(dir, L / (N - 1)));
    pts.push(p);
  }
  for (let a = 0; a < N; a++) {
    const u = a / (N - 1);
    const t2 = norm(sub(pts[Math.min(N - 1, a + 1)], pts[Math.max(0, a - 1)]));
    // ribbon width direction: mostly vertical, twisting with the flutter
    const tw = 0.5 * Math.sin(t * 2.3 - u * 5 + i) * u * unfurl;
    let wv = norm(sub([0, 1, 0], mul(t2, t2[1])));
    wv = rotAxis(wv, t2, tw);
    const w = pd.w * k * (1 - 0.82 * u) * (u > 0.93 ? Math.max(0.15, 1 - (u - 0.93) * 10) : 1);
    P.set(add(pts[a], mul(wv, w * 0.5)), a * 6); P.set(add(pts[a], mul(wv, -w * 0.5)), a * 6 + 3);
    S.set([u, 0, i, L], a * 8); S.set([u, 1, i, L], a * 8 + 4);
  }
  const I = [];
  for (let a = 0; a < N - 1; a++) { const q = a * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  out.parts.push({ P, S, I, mat: 3, id, weight: 0.5, twoSided: true, world: true, pen: pd });
}

// smooth per-vertex normals for an indexed part (accumulate face normals)
export function computeNormals(part) {
  const { P, I } = part, n = P.length / 3, N = new Float32Array(n * 3);
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const o of [a, b, c]) { N[o] += nx; N[o + 1] += ny; N[o + 2] += nz; }
  }
  if (part.ringSeam) {
    const NC = part.ringSeam, rows = Math.floor(n / NC);
    for (let i = 0; i < rows; i++) for (let k = 0; k < 3; k++) {
      const a = (i * NC) * 3 + k, b = (i * NC + NC - 1) * 3 + k, v = N[a] + N[b];
      N[a] = v; N[b] = v;
    }
  }
  for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; }
  return N;
}
