// Paint helpers shared by every shot. Everything is seeded: the same call paints the same pixels.

export const DW = 1920, DH = 1040;

export function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const ease = k => k * k * (3 - 2 * k);
export const hex = h => h[0] === '#' ? [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] : h.match(/[\d.]+/g).slice(0, 3).map(Number);
export const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`; };
export const jit = (c, r, amt) => { const A = hex(c).map(v => clamp(Math.round(v + (r() - 0.5) * amt), 0, 255)); return `rgb(${A.join(',')})`; };
export const rgba = (c, a) => { const A = hex(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; };
// cheap smooth 1-D noise, deterministic
export const noise1 = (x, seed = 0) => { const i = Math.floor(x), f = x - i, h = n => { const s = Math.sin((n + seed * 131.7) * 127.1) * 43758.5453; return s - Math.floor(s); }; return lerp(h(i), h(i + 1), f * f * (3 - 2 * f)) * 2 - 1; };

export function layer(w = DW, h = DH) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

// An irregular lumpy blob: the basic brush dab.
export function blob(g, x, y, rx, ry, fill, r, lumps = 9, rough = 0.28) {
  const pts = [];
  for (let i = 0; i < lumps; i++) { const a = (i / lumps) * Math.PI * 2 + r() * 0.4, k = 1 - rough / 2 + r() * rough; pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  if (fill) g.fillStyle = fill;
  g.beginPath();
  for (let i = 0; i <= lumps; i++) { const p = pts[i % lumps], q = pts[(i + 1) % lumps], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; i === 0 ? g.moveTo(mx, my) : g.quadraticCurveTo(p[0], p[1], mx, my); }
  g.closePath(); g.fill();
}
// Short dry-brush strokes.
export function hatch(g, x0, y0, x1, y1, n, colors, r, len = 26, alpha = 0.35, tilt = 0.12, angle = 0) {
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()), l = len * (0.5 + r()), a = angle + (r() - 0.5) * tilt;
    g.globalAlpha = alpha * (0.4 + r() * 0.6); g.strokeStyle = colors[(r() * colors.length) | 0]; g.lineWidth = 1 + r() * 2.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.globalAlpha = 1;
}
// Re-dab a painted layer with its own colours: the brushy surface of a painting.
export function repaint(c, n, size, seed, y0 = 0, y1 = c.height) {
  const g = c.getContext('2d'), r = rng(seed), d = g.getImageData(0, 0, c.width, c.height).data;
  for (let i = 0; i < n; i++) {
    const x = (r() * c.width) | 0, y = (y0 + r() * (y1 - y0)) | 0, o = (y * c.width + x) * 4;
    if (d[o + 3] < 250) continue;
    const k = 1 + (r() - 0.5) * 0.14;
    blob(g, x, y, size * (0.4 + r()), size * (0.3 + r() * 0.6), `rgb(${Math.min(255, d[o] * k) | 0},${Math.min(255, d[o + 1] * k) | 0},${Math.min(255, d[o + 2] * k) | 0})`, r, 7, 0.6);
  }
}

// Cel shading: fill a path in shadow, the part facing the light (lx,ly offset) in light, outline it.
// path(g) must build the path (no fill).
export function cel(g, path, light, shadow, { lx = 18, ly = -14, line = '#3a3646', lw = 3, rim = null } = {}) {
  g.save(); path(g); g.clip();
  path(g); g.fillStyle = shadow; g.fill();
  g.translate(lx, ly); path(g); g.fillStyle = light; g.fill();
  if (rim) { g.translate(lx * 0.5, ly * 0.5); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.5; path(g); g.fillStyle = rim; g.lineWidth = 6; g.strokeStyle = rim; g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  g.restore();
  if (line) { g.save(); path(g); g.strokeStyle = line; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); g.restore(); }
}
// Painted surface wear inside the current clip: patches + scratches.
export function weather(g, x0, y0, x1, y1, r, { patches = 12, colors = ['#c76a46', '#8e6f5a', '#7fa7a0'], size = 30, cracks = 6, crack = 'rgba(50,40,50,0.5)' } = {}) {
  for (let i = 0; i < patches; i++) {
    const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()), s = size * (0.4 + r());
    g.globalAlpha = 0.55 + r() * 0.4; blob(g, x, y, s, s * (0.4 + r() * 0.5), colors[(r() * colors.length) | 0], r, 11, 0.7);
  }
  g.globalAlpha = 1; g.strokeStyle = crack; g.lineWidth = 1.6;
  for (let i = 0; i < cracks; i++) { let x = lerp(x0, x1, r()), y = lerp(y0, y1, r()); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * size * 1.6; y += (r() - 0.3) * size; g.lineTo(x, y); } g.stroke(); }
}
// A clump of moss/grass leaves: dabs from dark to light, lit from the top-right.
export function moss(g, x, y, s, r, { dark = '#3f6b3e', mid = '#7ea552', hi = '#c9d97a', n = 1, flowers = 0 } = {}) {
  // many small leaves in a dome: dark underneath, mid, lit on top-right. Leaf size stays small however big the clump.
  const lf = clamp(s * 0.12, 3, 10), k = Math.min(700, Math.round((s / lf) ** 2 * 0.55 * n));
  const pick = (top) => { const a = r() * 6.283, d = Math.sqrt(r()); let px = Math.cos(a) * d * s * 0.85, py = Math.sin(a) * d * s * 0.5; if (top) { py = -Math.abs(py) * 1.1; px = px * 0.85 + s * 0.08; } return [x + px, y + py]; };
  for (let i = 0; i < k; i++) { const [px, py] = pick(false); blob(g, px, py + lf * 0.6, lf * (0.8 + r() * 0.7), lf * (0.6 + r() * 0.5), jit(dark, r, 22), r, 7, 0.55); }
  for (let i = 0; i < k * 0.8; i++) { const [px, py] = pick(r() < 0.5); blob(g, px, py, lf * (0.7 + r() * 0.6), lf * (0.5 + r() * 0.5), jit(mid, r, 26), r, 7, 0.55); }
  for (let i = 0; i < k * 0.45; i++) { const [px, py] = pick(true); blob(g, px, py - lf * 0.5, lf * (0.5 + r() * 0.5), lf * (0.4 + r() * 0.4), jit(hi, r, 22), r, 7, 0.55); }
  for (let i = 0; i < flowers; i++) { const [fx, fy] = pick(true); const fr = clamp(lf * 0.45, 1.6, 4); g.fillStyle = r() < 0.6 ? '#f6f3ea' : '#c9b6e6'; for (let p = 0; p < 5; p++) { const a = p * 1.2566; g.beginPath(); g.arc(fx + Math.cos(a) * fr * 1.3, fy + Math.sin(a) * fr * 1.3, fr, 0, 7); g.fill(); } g.fillStyle = '#f3c84a'; g.beginPath(); g.arc(fx, fy, fr * 0.7, 0, 7); g.fill(); }
}
// Tall grass blades (foreground strip).
export function grass(g, x0, x1, base, h, r, { dark = '#12302a', mid = '#28533f', hi = '#5f8b4c', density = 1 } = {}) {
  const n = Math.round((x1 - x0) * 0.9 * density);
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n / (pass + 1); i++) {
    const x = lerp(x0, x1, r()), hh = h * (0.4 + r() * 0.8) * (1 - pass * 0.25), lean = (r() - 0.5) * hh * 0.5, w = 2 + r() * 4;
    g.fillStyle = jit([dark, mid, hi][pass], r, 18);
    g.beginPath(); g.moveTo(x - w, base + 4); g.quadraticCurveTo(x + lean * 0.3, base - hh * 0.6, x + lean, base - hh); g.quadraticCurveTo(x + lean * 0.3 + w * 0.5, base - hh * 0.5, x + w, base + 4); g.fill();
  }
}
// One puffy deciduous crown seen from far: a dome of small dabs, lit from the top.
export function crown(g, x, y, s, fog, r, { base = '#5f8f72', mid = '#a9c47e', hi = '#e8e39a', haze = '#efe1c0' } = {}) {
  const B = mix(base, haze, fog), Mi = mix(mid, haze, fog), Hi = mix(hi, '#f8ecca', fog);
  for (let i = 0; i < 14; i++) { const a = Math.PI * (1 + r()), d = s * (0.4 + r() * 0.55); blob(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 + s * 0.15, s * (0.28 + r() * 0.18), s * (0.24 + r() * 0.15), jit(B, r, 18), r); }
  for (let i = 0; i < 12; i++) { const a = Math.PI * (1.1 + r() * 0.8), d = s * (0.2 + r() * 0.5); blob(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 - s * 0.05, s * (0.2 + r() * 0.14), s * (0.17 + r() * 0.1), jit(Mi, r, 18), r); }
  for (let i = 0; i < 7; i++) { const a = Math.PI * (1.2 + r() * 0.6), d = s * (0.3 + r() * 0.35); blob(g, x + Math.cos(a) * d, y + Math.sin(a) * d - s * 0.12, s * (0.1 + r() * 0.08), s * (0.08 + r() * 0.06), jit(Hi, r, 12), r); }
}
// A crown seen from straight above: a round clump, light on the upper-right, dark rim.
export function crownTop(g, x, y, s, r, { dark = '#1f4a2f', mid = '#4f8a3f', hi = '#b9d36a' } = {}) {
  blob(g, x + s * 0.12, y + s * 0.14, s, s * 0.95, jit(dark, r, 14), r, 12, 0.35);
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = s * r() * 0.7; blob(g, x + Math.cos(a) * d, y + Math.sin(a) * d, s * (0.25 + r() * 0.2), s * (0.22 + r() * 0.18), jit(mid, r, 22), r); }
  for (let i = 0; i < 9; i++) { const a = -0.8 + (r() - 0.5) * 1.6, d = s * (0.2 + r() * 0.5); blob(g, x + Math.cos(a) * d, y + Math.sin(a) * d, s * (0.1 + r() * 0.12), s * (0.08 + r() * 0.1), jit(hi, r, 18), r); }
}
export function conifer(g, x, base, h, r, col = '#1d4a40') {
  const tiers = Math.round(h / 9), w = h * 0.22;
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers, y = base - u * h, half = w * (1 - u) ** 0.85 * (0.7 + r() * 0.6) + 5;
    for (let k = 0; k < 7; k++) { const sx = (r() - 0.5) * 2 * half; blob(g, x + sx, y + (r() - 0.5) * 8 + Math.abs(sx) * 0.15, 4 + r() * half * 0.35, 4 + r() * 5, jit(col, r, 16), r, 7, 0.6); }
    if (r() < 0.6) blob(g, x - half * 0.4 + (r() - 0.5) * 10, y - 4, 2 + half * 0.16, 2 + r() * 3, jit('#3d6d58', r, 18), r, 7, 0.6);
    if (r() < 0.3) blob(g, x + half * 0.5, y - 3, 2 + half * 0.1, 2 + r() * 2, jit('#6f8c5c', r, 18), r, 7, 0.6);
  }
  blob(g, x, base - h - 6, 4, 12, col, r, 7);
}
// A straight forest trunk: dark bark, sunlit right edge, ivy creeping up.
export function trunk(g, x, top, bottom, w, r, { bark = '#2e2a26', lit = '#6b5a45', fog = 0, haze = '#e9e2cc', ivy = 0.5 } = {}) {
  const B = mix(bark, haze, fog), L = mix(lit, haze, fog * 0.9);
  const path = c => { c.beginPath(); c.moveTo(x - w / 2, bottom); c.lineTo(x - w * 0.42, top); c.lineTo(x + w * 0.42, top); c.lineTo(x + w / 2 + w * 0.15, bottom); c.closePath(); };
  cel(g, path, L, B, { lx: -w * 0.55, ly: 0, line: fog > 0.5 ? null : mix('#16130f', haze, fog), lw: 1.5 });
  g.save(); path(g); g.clip();
  hatch(g, x - w / 2, top, x + w / 2, bottom, (bottom - top) / 6, [mix('#1b1815', haze, fog), mix('#7d6a52', haze, fog)], r, 18, 0.35, 0.2, Math.PI / 2);
  g.restore();
  if (ivy > 0) for (let y = top; y < bottom; y += 14) if (r() < ivy * (0.3 + 0.7 * (y - top) / (bottom - top))) blob(g, x + (r() - 0.5) * w * 0.9, y, 4 + r() * w * 0.12, 3 + r() * 5, jit(mix('#3f6a35', haze, fog), r, 26), r, 7, 0.5);
}
// Ivy/vine strands hanging from y0.
export function vine(g, x, y0, len, r, { col = '#2d5531', hi = '#7fa555', fog = 0, haze = '#e9e2cc' } = {}) {
  const C = mix(col, haze, fog), H = mix(hi, haze, fog);
  let px = x;
  for (let y = y0; y < y0 + len; y += 7) { px += (r() - 0.5) * 3; blob(g, px + (r() - 0.5) * 8, y, 3 + r() * 5, 2.5 + r() * 3, jit(r() < 0.75 ? C : H, r, 20), r, 7, 0.5); }
}
// A canopy of overhanging leaves along the top edge of the frame.
export function leafCanopy(g, x0, x1, y, depth, r, { dark = '#1d3f2c', mid = '#3f7440', hi = '#a6c766', fog = 0, haze = '#e9e2cc' } = {}) {
  for (let x = x0; x < x1; x += 22) for (let k = 0; k < 3; k++) {
    const yy = y + r() * depth;
    blob(g, x + (r() - 0.5) * 30, yy, 18 + r() * 30, 12 + r() * 18, jit(mix(dark, haze, fog), r, 16), r, 9, 0.5);
    if (r() < 0.5) blob(g, x + (r() - 0.5) * 30, yy - 8, 10 + r() * 16, 7 + r() * 9, jit(mix(mid, haze, fog), r, 20), r, 9, 0.5);
    if (r() < 0.2) blob(g, x + (r() - 0.5) * 20, yy - 12, 5 + r() * 8, 4 + r() * 5, jit(mix(hi, haze, fog), r, 20), r, 9, 0.5);
  }
}
// A strip of puffy cel-shaded cloud (pink-shadowed, cream-lit).
export function cloudStrip(g, x0, y0, len, th, r, { shade = '#a27a98', body = '#eccdb6', lit = '#f8e4cf' } = {}) {
  const n = Math.round(len / 7);
  for (const pass of [0, 1, 2]) {
    for (let i = 0; i < n; i++) {
      const u = i / n, x = x0 + u * len + (r() - 0.5) * 10;
      const hump = Math.sin(Math.PI * u) ** 0.6 * (0.6 + 0.4 * Math.sin(u * 17 + x0));
      const t = th * (0.3 + hump) * (0.7 + 0.6 * Math.abs(Math.sin(u * 23 + x0 * 0.1)));
      const y = y0 + Math.sin(u * 9 + y0) * 6 + (r() - 0.5) * 4;
      if (pass === 0) blob(g, x + 4, y + t * 0.4, 14 + r() * 16, t * 0.5, jit(shade, r, 24), r, 9, 0.6);
      if (pass === 1) blob(g, x, y - t * 0.05, 12 + r() * 16, t * 0.5, jit(body, r, 20), r, 9, 0.6);
      if (pass === 2 && r() < 0.3) blob(g, x, y - t * 0.3, 10 + r() * 14, t * 0.22, jit(lit, r, 12), r, 9, 0.6);
    }
    if (pass === 2) hatch(g, x0, y0 - th * 0.5, x0 + len, y0 + th * 0.7, len / 3, [lit, shade, body], r, 34, 0.5, 0.15);
  }
}
// A big billowing cloud bank (sea of clouds): stacked cel puffs.
export function cloudBank(g, x0, x1, top, bottom, r, { shade = '#c9a0a6', body = '#f6dcc4', lit = '#fff4e2', size = 60 } = {}) {
  for (let y = top; y < bottom; y += size * 0.45) for (let x = x0; x < x1; x += size * (0.6 + r() * 0.5)) {
    const s = size * (0.7 + r() * 0.7) * (1 + (y - top) / (bottom - top) * 0.6);
    blob(g, x + s * 0.12, y + s * 0.3, s, s * 0.55, jit(shade, r, 16), r, 13, 0.45);
    for (let k = 0; k < 5; k++) blob(g, x + (r() - 0.5) * s * 1.2, y - r() * s * 0.25, s * (0.35 + r() * 0.3), s * (0.28 + r() * 0.2), jit(body, r, 12), r, 11, 0.4);
    for (let k = 0; k < 3; k++) blob(g, x - s * 0.1 + (r() - 0.5) * s * 0.8, y - s * 0.3 - r() * s * 0.15, s * (0.18 + r() * 0.15), s * (0.12 + r() * 0.08), jit(lit, r, 10), r, 11, 0.4);
  }
}

// ---------- animated things, drawn per frame ----------

// Deterministic particle field: each particle i gets fixed randoms; fn(i, rand) draws it.
export function particles(n, seed, fn) { const r = rng(seed); for (let i = 0; i < n; i++) fn(i, [r(), r(), r(), r(), r(), r()]); }
// A falling, tumbling leaf.
export function leaf(g, x, y, s, rot, col) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, Math.abs(Math.cos(rot * 1.7)) * 0.8 + 0.2);
  g.fillStyle = col; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.6, s, 0); g.quadraticCurveTo(0, s * 0.6, -s, 0); g.fill(); g.restore();
}
// A small dark flying bird (silhouette) with flap phase.
export function flyer(g, x, y, s, flap, col = '#3c3530') {
  g.fillStyle = col; g.beginPath();
  g.moveTo(x - s * 1.6, y - flap * s); g.quadraticCurveTo(x - s * 0.6, y - s * 0.3, x, y + s * 0.25);
  g.quadraticCurveTo(x + s * 0.6, y - s * 0.3, x + s * 1.6, y - flap * s); g.quadraticCurveTo(x, y + s * 0.15, x - s * 1.6, y - flap * s); g.fill();
}
// The bluebird: perched (wing folded) or flying (wing angle w: -1 down … 1 up). Faces right if dir > 0.
export function bluebird(g, x, y, s, { dir = 1, fly = false, w = 0, hop = 0, tilt = 0 } = {}) {
  g.save(); g.translate(x, y - hop * s * 0.6); g.scale(dir * s / 40, s / 40); g.rotate(tilt);
  const line = '#1d2a3c';
  g.lineWidth = 2.2; g.strokeStyle = line; g.lineJoin = 'round';
  if (!fly) { g.strokeStyle = '#3a2c25'; g.beginPath(); g.moveTo(-4, 14); g.lineTo(-6, 26); g.moveTo(5, 14); g.lineTo(4, 26); g.stroke(); g.strokeStyle = line; }
  // tail
  g.fillStyle = '#2f5fa8'; g.beginPath(); g.moveTo(-18, 2); g.lineTo(-44, 10 + (fly ? -6 : 8)); g.lineTo(-40, 18 + (fly ? -6 : 8)); g.lineTo(-14, 10); g.closePath(); g.fill(); g.stroke();
  // body
  g.beginPath(); g.ellipse(0, 4, 22, 15, -0.15, 0, 7); g.fillStyle = '#f2efe6'; g.fill(); g.stroke();
  g.save(); g.beginPath(); g.ellipse(0, 4, 22, 15, -0.15, 0, 7); g.clip(); g.fillStyle = '#3b74c4'; g.beginPath(); g.ellipse(-4, -6, 26, 13, -0.2, 0, 7); g.fill(); g.restore();
  // head
  g.beginPath(); g.arc(16, -8, 11, 0, 7); g.fillStyle = '#3b74c4'; g.fill(); g.stroke();
  g.fillStyle = '#f2efe6'; g.beginPath(); g.arc(19, -4, 6, 0, 3.4); g.fill();
  g.fillStyle = '#10141c'; g.beginPath(); g.arc(20, -10, 2.4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(20.8, -10.8, 0.8, 0, 7); g.fill();
  g.fillStyle = '#e1a23a'; g.beginPath(); g.moveTo(26, -9); g.lineTo(34, -6); g.lineTo(26, -4); g.closePath(); g.fill();
  // wing
  g.fillStyle = '#2a5ea8';
  if (fly) { g.save(); g.translate(-2, -4); g.scale(1, w); g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(-20, -40, 6, -48); g.quadraticCurveTo(14, -24, 10, 0); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  else { g.beginPath(); g.ellipse(-6, 0, 16, 9, -0.25, 0, 7); g.fill(); g.stroke(); }
  g.restore();
}
// A rocket flame from (x,y) pointing at angle a, length L, width w; flicker 0..1.
export function flame(g, x, y, a, L, w, flick = 0) {
  g.save(); g.translate(x, y); g.rotate(a);
  const l = L * (0.9 + flick * 0.2);
  const outer = g.createLinearGradient(0, 0, l, 0);
  outer.addColorStop(0, 'rgba(255,250,220,1)'); outer.addColorStop(0.25, 'rgba(255,214,110,0.95)'); outer.addColorStop(0.7, 'rgba(245,150,60,0.6)'); outer.addColorStop(1, 'rgba(240,120,50,0)');
  g.fillStyle = outer; g.beginPath(); g.moveTo(0, -w / 2); g.quadraticCurveTo(l * 0.35, -w * 0.7, l, 0); g.quadraticCurveTo(l * 0.35, w * 0.7, 0, w / 2); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,240,0.95)'; g.beginPath(); g.moveTo(0, -w * 0.22); g.quadraticCurveTo(l * 0.2, -w * 0.25, l * 0.45, 0); g.quadraticCurveTo(l * 0.2, w * 0.25, 0, w * 0.22); g.closePath(); g.fill();
  g.restore();
}
// A cel-shaded dust puff (beige, lit top-right).
export function puff(g, x, y, s, r, alpha = 1, { shade = '#b39a86', body = '#d9c3a6', lit = '#f1dfc0' } = {}) {
  g.globalAlpha = alpha;
  blob(g, x + s * 0.1, y + s * 0.12, s, s * 0.8, shade, r, 10, 0.45);
  blob(g, x + s * 0.05, y - s * 0.02, s * 0.85, s * 0.65, body, r, 10, 0.45);
  blob(g, x + s * 0.25, y - s * 0.25, s * 0.45, s * 0.32, lit, r, 10, 0.45);
  g.globalAlpha = 1;
}
