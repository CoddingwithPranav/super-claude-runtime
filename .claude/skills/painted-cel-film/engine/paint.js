// Z3 · the painter (JS). Layers of hand-shaped vector paint with one colour script that blends dusk → night → dawn:
// skies with lit cloud rims, a Mumbai skyline (chawls, water tanks, a temple dome, high-rises), street lanes with shutters
// and signs, haze between depth planes, light shafts, rain and paper grain. Everything returns SVG strings; layers are
// built once per shot and moved by the camera.
export const W = 1080, H = 1920;
let GID = 0;
export const gid = p => (p || 'g') + (++GID);
export const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const f = n => (+n).toFixed(1);

// —— colour script ——
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mixc = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
export const SCRIPT = {
  dusk:  { sky: ['#3a4a78', '#b07a8a', '#f2a272', '#ffd9a0', '#ffe9c2'], far: '#c49a9a', mid: '#8a6a84', near: '#4a3a5a', ground: '#2b2236', haze: '#ffd2b0', win: '#ffd88a', cloud: ['#e9a6a0', '#ffd6b8', '#a87890'], light: '#fff0c8' },
  night: { sky: ['#070b1c', '#0f1834', '#1a2a48', '#25405a', '#2c4a5a'], far: '#2a3a56', mid: '#1c2842', near: '#11182a', ground: '#0c101c', haze: '#4a6a7a', win: '#ffc070', cloud: ['#1f2c48', '#4a6a8a', '#121a30'], light: '#bcd4ff' },
  dawn:  { sky: ['#34406e', '#8a6a9a', '#e0a0a0', '#ffd0b0', '#fff0d4'], far: '#b8a0b4', mid: '#7a6a8c', near: '#3e3656', ground: '#262036', haze: '#ffd8c8', win: '#ffe0a0', cloud: ['#e8b4b8', '#fff0dc', '#a888a8'], light: '#fff4dc' },
};
export function pal(a, b, k) {   // blend two colour-script states
  if (!b || k <= 0) return SCRIPT[a]; if (k >= 1) return SCRIPT[b];
  const A = SCRIPT[a], B = SCRIPT[b], o = {};
  for (const key in A) o[key] = Array.isArray(A[key]) ? A[key].map((c, i) => mixc(c, B[key][i], k)) : mixc(A[key], B[key], k);
  return o;
}

// —— shape helpers ——
export function wob(pts, seed, amp = 3, step = 28) {
  const r = rnd(seed), out = [];
  for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], n = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 0; k < n; k++) out.push([x0 + (x1 - x0) * k / n + (r() - .5) * 2 * amp, y0 + (y1 - y0) * k / n + (r() - .5) * 2 * amp]); }
  return out;
}
export function smooth(pts, close = true) {
  const n = pts.length; let s = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < (close ? n : n - 1); i++) { const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    s += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`; }
  return s + (close ? 'Z' : '');
}
export const poly = pts => 'M' + pts.map(p => f(p[0]) + ',' + f(p[1])).join(' L') + 'Z';
export function lin(stops, x2 = 0, y2 = 1) { const i = gid('lg'); return [i, `<linearGradient id="${i}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`]; }
export function rad(stops) { const i = gid('rg'); return [i, `<radialGradient id="${i}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`]; }

export const DEFS = `<defs>
  <filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .45  0 0 0 0 .4  0 0 0 .55 0"/></filter>
  <filter id="brush" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9"/></filter>
  <filter id="paint" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .05" numOctaves="3" seed="11" result="n"/><feColorMatrix in="n" values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .5 -.1"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="softer" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="50"/></filter>
  <filter id="glow" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>`;

// —— sky, clouds, light ——
export function sky(P, h = H) {
  const [i, d] = lin(P.sky.map((c, k) => [k / (P.sky.length - 1), c]));
  return `<defs>${d}</defs><rect x="-300" y="-300" width="${W + 600}" height="${h + 600}" fill="url(#${i})"/>`;
}
export function sun(x, y, r, col, core) { const [i, d] = rad([[0, core || '#fff6dc', 1], [.22, col, .85], [1, col, 0]]); return `<defs>${d}</defs><circle cx="${x}" cy="${y}" r="${r * 6.5}" fill="url(#${i})"/><circle cx="${x}" cy="${y}" r="${r}" fill="${core || '#fff4d8'}"/>`; }
export function moon(x, y, r) { const [i, d] = rad([[0, '#e8f0ff', .55], [1, '#9ab0d8', 0]]); return `<defs>${d}</defs><circle cx="${x}" cy="${y}" r="${r * 5}" fill="url(#${i})"/><circle cx="${x}" cy="${y}" r="${r}" fill="#f2f0e6"/><circle cx="${x + r * .3}" cy="${y - r * .2}" r="${r * .22}" fill="#dcdacc"/><circle cx="${x - r * .35}" cy="${y + r * .3}" r="${r * .15}" fill="#dcdacc"/>`; }
export function cloud(cx, cy, w, h, P, seed) {
  const [body, rim, shade] = P.cloud, r = rnd(seed); let o = '';
  const lobes = Array.from({ length: 8 }, () => [cx + (r() - .5) * w * .9, cy + (r() - .55) * h * .5, (.22 + r() * .22) * w]);
  o += `<path d="${smooth(wob([[cx - w * .55, cy + h * .2], [cx + w * .55, cy + h * .2], [cx + w * .45, cy + h * .42], [cx - w * .45, cy + h * .42]], seed, 6))}" fill="${shade}"/>`;
  for (const [x, y, rr] of lobes) o += `<path d="${smooth(wob(Array.from({ length: 16 }, (_, k) => [x + rr * Math.cos(k * Math.PI / 8) * 1.15, y + rr * .5 * Math.sin(k * Math.PI / 8)]), seed + Math.round(x), 4, 20))}" fill="${body}"/>`;
  for (const [x, y, rr] of lobes.slice(0, 5)) o += `<path d="${smooth(Array.from({ length: 11 }, (_, k) => [x + rr * Math.cos(Math.PI + k * Math.PI / 10), y - rr * .1 + rr * .42 * Math.sin(Math.PI + k * Math.PI / 10)]).concat([[x + rr * .7, y + rr * .04], [x - rr * .7, y + rr * .04]]))}" fill="${rim}" opacity=".7"/>`;
  return `<g filter="url(#brush)">${o}</g>`;
}
export function haze(y0, y1, col, a) { const [i, d] = lin([[0, col, 0], [.5, col, a], [1, col, 0]]); return `<defs>${d}</defs><rect x="-300" y="${y0}" width="${W + 600}" height="${y1 - y0}" fill="url(#${i})"/>`; }
export function shafts(x, y, n, len, col, a, seed, spread = 1.2) {
  const r = rnd(seed); let o = '';
  for (let k = 0; k < n; k++) { const ang = Math.PI / 2 + (r() - .5) * spread, w = 30 + 90 * r(), x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    const [i, d] = lin([[0, col, a * (.4 + .6 * r())], [1, col, 0]]); o += `<defs>${d}</defs><path d="${poly([[x, y], [x2 - w, y2], [x2 + w, y2]])}" fill="url(#${i})" filter="url(#soft)"/>`; }
  return `<g style="mix-blend-mode:screen">${o}</g>`;
}
export const grain = (op = .3) => `<rect x="0" y="0" width="${W}" height="${H}" filter="url(#paper)" opacity="${op}" style="mix-blend-mode:multiply"/>`;
export function vignette(a = .55) { const [i, d] = rad([[.55, '#000', 0], [1, '#000', a]]); return `<defs>${d}</defs><rect width="${W}" height="${H}" fill="url(#${i})"/>`; }

// —— the city ——
export function skyline(y, seed, col, win, k = 1, opts = {}) {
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
export function cables(y, seed, col, n = 4, sag = 70) {
  const r = rnd(seed); let o = '';
  for (let k = 0; k < n; k++) { const a = y + (r() - .5) * 160, b = y + (r() - .5) * 160; o += `<path d="M-60,${f(a)} Q${f(W / 2 + (r() - .5) * 400)},${f(Math.max(a, b) + sag + r() * 60)} ${W + 60},${f(b)}" fill="none" stroke="${col}" stroke-width="${(2 + r() * 2).toFixed(1)}"/>`; }
  return o;
}
export function crows(cx, cy, n, seed, col, t = 0) {
  const r = rnd(seed); let o = '';
  for (let k = 0; k < n; k++) { const s = .6 + r() * .6, x = cx + (r() - .5) * 520 + t * (20 + 30 * r()), y = cy + (r() - .5) * 240, fl = Math.sin(t * 9 + k) * 6 * s;
    o += `<path d="M${f(x - 14 * s)},${f(y + fl)} Q${f(x - 6 * s)},${f(y - 6 * s)} ${f(x)},${f(y)} Q${f(x + 6 * s)},${f(y - 6 * s)} ${f(x + 14 * s)},${f(y + fl)}" fill="none" stroke="${col}" stroke-width="${f(2.6 * s)}" stroke-linecap="round"/>`; }
  return o;
}
// a street-level Mumbai lane: two facades in one-point perspective, shutters, signs, cables, a lamp
export function lane(P, vy, seed, opts = {}) {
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
export function doorHut(x, y, k, P, o2 = {}) {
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
export function rainSvg(t, n = 160, a = .35, slant = -12, col = '#d8e2f0') {
  const fr = Math.floor(t * 30); let o = '';
  for (let i = 0; i < n; i++) { const h1 = Math.sin(i * 12.9898) * 43758.5453 % 1, h2 = Math.sin(i * 78.233) * 12345.678 % 1, h3 = Math.abs(Math.sin(i * 3.7 + fr * .13));
    const x = Math.abs(h1) * (W + 200) - 100, y = ((Math.abs(h2) * H + t * 2600 * (.8 + .4 * h3)) % (H + 200)) - 100, L = 40 + 60 * Math.abs(h1 * h2);
    o += `<path d="M${f(x)},${f(y)} l${f(slant)},${f(L)}" stroke="${col}" stroke-width="${(1 + h3 * 1.4).toFixed(1)}" opacity="${(a * (.4 + .6 * h3)).toFixed(2)}"/>`; }
  return o;
}
