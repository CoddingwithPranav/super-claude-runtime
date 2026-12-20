// Z3 · the 2.5D cel rig. One skeleton with fixed proportions (7.5 heads tall) lives in 3D; every frame it is posed
// (forward kinematics), turned to the camera (yaw/pitch), projected orthographically and drawn flat as cel-shaded SVG:
// capsule limbs of fixed widths, a torso built from elliptical cross-sections, an ellipsoid head with the face on its
// surface (features drawn only when they face the camera). Same body from every angle — no hand-drawn per-view drift.
// Units: 1 = one head height. Feet at y = 0, y up, +z toward the viewer at yaw 0.

const V = (x, y, z) => ({ x, y, z });
const add = (a, b) => V(a.x + b.x, a.y + b.y, a.z + b.z);
const rotX = (p, a) => V(p.x, p.y * Math.cos(a) - p.z * Math.sin(a), p.y * Math.sin(a) + p.z * Math.cos(a));
const rotY = (p, a) => V(p.x * Math.cos(a) + p.z * Math.sin(a), p.y, -p.x * Math.sin(a) + p.z * Math.cos(a));
const rotZ = (p, a) => V(p.x * Math.cos(a) - p.y * Math.sin(a), p.x * Math.sin(a) + p.y * Math.cos(a), p.z);
const rot = (p, r) => rotY(rotX(rotZ(p, r[2] || 0), r[0] || 0), r[1] || 0);   // local euler: z (sideways), x (forward/back), y (twist)

// proportions (head units); widths are radii
export const BODY = { hip: 3.45, thigh: 1.7, shin: 1.62, torso: 2.45, neck: .28, headR: [.38, .5, .44], shoulderX: .86, hipX: .3,
  upper: 1.22, fore: 1.08, rThigh: [.31, .22], rShin: [.22, .16], rUpper: [.22, .19], rFore: [.19, .15], foot: [.2, .18, .62] };

// pose: angles in radians. Legs/arms: [forward(x), sideways(z)] at the root, elbow/knee bends; spine [x,z,y]; head [x,y]
export const POSES = {
  stand: { lHip: [0, .04], rHip: [0, -.04], lKnee: .05, rKnee: .05, lSh: [.05, .12], rSh: [.05, -.12], lEl: .25, rEl: .25, spine: [0, 0, 0], head: [0, 0] },
};

// cel palettes: Dev, the dead, Priya (his sister)
export const DEAD = { skin: '#8f9c80', skinS: '#5f6c55', top: '#5a5f6e', topS: '#3c404c', legs: '#4a4238', legsS: '#2e2a24', hair: '#1e1c18',
  shoe: '#3a3530', shoeS: '#24201c', ink: '#141410', eye: '#e8eed8', zombie: true };
export const PRIYA = { skin: '#a06a4c', skinS: '#734a34', top: '#d9a441', topS: '#a87a2c', legs: '#3c2f4a', legsS: '#271e32', hair: '#120d0c',
  shoe: '#c45a6a', shoeS: '#8e3a48', ink: '#1a1018', eye: '#1a1210', longHair: true, bow: '#e8698c',
  // her own build: a little shorter, narrower shoulders, slimmer limbs, a kurta to the knee
  build: { shoulderX: .7, chest: .84, hips: .98, hem: 1.3, thigh: 1.6, shin: 1.52, hip: 3.25, torso: 2.3, upper: 1.12, fore: 1.0,
    rThigh: [.27, .19], rShin: [.19, .14], rUpper: [.17, .15], rFore: [.15, .12], headR: [.36, .48, .42] } };
export const DEV = { skin: '#9a6446', skinS: '#6e4230', top: '#c6402c', topS: '#8c2a20', legs: '#2b3350', legsS: '#1b2036', hair: '#16110f',
  shoe: '#ece8e0', shoeS: '#b0a898', pack: '#4a5160', packS: '#30353f', strap: '#e3b13a', ink: '#1a1018', eye: '#1a1210', rim: '#ffb27a' };

function skeleton(p, B = BODY) {
  const sp = p.spine || [0, 0, 0];
  const pelvis = V(0, B.hip + (p.drop || 0), 0);
  const chestUp = rot(V(0, B.torso, 0), sp), neckBase = add(pelvis, chestUp), up = (v) => rot(v, sp);
  const head = add(neckBase, rot(V(0, B.neck + B.headR[1], 0), [sp[0] + (p.head?.[0] || 0), sp[1] + (p.head?.[1] || 0), sp[2]]));
  const J = { pelvis, neckBase, head, headRot: [sp[0] + (p.head?.[0] || 0), sp[1] + (p.head?.[1] || 0), sp[2]] };
  for (const s of ['l', 'r']) {
    const sx = s === 'l' ? 1 : -1;
    const hip = add(pelvis, up(V(sx * B.hipX, 0, 0)));
    const h = p[s + 'Hip'] || [0, 0], kneeB = p[s + 'Knee'] || 0;
    const knee = add(hip, rot(V(0, -B.thigh, 0), [-h[0], 0, h[1] * sx]));
    const ankle = add(knee, rot(V(0, -B.shin, 0), [-h[0] + kneeB, 0, h[1] * sx]));
    const toe = add(ankle, rot(V(0, -.05, B.foot[2]), [p[s + 'Foot'] || 0, 0, 0]));
    const sh = add(neckBase, up(V(sx * B.shoulderX, -.25, 0)));
    const a = p[s + 'Sh'] || [0, 0], elB = p[s + 'El'] || 0;
    const elbow = add(sh, rot(V(0, -B.upper, 0), [-a[0], 0, a[1] * sx]));
    const wrist = add(elbow, rot(V(0, -B.fore, 0), [-a[0] - elB, 0, a[1] * sx]));
    Object.assign(J, { [s + 'Hip']: hip, [s + 'Knee']: knee, [s + 'Ankle']: ankle, [s + 'Toe']: toe, [s + 'Sh']: sh, [s + 'Elbow']: elbow, [s + 'Wrist']: wrist });
  }
  return J;
}

// convex hull (monotone chain) for silhouettes of projected sections
function hull(pts) {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}
const f1 = n => n.toFixed(1);
const dPath = pts => 'M' + pts.map(p => f1(p[0]) + ',' + f1(p[1])).join(' L') + 'Z';

let CID = 0;
// draw a figure: o = { x, y (screen feet), s (px per head unit), yaw, pitch, pose, pal, light: [lx,ly] screen dir, rim }
export function figure(o) {
  const pal = o.pal || DEV, s = o.s, yaw = o.yaw || 0, pitch = o.pitch || 0, lightX = o.light ?? -1;
  const B = { ...BODY, ...(pal.build || {}) };
  const J = skeleton({ ...POSES.stand, ...(o.pose || {}) }, B);
  const view = p => rotX(rotY(p, yaw), pitch);
  const P = p => { const v = view(p); return [o.x + v.x * s, o.y - v.y * s, v.z]; };
  const parts = [];   // [depth, svg]
  const ink = pal.ink, lw = Math.max(1.2, s * .035);
  // a capsule between two 3D points with radii r0→r1, shaded by a light from the side
  const capsule = (a3, b3, r0, r1, base, dark, dz) => {
    const a = P(a3), b = P(b3), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-3, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, pts = [];
    for (let k = 0; k <= 10; k++) { const t = k * Math.PI / 10; pts.push([b[0] + (nx * Math.cos(t) + ux * Math.sin(t)) * r1 * s, b[1] + (ny * Math.cos(t) + uy * Math.sin(t)) * r1 * s]); }
    for (let k = 10; k <= 20; k++) { const t = k * Math.PI / 10; pts.push([a[0] + (nx * Math.cos(t) + ux * Math.sin(t)) * r0 * s, a[1] + (ny * Math.cos(t) + uy * Math.sin(t)) * r0 * s]); }
    celPart(pts, base, dark, dz ?? (a[2] + b[2]) / 2);
  };
  // cel part: base fill, then the shadow side (the shape minus itself shifted toward the light), then the ink line
  const celPart = (pts, base, dark, depth) => {
    const id = 'c' + (++CID), d = dPath(pts), off = s * .14 * lightX;
    parts.push([depth, `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/>` +
      `<path d="${dPath(pts.map(p => [p[0] + off, p[1] - s * .03]))}" fill="${base}" clip-path="url(#${id})"/>` +
      `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${f1(lw)}" stroke-linejoin="round"/>`]);
  };
  // ellipse cross-section sampled in 3D, around a centre with radii (rx, rz), turned by r
  const section = (c, rx, rz, r, n = 16) => Array.from({ length: n }, (_, k) => { const t = k * 2 * Math.PI / n; return P(add(c, rot(V(Math.cos(t) * rx, 0, Math.sin(t) * rz), r))); });
  const sp = (o.pose && o.pose.spine) || [0, 0, 0];
  // legs, shoes
  for (const sd of ['l', 'r']) {
    capsule(J[sd + 'Hip'], J[sd + 'Knee'], B.rThigh[0], B.rThigh[1], pal.legs, pal.legsS);
    capsule(J[sd + 'Knee'], J[sd + 'Ankle'], B.rShin[0], B.rShin[1], pal.legs, pal.legsS);
    const a = J[sd + 'Ankle'], t = J[sd + 'Toe'], foot = [];
    for (const dx of [-.17, .17]) for (const dz of [-.16, .6]) for (const dy of [-.08, .16]) foot.push(P(add(a, rot(V(dx, dy - .05, dz), [0, 0, 0]))));
    celPart(hull(foot), pal.shoe, pal.shoeS, (P(a)[2] + P(t)[2]) / 2 + .01);
  }
  // torso: hips → waist → chest → shoulders. The outline follows each cross-section's left and right extremes in screen
  // space (so the waist stays narrower than chest and hips), capped by the top and bottom sections.
  const tsec = [[0, .6, .38], [.35, .58, .36], [.95, .54, .33], [1.55, .62, .35], [2.05, .72, .33], [2.32, .66, .28]];
  const cw = B.chest || 1, hw = B.hips || 1, tsec2 = (B.hem ? [[-B.hem, .62 * hw * 1.08, .4]] : []).concat(tsec.map(([h, rx, rz]) => [h, rx * (h > 1.2 ? cw : hw), rz]));
  const secs = tsec2.map(([h, rx, rz]) => section(add(J.pelvis, rot(V(0, h, 0), sp)), rx, rz, sp, 20));
  const axis = (() => { const a = P(J.pelvis), b = P(J.neckBase), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; })();
  const ext = (pts, sgn) => pts.reduce((m, p) => (sgn * (p[0] * axis[0] + p[1] * axis[1]) > sgn * (m[0] * axis[0] + m[1] * axis[1]) ? p : m));
  const left = secs.map(q => ext(q, -1)), right = secs.map(q => ext(q, 1));
  const bottom = hull(secs[0]).filter(p => true), topS = hull(secs[secs.length - 1]);
  const tOutline = hull(bottom.concat(left.slice(0, 2), right.slice(0, 2))).length ? null : null;
  const torsoPts = [...left, ...topS.filter(p => p[1] <= Math.max(left[left.length - 1][1], right[right.length - 1][1]) + 2).sort((p, q) => (p[0] * axis[0] + p[1] * axis[1]) - (q[0] * axis[0] + q[1] * axis[1])), ...right.slice().reverse(), ...bottom.filter(p => p[1] >= Math.min(left[0][1], right[0][1]) - 2).sort((p, q) => (q[0] * axis[0] + q[1] * axis[1]) - (p[0] * axis[0] + p[1] * axis[1]))];
  const tz = P(add(J.pelvis, rot(V(0, 1.2, 0), sp)))[2] + (B.hem ? .45 : 0);   // a kurta hangs in front of the thighs
  celPart(torsoPts, pal.top, pal.topS, tz);
  for (const sd of ['l', 'r']) capsule(add(J.neckBase, rot(V(0, -.2, 0), sp)), J[sd + 'Sh'], .24, .2, pal.top, pal.topS);   // shoulders
  // hood bunched at the back of the neck
  const hoodC = add(J.neckBase, rot(V(0, .02, -.2), sp)); celPart(hull(section(hoodC, .42, .22, sp, 14).concat(section(add(hoodC, V(0, .18, -.05)), .3, .16, sp, 10))), pal.top, pal.topS, P(hoodC)[2] - .05);
  // backpack: a box behind the torso, straps over the shoulders
  if (pal.pack) {
    const box = []; for (const x of [-.42, .42]) for (const y of [.9, 2.1]) for (const z of [-.32, -.68]) box.push(P(add(J.pelvis, rot(V(x, y, z), sp))));
    celPart(hull(box), pal.pack, pal.packS, P(add(J.pelvis, rot(V(0, 1.5, -.5), sp)))[2]);
    for (const x of [-.3, .3]) capsule(add(J.pelvis, rot(V(x, 2.35, .05), sp)), add(J.pelvis, rot(V(x * 1.2, 1.2, .3), sp)), .05, .05, pal.strap, pal.strap);
  }
  // arms + hands
  for (const sd of ['l', 'r']) {
    capsule(J[sd + 'Sh'], J[sd + 'Elbow'], B.rUpper[0], B.rUpper[1], pal.top, pal.topS);
    capsule(J[sd + 'Elbow'], J[sd + 'Wrist'], B.rFore[0], B.rFore[1], pal.top, pal.topS);
    const w = J[sd + 'Wrist'], e = J[sd + 'Elbow'], dir = V(w.x - e.x, w.y - e.y, w.z - e.z), L = Math.hypot(dir.x, dir.y, dir.z);
    capsule(w, add(w, V(dir.x / L * .28, dir.y / L * .28, dir.z / L * .28)), .1, .09, pal.skin, pal.skinS);
  }
  // neck + head
  capsule(J.neckBase, add(J.neckBase, rot(V(0, .42, 0), J.headRot)), .13, .12, pal.skin, pal.skinS, P(J.head)[2] - .05);
  const hr = J.headRot, R = B.headR, hc = J.head, sphere = (rx, ry, rz, dy = 0, dz = 0) => { const pts = []; for (let i = 1; i < 8; i++) for (let k = 0; k < 14; k++) { const th = i * Math.PI / 8, ph = k * 2 * Math.PI / 14; pts.push(P(add(hc, rot(V(Math.sin(th) * Math.cos(ph) * rx, Math.cos(th) * ry + dy, Math.sin(th) * Math.sin(ph) * rz + dz), hr)))); } return hull(pts); };
  const headZ = P(hc)[2];
  if (pal.longHair) { const hp = []; for (const dx of [-.42, -.2, 0, .2, .42]) for (const dy of [.2, -.4, -1.2]) hp.push(P(add(hc, rot(V(dx * (dy < -.5 ? 1.15 : 1), dy, -.18), hr)))); parts.push([headZ - .3, `<path d="${dPath(hull(hp))}" fill="${pal.hair}" stroke="${ink}" stroke-width="${f1(lw)}"/>`]); }
  celPart(sphere(R[0], R[1], R[2]), pal.skin, pal.skinS, headZ);
  // hair: a cap over the top and back (a slightly larger ellipsoid, upper part only) + a fringe
  // hair, in two pieces so it never paints over the face: a fuller outline *behind* the head (the silhouette the hair
  // adds around the skull from any angle), and a cap *over* it made only of the hair points this view can see, above a
  // hairline that is high at the forehead and low at the nape
  const viewN = v => { const n = rot(V(v.x / (R[0] * R[0]), v.y / (R[1] * R[1]), v.z / (R[2] * R[2])), hr); return rotX(rotY(n, yaw), pitch).z / Math.hypot(n.x, n.y, n.z); };
  const back = [], cap = [];
  for (let i = 0; i <= 12; i++) for (let k = 0; k < 28; k++) { const th = i * Math.PI / 12, ph = k * 2 * Math.PI / 28, r = 1.07;
    const l = V(Math.sin(th) * Math.cos(ph) * R[0] * r, Math.cos(th) * R[1] * r + .02, Math.sin(th) * Math.sin(ph) * R[2] * r), lzn = Math.sin(th) * Math.sin(ph);
    const line = (lzn > 0 ? (.3 - .12 * (1 - lzn)) : (.18 + .7 * lzn)) * R[1];   // forehead .3 → temples .18 → nape -.52
    if (l.y < line) continue;
    back.push(P(add(hc, rot(l, hr)))); if (viewN(l) > -.02) cap.push(P(add(hc, rot(l, hr))));
  }
  if (back.length > 2) parts.push([headZ - .02, `<path d="${dPath(hull(back))}" fill="${pal.hair}" stroke="${ink}" stroke-width="${f1(lw)}"/>`]);
  if (cap.length > 2) parts.push([headZ + .001, `<path d="${dPath(hull(cap))}" fill="${pal.hair}" stroke="${ink}" stroke-width="${f1(lw)}" stroke-linejoin="round"/>`]);
  // face features on the head surface, drawn only when facing the camera
  const feat = (v) => { const w = view(add(hc, rot(v, hr))); const n = rotX(rotY(rot(V(v.x, v.y * .3, v.z), hr), yaw), pitch); return { p: [o.x + w.x * s, o.y - w.y * s], facing: n.z > .05, n }; };
  let face = '';
  const E = o.expr || 'neutral';
  for (const sx of [-1, 1]) {
    const e = feat(V(sx * .15, .02, R[2] * .95));
    if (e.facing) { const sq = Math.max(.25, e.n.z), ew = .075 * s * sq, eh = (E === 'wide' ? .085 : E === 'narrow' ? .035 : .06) * s;
      face += pal.zombie ? `<ellipse cx="${f1(e.p[0])}" cy="${f1(e.p[1])}" rx="${f1(ew * 1.1)}" ry="${f1(.07 * s)}" fill="${pal.eye}" stroke="${ink}" stroke-width="${f1(lw * .6)}"/>`
        : `<ellipse cx="${f1(e.p[0])}" cy="${f1(e.p[1])}" rx="${f1(ew)}" ry="${f1(eh)}" fill="#f4ede2"/><ellipse cx="${f1(e.p[0] + sx * 0)}" cy="${f1(e.p[1] + eh * .1)}" rx="${f1(ew * .55)}" ry="${f1(eh * .75)}" fill="${pal.eye}"/>`;
      const b0 = feat(V(sx * .07, .14 + (E === 'wide' ? .03 : 0), R[2] * .95)), b1 = feat(V(sx * .24, .12 + (E === 'sad' ? -.03 : E === 'narrow' ? .0 : 0), R[2] * .88));
      if (b0.facing) face += `<path d="M${f1(b0.p[0])},${f1(b0.p[1] + (E === 'narrow' ? s * .02 : 0))} L${f1(b1.p[0])},${f1(b1.p[1])}" stroke="${pal.hair}" stroke-width="${f1(s * .04)}" stroke-linecap="round"/>`; }
    const ear = feat(V(sx * R[0] * .98, -.02, 0)); const earN = rotY(rot(V(sx, 0, 0), hr), yaw);
    if (Math.abs(earN.z) < .85) face += `<ellipse cx="${f1(ear.p[0])}" cy="${f1(ear.p[1])}" rx="${f1(.06 * s)}" ry="${f1(.1 * s)}" fill="${pal.skin}" stroke="${ink}" stroke-width="${f1(lw * .8)}"/>`;
  }
  const nose = feat(V(0, -.1, R[2] * 1.02)), nTip = feat(V(0, -.16, R[2] * 1.1));
  if (nose.facing) face += `<path d="M${f1(nose.p[0])},${f1(nose.p[1])} L${f1(nTip.p[0])},${f1(nTip.p[1])} L${f1(nTip.p[0] - .04 * s)},${f1(nTip.p[1] + .02 * s)}" fill="none" stroke="${pal.skinS}" stroke-width="${f1(lw)}" stroke-linecap="round"/>`;
  const m0 = feat(V(-.08, -.27, R[2] * .9)), m1 = feat(V(.08, -.27, R[2] * .9)), mc = feat(V(0, -.29, R[2] * .93));
  if (mc.facing) face += (E === 'open' || pal.zombie) ? `<ellipse cx="${f1(mc.p[0])}" cy="${f1(mc.p[1])}" rx="${f1(.06 * s)}" ry="${f1(.045 * s)}" fill="#3a1414"/>` : `<path d="M${f1(m0.p[0])},${f1(m0.p[1])} Q${f1(mc.p[0])},${f1(mc.p[1] + (E === 'sad' ? -.02 : .01) * s)} ${f1(m1.p[0])},${f1(m1.p[1])}" fill="none" stroke="#4a2018" stroke-width="${f1(lw)}" stroke-linecap="round"/>`;
  if (pal.bow) { const b = feat(V(-.2, .42, .1)); face += `<path d="M${f1(b.p[0])},${f1(b.p[1])} l${f1(-.16 * s)},${f1(-.08 * s)} l0,${f1(.17 * s)} Z M${f1(b.p[0])},${f1(b.p[1])} l${f1(.16 * s)},${f1(-.08 * s)} l0,${f1(.17 * s)} Z" fill="${pal.bow}" stroke="${ink}" stroke-width="${f1(lw * .7)}"/><circle cx="${f1(b.p[0])}" cy="${f1(b.p[1])}" r="${f1(.05 * s)}" fill="${pal.bow}" stroke="${ink}" stroke-width="${f1(lw * .7)}"/>`; }
  if (o.bandage) { const w = P(J[o.bandage + 'Wrist']), e = P(J[o.bandage + 'Elbow']), m = [(w[0] * 2 + e[0]) / 3, (w[1] * 2 + e[1]) / 3];
    face += `<ellipse cx="${f1(m[0])}" cy="${f1(m[1])}" rx="${f1(.2 * s)}" ry="${f1(.16 * s)}" fill="#efe8da" stroke="${ink}" stroke-width="${f1(lw * .7)}"/><ellipse cx="${f1(m[0] + .04 * s)}" cy="${f1(m[1])}" rx="${f1(.08 * s)}" ry="${f1(.07 * s)}" fill="#9c1820"/>`; }
  parts.push([headZ + .002, face]);
  parts.sort((a, b) => a[0] - b[0]);
  return `<g>${parts.map(p => p[1]).join('')}</g>`;
}

// ——— close-ups: a detailed portrait (head, neck, collar) for the emotional beats ———
// o = { x, y (chin), s (px per head unit), yaw (-.7..+.7), pal, expr: neutral|wide|narrow|sad|open, look: [-1..1, -1..1],
//       blink 0..1, rimCol, wet (rain drops on the face) }
export function portrait(o) {
  const pal = o.pal || DEV, s = o.s, yaw = o.yaw || 0, E = o.expr || 'neutral', lk = o.look || [0, 0], ink = pal.ink;
  const t = Math.sin(yaw), fx = (x) => o.x + (x * Math.cos(yaw)) * s, X = (x, z = .4) => o.x + (x * Math.cos(yaw) + z * t) * s, Y = y => o.y - y * s;
  const lw = Math.max(1.5, s * .012), f = n => n.toFixed(1);
  const pth = pts => 'M' + pts.map(p => f(p[0]) + ',' + f(p[1])).join(' L');
  let g = '';
  // neck and collar (hoodie) first
  g += `<path d="M${f(X(-.2, 0))},${f(Y(.15))} L${f(X(-.24, 0))},${f(Y(-.45))} L${f(X(.24, 0))},${f(Y(-.45))} L${f(X(.2, 0))},${f(Y(.15))} Z" fill="${pal.skinS}" stroke="${ink}" stroke-width="${f(lw)}"/>`;
  g += `<path d="M${f(X(-.95, -.1))},${f(Y(-1.1))} Q${f(X(-.6, 0))},${f(Y(-.25))} ${f(X(0, .2))},${f(Y(-.35))} Q${f(X(.6, 0))},${f(Y(-.25))} ${f(X(.95, -.1))},${f(Y(-1.1))} Z" fill="${pal.top}" stroke="${ink}" stroke-width="${f(lw)}"/>`;
  if (!pal.longHair) g += `<path d="M${f(X(-.7, -.2))},${f(Y(-.55))} Q${f(X(0, -.1))},${f(Y(-.05))} ${f(X(.7, -.2))},${f(Y(-.55))}" fill="none" stroke="${pal.topS}" stroke-width="${f(s * .1)}" stroke-linecap="round"/>`;   // the hood's rolled edge
  // head: cranium + jaw; the far side darker
  const head = [[-.36, .55], [-.38, .8], [-.3, 1.0], [-.12, 1.1], [.12, 1.1], [.3, 1.0], [.38, .8], [.36, .55], [.3, .3], [.18, .1], [0, .02], [-.18, .1], [-.3, .3]];
  const hp = head.map(([x, y]) => [X(x, Math.sqrt(Math.max(0, .17 - x * x * .9))), Y(y)]);
  g += `<path d="${pth(hp)}Z" fill="${pal.skin}" stroke="${ink}" stroke-width="${f(lw)}"/>`;
  const shadeSide = yaw >= 0 ? -1 : 1;
  g += `<clipPath id="pf${o.id || 0}"><path d="${pth(hp)}Z"/></clipPath><path d="${pth(hp.map(p => [p[0] - shadeSide * s * .12, p[1]]))}Z" fill="${pal.skinS}" clip-path="url(#pf${o.id || 0})" opacity=".0"/>`;
  g += `<g clip-path="url(#pf${o.id || 0})"><rect x="${f(shadeSide < 0 ? o.x - s : X(.18, .3))}" y="${f(Y(1.2))}" width="${f(s * .9)}" height="${f(s * 1.3)}" fill="${pal.skinS}" opacity=".55" transform="translate(${f(shadeSide < 0 ? -s * .15 - t * s * .2 : 0)},0)"/></g>`;
  // ears
  for (const sx of [-1, 1]) { const vis = sx * yaw < .45; if (vis) g += `<ellipse cx="${f(X(sx * .4, 0))}" cy="${f(Y(.6))}" rx="${f(s * .07 * (1 - Math.abs(t) * .5))}" ry="${f(s * .12)}" fill="${pal.skin}" stroke="${ink}" stroke-width="${f(lw)}"/>`; }
  // eyes: white, iris with highlight, upper lid line, brows carry the emotion
  const open = E === 'wide' ? 1.25 : E === 'narrow' ? .55 : E === 'sad' ? .8 : 1, bl = Math.max(0, 1 - (o.blink || 0));
  for (const sx of [-1, 1]) {
    const cx = X(sx * .15, .38), cy = Y(.6), ew = s * .095 * (1 - Math.abs(t) * (sx * yaw > 0 ? .45 : -.1)), eh = s * .05 * open * bl;
    if (eh > .5) {
      g += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(ew)}" ry="${f(eh)}" fill="#f6efe6" stroke="${ink}" stroke-width="${f(lw * .8)}"/>`;
      const ix = cx + lk[0] * ew * .45 + t * ew * .3, iy = cy + lk[1] * eh * .4, ir = Math.min(eh, s * .042);
      g += `<circle cx="${f(ix)}" cy="${f(iy)}" r="${f(ir)}" fill="${pal.zombie ? pal.eye : '#4a2e1e'}"/>` + (pal.zombie ? '' : `<circle cx="${f(ix)}" cy="${f(iy)}" r="${f(ir * .5)}" fill="#120a08"/><circle cx="${f(ix - ir * .35)}" cy="${f(iy - ir * .35)}" r="${f(ir * .28)}" fill="#fff"/>`);
    }
    g += `<path d="M${f(cx - ew * 1.1)},${f(cy - eh * .2)} Q${f(cx)},${f(cy - eh * 1.25)} ${f(cx + ew * 1.1)},${f(cy - eh * .1)}" fill="none" stroke="${ink}" stroke-width="${f(lw * 1.6)}" stroke-linecap="round"/>`;
    const by = Y(.72 + (E === 'wide' ? .05 : 0)), tilt = (E === 'sad' ? .05 : E === 'narrow' ? -.05 : E === 'wide' ? .02 : 0) * sx * -1;
    g += `<path d="M${f(X(sx * .06, .4))},${f(by - tilt * s)} Q${f(X(sx * .16, .42))},${f(by - s * .03)} ${f(X(sx * .27, .36))},${f(by + tilt * s)}" fill="none" stroke="${pal.hair}" stroke-width="${f(s * .035)}" stroke-linecap="round"/>`;
  }
  // nose (shadow plane + tip), mouth
  g += `<path d="M${f(X(.02, .42))},${f(Y(.55))} L${f(X(.05, .5))},${f(Y(.4))} L${f(X(-.04, .46))},${f(Y(.37))}" fill="none" stroke="${pal.skinS}" stroke-width="${f(lw * 1.2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const my = Y(.24), mw = s * .1;
  g += (E === 'open' || E === 'wide' || pal.zombie) ? `<ellipse cx="${f(X(0, .4))}" cy="${f(my)}" rx="${f(mw * .55)}" ry="${f(s * (E === 'wide' ? .035 : .05))}" fill="#3a1414" stroke="${ink}" stroke-width="${f(lw * .8)}"/>`
    : `<path d="M${f(X(-.08, .38))},${f(my)} Q${f(X(0, .42))},${f(my + (E === 'sad' ? -1 : 1) * s * .015)} ${f(X(.08, .38))},${f(my)}" fill="none" stroke="#5a2a20" stroke-width="${f(lw * 1.3)}" stroke-linecap="round"/>`;
  // hair: a mass over the crown with a fringe of locks; long hair falls past the shoulders for Priya
  const hairTop = [[-.42, .62], [-.44, .92], [-.3, 1.14], [0, 1.2], [.3, 1.14], [.44, .92], [.42, .62], [.36, .8], [.24, .88], [.12, .82], [0, .9], [-.14, .83], [-.26, .9], [-.36, .78]];
  if (pal.longHair) g = `<path d="M${f(X(-.46, -.1))},${f(Y(.9))} L${f(X(-.6, -.2))},${f(Y(-.6))} L${f(X(.6, -.2))},${f(Y(-.6))} L${f(X(.46, -.1))},${f(Y(.9))} Z" fill="${pal.hair}" stroke="${ink}" stroke-width="${f(lw)}"/>` + g;
  g += `<path d="${pth(hairTop.map(([x, y]) => [X(x, Math.sqrt(Math.max(0, .2 - x * x)) + .02), Y(y)]))}Z" fill="${pal.hair}" stroke="${ink}" stroke-width="${f(lw)}" stroke-linejoin="round"/>`;
  g += `<path d="M${f(X(-.3, .3))},${f(Y(1.05))} Q${f(X(-.1, .35))},${f(Y(1.12))} ${f(X(.15, .33))},${f(Y(1.06))}" fill="none" stroke="#3a2a28" stroke-width="${f(lw)}" opacity=".6"/>`;   // shine
  if (pal.bow) g += `<path d="M${f(X(-.28, .25))},${f(Y(1.08))} l${f(-s * .12)},${f(-s * .06)} l0,${f(s * .13)} Z M${f(X(-.28, .25))},${f(Y(1.08))} l${f(s * .12)},${f(-s * .06)} l0,${f(s * .13)} Z" fill="${pal.bow}" stroke="${ink}" stroke-width="${f(lw)}"/>`;
  // rim light from the key side
  if (o.rimCol) g += `<path d="${pth((yaw >= 0 ? hp.slice(7, 12) : hp.slice(0, 1).concat(hp.slice(9))).map(p => [p[0] + (yaw >= 0 ? s * .012 : -s * .012), p[1]]))}" fill="none" stroke="${o.rimCol}" stroke-width="${f(s * .025)}" opacity=".8" stroke-linecap="round"/>`;
  if (o.wet) for (let i = 0; i < 7; i++) { const rx = X(-.25 + ((i * .37) % .5), .4), ry = Y(.3 + ((i * .53) % .7)); g += `<path d="M${f(rx)},${f(ry)} q${f(s * .01)},${f(s * .03)} 0,${f(s * .04)} q${f(-s * .01)},${f(-s * .01)} 0,${f(-s * .04)}" fill="#dfe8f4" opacity=".75"/>`; }
  return `<g>${g}</g>`;
}
