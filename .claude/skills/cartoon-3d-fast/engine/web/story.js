// cartoon-3d-fast: the GENERIC story. A film is data - <short>/shots.json - not code. One entry per shot (default: one
// per sentence of work/phrases.json, in order); each shot starts on its sentence's first word, so a re-voice re-times
// the film. Schema (see the skill's SKILL.md):
//   { "s": 3, "w": "chickens"?,  "set": "forest", "spot": "farm", "light"?: "golden", "mood"?: "unease",
//     "cam": "push"|"pull"|"pan"|"panL"|"orbit"|"crane"|"closeup"|"shake"|"top"|"static" | {move, dist, dx, dy, fov},
//     "cast": [{who, pose, expr, x, z, s, look, prop, in, out, move:[dx,dz], hold}],
//     "animals": [{kind, x, z, y, s, face, fly, walk, in, out, n, spread}],
//     "fx": [{kind, x, z, y, size, at: "word"|0..1, dur, loop, sfx}], "state": {...}, "label": "1 HOUR LATER", "sfx": [...],
//     "then": {at, state} }   (cast entries take "then": {at, pose, expr, look} too)
// x = metres to camera-right of the spot's stage point, z = metres away from the camera. in/out = a word of the shot's
// sentence, a 0..1 fraction of the shot, or a frame offset {"f": 12}.
import { M, clamp, lerp, camFromKeys, idle, blinkAt } from './motion.js';
import { buildSets } from './sets/index.js';
import { outfitOf, poseOf, crowdOutfit } from './cast.js';

let TM, DOC, SETS, SH; export let FRAMES = 0;
const norm = (w) => String(w).toLowerCase().replace(/[^a-z0-9'\-]/g, '');
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => { const l = len(a) || 1; return mul(a, 1 / l); };
const PORTRAIT = () => (typeof location !== 'undefined' ? +(new URLSearchParams(location.search).get('h') || 1920) > +(new URLSearchParams(location.search).get('w') || 1080) : true);

const sentStart = (i) => Math.round(TM.sentences[Math.min(i, TM.sentences.length - 1)].start * 30);
/** First frame of word w at or after frame f0 (and before f1); null if absent. */
function wordAt(w, f0, f1) { const n = norm(w); for (const x of TM.words) if (x.f >= f0 - 2 && x.f < f1 && norm(x.w) === n) return x.f; return null; }
/** in/out/at spec -> absolute frame. */
function when(spec, sh, dflt) {
  if (spec == null) return dflt;
  if (typeof spec === 'number') return Math.round(sh.f0 + clamp(spec) * (sh.f1 - sh.f0));
  if (typeof spec === 'object' && spec.f != null) return sh.f0 + spec.f;
  if (spec === 'end') return sh.f1 - 6;
  const f = wordAt(spec, sh.f0, sh.f1 + 30);
  if (f == null) { console.error(`shots.json: word "${spec}" not found in shot ${sh.k} (s ${sh.s})`); return dflt; }
  return f - 2; // land 2 frames before the word (spec: 0-3 frames early)
}

export function build(ctx, timing, doc) {
  TM = timing; DOC = doc;
  const list = doc.shots;
  SETS = buildSets(ctx, list.map((s) => s.set));
  let si = -1;
  SH = list.map((s, k) => {
    si = s.s ?? si + 1;
    const base = sentStart(si);
    const f0 = k === 0 ? 0 : (s.w ? (wordAt(s.w, base, base + 400) ?? base) - 3 : base - 3);
    return { ...s, k, s: si, f0 };
  });
  FRAMES = timing.frames + (doc.tail ?? 36);
  SH.forEach((s, k) => (s.f1 = k + 1 < SH.length ? SH[k + 1].f0 : FRAMES));
  return { ctx };
}
export const plan = () => SH.map((s) => ({ k: s.k, s: s.s, f0: s.f0, f1: s.f1, set: s.set, spot: s.spot, cam: s.cam }));
const shotAt = (f) => { let k = 0; while (k + 1 < SH.length && SH[k + 1].f0 <= f) k++; return SH[k]; };

// ------------------------------------------------------------------ camera
function basis(spot) {
  const d = sub(spot.look, spot.cam), fwd = unit([d[0], 0, d[2]]), right = [-fwd[2], 0, fwd[0]];
  return { fwd, right };
}
function rotY(v, a) { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; }
function camera(f, sh, spot, B, castPos) {
  const c = typeof sh.cam === 'object' ? sh.cam : { move: sh.cam || 'push' };
  const u = M.smooth(clamp((f - sh.f0) / Math.max(1, sh.f1 - sh.f0)));
  let C = spot.cam, L = spot.look, fov = c.fov || spot.fov;
  if (c.dist) C = add(L, mul(sub(C, L), c.dist));
  if (c.dx || c.dy) { C = add(C, add(mul(B.right, c.dx || 0), [0, c.dy || 0, 0])); L = add(L, mul(B.right, (c.dx || 0) * 0.5)); }
  const d = sub(L, C), D = len(d); let pos = C, look = L, roll = 0, kicks = [];
  switch (c.move) {
    case 'static': break;
    case 'push': pos = add(C, mul(d, 0.28 * u)); fov = fov * (1 - 0.05 * u); break;
    case 'pull': pos = add(C, mul(d, 0.28 * (1 - u))); break;
    case 'pan': case 'panL': { const s = c.move === 'pan' ? 1 : -1, a = D * 0.14 * s; pos = add(C, mul(B.right, lerp(-a, a, u))); look = add(L, mul(B.right, lerp(-a, a, u) * 0.6)); break; }
    case 'orbit': { const a = lerp(-0.28, 0.28, u) * (c.dir || 1); pos = add(L, rotY(sub(C, L), a)); break; }
    case 'crane': pos = add(add(C, mul(d, -0.25 * u)), [0, lerp(-Math.min(0.7, C[1] - 0.35), 2.4, u), 0]); look = add(L, [0, lerp(0, 0.4, u), 0]); break;
    case 'closeup': case 'shake': {
      const tgt = castPos || add(spot.at, [0, 1.36, 0]);
      const dist = (c.move === 'shake' ? 3.2 : 2.9) * (c.dist || 1);
      look = add(tgt, [0, -0.04, 0]); pos = add(sub(tgt, mul(B.fwd, dist * (1 - 0.1 * u))), [0.12, -0.05, 0]); fov = c.fov || 32;
      if (c.move === 'shake') for (let k = sh.f0 + 4; k < sh.f1; k += 11) kicks.push({ f: k, a: 0.05 });
      break;
    }
    case 'top': pos = add(spot.at, [B.fwd[0] * -6, lerp(18, 12, u), B.fwd[2] * -6]); look = spot.at; fov = c.fov || 42; break;
    default: throw new Error(`shots.json: unknown cam move "${c.move}"`);
  }
  const keys = [{ f: sh.f0, pos, look, fov, roll }];
  const cam = camFromKeys(keys, f, { kicks });
  return cam;
}

// ------------------------------------------------------------------ cast, animals, fx
const POP = 8;
function popScale(f, fin, fout) {
  if (f < fin) return 0;
  if (fout != null && f >= fout) return clamp(1 - (f - fout) / 4);
  return fin <= 0 ? 1 : M.back(clamp((f - fin) / POP));
}
function place(spot, B, x = 0, z = 0, y = 0) { return add(add(spot.at, add(mul(B.right, x), mul(B.fwd, z))), [0, y, 0]); }

function actors(f, sh, spot, B, fx) {
  const out = [];
  (sh.cast || []).forEach((c, k) => {
    const items = c.who === 'crowd' ? [...Array(c.n || 6)].map((_, i) => ({ ...c, who: crowdOutfit(i), x: (c.x || 0) + ((i % 4) - 1.5) * (c.spread || 0.5), z: (c.z || 2) + Math.floor(i / 4) * 0.9 + (i % 2) * 0.3, crowd: 1 })) : [c];
    items.forEach((it0, j) => {
      const it = it0.then && f >= when(it0.then.at, sh, sh.f0) ? { ...it0, ...it0.then } : it0; // {"then": {"at": "word", "expr": "shock"}}
      const { outfit, scale } = outfitOf(it, k * 100 + j);
      const t = f - sh.f0, fin = it.in != null ? when(it.in, sh, sh.f0) : -1, fout = it.out != null ? when(it.out, sh, null) : null;
      const mv = it.move ? clamp((f - sh.f0) / (sh.f1 - sh.f0)) : 0;
      const p = place(spot, B, (it.x || 0) + (it.move?.[0] || 0) * mv, (it.z || 0) + (it.move?.[1] || 0) * mv);
      const I = idle(f, outfit.seed || 1), pose = { ...poseOf(it.pose, t), expr: it.expr || 'neutral', look: it.look || [0, 0] };
      if (it.prop) pose.prop = it.prop;
      if (!it.crowd) { pose.blink = blinkAt(f, outfit.seed || 1); pose.tilt = (pose.tilt || 0) + I.tilt; pose.headTilt = (pose.headTilt || 0) + I.headTilt; }
      const s = scale * popScale(f, fin, fout);
      if (fout != null && f >= fout && f < fout + 14) fx.push({ kind: 'poof', at: add(p, [0, 1.0 * scale, 0]), t: (f - fout) / 14, size: 1.6 * scale });
      out.push({ id: `c${k}_${j}`, outfit, x: p[0], y: p[1], z: p[2], s, pop: 1, lift: it.crowd || pose.sit ? 0 : I.bob * 2.25, pose });
    });
  });
  return out;
}
function animals(f, sh, spot, B, fx) {
  const out = [];
  (sh.animals || []).forEach((a, k) => {
    const n = a.n || 1;
    for (let j = 0; j < n; j++) {
      const r1 = Math.sin((k + 1) * 12.9898 + j * 78.233) * 43758.5453 % 1, r2 = Math.sin((k + 3) * 39.3468 + j * 11.135) * 24634.6345 % 1;
      const sp = a.spread || 0.8, t = (f - sh.f0) / 30;
      const fin = a.in != null ? when(a.in, sh, sh.f0) + (a.stagger || 0) * j : -1, fout = a.out != null ? when(a.out, sh, null) + (a.outStagger || 0) * j : null;
      const wx = a.walk ? a.walk * t * (a.face || 1) : 0;
      let x = (a.x || 0) + (n > 1 ? r1 * sp : 0) + wx, z = (a.z || 0) + (n > 1 ? Math.abs(r2) * sp : 0);
      let y = (a.y || 0) + (a.fly ? 0.15 * Math.sin(f * 0.13 + j) : 0);
      if (a.fly && a.circle) { const ang = f * 0.05 + j * 2; x += Math.cos(ang) * a.circle; z += Math.sin(ang) * a.circle * 0.5; }
      const p = place(spot, B, x, z, y), s = (a.s || 1) * popScale(f, fin, fout);
      if (fout != null && f >= fout && f < fout + 14) fx.push({ kind: 'poof', at: add(p, [0, 0.3 * (a.s || 1), 0]), t: (f - fout) / 14, size: 0.9 * (a.s || 1) });
      out.push({ id: `a${k}_${j}`, kind: a.kind, x: p[0], y: p[1], z: p[2], s, face: a.face || 1, blob: !a.fly && !a.y, shadow: !a.fly,
        pose: { fly: a.fly ? 1 : 0, walk: a.walk ? 1 : 0, phase: (f * (a.fly ? 0.11 : 0.06) + j * 0.3) % 1, col: a.col } });
    }
  });
  return out;
}
function effects(f, sh, spot, B, fx) {
  for (const e of sh.fx || []) {
    const p = place(spot, B, e.x || 0, e.z || 0, e.y ?? 1);
    const f0 = when(e.at, sh, sh.f0), dur = e.dur || 24;
    if (e.loop) { if (f >= f0) fx.push({ kind: e.kind, at: p, t: ((f - f0) % e.loop) / e.loop, size: e.size || 1, seed: e.seed }); }
    else if (f >= f0 && f < f0 + dur) fx.push({ kind: e.kind, at: p, t: (f - f0) / dur, size: e.size || 1, seed: e.seed });
  }
}

// ------------------------------------------------------------------ frame
export function frame(fIn) {
  const f = fIn, sh = shotAt(f), set = SETS[sh.set];
  const spot = set.spots[sh.spot];
  if (!spot) throw new Error(`shots.json shot ${sh.k}: set "${sh.set}" has no spot "${sh.spot}" (have: ${Object.keys(set.spots).join(', ')})`);
  set.apply(sh.then?.state && f >= when(sh.then.at, sh, sh.f0) ? { ...sh.state, ...sh.then.state } : sh.state || {}, f);
  const B = basis(spot), fx = [];
  const acts = actors(f, sh, spot, B, fx), crs = animals(f, sh, spot, B, fx);
  effects(f, sh, spot, B, fx);
  const focusIdx = sh.focus ?? 0, fc = acts[focusIdx];
  const castPos = fc ? [fc.x, fc.y + 1.36 * (fc.s || 1), fc.z] : null;
  const cam = camera(f, sh, spot, B, castPos);
  const fd = len(sub(castPos || spot.at, cam.pos));
  const close = ['closeup', 'shake'].includes(typeof sh.cam === 'object' ? sh.cam.move : sh.cam);
  const fadeIn = sh.k === 0 ? clamp(1 - f / 10) : 0, fadeOut = clamp((f - (FRAMES - 14)) / 14);
  return {
    cam, light: sh.light || set.light, dof: sh.dof || { focus: fd, cinf: close ? 8 : sh.spot === 'wide' ? 0 : 5 },
    shadow: { center: spot.at, ext: sh.spot === 'wide' ? 30 : 12 }, actors: acts, creatures: crs, fx,
    lamp: sh.lamp ? { pos: add(spot.at, [0, 3.5, 1]), i: sh.lamp } : (set.light === 'store' ? { pos: add(spot.at, [0, 3.6, 1.5]), i: 0.6 } : null),
    flash: sh.flash && f - sh.f0 < 4 ? sh.flash * (1 - (f - sh.f0) / 4) : 0, fade: Math.max(fadeIn, fadeOut),
  };
}

// ------------------------------------------------------------------ sound cues (tools/score.py)
export function cues() {
  const music = [], amb = [], sfx = [];
  let mood = DOC.mood || 'suspense';
  for (const sh of SH) {
    const m = sh.mood || mood; mood = m;
    if (music.length && music[music.length - 1].mood === m) music[music.length - 1].f1 = sh.f1; else music.push({ f0: sh.f0, f1: sh.f1, mood: m });
    const a = sh.amb || SETS[sh.set].amb;
    if (amb.length && amb[amb.length - 1].kind === a) amb[amb.length - 1].f1 = sh.f1; else amb.push({ kind: a, f0: sh.f0, f1: sh.f1, gain: 1 });
    if (sh.label) sfx.push({ f: sh.f0, kind: 'whoosh', dur: 0.7, gain: 0.8 });
    if (['crane', 'orbit', 'top'].includes(typeof sh.cam === 'object' ? sh.cam.move : sh.cam)) sfx.push({ f: sh.f0, kind: 'whoosh', dur: 1.0, gain: 0.35 });
    if (sh.flash) sfx.push({ f: sh.f0, kind: 'boom', gain: 1 });
    const outs = [...(sh.animals || []), ...(sh.cast || [])].filter((a) => a.out != null);
    for (const a of outs) { const f0 = when(a.out, sh, null); if (f0 != null) for (let j = 0; j < Math.min(a.n || 1, 3); j++) sfx.push({ f: f0 + (a.outStagger || 0) * j, kind: 'poof', gain: 0.7 }); }
    const ins = [...(sh.animals || []), ...(sh.cast || [])].filter((a) => a.in != null);
    for (const a of ins) { const f0 = when(a.in, sh, null); if (f0 != null) sfx.push({ f: f0, kind: 'pop', gain: 0.5 }); }
    for (const a of sh.animals || []) if (a.kind === 'bee' && a.out == null) sfx.push({ f: sh.f0, kind: 'buzz', dur: (sh.f1 - sh.f0) / 30, gain: 0.3 });
    for (const e of sh.sfx || []) sfx.push({ ...e, f: when(e.at, sh, sh.f0) });
    for (const e of sh.fx || []) if (e.sfx) sfx.push({ f: when(e.at, sh, sh.f0), kind: e.sfx, dur: (e.dur || 24) / 30, gain: e.gain || 0.6 });
  }
  return { frames: FRAMES, music, amb, sfx };
}
