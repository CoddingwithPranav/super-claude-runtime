const __paint = (() => {
// Z3 · the painter (JS). Layers of hand-shaped vector paint with one colour script that blends dusk → night → dawn:
// skies with lit cloud rims, a Mumbai skyline (chawls, water tanks, a temple dome, high-rises), street lanes with shutters
// and signs, haze between depth planes, light shafts, rain and paper grain. Everything returns SVG strings; layers are
// built once per shot and moved by the camera.
const W = 1080, H = 1920;
let GID = 0;
const gid = p => (p || 'g') + (++GID);
const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const f = n => (+n).toFixed(1);

// —— colour script ——
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mixc = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
const SCRIPT = {
  dusk:  { sky: ['#3a4a78', '#b07a8a', '#f2a272', '#ffd9a0', '#ffe9c2'], far: '#c49a9a', mid: '#8a6a84', near: '#4a3a5a', ground: '#2b2236', haze: '#ffd2b0', win: '#ffd88a', cloud: ['#e9a6a0', '#ffd6b8', '#a87890'], light: '#fff0c8' },
  night: { sky: ['#070b1c', '#0f1834', '#1a2a48', '#25405a', '#2c4a5a'], far: '#2a3a56', mid: '#1c2842', near: '#11182a', ground: '#0c101c', haze: '#4a6a7a', win: '#ffc070', cloud: ['#1f2c48', '#4a6a8a', '#121a30'], light: '#bcd4ff' },
  dawn:  { sky: ['#34406e', '#8a6a9a', '#e0a0a0', '#ffd0b0', '#fff0d4'], far: '#b8a0b4', mid: '#7a6a8c', near: '#3e3656', ground: '#262036', haze: '#ffd8c8', win: '#ffe0a0', cloud: ['#e8b4b8', '#fff0dc', '#a888a8'], light: '#fff4dc' },
};
function pal(a, b, k) {   // blend two colour-script states
  if (!b || k <= 0) return SCRIPT[a]; if (k >= 1) return SCRIPT[b];
  const A = SCRIPT[a], B = SCRIPT[b], o = {};
  for (const key in A) o[key] = Array.isArray(A[key]) ? A[key].map((c, i) => mixc(c, B[key][i], k)) : mixc(A[key], B[key], k);
  return o;
}

// —— shape helpers ——
function wob(pts, seed, amp = 3, step = 28) {
  const r = rnd(seed), out = [];
  for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], n = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 0; k < n; k++) out.push([x0 + (x1 - x0) * k / n + (r() - .5) * 2 * amp, y0 + (y1 - y0) * k / n + (r() - .5) * 2 * amp]); }
  return out;
}
function smooth(pts, close = true) {
  const n = pts.length; let s = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < (close ? n : n - 1); i++) { const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    s += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`; }
  return s + (close ? 'Z' : '');
}
const poly = pts => 'M' + pts.map(p => f(p[0]) + ',' + f(p[1])).join(' L') + 'Z';
function lin(stops, x2 = 0, y2 = 1) { const i = gid('lg'); return [i, `<linearGradient id="${i}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`]; }
function rad(stops) { const i = gid('rg'); return [i, `<radialGradient id="${i}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`]; }

const DEFS = `<defs>
  <filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .45  0 0 0 0 .4  0 0 0 .55 0"/></filter>
  <filter id="brush" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9"/></filter>
  <filter id="paint" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .05" numOctaves="3" seed="11" result="n"/><feColorMatrix in="n" values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .5 -.1"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="softer" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="50"/></filter>
  <filter id="glow" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>`;

// —— sky, clouds, light ——
function sky(P, h = H) {
  const [i, d] = lin(P.sky.map((c, k) => [k / (P.sky.length - 1), c]));
  return `<defs>${d}</defs><rect x="-300" y="-300" width="${W + 600}" height="${h + 600}" fill="url(#${i})"/>`;
}
function sun(x, y, r, col, core) { const [i, d] = rad([[0, core || '#fff6dc', 1], [.22, col, .85], [1, col, 0]]); return `<defs>${d}</defs><circle cx="${x}" cy="${y}" r="${r * 6.5}" fill="url(#${i})"/><circle cx="${x}" cy="${y}" r="${r}" fill="${core || '#fff4d8'}"/>`; }
function moon(x, y, r) { const [i, d] = rad([[0, '#e8f0ff', .55], [1, '#9ab0d8', 0]]); return `<defs>${d}</defs><circle cx="${x}" cy="${y}" r="${r * 5}" fill="url(#${i})"/><circle cx="${x}" cy="${y}" r="${r}" fill="#f2f0e6"/><circle cx="${x + r * .3}" cy="${y - r * .2}" r="${r * .22}" fill="#dcdacc"/><circle cx="${x - r * .35}" cy="${y + r * .3}" r="${r * .15}" fill="#dcdacc"/>`; }
function cloud(cx, cy, w, h, P, seed) {
  const [body, rim, shade] = P.cloud, r = rnd(seed); let o = '';
  const lobes = Array.from({ length: 8 }, () => [cx + (r() - .5) * w * .9, cy + (r() - .55) * h * .5, (.22 + r() * .22) * w]);
  o += `<path d="${smooth(wob([[cx - w * .55, cy + h * .2], [cx + w * .55, cy + h * .2], [cx + w * .45, cy + h * .42], [cx - w * .45, cy + h * .42]], seed, 6))}" fill="${shade}"/>`;
  for (const [x, y, rr] of lobes) o += `<path d="${smooth(wob(Array.from({ length: 16 }, (_, k) => [x + rr * Math.cos(k * Math.PI / 8) * 1.15, y + rr * .5 * Math.sin(k * Math.PI / 8)]), seed + Math.round(x), 4, 20))}" fill="${body}"/>`;
  for (const [x, y, rr] of lobes.slice(0, 5)) o += `<path d="${smooth(Array.from({ length: 11 }, (_, k) => [x + rr * Math.cos(Math.PI + k * Math.PI / 10), y - rr * .1 + rr * .42 * Math.sin(Math.PI + k * Math.PI / 10)]).concat([[x + rr * .7, y + rr * .04], [x - rr * .7, y + rr * .04]]))}" fill="${rim}" opacity=".7"/>`;
  return `<g filter="url(#brush)">${o}</g>`;
}
function haze(y0, y1, col, a) { const [i, d] = lin([[0, col, 0], [.5, col, a], [1, col, 0]]); return `<defs>${d}</defs><rect x="-300" y="${y0}" width="${W + 600}" height="${y1 - y0}" fill="url(#${i})"/>`; }
function shafts(x, y, n, len, col, a, seed, spread = 1.2) {
  const r = rnd(seed); let o = '';
  for (let k = 0; k < n; k++) { const ang = Math.PI / 2 + (r() - .5) * spread, w = 30 + 90 * r(), x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    const [i, d] = lin([[0, col, a * (.4 + .6 * r())], [1, col, 0]]); o += `<defs>${d}</defs><path d="${poly([[x, y], [x2 - w, y2], [x2 + w, y2]])}" fill="url(#${i})" filter="url(#soft)"/>`; }
  return `<g style="mix-blend-mode:screen">${o}</g>`;
}
const grain = (op = .3) => `<rect x="0" y="0" width="${W}" height="${H}" filter="url(#paper)" opacity="${op}" style="mix-blend-mode:multiply"/>`;
function vignette(a = .55) { const [i, d] = rad([[.55, '#000', 0], [1, '#000', a]]); return `<defs>${d}</defs><rect width="${W}" height="${H}" fill="url(#${i})"/>`; }

// —— the city ——
function skyline(y, seed, col, win, k = 1, opts = {}) {
  const r = rnd(seed), x1 = opts.x1 ?? W + 160; let o = '', x = opts.x0 ?? -160;
  while (x < x1) {
    const w = (60 + r() * 120) * k, h = (80 + r() * (opts.tall ?? 340)) * k, top = y - h;
    o += `<path d="${poly(wob([[x, y + 900], [x, top], [x + w, top], [x + w, y + 900]], seed + Math.round(x), 1.4 * k, 40))}" fill="${col}"/>`;
    if (r() < .45) o += `<rect x="${f(x + w * .3)}" y="${f(top - 24 * k)}" width="${f(w * .28)}" height="${f(24 * k)}" rx="${f(4 * k)}" fill="${col}"/>`;   // water tank
    if (r() < .3) o += `<path d="M${f(x + w * .72)},${f(top)} v${f(-58 * k)}" stroke="${col}" stroke-width="${f(2.5 * k)}"/>`;
    if (r() < .25) o += `<path d="M${f(x)},${f(top + 30 * k)} h${f(-10 * k)} v${f(60 * k)} h${f(10 * k)}" fill="${col}"/>`;   // a balcony stub
    if (win) for (let row = 0; row < h / (26 * k) - 1; row++) for (let c = 0; c < w / (20 * k) - 1; c++) if (r() < (opts.lit ?? .14))
      o += `<rect x="${f(x + 8 * k + c * 20 * k)}" y="${f(top + 12 * k + row * 26 * k)}" width="${f(8 * k)}" height="${f(11 * k)}" fill="${win}" opacity="${(.5 + r() * .5).toFixed(2)}"/>`;
    x += w + r() * 20 * k;
  }
  if (opts.dome) { const dx = opts.dome * W, s = k; o += `<path d="M${f(dx - 70 * s)},${f(y - 120 * s)} Q${f(dx)},${f(y - 310 * s)} ${f(dx + 70 * s)},${f(y - 120 * s)}Z" fill="${col}"/><rect x="${f(dx - 82 * s)}" y="${f(y - 125 * s)}" width="${f(164 * s)}" height="${f(900)}" fill="${col}"/><path d="M${f(dx)},${f(y - 300 * s)} v${f(-55 * s)}" stroke="${col}" stroke-width="${f(4 * s)}"/><path d="M${f(dx)},${f(y - 355 * s)} l${f(16 * s)},${f(7 * s)} l${f(-16 * s)},${f(7 * s)}Z" fill="#c8402c"/>`; }
  return o;
}
function cables(y, seed, col, n = 4, sag = 70) {
  const r = rnd(seed); let o = '';
  for (let k = 0; k < n; k++) { const a = y + (r() - .5) * 160, b = y + (r() - .5) * 160; o += `<path d="M-60,${f(a)} Q${f(W / 2 + (r() - .5) * 400)},${f(Math.max(a, b) + sag + r() * 60)} ${W + 60},${f(b)}" fill="none" stroke="${col}" stroke-width="${(2 + r() * 2).toFixed(1)}"/>`; }
  return o;
}
function crows(cx, cy, n, seed, col, t = 0) {
  const r = rnd(seed); let o = '';
  for (let k = 0; k < n; k++) { const s = .6 + r() * .6, x = cx + (r() - .5) * 520 + t * (20 + 30 * r()), y = cy + (r() - .5) * 240, fl = Math.sin(t * 9 + k) * 6 * s;
    o += `<path d="M${f(x - 14 * s)},${f(y + fl)} Q${f(x - 6 * s)},${f(y - 6 * s)} ${f(x)},${f(y)} Q${f(x + 6 * s)},${f(y - 6 * s)} ${f(x + 14 * s)},${f(y + fl)}" fill="none" stroke="${col}" stroke-width="${f(2.6 * s)}" stroke-linecap="round"/>`; }
  return o;
}
// a street-level Mumbai lane: two facades in one-point perspective, shutters, signs, cables, a lamp
function lane(P, vy, seed, opts = {}) {
  const r = rnd(seed), vx = W / 2; let o = '';
  o += `<path d="${poly([[-200, H + 100], [W + 200, H + 100], [vx + 40, vy], [vx - 40, vy]])}" fill="${mixc(P.ground, '#000', .15)}"/>`;
  for (let k = 0; k < 8; k++) { const t = k / 8, y = vy + (H + 100 - vy) * Math.pow(t + .06, 2.2); o += `<rect x="${f(vx - 6 - 30 * t)}" y="${f(y)}" width="${f(12 + 60 * t)}" height="${f(4 + 18 * t)}" fill="${mixc(P.ground, '#e8d8a0', .35)}" opacity=".6"/>`; }
  for (const sd of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const z0 = 1 - k / 7, z1 = 1 - (k + 1) / 7, xa = vx + sd * (60 + 980 * Math.pow(z0, 1.6)), xb = vx + sd * (60 + 980 * Math.pow(z1, 1.6));
      const ya = vy + (H + 100 - vy) * Math.pow(z0, 1.6), yb = vy + (H + 100 - vy) * Math.pow(z1, 1.6), ha = (1100 + 600 * r()) * Math.pow(z0, 1.6) + 60, hb = (1100 + 600 * r()) * Math.pow(z1, 1.6) + 60;
      const col = mixc(P.near, P.haze, .55 * (1 - z0)), face = [[xa, ya], [xa, ya - ha], [xb, yb - hb], [xb, yb]];
      o += `<path d="${poly(wob(face, seed + k * 7 + sd, 2, 60))}" fill="${col}"/>`;
      const sh = Math.max(2, 220 * Math.pow(z0, 1.6));   // a shop shutter + its sign
      o += `<path d="${poly([[xa, ya], [xa, ya - sh], [xb, yb - sh * Math.pow(z1 / z0, 1.6)], [xb, yb]])}" fill="${mixc(col, opts.lit ? '#ffd090' : '#000', opts.lit ? .35 : .25)}"/>`;
      if (r() < .6) { const sy = ya - sh * 1.35, sy2 = yb - sh * Math.pow(z1 / z0, 1.6) * 1.35, scol = ['#ff5a7a', '#5ae0d0', '#ffd25a', '#ff8a3c'][Math.floor(r() * 4)];
        o += `<path d="${poly([[xa, sy], [xa, sy - sh * .35], [xb, sy2 - sh * .35 * Math.pow(z1 / z0, 1.6)], [xb, sy2]])}" fill="${opts.signs ? scol : mixc(scol, col, .7)}" ${opts.signs ? 'filter="url(#glow)"' : ''} opacity="${opts.signs ? .9 : .8}"/>`; }
      if (opts.win) for (let w2 = 0; w2 < 5; w2++) if (r() < .35) { const t = .2 + w2 * .15, wx = xa + (xb - xa) * .5, wy = ya - ha * t - (ha - hb) * .2;
        o += `<rect x="${f(wx - 8 * z0)}" y="${f(wy)}" width="${f(16 * z0 + 4)}" height="${f(22 * z0 + 4)}" fill="${P.win}" opacity=".8"/>`; }
    }
  }
  o += cables(vy + 120, seed + 3, mixc(P.near, '#000', .4), 5, 80);
  return o;
}
// the rooftop door hut: block, steel door, a caged bulb, light leaking under the door
function doorHut(x, y, k, P, o2 = {}) {
  const kn = o2.knock || 0, b = o2.bulb ?? 1, leak = o2.leak || 0, handle = o2.handle || 0;
  let o = `<path d="${poly(wob([[x - 360 * k, y], [x - 360 * k, y - 900 * k], [x + 360 * k, y - 900 * k], [x + 360 * k, y]], 71, 2))}" fill="${mixc(P.mid, '#3a3048', .4)}"/>`;
  for (let r2 = 1; r2 < 12; r2++) o += `<path d="M${f(x - 350 * k)},${f(y - r2 * 75 * k)} h${f(700 * k)}" stroke="${mixc(P.mid, '#000', .35)}" stroke-width="${f(2 * k)}"/>`;
  o += `<g transform="translate(${f(kn * 6 * k)},0)"><rect x="${f(x - 170 * k)}" y="${f(y - 700 * k)}" width="${f(340 * k)}" height="${f(700 * k)}" fill="#55607c" stroke="#1a1a28" stroke-width="${f(4 * k)}"/>`;
  for (const yy of [-560, -330, -110]) o += `<rect x="${f(x - 150 * k)}" y="${f(y + yy * k)}" width="${f(300 * k)}" height="${f(14 * k)}" fill="#46506a"/>`;
  o += `<g transform="rotate(${f(-handle * 57.3)} ${f(x + 110 * k)} ${f(y - 340 * k)})"><rect x="${f(x + 18 * k)}" y="${f(y - 352 * k)}" width="${f(96 * k)}" height="${f(24 * k)}" rx="${f(10 * k)}" fill="#d8dce6" stroke="#1a1a28" stroke-width="${f(2.5 * k)}"/></g><circle cx="${f(x + 110 * k)}" cy="${f(y - 340 * k)}" r="${f(22 * k)}" fill="#aab0c2" stroke="#1a1a28" stroke-width="${f(2.5 * k)}"/></g>`;
  if (leak) { const [i, d] = rad([[0, '#ffc070', .8 * leak], [1, '#ffc070', 0]]); o += `<defs>${d}</defs><ellipse cx="${x}" cy="${y}" rx="${f(420 * k)}" ry="${f(120 * k)}" fill="url(#${i})"/><rect x="${f(x - 165 * k)}" y="${f(y - 8 * k)}" width="${f(330 * k)}" height="${f(8 * k)}" fill="#ffe0a8" opacity="${leak}"/>`; }
  if (o2.feet) for (const fx2 of [-55, 30]) o += `<rect x="${f(x + (fx2 + o2.feet) * k)}" y="${f(y - 8 * k)}" width="${f(48 * k)}" height="${f(8 * k)}" fill="#050508"/>`;
  const [gi, gd] = rad([[0, '#ffc878', .85 * b], [.3, '#ff9a48', .3 * b], [1, '#ff9a48', 0]]);
  o += `<defs>${gd}</defs><circle cx="${x}" cy="${f(y - 790 * k)}" r="${f(560 * k)}" fill="url(#${gi})"/><circle cx="${x}" cy="${f(y - 790 * k)}" r="${f(22 * k)}" fill="${b > .5 ? '#fff4d8' : '#5a5040'}"/><path d="M${f(x - 30 * k)},${f(y - 790 * k)} h${f(60 * k)} M${x},${f(y - 820 * k)} v${f(60 * k)}" stroke="#141420" stroke-width="${f(4 * k)}"/>`;
  return o;
}
function rainSvg(t, n = 160, a = .35, slant = -12, col = '#d8e2f0') {
  const fr = Math.floor(t * 30); let o = '';
  for (let i = 0; i < n; i++) { const h1 = Math.sin(i * 12.9898) * 43758.5453 % 1, h2 = Math.sin(i * 78.233) * 12345.678 % 1, h3 = Math.abs(Math.sin(i * 3.7 + fr * .13));
    const x = Math.abs(h1) * (W + 200) - 100, y = ((Math.abs(h2) * H + t * 2600 * (.8 + .4 * h3)) % (H + 200)) - 100, L = 40 + 60 * Math.abs(h1 * h2);
    o += `<path d="M${f(x)},${f(y)} l${f(slant)},${f(L)}" stroke="${col}" stroke-width="${(1 + h3 * 1.4).toFixed(1)}" opacity="${(a * (.4 + .6 * h3)).toFixed(2)}"/>`; }
  return o;
}

return { W, gid, rnd, mixc, SCRIPT, pal, wob, smooth, poly, lin, rad, DEFS, sky, sun, moon, cloud, haze, shafts, grain, vignette, skyline, cables, crows, lane, doorHut, rainSvg, H };
})();
const __rig = (() => {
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
const BODY = { hip: 3.45, thigh: 1.7, shin: 1.62, torso: 2.45, neck: .28, headR: [.38, .5, .44], shoulderX: .86, hipX: .3,
  upper: 1.22, fore: 1.08, rThigh: [.31, .22], rShin: [.22, .16], rUpper: [.22, .19], rFore: [.19, .15], foot: [.2, .18, .62] };

// pose: angles in radians. Legs/arms: [forward(x), sideways(z)] at the root, elbow/knee bends; spine [x,z,y]; head [x,y]
const POSES = {
  stand: { lHip: [0, .04], rHip: [0, -.04], lKnee: .05, rKnee: .05, lSh: [.05, .12], rSh: [.05, -.12], lEl: .25, rEl: .25, spine: [0, 0, 0], head: [0, 0] },
};

// cel palettes: Dev, the dead, Priya (his sister)
const DEAD = { skin: '#8f9c80', skinS: '#5f6c55', top: '#5a5f6e', topS: '#3c404c', legs: '#4a4238', legsS: '#2e2a24', hair: '#1e1c18',
  shoe: '#3a3530', shoeS: '#24201c', ink: '#141410', eye: '#e8eed8', zombie: true };
const PRIYA = { skin: '#a06a4c', skinS: '#734a34', top: '#d9a441', topS: '#a87a2c', legs: '#3c2f4a', legsS: '#271e32', hair: '#120d0c',
  shoe: '#c45a6a', shoeS: '#8e3a48', ink: '#1a1018', eye: '#1a1210', longHair: true, bow: '#e8698c',
  // her own build: a little shorter, narrower shoulders, slimmer limbs, a kurta to the knee
  build: { shoulderX: .7, chest: .84, hips: .98, hem: 1.3, thigh: 1.6, shin: 1.52, hip: 3.25, torso: 2.3, upper: 1.12, fore: 1.0,
    rThigh: [.27, .19], rShin: [.19, .14], rUpper: [.17, .15], rFore: [.15, .12], headR: [.36, .48, .42] } };
const DEV = { skin: '#9a6446', skinS: '#6e4230', top: '#c6402c', topS: '#8c2a20', legs: '#2b3350', legsS: '#1b2036', hair: '#16110f',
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
function figure(o) {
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
function portrait(o) {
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

return { BODY, POSES, DEAD, PRIYA, DEV, figure, portrait };
})();
const __pixel = (() => {
// Z3 · the memory, in pixel art (135×240, shown at 8× with nearest-neighbour). Two kids on the floor in front of a CRT,
// a race on the screen, her car ahead — she glances at him, eases off, and his car wins. He throws his arms up; she
// smiles at him, not at the screen. Warm lamp light, dust in the air, a slow drift of the whole picture.
const PW = 135, PH = 240;
const FONT = { P: ['111', '101', '111', '100', '100'], 1: ['010', '110', '010', '010', '111'], W: ['101', '101', '101', '111', '101'], I: ['111', '010', '010', '010', '111'], N: ['101', '111', '111', '111', '101'], S: ['111', '100', '111', '001', '111'], '!': ['010', '010', '010', '000', '010'], ' ': ['000', '000', '000', '000', '000'], 2: ['111', '001', '111', '100', '111'] };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => clamp((t - a) / (b - a));
function drawMemory(ctx, lt, dur) {
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const text = (s, x, y, c) => { for (const ch of s) { const g = FONT[ch] || FONT[' ']; g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') r(x + i, y + j, 1, 1, c); })); x += 4; } };
  ctx.imageSmoothingEnabled = false;
  // the room: warm wall, a window with the old city at night, a lamp, a rug
  r(0, 0, PW, PH, '#4a2a26'); r(0, 0, PW, 60, '#3a2022');
  for (let y = 0; y < 150; y += 6) r(0, y, PW, 1, '#52302a');
  r(12, 26, 34, 40, '#1c2440'); r(12, 26, 34, 2, '#7a5038'); r(12, 64, 34, 2, '#7a5038'); r(28, 26, 2, 40, '#7a5038');
  for (const [x, y] of [[14, 50], [18, 46], [22, 52], [31, 44], [36, 48], [41, 52]]) r(x, y, 3, 66 - y, '#2a3050');
  r(16, 30, 2, 2, '#ffe8a0'); r(38, 32, 1, 1, '#ffe8a0'); r(20, 54, 1, 1, '#ffd070'); r(33, 50, 1, 1, '#ffd070');
  r(104, 40, 14, 10, '#e8b060'); r(110, 50, 2, 90, '#6a4a30'); r(104, 138, 14, 3, '#6a4a30');   // lamp
  const glow = ctx.createRadialGradient(111, 46, 2, 111, 46, 90); glow.addColorStop(0, 'rgba(255,200,120,.45)'); glow.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, PW, PH);
  r(0, 150, PW, 90, '#5a3426'); for (let y = 150; y < 240; y += 5) r(0, y, PW, 1, '#4e2c22');
  r(10, 176, 115, 50, '#8a3a34'); r(14, 180, 107, 42, '#a04a3a'); for (let x = 18; x < 118; x += 8) r(x, 184, 4, 34, '#b8603e');
  // the TV on its table
  r(36, 128, 64, 24, '#5a3a28'); r(36, 128, 64, 3, '#7a5236');
  r(38, 74, 60, 54, '#2a2a2e'); r(40, 76, 56, 44, '#101418');
  const race = seg(lt, .2, 4.2), ease = 1 - seg(lt, 2.6, 3.0) * .5, p2 = clamp(race * 1.2 * (lt < 2.6 ? 1 : 1) - seg(lt, 2.6, 4.2) * .38, 0, 1), p1 = clamp(race * 1.05 + seg(lt, 3, 4.2) * .02, 0, 1);
  r(42, 82, 52, 30, '#1e5a3a'); r(42, 90, 52, 6, '#4a4a52'); r(42, 100, 52, 6, '#4a4a52');
  for (let x = 42; x < 94; x += 6) { r(x + ((lt * 30) % 6), 92, 3, 1, '#c8c8c8'); r(x + ((lt * 30) % 6), 102, 3, 1, '#c8c8c8'); }
  r(90, 88, 2, 20, '#f0f0f0'); r(91, 88, 1, 2, '#101010'); r(90, 92, 1, 2, '#101010');
  r(44 + p1 * 40, 92, 6, 3, '#e04a3a'); r(44 + p2 * 40, 102, 6, 3, '#f0c040');
  if (lt > 4.1) { const on = Math.floor(lt * 4) % 2; if (on) { r(50, 80, 37, 9, '#101418'); text('P1 WINS', 52, 82, '#ffe070'); } }
  r(40, 76, 56, 1, 'rgba(255,255,255,.15)'); for (let y = 76; y < 120; y += 2) r(40, y, 56, 1, 'rgba(0,0,0,.18)');
  const tvglow = ctx.createRadialGradient(68, 100, 2, 68, 120, 70); tvglow.addColorStop(0, 'rgba(120,200,160,.25)'); tvglow.addColorStop(1, 'rgba(120,200,160,0)'); ctx.fillStyle = tvglow; ctx.fillRect(0, 60, PW, 140);
  // the kids from behind, on the rug: Dev (red tee, black hair) and Priya (yellow kurta, long hair, a pink bow)
  const win = lt > 4.1, jump = win ? Math.abs(Math.sin((lt - 4.1) * 7)) * 3 * (lt < 5.6 ? 1 : 0) : 0, look = seg(lt, 2.3, 2.6) * (1 - seg(lt, 3.4, 3.6)) + seg(lt, 4.3, 4.6);
  const dx = 44, dy = 168 - jump;
  r(dx - 7, dy + 6, 18, 20, '#c6402c'); r(dx - 7, dy + 6, 4, 20, '#8c2a20');   // body
  if (win) { r(dx - 11, dy - 6, 4, 14, '#c6402c'); r(dx + 11, dy - 6, 4, 14, '#c6402c'); r(dx - 11, dy - 9, 4, 4, '#9a6446'); r(dx + 11, dy - 9, 4, 4, '#9a6446'); }
  else { r(dx - 9, dy + 12, 4, 10, '#c6402c'); r(dx + 9, dy + 12, 4, 10, '#c6402c'); r(dx - 3, dy + 20, 10, 4, '#2a2a2e'); }
  r(dx - 4, dy - 6, 12, 12, '#16110f'); r(dx - 5, dy - 2, 2, 4, '#9a6446'); r(dx + 9, dy - 2, 2, 4, '#9a6446');   // head, ears
  r(dx - 9, dy + 24, 26, 6, '#2b3350');
  const px = 88, py = 168;
  r(px - 7, py + 6, 18, 22, '#d9a441'); r(px + 7, py + 6, 4, 22, '#a87a2c');
  r(px - 9, py + 12, 4, 10, '#d9a441'); r(px + 9, py + 12, 4, 10, '#d9a441'); r(px - 3, py + 20, 10, 4, '#2a2a2e');
  r(px - 4, py - 6, 12, 12, '#120d0c'); r(px - 5, py + 2, 14, 12, '#120d0c'); r(px - 6, py - 7, 4, 3, '#e8698c'); r(px - 3, py - 8, 2, 2, '#e8698c');
  if (look > .5) { r(px - 5, py - 3, 3, 6, '#a06a4c'); r(px - 6, py - 1, 1, 1, '#1a1210'); if (lt > 4.3) r(px - 5, py + 2, 2, 1, '#5a2a20'); }   // she turns to him
  r(px - 9, py + 26, 26, 6, '#3c2f4a');
  r(dx + 2, dy + 24, 1, 1, '#000'); ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1;   // controller cords to the TV
  ctx.beginPath(); ctx.moveTo(dx + 3, dy + 22); ctx.quadraticCurveTo(52, 150, 60, 150); ctx.moveTo(px + 1, py + 22); ctx.quadraticCurveTo(84, 150, 76, 150); ctx.stroke();
  // dust in the lamp light
  for (let k = 0; k < 14; k++) { const x = (k * 37 + lt * (4 + k % 3)) % PW, y = (k * 53 + lt * 2 * (k % 2 ? 1 : -1) + 240) % 150; r(x, y, 1, 1, 'rgba(255,230,180,.6)'); }
  // memory edges: a warm fade at the top and bottom
  const top = ctx.createLinearGradient(0, 0, 0, PH); top.addColorStop(0, 'rgba(40,20,16,.6)'); top.addColorStop(.18, 'rgba(40,20,16,0)'); top.addColorStop(.85, 'rgba(40,20,16,0)'); top.addColorStop(1, 'rgba(40,20,16,.7)'); ctx.fillStyle = top; ctx.fillRect(0, 0, PW, PH);
}

return { drawMemory };
})();
const __film = (() => {
const { W, H, pal, mixc, sky, sun, moon, cloud, haze, shafts, skyline, cables, crows, lane, doorHut, rainSvg, smooth, wob, poly, lin, rad, rnd } = __paint;
const { figure, portrait, DEV, DEAD, PRIYA } = __rig;
// Z3 · ZERO NIGHT — the film. Twenty shots on a camera ladder (moss-keeper's grammar): an extreme close insert, an
// extreme wide, a push into the eyes, a tracking chase, a top-down, a low angle, a crane, and the last shot rhyming
// with the first wide. One colour script: golden dusk → teal night lit by sodium amber → dawn.
// Static paint is baked once to PNG layers (LAYERS); every frame only moves them (parallax camera) and draws what
// lives — the cast on the 2.5D rig, rain, lights, flashes — so each render is identical and cheap.

const FPS = 30, END = 92;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const io = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const out = x => 1 - Math.pow(1 - clamp(x), 3);
const f = n => (+n).toFixed(1);
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const S = Math.sin, C = Math.cos, PI = Math.PI;
// camera keyframes: [[time, {x, y, z, r}], ...] eased in-out between keys
function camAt(keys, lt) {
  if (lt <= keys[0][0]) return { x: 0, y: 0, z: 1, r: 0, ...keys[0][1] };
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (lt <= t1) { const k = (keys[i + 1][2] || io)((lt - t0) / (t1 - t0)), o = {}; for (const q of ['x', 'y', 'z', 'r']) o[q] = lerp(a[q] ?? (q === 'z' ? 1 : 0), b[q] ?? (q === 'z' ? 1 : 0), k); return o; } }
  return { x: 0, y: 0, z: 1, r: 0, ...keys[keys.length - 1][1] };
}

// —— poses ——
const walk = (ph, a = 1) => { const s = S(ph), c = C(ph); return { lHip: [.38 * a * s, .04], rHip: [-.38 * a * s, -.04], lKnee: .08 + .55 * a * Math.max(0, -c), rKnee: .08 + .55 * a * Math.max(0, c), lSh: [-.32 * a * s, .1], rSh: [.32 * a * s, -.1], lEl: .3, rEl: .3, spine: [.04, 0, .03 * s], drop: -.04 * Math.abs(c) }; };
const run = ph => { const s = S(ph), c = C(ph); return { lHip: [.85 * s + .15, .04], rHip: [-.85 * s + .15, -.04], lKnee: .35 + 1.3 * Math.max(0, -c), rKnee: .35 + 1.3 * Math.max(0, c), lSh: [-.9 * s, .14], rSh: [.9 * s, -.14], lEl: 1.5, rEl: 1.5, spine: [.3, 0, .05 * s], head: [-.15, 0], drop: -.18 - .12 * Math.abs(c) }; };
const shamble = (ph, k = 0) => { const s = S(ph); return { lHip: [.22 * s, .08], rHip: [-.22 * s, -.08], lKnee: .2 + .2 * Math.max(0, -s), rKnee: .2 + .2 * Math.max(0, s), lSh: [1.25 + .12 * s, .16], rSh: [1.1 - .12 * s, -.12], lEl: .25, rEl: .4, spine: [.22, .1 * S(ph * .5 + k), .12 * s], head: [.35, .25 * S(ph * .5 + k)], drop: -.1 }; };
const climb = ph => { const s = S(ph); return { lSh: [2.75 + .3 * s, .2], rSh: [2.75 - .3 * s, -.2], lEl: .5 - .3 * s, rEl: .5 + .3 * s, lHip: [.9 + .55 * s, .12], rHip: [.9 - .55 * s, -.12], lKnee: 1.5 + .4 * s, rKnee: 1.5 - .4 * s, spine: [-.08, 0, 0], head: [-.35, 0] }; };
const leap = k => ({ lHip: [1.3, .05], rHip: [-.7, -.05], lKnee: .6, rKnee: 1.6, lSh: [2.2 - k * .8, .5], rSh: [-.6 + k * .8, -.5], lEl: .5, rEl: .7, spine: [.35, 0, 0], head: [-.25, 0] });

// —— painted layers, baked to PNG by bake.mjs. box = the world rectangle the PNG covers ——
const BOX = [-270, -480, 1620, 2880];
const D = pal('dusk'), N = pal('night'), A = pal('dawn');
function roof(P, seed, dark = 0) {
  let o = `<path d="${poly(wob([[-300, 1560], [W + 300, 1500], [W + 300, H + 600], [-300, H + 600]], seed, 2))}" fill="${mixc(P.ground, '#000', dark)}"/>`;
  o += `<path d="${poly(wob([[-300, 1540], [W + 300, 1480], [W + 300, 1520], [-300, 1585]], seed + 1, 2))}" fill="${mixc(P.near, P.light, .12)}"/>`;
  o += `<rect x="-160" y="1300" width="190" height="180" rx="20" fill="${mixc(P.near, '#000', .25)}"/><rect x="-160" y="1300" width="60" height="180" rx="10" fill="${mixc(P.near, P.light, .18)}"/><ellipse cx="-65" cy="1300" rx="95" ry="18" fill="${P.near}"/>`;
  o += `<path d="M90,1385 Q300,1440 520,1370" fill="none" stroke="${mixc(P.near, '#000', .3)}" stroke-width="3"/>` + [[150, '#c0505a'], [220, '#e8d2b0'], [290, '#5a78a0'], [360, '#e0b050']].map(([x, c]) => `<path d="${smooth(wob([[x, 1400 + (x % 3) * 5], [x + 40, 1402], [x + 38, 1470 + (x % 4) * 8], [x + 2, 1468]], x, 1.5, 12))}" fill="${mixc(c, P.near, .35 + dark * .4)}"/>`).join('');
  for (let k = 0; k < 9; k++) o += `<rect x="${-260 + k * 190}" y="${1515 - k * 6.6}" width="14" height="${70 + k}" fill="${mixc(P.near, '#000', .3)}"/>`;
  return o;
}
function cityLayers(P, tag, litK, extra = {}) {
  return {
    ['sky_' + tag]: () => sky(P) + (extra.sun ? sun(...extra.sun, P.sky[3], P.light) : '') + (extra.moon ? moon(...extra.moon) : '')
      + cloud(230, 360, 560, 150, P, 1) + cloud(860, 240, 480, 130, P, 2) + cloud(560, 640, 700, 160, P, 3) + cloud(80, 800, 420, 110, P, 4) + cloud(980, 820, 380, 100, P, 9)
      + (extra.shafts ? shafts(...extra.shafts) : ''),
    ['far_' + tag]: () => skyline(1120, 11, P.far, litK > .05 ? P.win : null, .8, { lit: litK * .6 }) + haze(950, 1260, P.haze, .55),
    ['mid_' + tag]: () => skyline(1260, 13, P.mid, P.win, 1, { dome: .64, lit: litK }) + haze(1100, 1420, P.haze, .42),
    ['near_' + tag]: () => skyline(1420, 17, P.near, P.win, 1.25, { lit: litK * 1.1 }) + haze(1320, 1520, mixc(P.haze, P.near, .4), .3) + cables(1330, 21, mixc(P.near, '#000', .3), 5, 90),
    ['roof_' + tag]: () => roof(P, 31, tag === 'night' ? .2 : 0),
  };
}
function topdown() {   // the market lane from above: tarps, stalls, a wet road, rooftops at the edges
  const r = rnd(5), P = N; let o = `<rect x="-270" y="-2400" width="1620" height="4800" fill="${mixc(P.ground, '#1a2230', .4)}"/>`;
  o += `<rect x="330" y="-2400" width="420" height="4800" fill="${mixc(P.ground, '#2a3444', .5)}"/>`;
  for (let y = -2400; y < 2400; y += 120) o += `<rect x="532" y="${y}" width="16" height="60" fill="#c8b880" opacity=".35"/>`;
  for (const side of [0, 1]) for (let y = -2400; y < 2400;) { const h = 140 + r() * 220, x0 = side ? 760 : -270, w = 560, col = ['#2c5a78', '#7a3a46', '#8a6a2a', '#3a6a4a', '#5a4a7a'][Math.floor(r() * 5)];
    o += `<path d="${poly(wob([[x0, y], [x0 + w, y], [x0 + w, y + h - 10], [x0, y + h - 10]], Math.round(y) + side, 3, 40))}" fill="${mixc(col, P.ground, .45)}"/>`;
    o += `<path d="M${x0 + (side ? 0 : w)},${y} v${h - 10}" stroke="${mixc(col, '#000', .5)}" stroke-width="10"/>`;
    for (let k = 1; k < 4; k++) o += `<path d="M${x0},${y + k * h / 4} h${w}" stroke="${mixc(col, '#fff', .1)}" stroke-width="3" opacity=".4"/>`;
    if (r() < .5) o += `<rect x="${x0 + (side ? 30 : w - 130)}" y="${y + h * .3}" width="100" height="${h * .35}" fill="${mixc('#d8a050', P.ground, .3)}" opacity=".8"/>`;
    y += h; }
  for (let k = 0; k < 40; k++) o += `<ellipse cx="${330 + r() * 420}" cy="${-2400 + r() * 4800}" rx="${20 + r() * 50}" ry="${8 + r() * 14}" fill="#8aa8c8" opacity=".12"/>`;
  return o + cables(-1600, 3, '#0a0e16', 3, 40) + cables(200, 4, '#0a0e16', 3, 40) + cables(1500, 6, '#0a0e16', 3, 40);
}
function gap() {   // looking straight up between two buildings: walls converge on a moonlit sky
  const P = N; let o = sky(P) + moon(560, 700, 90) + cloud(300, 500, 500, 120, P, 41) + cloud(820, 900, 420, 110, P, 42);
  for (const sd of [-1, 1]) { const xb = sd < 0 ? -270 : 1350, xt = 540 + sd * 260, col = mixc(P.near, '#000', .1);
    o += `<path d="${poly([[xb, 2400], [xt, -480], [xb, -480]])}" fill="${col}"/>`;
    for (let k = 0; k < 16; k++) { const t = k / 16, yy = 2400 - t * 2880, xx = lerp(xb, xt, t * .92);
      o += `<path d="M${xb},${yy} L${f(xx)},${f(yy - 40 * (1 - t))}" stroke="${mixc(col, '#000', .4)}" stroke-width="${3 - t * 2}"/>`;
      if (hash(k * 3 + sd) < .4) o += `<rect x="${f(lerp(xb, xx, .55) - 30 * (1 - t))}" y="${f(yy - 70 * (1 - t))}" width="${f(50 * (1 - t) + 6)}" height="${f(60 * (1 - t) + 6)}" fill="${P.win}" opacity=".85"/>`; }
    o += `<path d="${poly([[xb, 2400], [lerp(xb, xt, .1), 2100], [lerp(xb, xt, .1) + sd * -30, 2100], [xb + sd * -30, 2400]])}" fill="#0a0d16"/>`;
  }
  return o + cables(300, 44, '#0a0d16', 3, 60);
}
function wall() {   // the fire-escape wall Dev climbs, tall: a ladder, landings, windows, a parapet at the top
  const P = N, r = rnd(9); let o = `<rect x="-270" y="-1000" width="1620" height="3400" fill="${mixc(P.mid, '#2a2f44', .4)}"/>`;
  for (let y = -1000; y < 2400; y += 64) o += `<path d="M-270,${y} H1350" stroke="${mixc(P.mid, '#000', .3)}" stroke-width="2" opacity=".6"/>`;
  for (let y = -880; y < 2400; y += 420) for (const x of [-120, 140, 880, 1120]) { const lit = r() < .3;
    o += `<rect x="${x}" y="${y}" width="150" height="210" fill="${lit ? P.win : '#141a28'}" opacity="${lit ? .85 : 1}"/><rect x="${x - 10}" y="${y + 205}" width="170" height="16" fill="#3a4058"/>`;
    if (lit) o += `<rect x="${x}" y="${y}" width="150" height="210" fill="url(#none)"/><path d="M${x + 20},${y + 30} h110" stroke="#c88a40" stroke-width="40" opacity=".35"/>`; }
  o += `<rect x="420" y="-1000" width="16" height="3400" fill="#1a1c26"/><rect x="644" y="-1000" width="16" height="3400" fill="#1a1c26"/>`;
  for (let y = -1000; y < 2400; y += 80) o += `<rect x="420" y="${y}" width="240" height="10" fill="#2a2e3c"/>`;
  for (let y = -400; y < 2400; y += 900) o += `<rect x="300" y="${y}" width="480" height="18" fill="#22252f"/>` + Array.from({ length: 12 }, (_, k) => `<rect x="${300 + k * 40}" y="${y - 90}" width="5" height="90" fill="#22252f"/>`).join('') + `<rect x="300" y="${y - 94}" width="480" height="8" fill="#22252f"/>`;
  o += `<path d="${poly(wob([[-270, -1030], [1350, -1030], [1350, -970], [-270, -970]], 3, 2))}" fill="${mixc(P.near, '#000', .2)}"/>`;
  for (let k = 0; k < 30; k++) { const x = -270 + r() * 1620, y = -950 + r() * 3300; o += `<path d="M${x},${y} q${10 + r() * 20},${40 + r() * 60} ${-5 + r() * 10},${120 + r() * 160}" stroke="#0e1018" stroke-width="${3 + r() * 5}" fill="none" opacity=".35"/>`; }
  return o;
}
function interior() {   // the hut from inside: bare plaster, a shelf, gas cylinder, the steel door behind Dev
  const r = rnd(12); let o = `<rect x="-270" y="-480" width="1620" height="2880" fill="#2a2228"/>`;
  const [gi, gd] = rad([[0, '#ffb060', .5], [1, '#ffb060', 0]]);
  o += `<defs>${gd}</defs><circle cx="540" cy="300" r="1300" fill="url(#${gi})"/>`;
  for (let k = 0; k < 18; k++) o += `<path d="${smooth(wob([[r() * 1620 - 270, r() * 2400 - 300], [0, 0], [0, 0]].map((p, i, a) => i ? [a[0][0] + (r() - .5) * 300, a[0][1] + (r() - .5) * 200] : p), k, 20, 60))}" fill="#3a2e30" opacity=".35"/>`;
  o += `<rect x="190" y="420" width="700" height="1240" fill="#3c4458" stroke="#121218" stroke-width="10"/>`;
  for (const y of [560, 960, 1400]) o += `<rect x="215" y="${y}" width="650" height="22" fill="#343a4c"/>`;
  o += `<rect x="760" y="900" width="70" height="40" rx="8" fill="#9aa0ae" stroke="#121218" stroke-width="5"/>`;   // the bolt, slid shut
  o += `<rect x="-270" y="1640" width="1620" height="1000" fill="#1c1618"/><rect x="-270" y="1640" width="1620" height="14" fill="#3a2e2c"/>`;
  o += `<rect x="-200" y="700" width="300" height="20" fill="#4a3428"/><rect x="-170" y="600" width="80" height="100" fill="#6a5a3a"/><rect x="-60" y="640" width="120" height="60" fill="#3a4a5a"/>`;
  o += `<rect x="1000" y="1300" width="150" height="340" rx="60" fill="#8a2a24"/><rect x="1040" y="1260" width="70" height="50" fill="#5a5a5a"/>`;
  return o;
}
function bokeh() { const r = rnd(21); let o = `<rect x="-270" y="-480" width="1620" height="2880" fill="#0a1220"/>`;
  for (let k = 0; k < 26; k++) o += `<circle cx="${-200 + r() * 1500}" cy="${-300 + r() * 2600}" r="${40 + r() * 120}" fill="${['#ffb050', '#4a8ab0', '#ff7040', '#88c0d0'][k % 4]}" opacity="${.12 + r() * .2}"/>`;
  return `<g filter="url(#softer)">${o}</g>`; }
function marketFar() { return skyline(1240, 51, N.far, N.win, .7, { lit: .03, x0: -270, x1: 1350 }) + haze(1000, 1300, N.haze, .5); }
function stalls(seed, dark) {   // a seamless 1620-wide row of shuttered stalls and awnings (tiles horizontally)
  const r = rnd(seed); let o = '';
  for (let k = 0; k < 6; k++) { const x = -270 + k * 270, col = ['#2c5a78', '#7a3a46', '#8a6a2a', '#3a6a4a', '#5a4a7a', '#2a6a6a'][k];
    o += `<rect x="${x}" y="700" width="270" height="1200" fill="${mixc(N.mid, '#000', .2 + dark)}"/><rect x="${x + 10}" y="1180" width="250" height="440" fill="${mixc(N.near, '#000', .1)}"/>`;
    for (let j = 0; j < 14; j++) o += `<rect x="${x + 10}" y="${1190 + j * 30}" width="250" height="4" fill="#000" opacity=".3"/>`;
    o += `<path d="M${x},1120 L${x + 270},1120 L${x + 290},1190 L${x - 20},1190Z" fill="${mixc(col, N.ground, .35 + dark)}"/>`;
    for (let j = 0; j < 6; j++) o += `<path d="M${x + j * 45},1120 l${-4},70" stroke="#000" stroke-width="10" opacity=".18"/>`;
    o += `<rect x="${x + 40}" y="${820 + r() * 120}" width="180" height="70" fill="${mixc(['#ffd25a', '#5ae0d0', '#ff5a7a'][k % 3], N.near, .78)}"/>`;
    for (let w = 0; w < 2; w++) if (r() < .4) o += `<rect x="${x + 60 + w * 90}" y="760" width="50" height="40" fill="${N.win}" opacity=".7"/>`;
  }
  return o + `<rect x="-270" y="1620" width="1620" height="800" fill="${mixc(N.ground, '#000', .1)}"/><rect x="-270" y="1620" width="1620" height="10" fill="#3a4a5a"/>`;
}
function fgPosts() { let o = ''; for (let k = 0; k < 3; k++) { const x = -270 + k * 540 + 120; o += `<rect x="${x}" y="-480" width="70" height="2880" fill="#06080c"/><path d="M${x - 200},300 Q${x + 35},420 ${x + 270},300 L${x + 270},360 Q${x + 35},480 ${x - 200},360Z" fill="#0a0c12"/>`; } return o; }

const LAYERS = {
  ...cityLayers(D, 'dusk', .1, { sun: [700, 930, 78], shafts: [700, 930, 7, 1300, '#fff0c8', .32, 5, 1.4] }),
  ...cityLayers(N, 'night', .025, { moon: [760, 520, 54] }),
  ...cityLayers(A, 'dawn', .02, { sun: [300, 1180, 70], shafts: [300, 1180, 6, 1400, '#fff4dc', .28, 8, 1.6] }),
  lane_lit: () => sky(D) + sun(540, 760, 60, D.sky[3]) + lane(D, 900, 61, { signs: true, lit: true, win: true }),
  lane_dark: () => sky(pal('dusk', 'night', .55)) + lane(pal('dusk', 'night', .55), 900, 61, { win: false }),
  lane_night: () => sky(N) + moon(700, 380, 40) + lane(N, 900, 61, { win: true }) + haze(700, 1300, N.haze, .45),
  lane_blur: () => `<g filter="url(#softer)">${sky(N) + lane(N, 900, 61, { win: true, signs: false })}</g>`,
  topdown: { svg: topdown, box: [-270, -2400, 1620, 4800] },
  gap: gap, wall: { svg: wall, box: [-270, -2400, 1620, 4800] },
  interior: interior, bokeh: bokeh, market_far: () => sky(N) + moon(820, 420, 46) + marketFar(),
  stalls: { svg: () => stalls(71, 0), tile: true }, posts: { svg: fgPosts, tile: true },
};

// —— rendering helpers used by shots: a shot returns a list of items, either a baked layer or live SVG ——
const L = (name, d = 1, o = {}) => ({ L: name, d, ...o });
const live = (svg, d = 1) => ({ svg, d });
const cast = (o) => figure({ light: -1, ...o });
const shadow = (x, y, w, a = .45) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w)}" ry="${f(w * .22)}" fill="#05060a" opacity="${a}"/>`;
const tint = (col, a, mode = 'multiply') => `<rect x="-400" y="-600" width="${W + 800}" height="${H + 1200}" fill="${col}" opacity="${f(a * 100) / 100}" style="mix-blend-mode:${mode}"/>`;
// a soft key light washing in from one side of the frame (screen blend), for the close-ups
function sideLight(col, side, a) { const [i, d] = lin(side > 0 ? [[0, col, 0], [.45, col, 0], [1, col, a]] : [[0, col, a], [.55, col, 0], [1, col, 0]], 1, 0);
  return `<defs>${d}</defs><rect x="-400" y="-600" width="1900" height="3200" fill="url(#${i})" style="mix-blend-mode:screen"/>`; }

// —— the twenty shots ——
const SHOTS = [
  // 1 · ECU: the door handle. Three knocks. A shadow of feet under the door.
  { s: 0, e: 5.5, name: 'door', cam: [[0, { z: 1.12, y: 30 }], [5.5, { z: 1.22, y: 40 }]], draw(lt) {
    const kn = [1.0, 1.35, 1.7, 3.3, 3.6, 3.9].reduce((m, k) => Math.max(m, lt > k && lt < k + .14 ? 1 - (lt - k) / .14 : 0), 0);
    return [live(doorHut(276, 1776, 2.4, N, { knock: kn, bulb: 0, leak: .55 + .2 * S(lt * 2) + (lt > 2.8 ? .2 : 0), feet: lt > 2.6 ? -10 : 0 }) + rainSvg(lt, 40, .12) + tint('#0a1a2a', .45))];
  } },
  // 2 · Extreme wide, golden dusk: Dev small at the roof edge; the city goes on for ever. Crane down onto him; title.
  { s: 5.5, e: 13, name: 'title', cam: [[0, { y: -320, z: 1.06 }], [7.5, { y: 0, z: 1 }]], draw(lt) {
    return [L('sky_dusk', .05), live(crows(380, 520, 9, 6, '#3a2a3a', lt), .1), L('far_dusk', .2), L('mid_dusk', .4), L('near_dusk', .7), L('roof_dusk', 1),
      live(cast({ x: 330, y: 1562, s: 30, yaw: PI * .92, pal: DEV, pose: { ...walk(0, 0), head: [-.1 + .05 * S(lt), .2], spine: [.02 * S(lt * 1.3), 0, 0] }, light: 1 }), 1)];
  } },
  // 3 · The street at dusk: Dev walks toward us, phone in hand. The blackout sweeps from the far end to us.
  { s: 13, e: 19.5, name: 'street', cam: [[0, { z: 1.0, y: 0 }], [6.5, { z: 1.1, y: 30 }]], draw(lt) {
    const out = seg(lt, 3.6, 5.2), z = lerp(.0, 1, seg(lt, 0, 6.5)), stop = lt > 4.6;
    const ph = (stop ? 4.6 : lt) * 5.2, s = lerp(70, 112, sm(z)), y = lerp(1330, 1660, sm(z));
    const pose = stop ? { lSh: [.6, .1], lEl: 1.7, rSh: [.1, -.1], head: [-.45 * sm(seg(lt, 4.6, 5.4)), .15], spine: [-.05, 0, 0] } : { ...walk(ph), lSh: [.6, .1], lEl: 1.8, head: [.25, 0] };
    return [L('lane_dark', 1), L('lane_lit', 1, { sweep: out }), live(shadow(540, y, s * .7) + cast({ x: 540, y, s, yaw: 0, pal: DEV, pose, light: out > .5 ? 1 : -1 }), 1),
      live(tint('#1a1030', .25 * out) + (out > 0 && out < 1 ? `<rect width="${W}" height="${H}" fill="#fff" opacity="${f((1 - out) * .06 * (hash(Math.floor(lt * 30)) > .5))}"/>` : ''), 1)];
  } },
  // 4 · Insert: the phone in his hand dies.
  { s: 19.5, e: 22.5, name: 'phone', cam: [[0, { z: 1 }], [3, { z: 1.06 }]], draw(lt) {
    const on = lt < 1.6 || (lt > 1.8 && lt < 1.9), x = 540, y = 1000;
    let o = `<rect x="${x - 230}" y="${y - 420}" width="460" height="840" rx="56" fill="#0e0e12" stroke="#2a2a32" stroke-width="10"/>`;
    o += on ? `<rect x="${x - 205}" y="${y - 390}" width="410" height="780" rx="36" fill="#18263a"/><text x="${x}" y="${y - 140}" fill="#e8eef8" font-family="Liberation Sans" font-size="110" text-anchor="middle" font-weight="700">21:47</text>`
      + `<text x="${x}" y="${y - 70}" fill="#a8b8d0" font-family="Liberation Sans" font-size="34" text-anchor="middle">No service</text><rect x="${x - 60}" y="${y + 60}" width="110" height="52" rx="8" fill="none" stroke="#e85a4a" stroke-width="6"/><rect x="${x + 52}" y="${y + 74}" width="10" height="24" fill="#e85a4a"/><rect x="${x - 52}" y="${y + 68}" width="10" height="36" fill="#e85a4a"/><text x="${x}" y="${y + 190}" fill="#e85a4a" font-family="Liberation Sans" font-size="40" text-anchor="middle">1%</text>` : `<rect x="${x - 205}" y="${y - 390}" width="410" height="780" rx="36" fill="#050507"/><path d="M${x - 150},${y - 300} L${x + 60},${y - 360}" stroke="#ffffff" stroke-width="40" opacity=".05"/>`;
    o += `<path d="M${x - 260},${y + 200} q-80,160 -60,520 l340,0 q40,-260 -40,-420 Z" fill="${DEV.skin}" stroke="${DEV.ink}" stroke-width="6"/><path d="M${x + 220},${y - 60} q60,20 50,90 q-10,40 -60,30 Z M${x + 225},${y + 60} q60,20 50,90 q-10,40 -60,30 Z M${x + 220},${y + 180} q55,20 45,80 q-10,40 -55,30 Z" fill="${DEV.skin}" stroke="${DEV.ink}" stroke-width="6"/>`;
    o += `<path d="M${x - 330},${y + 560} l420,0 l40,500 l-500,0 Z" fill="${DEV.top}" stroke="${DEV.ink}" stroke-width="6"/>`;
    return [L('lane_blur', 1), live(tint('#000', .35) + o + (on ? `<circle cx="${x}" cy="${y}" r="520" fill="#4a7ab0" opacity=".08"/>` : ''), 1)];
  } },
  // 5 · The empty street, night. Over Dev's shoulder: shapes standing in the haze, far down the lane.
  { s: 22.5, e: 28, name: 'empty', cam: [[0, { z: 1 }], [5.5, { z: 1.14, y: -20 }]], draw(lt) {
    let z = ''; for (let k = 0; k < 6; k++) { const x = 380 + k * 62 + 20 * S(k * 3), s = 12 + (k % 3) * 2.4; z += cast({ x, y: 1010 + (k % 3) * 22, s, yaw: PI * (k % 2 ? .9 : 1.1), pal: DEAD, pose: shamble(lt * 1.2 + k, k) }); }
    return [L('lane_night', 1), live(z + haze(900, 1150, N.haze, .55), 1), live(rainSvg(lt, 120, .25), 1),
      live(cast({ x: 830, y: 2160, s: 175, yaw: PI * .82, pal: DEV, pose: { head: [.05, -.3 + .1 * sm(seg(lt, 2, 4))], spine: [.05, 0, 0], lSh: [.2, .1], rSh: [.15, -.1], drop: 0 }, light: 1 }), 1.25)];
  } },
  // 6 · Close-up: Dev's eyes. Wide, wet, the street's teal on one cheek.
  { s: 28, e: 31, name: 'eyes', cam: [[0, { z: 1.0 }], [3, { z: 1.12, y: -40 }]], draw(lt) {
    const look = [lerp(-.7, .8, sm(seg(lt, .4, 1.4))), 0], bl = lt > 1.9 && lt < 2.05 ? 1 : 0;
    return [L('bokeh', .3), live(portrait({ x: 540, y: 1470, s: 900, yaw: .12, pal: DEV, expr: 'wide', look, blink: bl, wet: true, id: 6 }) + sideLight('#3a8ab0', 1, .22) + tint('#0c2030', .3), 1)];
  } },
  // 7 · A car alarm. Orange in the haze. One by one, every head turns toward us.
  { s: 31, e: 35, name: 'alarm', cam: [[0, { z: 1.05 }], [.5, { z: 1.0 }, out], [4, { z: 1.02 }]], draw(lt) {
    const fl = (Math.floor(lt * 2.6) % 2 === 0) ? 1 : 0, CAR = 1180;
    let car = `<path d="M180,${CAR} q20,-120 140,-150 l120,-80 q60,-30 200,-30 q160,0 220,50 l90,70 q110,20 130,140 l0,40 l-900,0 Z" fill="#3a4258" stroke="#0a0c12" stroke-width="6"/><path d="M440,${CAR - 200} l70,-55 h180 l70,55 Z" fill="#1a2232"/>`;
    car += `<circle cx="330" cy="${CAR + 40}" r="70" fill="#0a0c12"/><circle cx="830" cy="${CAR + 40}" r="70" fill="#0a0c12"/>`;
    car += [[210, CAR - 40], [960, CAR - 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${fl ? 26 : 12}" fill="${fl ? '#ffb040' : '#6a4a20'}" ${fl ? 'filter="url(#glow)"' : ''}/>`).join('');
    const CROWD = [[150, 1430, 52], [400, 1385, 40], [640, 1470, 64], [880, 1400, 46], [300, 1560, 84], [960, 1600, 92], [560, 1360, 34]].sort((p, q) => p[1] - q[1]);
    let z = ''; CROWD.forEach(([x, y, sc], k) => { const turn = sm(seg(lt, .4 + k * .38, 1.1 + k * .38));
      z += shadow(x, y, sc * .6) + cast({ x, y, s: sc, yaw: lerp(PI * (k % 2 ? .85 : 1.15), (x < 540 ? .35 : -.35), turn), pal: DEAD, pose: shamble(lt * 1.4 + k, k) }); });
    return [L('lane_night', .8), live(car, .9), live(`<circle cx="585" cy="${CAR - 40}" r="900" fill="#ff9a30" opacity="${fl * .12}"/>`, .9), live(z, 1), live(rainSvg(lt, 100, .22), 1)];
  } },
  // 8 · The chase, tracking beside him through the market. Everything moves.
  { s: 35, e: 42.5, name: 'chase', cam: [[0, { z: 1.0 }], [7.5, { z: 1.04 }]], draw(lt) {
    const v = 900, sh = (Math.floor(lt * 30) % 3) * 2;
    let z = ''; for (const [k, x0, d] of [[0, 160, .8], [1, -40, 1.1], [2, -200, 1.4]]) { const x = x0 + 40 * S(lt * .9 + k); z += shadow(x, 1640, 60) + cast({ x, y: 1640 + k * 4, s: 64, yaw: PI / 2 - .15, pal: DEAD, pose: { ...run(lt * 9 * d + k), lSh: [1.4, .2], rSh: [1.2, -.2], lEl: .3, rEl: .3, head: [.3, .2] } }); }
    const dx = 620 + 30 * S(lt * .7);
    return [L('market_far', .15, { scrollX: lt * v * .15 }), L('stalls', .55, { scrollX: lt * v * .55 }), live(z + shadow(dx, 1640, 64) + cast({ x: dx, y: 1636 - sh, s: 68, yaw: PI / 2 + .12, pal: DEV, pose: run(lt * 10.5) }), 1),
      L('posts', 1.6, { scrollX: lt * v * 1.8 }), live(rainSvg(lt, 120, .28, -40), 1)];
  } },
  // 9 · Top-down: the lane from above, Dev a red mark running up the frame with the dark spreading behind him.
  { s: 42.5, e: 46, name: 'top', cam: [[0, { y: 0, z: 1.05 }], [3.5, { y: -900, z: 1.0 }, x => x]], draw(lt, d, t, cam) {
    const yy = 1200 - lt * 260 - 900 * lt / 3.5 + 900 * lt / 3.5;   // he gains on the camera a little
    let z = ''; for (let k = 0; k < 7; k++) { const zy = yy + 360 + k * 90 + 80 * S(k * 2.1) + lt * 30 * (k % 3), zx = 470 + (hash(k) - .5) * 260;
      z += shadow(zx, zy, 34) + cast({ x: zx, y: zy, s: 46, yaw: PI + (hash(k + 4) - .5) * .5, pitch: 1.15, pal: DEAD, pose: run(lt * 9 + k) }); }
    const dvY = yy - lt * 250;
    return [L('topdown', 1), live(z + shadow(540, dvY - lt * 0, 36) + cast({ x: 540, y: dvY, s: 48, yaw: PI, pitch: 1.15, pal: DEV, pose: run(lt * 11) }), 1), live(rainSvg(lt, 80, .2, 0), 1)];
  } },
  // 10 · Low angle, looking up: the jump between buildings, against the moon. Time slows at the top.
  { s: 46, e: 49.5, name: 'jump', cam: [[0, { z: 1.0, r: -3 }], [3.5, { z: 1.08, r: 3 }]], draw(lt) {
    const k = seg(lt, .3, 3.1), kk = k < .5 ? .5 - .5 * Math.pow(1 - 2 * k, 2.2) : .5 + .5 * Math.pow(2 * k - 1, 2.2);   // ease: slow in the middle
    const x = lerp(-150, 1250, kk), y = lerp(1500, 1500, kk) - 650 * S(PI * kk);
    return [L('gap', .6), live(cast({ x, y, s: 92, yaw: PI / 2, pitch: -.45, pal: DEV, pose: leap(kk), light: 1 }), 1), live(rainSvg(lt, 70, .2, 10), 1)];
  } },
  // 11 · Insert: at the ledge, a hand closes on his ankle. He kicks it loose.
  { s: 49.5, e: 52, name: 'grab', cam: [[0, { z: 1.08 }], [.9, { z: 1.12 }], [1.1, { z: 1.0, x: 30 }, out], [2.5, { z: 1.03 }]], draw(lt) {
    // his knee on the ledge lip, the shin hanging down the wall; a dead hand closes on the ankle from below. The kick.
    const kick = sm(seg(lt, .95, 1.15)) * (1 - sm(seg(lt, 1.3, 1.9))), drop = sm(seg(lt, 1.1, 2.0)), held = lt < 1.12;
    const KX = 820, KY = 1150, ang = .35 - kick * .9 + (held ? .04 * Math.sin(lt * 26) : 0), L1 = 520;
    const ax = KX - Math.sin(ang) * L1, ay = KY + Math.cos(ang) * L1;   // ankle
    const cap = (x0, y0, x1, y1, w, col) => `<path d="M${f(x0)},${f(y0)} L${f(x1)},${f(y1)}" stroke="#11131a" stroke-width="${f(w + 12)}" stroke-linecap="round"/><path d="M${f(x0)},${f(y0)} L${f(x1)},${f(y1)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
    let o = `<rect x="-400" y="1150" width="1900" height="1500" fill="#1a1f2c"/>` + Array.from({ length: 16 }, (_, k) => `<path d="M-400,${1220 + k * 70} H1500" stroke="#11141c" stroke-width="4"/>`).join('');
    o += `<rect x="-400" y="1110" width="1900" height="50" fill="#4a5470"/><rect x="-400" y="1160" width="1900" height="26" fill="#000" opacity=".45"/>`;
    // the dead arm from below the frame
    const hx = ax - 10 - drop * 60, hy = ay + 40 + drop * 1000;
    o += cap(hx + 140, hy + 900, hx + 30, hy + 80, 88, DEAD.skin) + `<path d="M${f(hx + 120)},${f(hy + 900)} L${f(hx + 30)},${f(hy + 120)}" stroke="${DEAD.skinS}" stroke-width="30" stroke-linecap="round" opacity=".7"/>`;
    // his leg: thigh over the ledge from the top of frame, the shin down the wall, a white sneaker
    o += cap(1250, -300, KX, KY, 150, DEV.legs) + cap(KX, KY, ax, ay, 112, DEV.legs) + `<path d="M${f(KX - 40)},${f(KY + 20)} L${f(ax + 30)},${f(ay - 30)}" stroke="${DEV.legsS}" stroke-width="40" stroke-linecap="round" opacity=".6"/>`;
    o += `<g transform="rotate(${f(-ang * 57.3)} ${f(ax)} ${f(ay)})"><path d="M${f(ax - 70)},${f(ay - 30)} l0,80 q0,40 40,46 l170,0 q40,-6 30,-50 q-20,-30 -90,-40 l-10,-36 Z" fill="${DEV.shoe}" stroke="#11131a" stroke-width="10"/><path d="M${f(ax - 70)},${f(ay + 70)} l230,0" stroke="${DEV.shoeS}" stroke-width="16"/></g>`;
    // the hand: a palm behind the ankle and four fingers curled over the front of the jeans
    if (held) o += `<path d="M${f(hx - 80)},${f(hy + 20)} q-10,-120 70,-150 q90,-10 120,60 q10,80 -60,110 Z" fill="${DEAD.skin}" stroke="#11131a" stroke-width="10"/>`
      + [0, 1, 2, 3].map(i => cap(hx - 60 + i * 34, hy - 70 - i * 6, hx - 20 + i * 30, hy - 170 - i * 4, 26, DEAD.skin)).join('') + cap(hx + 90, hy - 20, hx + 100, hy - 110, 28, DEAD.skin);
    else o += `<path d="M${f(hx - 60)},${f(hy - 30)} q20,-110 100,-80 q60,40 20,110 q-60,30 -120,-30 Z" fill="${DEAD.skin}" stroke="#11131a" stroke-width="10"/>` + [0, 1, 2].map(i => cap(hx - 30 + i * 36, hy - 100, hx - 50 + i * 40, hy - 180, 24, DEAD.skin)).join('');
    return [L('gap', .4), live(o + rainSvg(lt, 60, .25, -10), 1)];
  } },
  // 12 · Crane: Dev climbs the fire escape; the camera rises faster than he does and the dark city opens behind the roof.
  { s: 52, e: 57, name: 'climb', cam: [[0, { y: 900, z: 1.0 }], [5, { y: -1500, z: 1.0 }, io]], draw(lt) {
    const y = 1900 - lt * 320;
    return [L('sky_night', .02, { oy: -700 }), L('far_night', .12, { oy: -1150 }), L('mid_night', .2, { oy: -1050 }), L('wall', 1), live(cast({ x: 540, y, s: 112, yaw: PI, pal: DEV, pose: climb(lt * 5.5) }) + rainSvg(lt, 80, .2), 1)];
  } },
  // 13 · Wide, night — the title shot again, the city dark. Dev runs for the door hut and is gone inside.
  { s: 57, e: 63, name: 'roof', cam: [[0, { z: 1.0, y: 0 }], [6, { z: 1.06, y: -20 }]], draw(lt) {
    const k = seg(lt, .3, 4.2), x = lerp(120, 830, k), vis = lt < 4.25, bulb = lt > 4.4 && lt < 4.55 ? .2 : (lt > 5.2 && lt < 5.3 ? 0 : 1);
    return [L('sky_night', .05), L('far_night', .2), L('mid_night', .4), L('near_night', .7), L('roof_night', 1),
      live(doorHut(880, 1530, .3, N, { bulb, leak: lt > 4.3 ? .6 : 0 }) + (vis ? shadow(x, 1555, 18) + cast({ x, y: 1552, s: 26, yaw: PI / 2 - .3, pal: DEV, pose: run(lt * 11) }) : '') + rainSvg(lt, 140, .3), 1)];
  } },
  // 14 · Inside the hut, back to the door. The bulb swings. Knocks shake the door against his spine.
  { s: 63, e: 67.5, name: 'inside', cam: [[0, { z: 1.0 }], [4.5, { z: 1.1, y: -60 }]], draw(lt) {
    const knocks = [1.0, 1.3, 1.6, 3.0, 3.25, 3.5], kn = knocks.reduce((m, k) => Math.max(m, lt > k && lt < k + .16 ? 1 - (lt - k) / .16 : 0), 0);
    const sw = .35 * S(lt * 2.1) * Math.exp(-lt * .15) + kn * .1, bx = 540 + 220 * S(sw), by = 120 + 220 * C(sw);
    const [gi, gd] = rad([[0, '#ffc070', .55], [1, '#ffc070', 0]]);
    let o = `<g transform="translate(${f(kn * 8)} 0)">` + cast({ x: 540, y: 1650, s: 150, yaw: 0, pal: DEV, pose: { lSh: [.1, .3 + kn * .2], rSh: [.1, -.3 - kn * .2], lEl: .2, rEl: .2, head: [-.15 + kn * .25, .05], spine: [-.08, 0, 0], drop: -kn * .05 }, expr: kn > .2 ? 'wide' : 'narrow', light: bx > 540 ? -1 : 1 }) + '</g>';
    o = `<defs>${gd}</defs><circle cx="${f(bx)}" cy="${f(by)}" r="900" fill="url(#${gi})" style="mix-blend-mode:screen"/>` + o + `<path d="M540,-480 L${f(bx)},${f(by - 30)}" stroke="#0a0a0a" stroke-width="5"/><circle cx="${f(bx)}" cy="${f(by)}" r="26" fill="#fff4d0" filter="url(#glow)"/>`;
    for (let k = 0; k < 10; k++) if (kn > 0) o += `<circle cx="${f(200 + hash(k + Math.floor(lt * 4)) * 700)}" cy="${f(420 + (lt * 200 + k * 140) % 1200)}" r="3" fill="#d8c8a8" opacity=".6"/>`;
    return [L('interior', .5, { shake: kn * 10 }), live(o, 1)];
  } },
  // 15 · Close-up, Dev. Her voice through the steel: "Dev... please. It's me."
  { s: 67.5, e: 72.5, name: 'please', cam: [[0, { z: 1.0 }], [5, { z: 1.16, y: -30 }]], draw(lt) {
    const bl = (lt > 2.3 && lt < 2.45) ? 1 : 0;
    return [L('interior', .25), live(tint('#000', .35) + portrait({ x: 560, y: 1500, s: 860, yaw: -.25, pal: DEV, expr: lt > 2.6 ? 'sad' : 'narrow', look: [.6, .1], blink: bl, wet: lt > 3, id: 15 }) + sideLight('#ffb060', -1, .2), 1)];
  } },
  // 16 · Pixel memory (drawn on the pixel canvas): kids on the floor, a CRT, a race; she slows down so he wins.
  { s: 72.5, e: 79, name: 'memory', pixel: true, cam: [[0, { z: 1 }]], draw() { return []; } },
  // 17 · Insert: his hand on the bolt. It shakes.
  { s: 79, e: 82, name: 'bolt', cam: [[0, { z: 1.0 }], [3, { z: 1.12 }]], draw(lt) {
    const reach = sm(seg(lt, .2, 1.8)), tr = 4 * S(lt * 31) * (1 - seg(lt, 2.2, 3)), hx = lerp(1200, 690, reach) + tr, hy = 940 + tr * .6;
    let o = `<rect x="-400" y="-600" width="1900" height="3200" fill="#3c4458"/><rect x="-400" y="300" width="1900" height="30" fill="#343a4c"/><rect x="-400" y="1500" width="1900" height="30" fill="#343a4c"/>`;
    o += `<rect x="220" y="860" width="560" height="160" rx="16" fill="#6a7080" stroke="#111" stroke-width="8"/><rect x="250" y="900" width="680" height="80" rx="20" fill="#b8bec8" stroke="#111" stroke-width="8"/><rect x="560" y="820" width="60" height="100" rx="14" fill="#9aa0ae" stroke="#111" stroke-width="8"/>`;
    o += `<path d="M${f(hx + 500)},${f(hy + 300)} L${f(hx + 60)},${f(hy + 40)} q-60,-20 -70,-80 q20,-40 80,-20 L${f(hx + 260)},${f(hy - 40)} L${f(hx + 600)},${f(hy + 100)} Z" fill="${DEV.skin}" stroke="${DEV.ink}" stroke-width="8"/>`;
    o += `<path d="M${f(hx + 20)},${f(hy - 70)} q-20,40 20,60 M${f(hx + 80)},${f(hy - 50)} q-15,40 20,60" stroke="${DEV.skinS}" stroke-width="7" fill="none"/>`;
    o += `<path d="M${f(hx + 480)},${f(hy + 250)} L${f(hx + 900)},${f(hy + 420)} L${f(hx + 900)},${f(hy - 60)} L${f(hx + 560)},${f(hy + 60)} Z" fill="${DEV.top}" stroke="${DEV.ink}" stroke-width="8"/>`;
    const [gi, gd] = rad([[0, '#ffc070', .4], [1, '#ffc070', 0]]);
    return [live(`<defs>${gd}</defs>` + o + `<circle cx="540" cy="200" r="1300" fill="url(#${gi})" style="mix-blend-mode:screen"/>` + tint('#000', .2), 1)];
  } },
  // 18 · Lightning. Through the wired glass for one white instant: Priya, her arm bandaged, her palm on the glass.
  { s: 82, e: 84.5, name: 'reveal', cam: [[0, { z: 1.0 }], [2.5, { z: 1.08 }]], draw(lt) {
    const fl = [[.5, .12], [.75, .5], [1.45, .1]].reduce((m, [a, d]) => Math.max(m, lt > a && lt < a + d ? 1 : 0), 0);
    let o = `<rect x="-400" y="-600" width="1900" height="3200" fill="#1a1e2a"/><rect x="250" y="500" width="580" height="760" fill="#05070c" stroke="#0a0a0e" stroke-width="20"/>`;
    o += `<clipPath id="glass"><rect x="260" y="510" width="560" height="740"/></clipPath><g clip-path="url(#glass)">`;
    o += fl ? `<rect x="260" y="510" width="560" height="740" fill="#dfe8ff"/>` + cast({ x: 540, y: 2300, s: 230, yaw: -.15, pal: { ...PRIYA, skin: '#a8a090', skinS: '#706a5c' }, bandage: 'r', expr: 'sad', pose: { rSh: [2.3, -.1], rEl: 1.3, lSh: [.1, .1], head: [.05, -.1] }, light: 1 }) + tint('#a0b0d0', .35) : `<rect x="260" y="510" width="560" height="740" fill="#080a10"/>`;
    for (let k = 0; k < 9; k++) o += `<path d="M260,${510 + k * 90} L820,${510 + k * 90 + 90}" stroke="#2a2e38" stroke-width="3"/><path d="M820,${510 + k * 90} L260,${510 + k * 90 + 90}" stroke="#2a2e38" stroke-width="3"/>`;
    o += `</g>` + (fl ? tint('#e8f0ff', .35, 'screen') : '');
    return [live(o, 1)];
  } },
  // 19 · ECU, the handle. It turns. Cut to black.
  { s: 84.5, e: 86.5, name: 'handle', cam: [[0, { z: 1.22, y: 40 }], [2, { z: 1.3, y: 50 }]], draw(lt) {
    const hd = sm(seg(lt, .3, 1.6)) * .9;
    return [live(doorHut(276, 1776, 2.4, N, { bulb: 0, leak: .8, handle: hd, feet: -10 }) + tint('#0a1a2a', .45) + (lt > 1.75 ? `<rect x="-400" y="-600" width="1900" height="3200" fill="#000"/>` : ''), 1)];
  } },
  // 20 · Dawn. The same roof, empty. The hut door stands open. The crows come back. End card.
  { s: 86.5, e: 92, name: 'dawn', cam: [[0, { z: 1.08, y: -60 }], [5.5, { z: 1.0, y: -200 }, x => x]], draw(lt) {
    const door = `<rect x="${880 - 51}" y="${1530 - 210}" width="102" height="210" fill="#0a0810"/>`;
    return [L('sky_dawn', .05), live(crows(560, 700, 7, 9, '#4a3a4a', lt), .1), L('far_dawn', .2), L('mid_dawn', .4), L('near_dawn', .7), L('roof_dawn', 1),
      live(doorHut(880, 1530, .3, A, { bulb: 0 }) + door, 1)];
  } },
];

// what is said, and when (the voice files are cut to fit; the edit reads this too)
const LINES = [
  { t: .5, who: 'dev', text: "Don't open the door." }, { t: 2.4, who: 'dev', text: 'No matter who knocks.' },
  { t: 14.0, who: 'dev', text: 'The night the lights went out, the whole city went quiet.' },
  { t: 58.0, who: 'dev', text: 'I made it to the roof. I bolted the door.' },
  { t: 68.6, who: 'priya', text: "Dev... please. It's me." },
  { t: 74.0, who: 'dev', text: 'She always let me win.' },
  { t: 88.2, who: 'dev', text: 'By morning, the door was open.' },
];
// sound cues for the score (seconds): hits, risers, knocks, the alarm, thunder
const CUES = {
  knock: [1.0, 1.35, 1.7, 3.3, 3.6, 3.9, 64.0, 64.3, 64.6, 66.0, 66.25, 66.5], blackout: 16.6, phoneDie: 21.1, alarm: 31.0,
  hits: [5.5, 28, 35, 46, 49.5 + .95, 57, 82.5], thunder: [61.5, 82.5, 83.2], whoosh: [42.5, 46.2, 52], door: 61.3, bolt: 81.0, cut: 86.25, title: 9,
};

return { FPS, camAt, LAYERS, SHOTS, LINES, CUES, END };
})();
const __stage = (() => {
const { W, H, DEFS } = __paint;
const { SHOTS, LAYERS, END, camAt } = __film;
const { drawMemory } = __pixel;
// Z3 · the stage. The baked layers live once in the DOM (so their PNGs are decoded once); each frame moves them with
// the parallax camera, re-orders them with the live SVG between them, draws the pixel memory on its canvas, and lays
// the title, grain, vignette and fades on top. Driven by HyperFrames' GSAP clock (index.html).

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), f = n => (+n).toFixed(2);
function boxOf(name) { const v = LAYERS[name]; return (v && v.box) || [-270, -480, 1620, 2880]; }
function layerMarkup() {   // static <image> per layer, written into index.html so the load event waits for them
  return Object.keys(LAYERS).map(n => { const [x, y, w, h] = boxOf(n), two = LAYERS[n].tile;
    return `<g id="L_${n}" style="display:none"><image href="assets/layers/${n}.png" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>${two ? `<image href="assets/layers/${n}.png" x="${x + w}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>` : ''}</g>`; }).join('');
}
const par = (d, cam, dx = 0, dy = 0) => `translate(${W / 2} ${H / 2}) scale(${f(1 + (cam.z - 1) * d)}) translate(${f(-W / 2 - cam.x * d + dx)} ${f(-H / 2 - cam.y * d + dy)})`;

function makeStage() {
  const world = document.getElementById('world'), dynDefs = document.getElementById('dyndefs'), over = document.getElementById('over'), px = document.getElementById('px'), pctx = px.getContext('2d');
  const layerG = {}; for (const n of Object.keys(LAYERS)) layerG[n] = document.getElementById('L_' + n);
  const pool = [];
  return function render(t) {
    const sh = SHOTS.find(s => t >= s.s && t < s.e) || SHOTS[SHOTS.length - 1], lt = t - sh.s, cam = camAt(sh.cam, lt);
    const items = sh.draw(lt, sh.e - sh.s, t, cam);
    for (const n in layerG) layerG[n].style.display = 'none';
    let di = 0, defs = '';
    world.setAttribute('transform', `rotate(${f(cam.r || 0)} ${W / 2} ${H / 2})`);
    for (const it of items) {
      if (it.L) { const g = layerG[it.L], [, , bw] = boxOf(it.L);
        const sx = it.scrollX ? -(it.scrollX % bw) : 0, sk = it.shake ? (Math.sin(t * 97) * it.shake) : 0;
        g.setAttribute('transform', par(it.d, cam, sx + sk, it.oy || 0)); g.style.display = '';
        if (it.sweep !== undefined) {   // blackout: the lit street survives only outside a growing circle from the vanishing point
          const r = it.sweep * 2200;
          defs += `<radialGradient id="swg" gradientUnits="userSpaceOnUse" cx="540" cy="880" r="${f(r + 160)}"><stop offset="${f(Math.max(0, r - 160) / (r + 160))}" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient><mask id="swm" maskUnits="userSpaceOnUse" x="-400" y="-600" width="1900" height="3200"><rect x="-400" y="-600" width="1900" height="3200" fill="url(#swg)"/></mask>`;
          g.setAttribute('mask', 'url(#swm)'); g.style.display = it.sweep >= 1 ? 'none' : '';
        } else g.removeAttribute('mask');
        world.appendChild(g);
      } else { let g = pool[di++]; if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); pool.push(g); }
        g.setAttribute('transform', par(it.d, cam)); g.innerHTML = it.svg; world.appendChild(g); }
    }
    for (let k = di; k < pool.length; k++) pool[k].innerHTML = '';
    dynDefs.innerHTML = defs;
    px.style.display = sh.pixel ? 'block' : 'none'; if (sh.pixel) drawMemory(pctx, lt, sh.e - sh.s);
    // overlay: title over the first wide, end card at dawn, dips to black, grain, vignette
    let o = '';
    const title = seg(t, 8.2, 9.8) * (1 - seg(t, 12.2, 12.9)), card = seg(t, 89.4, 90.6);
    if (title > 0) o += `<g opacity="${f(title)}"><text x="540" y="560" text-anchor="middle" font-family="Cinzel" font-size="118" letter-spacing="22" fill="#fff3dc" style="filter:drop-shadow(0 4px 24px rgba(60,20,10,.6))">ZERO NIGHT</text><text x="540" y="636" text-anchor="middle" font-family="Cinzel" font-size="30" letter-spacing="14" fill="#ffe2b8" opacity=".85">MUMBAI · THE NIGHT THE LIGHTS WENT OUT</text></g>`;
    if (card > 0) o += `<g opacity="${f(card)}"><text x="540" y="860" text-anchor="middle" font-family="Cinzel" font-size="108" letter-spacing="20" fill="#2a1c2c">ZERO NIGHT</text><text x="540" y="930" text-anchor="middle" font-family="Cinzel" font-size="28" letter-spacing="12" fill="#3a2a3a">SEASON ONE</text></g>`;
    const black = Math.max(1 - seg(t, 0, .4), seg(t, 72.3, 72.5) * (1 - seg(t, 72.5, 73.1)), seg(t, 78.8, 79) * (1 - seg(t, 79, 79.25)), (t >= 86.25 && t < 86.5) ? 1 : 0, seg(t, 91.3, 92));
    o += `<rect width="${W}" height="${H}" fill="url(#vig)"/><rect width="${W}" height="${H}" filter="url(#grainf)" opacity=".5" style="mix-blend-mode:overlay"/>`;
    if (black > 0) o += `<rect width="${W}" height="${H}" fill="#000" opacity="${f(black)}"/>`;
    over.innerHTML = `<defs><filter id="grainf" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="${Math.floor(t * 24) % 97}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .5 0"/></filter><radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient></defs>` + o;
  };
}

return { boxOf, layerMarkup, makeStage, END, DEFS };
})();
