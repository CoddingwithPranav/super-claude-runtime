// Motion helpers shared by the shots: swimming along a path, springs for overlapping action, wakes for the clouds.
import { path, clamp, smooth, lerp, norm, sub, add, mul, len, dot, cross } from './math.js';
import { NP } from './clouds.js';

const TAU = Math.PI * 2;

// Integrate a swim from t=0 to t at a fixed step: arc length with a surge on every fluke stroke.
// speed(t) is the cruising speed (m/s); period(t) the stroke period. Returns sigma, phase, speed, accel.
export function swim(t, { speed, period, sigma0 = 0, surge = 0.12, dt = 1 / 240 }) {
  let s = sigma0, ph = 0, v = 0, a = 0;
  const n = Math.max(1, Math.ceil(t / dt)), h = t / n;
  let vPrev = speed(0) * (1 + surge * Math.sin(-1.0));
  for (let i = 0; i < n; i++) {
    const tt = i * h;
    const P = typeof period === 'function' ? period(tt) : period;
    ph += TAU * h / P;
    v = speed(tt) * (1 + surge * Math.sin(ph - 1.0));
    s += v * h;
    a = (v - vPrev) / h; vPrev = v;
  }
  return { sigma: s, phase: ph, speed: v, accel: a };
}

// a damped spring driven by a force function, integrated from 0 to t
export function spring(t, force, { k = 6, c = 2.2, dt = 1 / 240 } = {}) {
  let x = 0, v = 0;
  const n = Math.max(1, Math.ceil(t / dt)), h = t / n;
  for (let i = 0; i < n; i++) { const f = force(i * h); const acc = f - k * x - c * v; v += acc * h; x += v * h; }
  return x;
}

const pitchOf = d => Math.asin(clamp(d[1], -1, 1));
const yawOf = d => Math.atan2(d[2], d[0]);

// whale state at sigma (the reference point, ~0.36 L behind the snout) on a path
export function onPath(P, sigma, L, extra = {}) {
  const pos = P.pos(sigma), fwd = P.tan(sigma);
  const p0 = pitchOf(fwd), y0 = yawOf(fwd);
  // the body bends to follow the path: each station takes the path's pitch where it is
  const bend = s => {
    const d = P.tan(sigma + (0.36 - s) * L);
    let dy = yawOf(d) - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    return { pitch: pitchOf(d) - p0, yaw: dy };
  };
  return { pos, fwd, bend, sigmaHead: sigma + 0.36 * L, ...extra };
}

// sample a path into the cloud warp's polyline (NP points with arc length), from sigmaA to sigmaB
export function wakeOf(P, sigmaA, sigmaB, w) {
  const pts = [];
  for (let i = 0; i < NP; i++) { const s = lerp(sigmaA, sigmaB, i / (NP - 1)); const p = P.pos(s); pts.push([p[0], p[1], p[2], s]); }
  return { pts, ...w };
}

export { path };

// spine stations of a whale following path P with its head at sigmaHead (12 stations, snout → tail)
export function stationsOnPath(P, sigmaHead, L, prof) {
  const out = [];
  for (let i = 0; i < 12; i++) {
    const s = i / 11, p = P.pos(sigmaHead - s * L), pr = prof(Math.min(0.98, Math.max(0.02, s)));
    out.push([p[0], p[1], p[2], (pr.w + pr.t) * 0.5]);
  }
  return out;
}
// for each station, the time it first rose above the cloud (top(x, z) gives the local cloud top), or Infinity
export function emergenceTimes(P, sigmaHeadAt, L, top, t0, t1, dt = 0.05) {
  const res = new Array(12).fill(Infinity);
  for (let t = t0; t <= t1; t += dt) {
    const sh = sigmaHeadAt(t);
    for (let i = 0; i < 12; i++) {
      if (res[i] !== Infinity) continue;
      const p = P.pos(sh - i / 11 * L);
      if (p[1] > top(p[0], p[2], t)) res[i] = t;
    }
  }
  return res;
}

import { rng } from './math.js';
// a cumulus: a broad base of overlapping heaps on a flat condensation level, tiers rising and narrowing above
export function cumulus(seed, c, size, { tiers = 3, tower = 1, flat = 0.35 } = {}) {
  const R = rng(seed * 9973 + 1), out = [];
  const base = c[1];
  let w = size, y = base + size * flat;
  for (let k = 0; k < tiers; k++) {
    const n = Math.max(2, Math.round(6 - k * 1.5 + R() * 2));
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, rr = w * (0.25 + 0.55 * R());
      const r = w * (0.38 + 0.28 * R()) * (k === 0 ? 1 : 0.92);
      out.push([c[0] + Math.cos(a) * rr, y + r * 0.2 * R(), c[2] + Math.sin(a) * rr * 0.8, r]);
    }
    y += w * (0.45 + 0.25 * R()) * tower;
    w *= 0.62 + 0.12 * R();
  }
  return out;
}
