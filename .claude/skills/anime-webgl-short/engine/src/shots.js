// The film's shot list. Each shot maps local time to a full scene description (env).
import { lin, norm, keys, path, lerp, clamp, smooth, smoother, easeInOut, add, sub, mul, len, cross, rng, project, mat4mul, lookAt, perspective } from './math.js';
import { swim, spring, onPath, wakeOf, stationsOnPath, emergenceTimes, cumulus } from './anim.js';
import { makeRig, DESIGNS } from './whale.js';
import { seaHeight, seaMax } from './world.js';

const L0 = 120;
const C = (...h) => h.map(lin);
const scale = (c, k) => c.map(x => x * k);

// a camera move: smooth splines through positions and targets, driven by an eased progress u(t)
function crane(posPts, atPts, u) {
  const P = path(posPts), A = path(atPts);
  return t => { const k = clamp(u(t)); return { pos: P.pos(k * P.length), at: A.pos(k * A.length) }; };
}

// ======================================================================= I. DAWN — THE BREAKOUT (21.0 s, one take)
const dawnSun = norm([0.4, 0.1, -0.91]);
const dawnPlain = [13.5, -420, 520, 10];          // in cloud coordinates (x, z, radius, top)
const dawnSea = { top: 0, amp: 300, scale: 1400, plain: dawnPlain };
const dawnDrift = t => [t * 1.5, 0, 0];
// the whale rises through the plain toward the right, the sun ahead of it
const dawnPath = path([[-205, -230, -400], [-140, -150, -350], [-75, -70, -300], [-12, 6, -256], [52, 70, -222], [122, 120, -194], [205, 158, -166], [300, 184, -138], [410, 200, -110], [540, 208, -80]]);
let sCross = 0; for (let s = 0; s < dawnPath.length; s += 0.5) if (dawnPath.pos(s)[1] >= 16) { sCross = s; break; }
const dawnSpeed = t => 10 + 7 * smooth(10.5, 19.5, t);
const dawnSwim0 = swim(8.6, { speed: dawnSpeed, period: 6.4 });
const dawnSigma0 = sCross - 0.36 * L0 - dawnSwim0.sigma;
const dawnWhaleAt = t => onPath(dawnPath, dawnSigma0 + swim(t, { speed: dawnSpeed, period: 6.4 }).sigma, L0);
const oldRig = makeRig(DESIGNS.old, 0);
let dawnEmerge = null;   // computed on first use (needs the cloud heights)
const dawnEmergence = () => dawnEmerge ||= emergenceTimes(dawnPath, t => dawnWhaleAt(t).sigmaHead, L0, (x, z, t) => seaHeight(x, z, dawnSea, dawnDrift(t)) + 6, 0, 21);

function dawnCamera(t, wpos) {
  // opening: low over the calm plain, looking out toward the dawn; it holds, then creeps toward the breakout
  const c0 = [70, 40, -20], a0 = [-25, 58, -800];
  const creep = smooth(0, 12, t);
  const low = add(c0, [-25 * creep, 0, -40 * creep]);
  const lowAt = [lerp(a0[0], wpos[0] * 0.5 - 20, smooth(8, 12.5, t)), lerp(a0[1], wpos[1] * 0.65 + 25, smooth(8, 12.5, t)), lerp(a0[2], wpos[2] - 200, smooth(8, 12.5, t))];
  // then the crane: rising with the whale, pulling back, staying a little below it so it stands against the sunrise
  const e = easeInOut(clamp((t - 11.0) / 10.0));
  const rel = add(wpos, [-150, -55, 245]);
  const relAt = add(wpos, [55, 18, -60]);
  let pos = [lerp(low[0], rel[0], e), lerp(low[1], rel[1], e), lerp(low[2], rel[2], e)];
  pos[1] = Math.max(pos[1], seaMax(pos[0], pos[2], 50, dawnSea, dawnDrift(t)) + 28);
  const at = [lerp(lowAt[0], relAt[0], e), lerp(lowAt[1], relAt[1], e), lerp(lowAt[2], relAt[2], e)];
  return { pos, at };
}

function dawn(t) {
  const sw = swim(t, { speed: dawnSpeed, period: 6.4 });
  const sigma = dawnSigma0 + sw.sigma;
  const st = onPath(dawnPath, sigma, L0);
  // the camera follows a smoothed whale position, so the crane never jitters with the stroke
  const ws = [0, 0, 0]; for (let i = -2; i <= 2; i++) { const p = dawnWhaleAt(t + i * 0.25).pos; ws[0] += p[0] / 5; ws[1] += p[1] / 5; ws[2] += p[2] / 5; }
  const cam = dawnCamera(t, ws);
  const finOpen = smooth(11.0, 16.0, t);
  const swayX = spring(t, x => 1.1 * Math.exp(-Math.pow((x - 11.8) / 0.7, 2)) + 0.2 * Math.sin(x * 1.05) * smooth(12, 15, x) + 0.05 * Math.sin(x * 2.3));
  const swayZ = spring(t, x => 0.35 * Math.exp(-Math.pow((x - 12.2) / 0.8, 2)) + 0.1 * Math.sin(x * 1.7 + 1), { k: 5, c: 1.8 });
  const whale = {
    key: 'old', state: {
      ...st, phase: sw.phase, amp: 0.55 + 0.45 * smooth(9, 14, t), finSpread: finOpen, finRow: 0.06 + 0.14 * finOpen,
      unfurl: smooth(12.5, 17, t), wind: add(mul(st.fwd, -16), [0, 0.5, 0]), sway: { x: 0.04 + swayX * 0.4, z: swayZ * 0.3 }, t,
      headLift: 0.08 * smooth(8, 11, t) - 0.04 * smooth(14, 18, t),
    },
    eye: lerp(0.35, 1.25, smooth(12.0, 13.6, t)), lid: lerp(0.52, 0.08, smooth(11.0, 12.8, t)), lidTilt: 0.06,
  };
  const head = st.sigmaHead;
  return {
    cam: { ...cam, fov: 38 },
    sun: dawnSun,
    sky: { zen: lin('#4a6aa6'), mid: lin('#a4acd2'), hor: lin('#fbdfa6'), band: lin('#ffcb7e'), glow: lin('#ffcf8e'), sunCol: scale(lin('#fff4dc'), 2.2), sunSize: 0.011, glowAmt: 1.0,
      hiLit: lin('#ffd2b8'), hiShade: lin('#c79eb4'), hiAmt: 0.4, hiAlt: 7000, hiWind: [0.0015, 0] },
    haze: { col: lin('#e9c7b4'), hi: lin('#d8c3c6'), dist: 9000 },
    cloud: {
      sea: dawnSea, detail: 10, boil: t * 0.25, yMin: -420, yMax: 220, drift: dawnDrift(t), wisp: 0,
      palette: { lit: lin('#ffdcb0'), hi: lin('#fff3d8'), half: lin('#f0bfa6'), shade: lin('#b0a6cf'), deep: lin('#958bbb'), rim: scale(lin('#ffe2a2'), 1.25), belly: [0.88, 0.9, 1.05] },
      warpBox: { min: [-300, -220, -520], max: [440, 170, -40] }, plain: dawnPlain,
      wakes: [wakeOf(dawnPath, head - 520, head + 80, { sigmaHead: head, L: L0, R: 16, speed: sw.speed, heal: 5.5, bow: 34, roll: 0.3, torn: 0.4 })],
      sheets: [{ stations: stationsOnPath(dawnPath, head, L0, oldRig.prof), emerged: dawnEmergence().map(e => t - e), L: L0 }],
    },
    whales: [whale],
    light: { dir: dawnSun, key: scale(lin('#ffd9ac'), 1.12), fill: [0.6, 0.55, 0.82], sky: [0.95, 0.95, 1.1], bounce: lin('#f2c9a2'), rim: lin('#ffe1a6'), rimW: 2.0, inkBase: 2.1 },
    look: { paint: 4, eyeCol: scale(lin('#ffb259'), 1.6), haze: lin('#e9c7b4'), hazeDist: 9000, density: 0.3, diffuse: 0.3, sat: 1.04, gain: [1, 0.99, 0.97], vig: 0.28, fade: 1 - smooth(0, 1.2, t) },
  };
}

// ======================================================================= II. MORNING — THE CROSSING (19.0 s)
const mornSun = norm([-0.35, 0.72, -0.6]);
const mornSky = { zen: lin('#5d93cf'), mid: lin('#9cc4e6'), hor: lin('#dbe9ef'), band: lin('#eef3ee'), glow: lin('#fff6e0'), sunCol: scale(lin('#fffaf0'), 2.0), sunSize: 0.012, glowAmt: 0.6,
  hiLit: lin('#ffffff'), hiShade: lin('#c9d8ea'), hiAmt: 0.35, hiAlt: 9000, hiWind: [0.0012, 0.0004] };
const mornPal = { lit: lin('#fffaf0'), hi: lin('#ffffff'), half: lin('#eaf0f6'), shade: lin('#b7c6df'), deep: lin('#9aaacb'), rim: lin('#ffffff'), belly: [0.9, 0.94, 1.04] };
const mornLight = { dir: mornSun, key: [1.06, 1.02, 0.95], fill: [0.62, 0.68, 0.86], sky: [0.95, 1.0, 1.1], bounce: lin('#b9c79a'), rim: lin('#fffbea'), rimW: 1.8, inkBase: 2.0, shadowReach: 3000 };
const mornLook = { paint: 4, eyeCol: scale(lin('#ffb259'), 1.2), haze: lin('#cfe0ec'), hazeDist: 6500, density: 0.25, diffuse: 0.25, sat: 1.03, vig: 0.22 };
const ftw = (st) => { const F = norm(st.fwd), R = norm(cross(F, [0, 1, 0])), U = cross(R, F); return v => add(st.pos, add(add(mul(F, v[0]), mul(U, v[1])), mul(R, v[2]))); };
// small fair-weather cumulus between the whale and the valley
const valleyCu = (() => { const R = rng(4242), out = []; for (let i = 0; i < 11; i++) { const c = [-800 + R() * 3200, -625, -2150 + R() * 2550], z = 60 + R() * 70; out.push(...cumulus(i + 3, c, z, { tiers: 2, tower: 0.55, flat: 0.15 }), ...cumulus(i + 300, [c[0] + z * 0.7, -625, c[2] - z * 0.3], z * 0.6, { tiers: 2, tower: 0.5, flat: 0.12 })); } return out; })();
const valleyMasses = { spheres: valleyCu, box: { min: [-1000, -660, -2300], max: [2500, -300, 500] }, k: 0.22, key: 'valley' };
const crossPath = path([[-900, 0, -60], [-300, 6, -20], [300, 10, 30], [900, 6, 70], [1500, 0, 90]]);

function crossWide(t) {
  const sw = swim(t, { speed: () => 15, period: 6.0 });
  const st = onPath(crossPath, 760 + sw.sigma, L0);
  const W = ftw(st);
  // a high oblique: the whale small over the patchwork, the valley running out to hazy hills
  const cam = { pos: add(st.pos, [-300 + t * 9, 210 - t * 2, 330 - t * 4]), at: add(st.pos, [150 + t * 6, -200, -330]), fov: 42 };
  return {
    cam, sun: mornSun, sky: { ...mornSky, ground: 1, groundShade: [0.62, 0.66, 0.84] }, haze: { col: lin('#cfe0ec'), hi: lin('#cfe0ec'), dist: 6500 },
    cloud: { masses: valleyMasses, massBase: -640, detail: 8, yMin: -700, yMax: -200, drift: [t * 4, 0, 0], palette: mornPal, rimAmt: 0.6, wisp: 0 },
    whales: [{ key: 'old', state: { ...st, phase: sw.phase + 1.2, amp: 1, finSpread: 0.85 + 0.15 * Math.sin(t * 0.7), finRow: 0.2, unfurl: 1, wind: mul(st.fwd, -15), sway: { x: 0.08 + 0.03 * Math.sin(t * 1.3), z: 0.02 * Math.sin(t * 0.9) }, t: t + 30 }, eye: 0.9, lid: 0.18 }],
    light: mornLight, look: mornLook,
  };
}

function crossFin(t) {
  const sw = swim(t, { speed: () => 15, period: 5.4 });
  const st = onPath(crossPath, 900 + sw.sigma, L0);
  const W = ftw(st);
  // a slow drift along the fin as it strokes, the open sky behind it
  const cam = { pos: W([30 - t * 2.2, -30 + t * 0.6, 72]), at: W([-6 - t * 1.2, -16, 25]), fov: 36 };
  return {
    cam, sun: mornSun, sky: { ...mornSky, ground: 1, groundShade: [0.62, 0.66, 0.84] }, haze: { col: lin('#cfe0ec'), hi: lin('#cfe0ec'), dist: 6500 },
    cloud: { masses: valleyMasses, massBase: -640, detail: 8, yMin: -700, yMax: -200, drift: [t * 4 + 30, 0, 0], palette: mornPal, rimAmt: 0.6, wisp: 0 },
    whales: [{ key: 'old', state: { ...st, phase: sw.phase + 0.4, amp: 1, finSpread: 0.8 + 0.2 * Math.sin(t * 1.15 + 0.3), finRow: 0.34, unfurl: 1, wind: mul(st.fwd, -15), sway: { x: 0.08, z: 0.02 }, t: t + 40 }, eye: 0.9, lid: 0.18 }],
    light: mornLight, look: { ...mornLook, paint: 3 },
  };
}

// a towering cumulus bank, its sunlit face toward us; the whale swims in and is swallowed
const bankSun = norm([-0.62, 0.6, 0.22]);
const bankCu = (() => {
  const R = rng(777), out = [];
  for (let i = 0; i < 9; i++) out.push(...cumulus(i + 50, [-760 + i * 190 + R() * 60, -260, -1060 - R() * 160], 190 + R() * 70, { tiers: 4, tower: 1.25 }));
  for (let i = 0; i < 5; i++) out.push(...cumulus(i + 90, [-600 + i * 300, -260, -820 - R() * 60], 120 + R() * 50, { tiers: 3, tower: 1.0 }));
  return out;
})();
const bankMasses = { spheres: bankCu, box: { min: [-1200, -280, -1500], max: [1200, 900, -520] }, k: 0.35, key: 'bank' };
const bankPath = path([[30, -50, 200], [10, -55, -200], [-10, -62, -620], [-30, -66, -1100], [-50, -70, -1600]]);
// where the path meets the cloud: the first point inside any heap (with a little margin for the vapour detail)
const bankFace = (() => { for (let sg = 0; sg < bankPath.length; sg += 1) { const p = bankPath.pos(sg); if (p[1] > -260 && bankCu.some(c => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < c[3] - 8)) return sg; } return 900; })();

function crossBank(t) {
  const speed = tt => 19 - 4 * smooth(4, 7, tt);
  const sw = swim(t, { speed, period: 6.0 });
  const s0 = bankFace - 0.36 * L0 + 6;
  const st = onPath(bankPath, s0 + sw.sigma, L0);
  const head = st.sigmaHead;
  // the camera follows, then lets the whale go into the cloud
  const camS = s0 + swim(Math.min(t, 3.4) + 0.6 * Math.max(0, t - 3.4) * (1 - smooth(3.4, 7, t)), { speed, period: 6 }).sigma;
  const cp = bankPath.pos(Math.min(camS, s0 + 40) - 430);
  const cam = { pos: add(cp, [255, 28 + t * 3, 30]), at: add(st.pos, [-35, 80 + t * 3, -110 - t * 6]), fov: 42 };
  return {
    cam, sun: bankSun, sky: { ...mornSky, ground: 1, groundShade: [0.62, 0.66, 0.84] }, haze: { col: lin('#d4e3ee'), hi: lin('#cfe0ec'), dist: 7000 },
    cloud: {
      masses: bankMasses, massBase: -260, detail: 12, yMin: -300, yMax: 920, drift: [0, 0, 0], palette: { ...mornPal, lit: lin('#fff6e4'), half: lin('#f2ede6') }, rimAmt: 0.5, wisp: 0, bands: 1.5,
      warpBox: { min: [-260, -200, -1300], max: [220, 120, -480] },
      wakes: [wakeOf(bankPath, head - 520, head + 80, { sigmaHead: head, L: L0, R: 17, speed: sw.speed, heal: 3.2, bow: 14, roll: 0.25, torn: 0.3 })],
    },
    whales: [{ key: 'old', state: { ...st, phase: sw.phase + 2.0, amp: 1, finSpread: 0.9, finRow: 0.2, unfurl: 1, wind: mul(st.fwd, -15), sway: { x: 0.08, z: 0.02 }, t: t + 50 }, eye: 0.9, lid: 0.15 }],
    light: { ...mornLight, dir: bankSun }, look: mornLook,
  };
}

// ======================================================================= III. STORM — THE SQUALL (18.0 s)
// lightning: a flicker of return strokes, and a jagged bolt with branches, in world space
function flashEnv(dt) {
  if (dt < 0 || dt > 0.5) return 0;
  let v = 0;
  for (const [a, h] of [[0, 1], [0.06, 0.5], [0.12, 0.95], [0.25, 0.45], [0.36, 0.2]]) { const x = dt - a; if (x >= 0) v = Math.max(v, h * Math.exp(-x / 0.035)); }
  return v;
}
function boltWorld(seed, from, to) {
  const R = rng(seed), segs = [];
  const md = (a, b, spread, depth, out) => {
    if (depth === 0) { out.push([a, b]); return; }
    const m = add(mul(add(a, b), 0.5), [(R() - 0.5) * spread, (R() - 0.5) * spread * 0.4, (R() - 0.5) * spread]);
    md(a, m, spread * 0.55, depth - 1, out); md(m, b, spread * 0.55, depth - 1, out);
  };
  const main = []; md(from, to, len(sub(to, from)) * 0.35, 5, main);
  segs.push(...main);
  for (let k = 0; k < 3; k++) { const i = 4 + Math.floor(R() * 20), a = main[i][1]; const br = []; md(a, add(a, [(R() - 0.5) * 300, -140 - R() * 160, (R() - 0.5) * 200]), 120, 3, br); segs.push(...br); }
  return segs;
}
function boltScreen(segs, cam) {
  const v = lookAt(cam.pos, cam.at), vp = mat4mul(perspective((cam.fov || 38) * Math.PI / 180, 1920 / 1080, 1, 60000), v.m);
  const out = [];
  for (const [a, b] of segs) { const A = project(vp, a, 1920, 1080), B = project(vp, b, 1920, 1080); if (A[2] > 0 && B[2] > 0) out.push([A[0], 1080 - A[1], B[0], 1080 - B[1]]); }
  return out;
}
const stormMasses = (() => {
  const R = rng(9090), out = [];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) out.push(...cumulus(1000 + i * 7 + j, [-1500 + i * 480 + R() * 120, -360, -950 - j * 600 - R() * 150], 380 + R() * 120, { tiers: 3, tower: 1.1, flat: 0.25 }));
  return { spheres: out.slice(0, 256), box: { min: [-2000, -380, -3200], max: [2000, 1500, -300] }, k: 0.5, key: 'storm' };
})();
const stormPath = path([[0, 0, 400], [10, 5, -300], [-20, 10, -900], [-60, 30, -1500], [-40, 60, -2100], [0, 90, -2700]]);
const stormSky = { zen: lin('#4a5670'), mid: lin('#69768c'), hor: lin('#8c95a2'), band: lin('#9aa1aa'), glow: lin('#c9c4b8'), sunCol: [1, 1, 1], sunSize: 0.001, glowAmt: 0.15, hiAmt: 0 };
const stormPal = { lit: lin('#a9adb6'), hi: lin('#c4c6cc'), half: lin('#8d93a2'), shade: lin('#646d82'), deep: lin('#4b5367'), rim: lin('#d0d2d8'), belly: [0.85, 0.88, 0.98] };

function stormIn(t) {
  const sw = swim(t, { speed: () => 15, period: 5.6 });
  const st = onPath(stormPath, 120 + sw.sigma, L0);
  const dim = smooth(0, 4.5, t);
  const sun = norm([0.3, 0.75, 0.4]);
  const cam = { pos: add(st.pos, [-210 + t * 6, 12, 300 - t * 10]), at: add(st.pos, [60, 140, -650]), fov: 46 };
  return {
    cam, sun, sky: { ...mornSky, zen: lin('#3c475c'), mid: lin('#5d6a80'), hor: lin('#8a94a3'), band: lin('#9aa0a8'), glowAmt: 0.15, ground: 1, groundShade: [0.5, 0.53, 0.65], hiAmt: 0 },
    haze: { col: lin('#7d8797'), hi: lin('#8a95a6'), dist: 6000 },
    cloud: { masses: stormMasses, massBase: -360, detail: 9, yMin: -400, yMax: 1520, drift: [0, 0, -t * 3], boil: t * 1.5, palette: { ...stormPal, lit: [0.16, 0.18, 0.235], hi: [0.23, 0.25, 0.31], half: [0.105, 0.12, 0.16], shade: [0.058, 0.068, 0.098], deep: [0.036, 0.044, 0.068], rim: [0.42, 0.44, 0.5], belly: [0.9, 0.92, 1.0] }, rimAmt: 0.4, wisp: 0, bands: 2.2 },
    whales: [{ key: 'old', state: { ...st, phase: sw.phase, amp: 1.1, finSpread: 0.9, finRow: 0.26, unfurl: 1, wind: add(mul(st.fwd, -18), [6, 0, 0]), sway: { x: 0.14 + 0.05 * Math.sin(t * 3), z: 0.06 * Math.sin(t * 2.3) }, t: t + 60, swayWind: Math.sin(t * 2) }, eye: 0.9, lid: 0.3 }],
    light: { dir: sun, key: lerp(1, 0.65, dim) === 0 ? [1, 1, 1] : [0.95 - 0.3 * dim, 0.95 - 0.28 * dim, 0.98 - 0.22 * dim], fill: [0.5, 0.54, 0.68], sky: [0.9, 0.95, 1.05], bounce: [0.3, 0.32, 0.3], rim: [0.9, 0.92, 1], rimW: 1.6, inkBase: 2.0, shadowReach: 3000 },
    look: { paint: 4, eyeCol: scale(lin('#ffb259'), 1.4), haze: lin('#a7b0bd'), hazeDist: 4500, density: 0.3, diffuse: 0.15, sat: lerp(1.0, 0.85, dim), gain: [1 - 0.25 * dim, 1 - 0.23 * dim, 1 - 0.18 * dim], vig: 0.35, rain: 0.22 * smooth(1.5, 4.5, t), time: t, rainCol: [0.62, 0.66, 0.75] },
  };
}

function stormInside(t) {
  const speed = () => 10;
  const sw = swim(t, { speed, period: 4.4, surge: 0.2 });
  const st = onPath(stormPath, 1250 + sw.sigma, L0);
  const head = st.sigmaHead;
  const strikes = [{ t0: 1.25, seed: 11, from: [-260, 520, -60], to: [-90, -200, -260] }, { t0: 4.2, seed: 23, from: [260, 480, -160], to: [80, -260, 40] }];
  let fl = 0, bolt = [], fpos = [0, 0, 0];
  const cam = { pos: add(st.pos, [118, 10 + 6 * Math.sin(t * 1.3), 40]), at: add(st.pos, [0, 8, -14]), fov: 40 };
  for (const k of strikes) {
    const e = flashEnv(t - k.t0);
    if (e > fl) { fl = e; fpos = add(st.pos, k.to); bolt = boltScreen(boltWorld(k.seed, add(st.pos, k.from), add(st.pos, k.to)), cam); }
  }
  const sun = norm([0.2, 0.9, 0.3]);
  return {
    cam, sun, sky: { ...stormSky }, haze: { col: lin('#3d4555'), hi: lin('#4a5366'), dist: 900 },
    cloud: {
      masses: stormMasses, massBase: -360, detail: 14, yMin: -400, yMax: 1320, drift: [0, 0, -t * 6], boil: t * 3, palette: { ...stormPal, lit: lin('#7c8396'), hi: lin('#8f95a5'), half: lin('#666e82'), shade: lin('#4b5367'), deep: lin('#383f50') }, rimAmt: 0.2, wisp: 0, bands: 1.6,
      warpBox: { min: [-460, -280, -2300], max: [360, 380, -420] },
      wakes: [wakeOf(stormPath, head - 700, head + 500, { sigmaHead: head, L: L0, R: 300, speed: 10, heal: -1, bow: 0, roll: 0.0, torn: 0.35 })],
    },
    flash: [...fpos, fl], flashCol: [0.85, 0.85, 1.0],
    whales: [{ key: 'old', state: { ...st, phase: sw.phase, amp: 1.35, finSpread: 0.75 + 0.2 * Math.sin(t * 1.6), finRow: 0.36, unfurl: 1, wind: add(mul(st.fwd, -20), [9 * Math.sin(t * 1.7), -3, 0]), sway: { x: 0.28 + 0.1 * Math.sin(t * 3.1), z: 0.12 * Math.sin(t * 2.6) }, t: t + 70, headLift: -0.04 + 0.05 * Math.sin(t * 1.4), swayWind: 2 * Math.sin(t * 2.4) }, eye: 0.75 + 0.6 * fl, lid: 0.42 }],
    light: { dir: sun, key: [0.42, 0.45, 0.55], fill: [0.3, 0.33, 0.42], sky: [0.9, 0.95, 1.05], bounce: [0.15, 0.16, 0.18], rim: [0.6, 0.62, 0.7], rimW: 1.4, inkBase: 2.1, rimOn: 0 },
    look: { paint: 4, eyeCol: scale(lin('#ffb259'), 1.5), haze: lin('#3d4555'), hazeDist: 900, density: 0.3, diffuse: 0.2, sat: 0.85, vig: 0.42, rain: 0.42, time: t + 4.5, rainCol: lerp(0, 1, fl) > 0.3 ? [0.95, 0.95, 1.0] : [0.55, 0.6, 0.7], bolt, boltI: fl, flash: [0.5, 0.5, 0.65, fl * 0.35] },
  };
}

// bursting out of the top of the storm into sun
const topSun = norm([0.28, 0.38, 0.88]);
const topPlain = [0, -60, 380, 8];
const topSea = { top: 0, amp: 260, scale: 1500, plain: topPlain };
const topPath = path([[-120, -320, -420], [-80, -170, -300], [-40, -40, -200], [0, 60, -120], [30, 150, -60], [70, 230, 0], [120, 300, 60]]);
let topCross = 0; for (let sg = 0; sg < topPath.length; sg += 0.5) if (topPath.pos(sg)[1] >= 10) { topCross = sg; break; }
const topSpeed = t => 22 - 6 * smooth(2.5, 7, t);
const topSigma0 = topCross - 0.36 * L0 - swim(1.3, { speed: topSpeed, period: 4.6 }).sigma;
const topPal = { lit: lin('#fff1dc'), hi: lin('#fffaf0'), half: lin('#ecd0cb'), shade: lin('#a596c3'), deep: lin('#85799f'), rim: lin('#fff6e0'), belly: [0.88, 0.9, 1.05] };
const topSky = { zen: lin('#4f86c6'), mid: lin('#93bce0'), hor: lin('#e3ecef'), band: lin('#f5f1e6'), glow: lin('#fff3d8'), sunCol: scale(lin('#fffaf0'), 2.0), sunSize: 0.012, glowAmt: 0.7, hiAmt: 0.2, hiLit: lin('#ffffff'), hiShade: lin('#c9d8ea') };
let topEmerge = null;

function stormBurst(t) {
  const sw = swim(t, { speed: topSpeed, period: 4.6 });
  const st = onPath(topPath, topSigma0 + sw.sigma, L0);
  const head = st.sigmaHead;
  topEmerge ||= emergenceTimes(topPath, tt => topSigma0 + swim(tt, { speed: topSpeed, period: 4.6 }).sigma + 0.36 * L0, L0, (x, z) => seaHeight(x, z, topSea) + 4, 0, 7);
  const cp = [-250 + t * 4, 26 + t * 8, -150 + t * 8];
  cp[1] = Math.max(cp[1], seaMax(cp[0], cp[2], 40, topSea) + 24);
  const cam = { pos: cp, at: [-20, 28 + t * 14, -140 + t * 14], fov: 46 };
  return {
    cam, sun: topSun, sky: topSky, haze: { col: lin('#dfe6ee'), hi: lin('#cfdcea'), dist: 9000 },
    cloud: {
      sea: topSea, plain: topPlain, detail: 14, yMin: -380, yMax: 260, drift: [0, 0, 0], boil: t * 0.8, palette: topPal, rimAmt: 0.6, wisp: 0,
      warpBox: { min: [-320, -300, -480], max: [300, 220, 140] },
      wakes: [wakeOf(topPath, head - 420, head + 80, { sigmaHead: head, L: L0, R: 17, speed: sw.speed, heal: 3.5, bow: 30, roll: 0.55, torn: 0.65 })],
      sheets: [{ stations: stationsOnPath(topPath, head, L0, oldRig.prof), emerged: topEmerge.map(e => t - e), L: L0 }],
    },
    whales: [{ key: 'old', state: { ...st, phase: sw.phase, amp: 1.15, finSpread: smooth(1.5, 4, t), finRow: 0.3, unfurl: smooth(1.8, 4.5, t), wind: add(mul(st.fwd, -18), [0, -2, 0]), sway: { x: 0.25 * (1 - smooth(2, 5, t)) + 0.06, z: 0.04 }, t: t + 80, headLift: 0.06 }, eye: lerp(0.8, 1.25, smooth(2, 3.5, t)), lid: lerp(0.4, 0.08, smooth(1.8, 3.2, t)) }],
    light: { dir: topSun, key: [1.08, 1.03, 0.94], fill: [0.62, 0.64, 0.84], sky: [0.95, 1, 1.1], bounce: lin('#d8d0e0'), rim: lin('#fff8e8'), rimW: 2.0, inkBase: 2.1 },
    look: { paint: 4, eyeCol: scale(lin('#ffb259'), 1.4), haze: lin('#dfe6ee'), hazeDist: 9000, density: 0.25, diffuse: 0.35, sat: 1.05, vig: 0.24, rain: 0.25 * (1 - smooth(0, 1.2, t)), time: t, rainCol: [0.8, 0.84, 0.9] },
  };
}

const bowPath = path([[-420, 150, -260], [-180, 190, -270], [60, 225, -280], [300, 250, -290], [540, 266, -300]]);
function stormRainbow(t) {
  const tt = 4.5 + t;
  const sw = swim(tt, { speed: () => 15, period: 5.2 });
  const st = onPath(bowPath, 380 + sw.sigma - swim(4.5, { speed: () => 15, period: 5.2 }).sigma, L0);
  const cam = { pos: [-20, 120 - t * 10, 60], at: [40, 230, -280], fov: 44 };
  return {
    cam, sun: topSun, sky: { ...topSky, rainbow: 1.6 }, haze: { col: lin('#dfe6ee'), hi: lin('#cfdcea'), dist: 9000 },
    cloud: { sea: topSea, plain: topPlain, detail: 14, yMin: -380, yMax: 260, drift: [0, 0, 0], boil: tt * 0.8, palette: topPal, rimAmt: 0.6, wisp: 0 },
    whales: [{ key: 'old', state: { ...st, phase: sw.phase, amp: 1.0, finSpread: 1, finRow: 0.22, unfurl: 1, wind: mul(st.fwd, -16), sway: { x: 0.06, z: 0.03 }, t: tt + 80, headLift: 0.05 }, eye: 1.2, lid: 0.06 }],
    light: { dir: topSun, key: [1.08, 1.03, 0.94], fill: [0.62, 0.64, 0.84], sky: [0.95, 1, 1.1], bounce: lin('#d8d0e0'), rim: lin('#fff8e8'), rimW: 2.0, inkBase: 2.1 },
    look: { paint: 4, eyeCol: scale(lin('#ffb259'), 1.4), haze: lin('#dfe6ee'), hazeDist: 9000, density: 0.25, diffuse: 0.35, sat: 1.06, vig: 0.22 },
  };
}

// ======================================================================= IV. DUSK — THE CALLING (17.6 s, a hard cut on the silence)
const duskSun = norm([0.55, 0.07, -0.83]);
const duskSky = { zen: lin('#8f87b8'), mid: lin('#c78aa0'), hor: lin('#f2b27a'), band: lin('#f7c48c'), glow: lin('#ffcf98'), sunCol: scale(lin('#fff0d2'), 2.0), sunSize: 0.013, glowAmt: 1.0,
  hiLit: lin('#f6b9a0'), hiShade: lin('#9e86ad'), hiAmt: 0.45, hiAlt: 6000, hiWind: [0.001, 0.0005], sea: 1 };
const duskLight = { dir: duskSun, key: [1.15, 0.8, 0.56], fill: [0.56, 0.47, 0.72], sky: [1, 0.95, 1.05], bounce: lin('#e6a080'), rim: lin('#ffd6a0'), rimW: 2.1, inkBase: 2.1 };
const duskLook = { paint: 3, eyeCol: scale(lin('#ffb259'), 1.8), haze: lin('#dca69a'), hazeDist: 7000, density: 0.3, diffuse: 0.35, sat: 1.04, vig: 0.3 };
const duskHaze = { col: lin('#dca69a'), hi: lin('#d39aa3'), dist: 7000 };
function ventOf(st, L = L0) { return ftw(st)([0.19 * L, 10.5 * L / 120, 0]); }

function duskCall(t) {
  const drift = -1.6 * t;
  const phase = 0.6 + t * 2 * Math.PI / 7.5;
  const st = { pos: [-20 + drift, 34 + 0.6 * Math.sin(t * 0.8), -210], fwd: norm([-1, 0.01, 0.06]) };
  const breathIn = smooth(1.8, 3.1, t) * (1 - smooth(3.3, 4.2, t));
  const call = smooth(4.5, 6.0, t) * (1 - smooth(8.3, 10.4, t) * 0.55);
  const ma = smooth(7.4, 8.2, t);
  // the blow: a column of warm breath that rises, spreads and thins downwind
  const vent = ventOf(st);
  const puffs = [];
  for (let i = 0; i < 22; i++) {
    const te = 3.25 + i * 0.032, a = t - te;
    if (a <= 0) continue;
    const R = rng(i * 31 + 7);
    const v0 = 30 - i * 0.9;                       // the first breath goes highest
    const rise = v0 * 0.9 * (1 - Math.exp(-a / 0.9)) + 1.5 * a;
    const p = add(vent, [-(2.4 * a) * (0.4 + i / 20) + (R() - 0.5) * 2.5, rise, (R() - 0.5) * 2.5 + 0.7 * a]);
    puffs.push([...p, 3.0 + 11 * (1 - Math.exp(-a / 1.6)) * (0.6 + i / 25), 0.42 * Math.exp(-a / 3.8) * smooth(0, 0.15, a)]);
  }
  return {
    cam: { pos: [62, 9, -24], at: [-36, 32, -210], fov: 37 }, sun: duskSun, sky: duskSky, haze: duskHaze, reflect: true,
    cloud: { detail: 0, yMin: 0, yMax: 140, boil: t * 2, palette: { lit: [1, 1, 1], hi: [1, 1, 1], half: [1, 1, 1], shade: [1, 1, 1], deep: [1, 1, 1], rim: [1, 1, 1], belly: [1, 1, 1] }, puffs, puffCol: { lit: scale(lin('#f6c9b2'), 0.9), shade: lin('#a98aa8') } },
    whales: [{ key: 'old', state: { ...st, phase, amp: 0.35 * (1 - ma * 0.6), finSpread: 0.55 + 0.4 * breathIn + 0.05 * Math.sin(t * 0.8), finRow: 0.06 * (1 - ma), unfurl: 1, wind: [3, 0.2, 1], sway: { x: 0.03 + 0.02 * Math.sin(t * 0.6), z: 0.01 }, t: t + 90, headLift: 0.13 * call - 0.03 * breathIn, arch: 0.02 * breathIn }, eye: 0.85 + 0.85 * call - 0.2 * ma * 0, lid: lerp(0.28, 0.0, call), lidTilt: 0.04 }],
    light: duskLight, look: duskLook,
  };
}

function duskWide(t) {
  // the same sky, the same sun; the whale tiny on the sun's road, swimming
  const sw = swim(t, { speed: () => 14, period: 5.0, surge: 0.28 });
  const sdir = norm([duskSun[0], 0, duskSun[2]]), side = [-sdir[2], 0, sdir[0]];
  const c0 = add(mul(sdir, 3300), mul(side, -70));
  const st = { pos: add(add(c0, mul(side, sw.sigma)), [0, 18, 0]), fwd: side };
  return {
    cam: { pos: [0, 5, 0], at: add(mul(sdir, 3300), [0, 190, 0]), fov: 30 }, sun: duskSun, sky: duskSky, haze: duskHaze, reflect: true,
    cloud: { detail: 0, yMin: 0, yMax: 1, palette: { lit: [1, 1, 1], hi: [1, 1, 1], half: [1, 1, 1], shade: [1, 1, 1], deep: [1, 1, 1], rim: [1, 1, 1], belly: [1, 1, 1] } },
    whales: [{ key: 'old', state: { ...st, phase: sw.phase, amp: 1.1, finSpread: 0.9, finRow: 0.2, unfurl: 1, wind: [-4, 0, 0], sway: { x: 0.05, z: 0.01 }, t: t + 100 }, eye: 1.2, lid: 0.1 }],
    light: { ...duskLight, key: [0.75, 0.52, 0.42], fill: [0.22, 0.17, 0.3], rimW: 1.4 }, look: { ...duskLook, paint: 2, hazeDist: 30000, diffuse: 0.12 },
  };
}

// ======================================================================= V. NIGHT — THE ANSWER (24.5 s)
const moonDir = norm([0.62, 0.4, -0.67]);
const nightSea = { top: -10, amp: 170, scale: 1700 };
const nightDrift = t => [t * 1.0, 0, 0];
const nightSky = { zen: lin('#141b38'), mid: lin('#26305a'), hor: lin('#4f5486'), band: lin('#62608f'), glow: lin('#b9bde0'), sunCol: scale(lin('#f6f2e4'), 1.6), sunSize: 0.022, glowAmt: 0.55, moon: 1, stars: 1.0,
  hiLit: lin('#8c8fbd'), hiShade: lin('#4b5185'), hiAmt: 0.25, hiAlt: 7000, hiWind: [0.0008, 0] };
const nightPal = { lit: lin('#b9b6db'), hi: lin('#dcdaf0'), half: lin('#8b89b8'), shade: lin('#4f5389'), deep: lin('#373b6a'), rim: lin('#eceaf8'), belly: [0.85, 0.88, 1.08] };
const nightHaze = { col: lin('#3c4273'), hi: lin('#2f3866'), dist: 6000 };
const nightLight = { dir: moonDir, key: [0.44, 0.49, 0.7], fill: [0.15, 0.18, 0.33], sky: [0.9, 0.95, 1.1], bounce: [0.2, 0.2, 0.3], rim: lin('#e8e8ff'), rimW: 2.0, inkBase: 2.0 };
const nightLook = { paint: 4, eyeCol: scale(lin('#ffae55'), 2.2), haze: lin('#3c4273'), hazeDist: 6000, density: 0.25, diffuse: 0.3, sat: 1.0, vig: 0.38 };
const nightCloud = (t, extra = {}) => ({ sea: nightSea, detail: 8, boil: t * 0.2, yMin: -420, yMax: 220, drift: nightDrift(t), wisp: 0, palette: nightPal, rimAmt: 0.5, ...extra });
const oldNightPath = path([[-700, 95, -420], [-300, 105, -400], [100, 150, -400], [500, 160, -470], [900, 165, -580]]);
const oldNightSpeed = T => 15 + 7 * smooth(19, 24, T);
const oldNight = T => { const sw = swim(T, { speed: oldNightSpeed, period: 6.6 }); return { sw, st: onPath(oldNightPath, 380 + sw.sigma, L0) }; };
const nightWhale = (T, extra = {}) => { const { sw, st } = oldNight(T); return { key: 'old', state: { ...st, phase: sw.phase, amp: 0.9, finSpread: 0.85 + 0.12 * Math.sin(T * 0.7), finRow: 0.16, unfurl: 1, wind: mul(st.fwd, -15), sway: { x: 0.06, z: 0.02 * Math.sin(T) }, t: T + 120, ...extra.state }, eye: extra.eye ?? 1.1, lid: extra.lid ?? 0.15 }; };

function nightAlone(t) {
  const w = nightWhale(t);
  return { cam: { pos: [-260, 118, 60], at: [-90, 168, -560], fov: 40 }, sun: moonDir, sky: nightSky, haze: nightHaze, cloud: nightCloud(t), whales: [w], light: nightLight, look: { ...nightLook, fade: 1 - smooth(0, 0.8, t), fadeCol: [0, 0, 0] } };
}

function nightSong(t) {
  const T = 5 + t;
  const sing = smooth(0.4, 1.8, t);
  const w = nightWhale(T, { state: { headLift: 0.15 * sing, amp: 0.6 }, eye: 1.0 + 1.0 * sing, lid: lerp(0.15, 0.0, sing) });
  const W = ftw(w.state);
  return { cam: { pos: W([-6, -12, 66]), at: W([44, 16, -14]), fov: 36 }, sun: moonDir, sky: nightSky, haze: nightHaze, cloud: nightCloud(T), whales: [w], light: nightLight, look: nightLook };
}

// the pod: five whales under the cloud sea, rising one by one far ahead of the Old Whale
const POD = [
  { key: 'drover', idx: 1, L: 138, cruise: 40, at: [300, -580], t0: 0.3, rise: 0.5, speed: 10, period: 7.4, dir: [1, -0.55] },
  { key: 'pip', idx: 2, L: 58, cruise: 95, at: [170, -420], t0: 1.9, rise: 0.7, speed: 11, period: 3.6, dir: [1, -0.4] },
  { key: 'elder', idx: 3, L: 128, cruise: 70, at: [500, -720], t0: 2.2, rise: 0.42, speed: 9, period: 8.2, dir: [1, -0.6] },
  { key: 'mend', idx: 4, L: 108, cruise: 125, at: [110, -690], t0: 3.5, rise: 0.5, speed: 10, period: 6.0, dir: [1, -0.5] },
  { key: 'swift', idx: 5, L: 112, cruise: 60, at: [560, -440], t0: 4.7, rise: 1.15, speed: 20, period: 4.2, dir: [1, -0.45], leap: true },
];
// each rises along a path from deep in the sea, breaking the surface at its spot (in the pod shot's clock)
POD.forEach(w => {
  const d0 = norm([0.8, 0, 0.6]), m = norm([moonDir[0], 0, moonDir[2]]);
  const B = [w.at[0], 12, w.at[1]];
  const k = w.rise;
  const pts = [];
  let p = [B[0] - d0[0] * 280, 12 - 280 * k, B[2] - d0[2] * 280];
  for (let i = -4; i <= 7; i++) {
    const u = i * 70;
    const turn = smooth(30, 260, u);
    const d = norm([d0[0] * (1 - turn) + m[0] * turn, 0, d0[2] * (1 - turn) + m[2] * turn]);
    let y = u < 0 ? 12 + u * k : 12 + Math.min(u * k, w.cruise + u * 0.03);
    if (w.leap) y = u < 0 ? 12 + u * k : u < 280 ? 12 + 150 * Math.sin(u / 280 * Math.PI * 0.85) : 12 + 150 * Math.sin(0.85 * Math.PI) - (u - 280) * 0.1;
    if (i === -4) { pts.push([p[0], y, p[2]]); continue; }
    p = add(p, mul(d, 70));
    pts.push([p[0], y, p[2]]);
  }
  w.path = path(pts);
  let sc = 0; for (let sg = 0; sg < w.path.length; sg += 0.5) if (w.path.pos(sg)[1] >= 12) { sc = sg; break; }
  w.sigma0 = sc - 0.36 * w.L - swim(w.t0, { speed: () => w.speed, period: w.period }).sigma;
  w.rig = makeRig(DESIGNS[w.key], w.idx);
});
const podAt = (w, T) => { const sw = swim(T, { speed: () => w.speed, period: w.period }); return { sw, st: onPath(w.path, w.sigma0 + sw.sigma, w.L) }; };
const podEmerge = w => w.em ||= emergenceTimes(w.path, T => podAt(w, T).st.sigmaHead, w.L, (x, z, T) => seaHeight(x, z, nightSea, nightDrift(T + 12.5)) + 4, -3, 13);

function podScene(T, Tn) {
  const whales = [], wakes = [], sheets = [];
  for (const w of POD) {
    const { sw, st } = podAt(w, T);
    const up = st.pos[1] > -60;
    if (!up && T < w.t0 - 3) continue;
    whales.push({ key: w.key, index: w.idx, size: w.L, state: { ...st, phase: sw.phase, amp: 1, finSpread: smooth(w.t0 + 1, w.t0 + 3.5, T), finRow: 0.18, unfurl: smooth(w.t0 + 1, w.t0 + 4, T), wind: mul(st.fwd, -14), sway: { x: 0.08, z: 0.02 }, t: T + 140 + w.idx * 3, headLift: 0.05 }, eye: 1.4, lid: 0.08 });
    wakes.push(wakeOf(w.path, st.sigmaHead - 400, st.sigmaHead + 60, { sigmaHead: st.sigmaHead, L: w.L, R: 15 * w.L / 120 * DESIGNS[w.key].girth, speed: sw.speed, heal: 5, bow: 26 * w.L / 120, roll: 0.3, torn: 0.4 }));
    sheets.push({ stations: stationsOnPath(w.path, st.sigmaHead, w.L, w.rig.prof), emerged: podEmerge(w).map(e => T - e), L: w.L });
  }
  return { whales, wakes, sheets };
}

function nightEyes(t) {
  // over the shoulder: far along the cloud band, warm points of light wake one by one
  const T = 9.5 + t;
  const w = nightWhale(T, { state: { headLift: 0.08 }, eye: 1.6, lid: 0.02 });
  const W = ftw(w.state);
  const lights = POD.map((p, i) => { const e = smooth(0.3 + i * 0.42, 0.9 + i * 0.42, t); return [p.at[0] + 1700, 2, p.at[1] - 1100 + i * 60, e * 1.0, 2.5]; });
  return { cam: { pos: W([-95, 38, 30]), at: W([900, -30, -380]), fov: 36 }, sun: moonDir, sky: nightSky, haze: nightHaze, cloud: nightCloud(T), whales: [w], light: nightLight, look: { ...nightLook, lights } };
}

function nightRise(t) {
  const T = t;                       // the pod's clock
  const Tn = 12.5 + t;               // the night's clock
  const pod = podScene(T, Tn);
  const ow = nightWhale(Tn, { eye: 1.6, lid: 0.02, state: { headLift: 0.06 } });
  const op = ow.state.pos;
  const cam = { pos: add(op, [-230 - t * 4, 95 + t * 3, 230 + t * 6]), at: [330 + t * 6, 50 + t * 4, -560], fov: 44 };
  return {
    cam, sun: moonDir, sky: nightSky, haze: nightHaze,
    cloud: nightCloud(Tn, { warpBox: { min: [-120, -240, -980], max: [860, 220, -180] }, wakes: pod.wakes, sheets: pod.sheets }),
    whales: [ow, ...pod.whales], light: nightLight, look: nightLook,
  };
}

function nightTogether(t) {
  const T = 6.5 + t, Tn = 19 + t;
  const pod = podScene(T, Tn);
  const ow = nightWhale(Tn, { eye: 1.5, lid: 0.04 });
  // behind the family, the moon ahead of them; a slow pull back that keeps them big
  const k = easeInOut(clamp(t / 5.5));
  let gc = [0, 0, 0]; const all = [ow, ...pod.whales]; all.forEach(w => { gc = add(gc, mul(w.state.pos, 1 / all.length)); });
  const m = norm([moonDir[0], 0, moonDir[2]]), side = [-m[2], 0, m[0]];
  let pc = [0, 0, 0]; pod.whales.forEach(w => { pc = add(pc, mul(w.state.pos, 1 / pod.whales.length)); });
  const op = ow.state.pos;
  const cam = { pos: add(op, add(add(mul(m, -lerp(250, 330, k)), mul(side, lerp(-95, -120, k))), [0, lerp(18, 40, k), 0])), at: add(pc, add(mul(m, 160), [0, lerp(128, 140, k), 0])), fov: lerp(50, 52, k) };
  return {
    cam, sun: moonDir, sky: nightSky, haze: nightHaze,
    cloud: nightCloud(Tn, { warpBox: { min: [-120, -240, -980], max: [860, 220, -180] }, wakes: pod.wakes, sheets: pod.sheets }),
    whales: [ow, ...pod.whales], light: nightLight, look: { ...nightLook, fade: smooth(4.9, 5.5, t), fadeCol: [0, 0, 0] },
  };
}

export const SHOTS = [
  { name: 'I-dawn', dur: 21.0, build: dawn },
  { name: 'IIa-wide', dur: 7.0, build: crossWide },
  { name: 'IIb-fin', dur: 5.0, build: crossFin },
  { name: 'IIc-bank', dur: 7.0, build: crossBank },
  { name: 'IIIa-approach', dur: 4.5, build: stormIn },
  { name: 'IIIb-inside', dur: 6.5, build: stormInside },
  { name: 'IIIc-burst', dur: 4.5, build: stormBurst },
  { name: 'IIId-rainbow', dur: 2.5, build: stormRainbow },
  { name: 'IVa-call', dur: 10.4, build: duskCall },
  { name: 'IVb-wide', dur: 7.2, build: duskWide },
  { name: 'Va-alone', dur: 5.0, build: nightAlone },
  { name: 'Vb-song', dur: 4.5, build: nightSong },
  { name: 'Vc-eyes', dur: 3.0, build: nightEyes },
  { name: 'Vd-rise', dur: 6.5, build: nightRise },
  { name: 'Ve-together', dur: 5.5, build: nightTogether },
];
let acc = 0; for (const s of SHOTS) { s.start = acc; acc += s.dur; }
export const DURATION = acc;
export function shotAt(t) { for (const s of SHOTS) if (t < s.start + s.dur) return s; return SHOTS[SHOTS.length - 1]; }
