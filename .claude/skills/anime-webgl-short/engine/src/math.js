// Small vector/matrix kit. Vectors are plain [x, y, z] arrays; matrices are column-major Float32Array(16).

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smoother = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
export const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = t => Math.pow(clamp(t), 3);
export const deg = d => d * Math.PI / 180;
export const hex = h => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
// sRGB hex → linear; the film works in linear light and encodes at the end.
export const lin = h => hex(h).map(c => Math.pow(c, 2.2));

export function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

export function rotAxis(v, axis, a) {
  const c = Math.cos(a), s = Math.sin(a), k = norm(axis), d = dot(k, v), x = cross(k, v);
  return [v[0] * c + x[0] * s + k[0] * d * (1 - c), v[1] * c + x[1] * s + k[1] * d * (1 - c), v[2] * c + x[2] * s + k[2] * d * (1 - c)];
}

export function lookAt(eye, at, up = [0, 1, 0]) {
  const f = norm(sub(at, eye)), r = norm(cross(f, up)), u = cross(r, f);
  const m = new Float32Array(16);
  m[0] = r[0]; m[4] = r[1]; m[8] = r[2];
  m[1] = u[0]; m[5] = u[1]; m[9] = u[2];
  m[2] = -f[0]; m[6] = -f[1]; m[10] = -f[2];
  m[12] = -dot(r, eye); m[13] = -dot(u, eye); m[14] = dot(f, eye); m[15] = 1;
  return { m, f, r, u };
}

export function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), m = new Float32Array(16);
  m[0] = f / aspect; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1; m[14] = 2 * far * near / (near - far);
  return m;
}

export function ortho(l, r, b, t, n, f) {
  const m = new Float32Array(16);
  m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n);
  m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n); m[15] = 1;
  return m;
}

export function mat4mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}

export function project(vp, p, w, h) {
  const x = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12];
  const y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13];
  const ww = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
  return [(x / ww * 0.5 + 0.5) * w, (1 - (y / ww * 0.5 + 0.5)) * h, ww];
}

// Centripetal-ish Catmull-Rom through a table of [x, y] knots, clamped at the ends.
export function curve(knots) {
  const xs = knots.map(k => k[0]), ys = knots.map(k => k[1]), n = knots.length;
  return x => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const t = (x - xs[i]) / (xs[i + 1] - xs[i]);
    const p0 = ys[Math.max(0, i - 1)], p1 = ys[i], p2 = ys[i + 1], p3 = ys[Math.min(n - 1, i + 2)];
    const h0 = xs[i + 1] - xs[i];
    const m1 = i > 0 ? (p2 - p0) / (xs[i + 1] - xs[i - 1]) * h0 : (p2 - p1);
    const m2 = i < n - 2 ? (p3 - p1) / (xs[i + 2] - xs[i]) * h0 : (p2 - p1);
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2;
  };
}

// Keyframed value: [[t, v], ...] with smoothstep easing between keys (v may be number or array).
export function keys(list, ease = smoother) {
  return t => {
    if (t <= list[0][0]) return list[0][1];
    const n = list.length;
    if (t >= list[n - 1][0]) return list[n - 1][1];
    let i = 0; while (t > list[i + 1][0]) i++;
    const [t0, a] = list[i], [t1, b] = list[i + 1];
    const k = ease(t0, t1, t);
    return Array.isArray(a) ? a.map((x, j) => lerp(x, b[j], k)) : lerp(a, b, k);
  };
}

// A smooth spatial path through control points (Catmull-Rom), sampled by arc length.
export function path(points, samples = 400) {
  const n = points.length;
  const at = u => {
    const f = u * (n - 1), i = Math.min(n - 2, Math.floor(f)), t = f - i;
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(n - 1, i + 2)];
    const t2 = t * t, t3 = t2 * t;
    return [0, 1, 2].map(k => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3));
  };
  const table = [[0, 0]]; let L = 0, prev = at(0);
  for (let i = 1; i <= samples; i++) { const p = at(i / samples); L += len(sub(p, prev)); table.push([L, i / samples]); prev = p; }
  const uOf = s => {
    s = clamp(s, 0, L);
    let lo = 0, hi = table.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (table[m][0] < s) lo = m; else hi = m; }
    const a = table[lo], b = table[hi];
    return lerp(a[1], b[1], (s - a[0]) / Math.max(1e-9, b[0] - a[0]));
  };
  const pos = s => {
    if (s < 0) { const d = norm(sub(at(0.002), at(0))); return add(at(0), mul(d, s)); }
    if (s > L) { const d = norm(sub(at(1), at(0.998))); return add(at(1), mul(d, s - L)); }
    return at(uOf(s));
  };
  const tan = s => norm(sub(pos(s + 0.5), pos(s - 0.5)));
  return { length: L, pos, tan };
}
