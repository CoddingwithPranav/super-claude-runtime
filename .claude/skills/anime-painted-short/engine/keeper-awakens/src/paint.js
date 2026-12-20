// ───────────────────────── background painting: gouache, painted once at load ─────────────────────────
// Every background is built from brush dabs on its own canvas, then "repainted" with its own colours so
// the surface carries brush marks. Layers keep a world rect so the camera can parallax them.
function Layer(x, y, w, h, p = 1) { const c = makeCanvas(w, h); c.wx = x; c.wy = y; c.p = p; c.g = c.getContext('2d'); return c; }

// foliage: a clump of leafy dabs, dark core, lit side toward the light, broken leafy edge
function foliage(g, x, y, rx, ry, P, r, L = [0.6, -0.8], n = 1) {
  const [dark, mid, lit, hi] = P;
  const k = Math.max(4, Math.round((rx * ry) / 260 * n));
  for (let i = 0; i < k; i++) { const a = r() * 6.283, d = Math.sqrt(r()); blob(g, x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, rx * (0.16 + r() * 0.14), ry * (0.14 + r() * 0.12), jit(dark, r, 14), r, 9, 0.5); }
  // leafy edge: small dabs at the rim
  for (let i = 0; i < k * 0.8; i++) { const a = r() * 6.283; blob(g, x + Math.cos(a) * rx * (0.9 + r() * 0.15), y + Math.sin(a) * ry * (0.9 + r() * 0.15), 3 + r() * rx * 0.06, 2 + r() * ry * 0.05, jit(dark, r, 14), r, 6, 0.6); }
  for (let i = 0; i < k * 0.9; i++) { const a = r() * 6.283, d = Math.sqrt(r()); const px = x + Math.cos(a) * rx * d * 0.85, py = y + Math.sin(a) * ry * d * 0.85; const lk = (Math.cos(a) * L[0] + Math.sin(a) * L[1]) * d; if (lk < -0.1) continue; blob(g, px + L[0] * rx * 0.08, py + L[1] * ry * 0.08, rx * (0.1 + r() * 0.1), ry * (0.08 + r() * 0.08), jit(mid, r, 16), r, 8, 0.5); }
  for (let i = 0; i < k * 0.6; i++) { const a = r() * 6.283, d = Math.sqrt(r()); const lk = (Math.cos(a) * L[0] + Math.sin(a) * L[1]) * d; if (lk < 0.25) continue; blob(g, x + Math.cos(a) * rx * d * 0.85, y + Math.sin(a) * ry * d * 0.85, rx * (0.05 + r() * 0.07), ry * (0.04 + r() * 0.05), jit(lit, r, 14), r, 7, 0.5); }
  if (hi) for (let i = 0; i < k * 0.25; i++) { const a = r() * 6.283, d = Math.sqrt(r()); const lk = (Math.cos(a) * L[0] + Math.sin(a) * L[1]) * d; if (lk < 0.5) continue; blob(g, x + Math.cos(a) * rx * d * 0.9, y + Math.sin(a) * ry * d * 0.9, 2 + rx * 0.03, 1.5 + ry * 0.02, jit(hi, r, 10), r, 6, 0.5); }
}
// a tree trunk with bark strokes; lit edge toward the sun, moss on the shaded side, roots flaring
function trunk(g, x, y0, y1, w, P, r, lean = 0, roots = true) {
  const [dark, mid, lit, moss] = P, segs = 18, pts = [];
  for (let i = 0; i <= segs; i++) { const u = i / segs; pts.push([x + lean * u * (y1 - y0) * 0.1 + Math.sin(u * 5 + x) * w * 0.08, lerp(y0, y1, u), w * (0.85 + u * 0.3 + (roots ? smooth(0.85, 1, u) * 0.9 : 0))]); }
  g.fillStyle = dark; g.beginPath();
  pts.forEach(([px, py, pw], i) => i ? g.lineTo(px - pw / 2, py) : g.moveTo(px - pw / 2, py));
  for (let i = segs; i >= 0; i--) g.lineTo(pts[i][0] + pts[i][2] / 2, pts[i][1]);
  g.closePath(); g.fill();
  // body + lit edge as hard cel-like bands, then bark strokes
  for (const [col, from, to] of [[mid, -0.25, 0.5], [lit, 0.22, 0.48]]) {
    g.fillStyle = col; g.beginPath();
    pts.forEach(([px, py, pw], i) => i ? g.lineTo(px + pw * from, py) : g.moveTo(px + pw * from, py));
    for (let i = segs; i >= 0; i--) g.lineTo(pts[i][0] + pts[i][2] * to, pts[i][1]);
    g.closePath(); g.fill();
  }
  g.lineCap = 'round';
  for (let i = 0; i < (y1 - y0) * w / 160; i++) {
    const u = r(), k = Math.floor(u * segs), [px, py, pw] = pts[k], off = (r() - 0.5) * pw * 0.9;
    g.strokeStyle = r() < 0.6 ? rgba(dark, 0.6) : rgba(off > pw * 0.15 ? lit : mid, 0.7); g.lineWidth = 1 + r() * 2.5;
    g.beginPath(); g.moveTo(px + off, py); g.lineTo(px + off + (r() - 0.5) * 3, py + 10 + r() * 40); g.stroke();
  }
  if (moss) for (let i = 0; i < (y1 - y0) / 18; i++) { const u = 0.3 + r() * 0.7, [px, py, pw] = pts[Math.floor(u * segs)]; blob(g, px - pw * (0.2 + r() * 0.25), py, pw * (0.08 + r() * 0.14), 4 + r() * 12, jit(moss, r, 18), r, 7, 0.6); }
  if (roots) for (let k = 0; k < 4; k++) { const s = k < 2 ? -1 : 1, rx = x + s * w * (0.5 + r() * 0.6); g.fillStyle = k % 2 ? mid : dark; g.beginPath(); g.moveTo(x + s * w * 0.2, y1 - w * 0.6); g.quadraticCurveTo(rx, y1 - w * 0.3, rx + s * w * (0.4 + r() * 0.5), y1 + 4); g.lineTo(x, y1 + 4); g.closePath(); g.fill(); }
}
// fern: a fan of arching fronds with pinnae
function fern(g, x, y, s, P, r, spread = 1.8, n = 7, L = [0.6, -0.8]) {
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * spread + (r() - 0.5) * 0.2, len = s * (0.7 + r() * 0.4);
    const bend = (i / (n - 1) - 0.5) * 1.2;
    const pts = []; for (let k = 0; k <= 10; k++) { const u = k / 10, aa = a + bend * u * u; pts.push([x + Math.cos(a) * len * u + Math.cos(aa) * len * 0.1 * u, y + Math.sin(a) * len * u + u * u * len * 0.35]); }
    const lit = Math.cos(a) * L[0] + Math.sin(a) * L[1] > 0.2;
    g.strokeStyle = P[0]; g.lineWidth = 2; g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.stroke();
    for (let k = 1; k < 10; k++) {
      const [px, py] = pts[k], [qx, qy] = pts[k + 1], dx = qx - px, dy = qy - py, dl = Math.hypot(dx, dy) || 1, pl = s * 0.13 * Math.sin(Math.PI * k / 10) + 2;
      for (const sd of [-1, 1]) { g.fillStyle = jit(lit && sd > 0 ? P[2] : P[1], r, 14); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px - dy / dl * pl * sd * 0.6 + dx * 0.6, py + dx / dl * pl * sd * 0.6 + dy * 0.6, px - dy / dl * pl * sd + dx * 1.2, py + dx / dl * pl * sd + dy * 1.2); g.quadraticCurveTo(px + dx * 0.8, py + dy * 0.8, px, py); g.fill(); }
    }
  }
}
function grassField(g, x0, x1, y0, y1, n, P, r, h = 20, lean = 0.2) {
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, r()), y = lerp(y0, y1, r() ** 0.7), hh = h * (0.5 + r()) * (0.6 + (y - y0) / (y1 - y0 + 1) * 0.8), a = -Math.PI / 2 + (r() - 0.5) * 0.6 + lean;
    g.strokeStyle = jit(P[(r() * P.length) | 0], r, 18); g.lineWidth = 1.2 + r() * 2.2;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * hh * 0.5, y + Math.sin(a) * hh * 0.5, x + Math.cos(a + 0.2) * hh, y + Math.sin(a + 0.2) * hh); g.stroke();
  }
}
function wash(g, x, y, w, h, stops, vertical = true) {
  const gr = vertical ? g.createLinearGradient(0, y, 0, y + h) : g.createLinearGradient(x, 0, x + w, 0);
  stops.forEach(([k, c]) => gr.addColorStop(k, c)); g.fillStyle = gr; g.fillRect(x, y, w, h);
}
function glowAt(g, x, y, r0, r1, col, a) {
  const gr = g.createRadialGradient(x, y, r0, x, y, r1); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(x - r1, y - r1, r1 * 2, r1 * 2);
}
// a big sunrise cumulus: shaded belly, warm lit crown, painted with dabs
function cumulus(g, x, y, w, h, r, C) {
  const pts = [];
  for (let i = 0; i < w / 9; i++) { const u = r(), hump = Math.sin(Math.PI * u) ** 0.7; pts.push([x + (u - 0.5) * w, y - hump * h * (0.3 + r() * 0.7), 14 + hump * h * (0.25 + r() * 0.35)]); }
  for (const [px, py, s] of pts) blob(g, px, py + s * 0.35, s * 1.1, s * 0.7, jit(C[0], r, 16), r, 10, 0.4);
  for (const [px, py, s] of pts) blob(g, px + s * 0.1, py, s * 0.95, s * 0.62, jit(C[1], r, 16), r, 10, 0.4);
  for (const [px, py, s] of pts) if (r() < 0.75) blob(g, px + s * 0.25, py - s * 0.28, s * 0.6, s * 0.36, jit(C[2], r, 12), r, 10, 0.45);
  for (const [px, py, s] of pts) if (r() < 0.4) blob(g, px + s * 0.35, py - s * 0.42, s * 0.3, s * 0.16, jit(C[3], r, 8), r, 8, 0.5);
  hatch(g, x - w * 0.55, y - 6, x + w * 0.55, y + 22, w / 4, [C[0], C[1]], r, 40, 0.5, 0.08, 2.5);
}
function mistBand(w, h, seed, col, n = 220, ry = [10, 30]) {
  const c = makeCanvas(w, h), g = c.getContext('2d'), r = rng(seed);
  for (let i = 0; i < n; i++) { g.globalAlpha = 0.05 + r() * 0.1; blob(g, r() * w, h * (0.2 + r() * 0.6), 80 + r() * 220, lerp(ry[0], ry[1], r()), col, r, 10, 0.4); }
  g.globalAlpha = 1; return c;
}

// ── palettes: the morning light ──
const FOL = {
  far: ['#9fb7a6', '#b9cbae', '#d8dcb6', '#efe5c2'],
  mid: ['#47705c', '#6f9467', '#a8bd73', '#d9d488'],
  near: ['#1f3f35', '#2f5643', '#557a4c', '#94a85a'],
  dark: ['#14302b', '#1e3f36', '#335a45', '#6c8a50'],
};
const BARK = {
  far: ['#9aa79e', '#b3bba8', '#d6d3b4', '#a9b89c'],
  mid: ['#4a4a4e', '#6e665e', '#b39a72', '#5d7a52'],
  near: ['#241f24', '#3c3436', '#7d6550', '#355a3e'],
};

// ═════ BG: dawn valley (shot 1) ═════
function paintValley() {
  const L = {};
  { const c = L.sky = Layer(-200, -100, 2320, 1100, 0.05), g = c.g, r = rng(11);
    wash(g, 0, 0, c.width, c.height, [[0, '#7d93a6'], [0.22, '#a9b7b8'], [0.42, '#e8d6b8'], [0.62, '#f9e3b0'], [0.8, '#f8d091'], [1, '#f4d6a6']]);
    hatch(g, 0, 0, c.width, 260, 1200, ['#8ea2b0', '#b3c1bf', '#97a8b4'], r, 120, 0.18, 0.04, 2.5);
    hatch(g, 0, 240, c.width, 760, 2000, ['#f7e3bd', '#efd0aa', '#fbe9c6', '#eec79a'], r, 130, 0.16, 0.04, 2.5);
    glowAt(g, 1560, 640, 20, 520, '#fff4d2', 0.75);
  }
  { const c = L.clouds = Layer(-260, -60, 2500, 700, 0.12), g = c.g, r = rng(23), C = ['#a98aa6', '#e2bfb3', '#f6d8b8', '#fff1d8'];
    for (const [x, y, w, h] of [[300, 190, 520, 60], [900, 130, 700, 70], [1660, 210, 640, 64], [520, 340, 480, 34], [1300, 330, 600, 40], [2150, 120, 420, 50], [60, 90, 360, 40]]) cumulus(g, x, y, w, h, r, C);
  }
  { const c = L.ridge = Layer(-200, 380, 2320, 360, 0.2), g = c.g, r = rng(31);
    // far blue mountain ridge under the haze
    g.fillStyle = '#b6b6c8'; g.beginPath(); g.moveTo(0, 360);
    for (let x = 0; x <= c.width; x += 12) g.lineTo(x, 190 - Math.sin(x * 0.003 + 1) * 60 - Math.sin(x * 0.011) * 18 - (r() - 0.5) * 6 - smooth(1300, 1800, x) * 40 + smooth(1900, 2300, x) * 50);
    g.lineTo(c.width, 360); g.closePath(); g.fill();
    hatch(g, 0, 120, c.width, 360, 2400, ['#c9c7d6', '#a9abc0', '#d8d2d8', '#bfbad0'], r, 26, 0.4, 0.4, 2);
    g.globalCompositeOperation = 'source-atop'; wash(g, 0, 100, c.width, 260, [[0, 'rgba(250,236,214,0.1)'], [1, 'rgba(250,236,214,0.85)']]); g.globalCompositeOperation = 'source-over';
  }
  { const c = L.far = Layer(-220, 560, 2360, 360, 0.35), g = c.g, r = rng(41);
    for (let row = 0; row < 5; row++) { g.fillStyle = mix(FOL.far[1], '#f4e6c8', 0.42 - row * 0.08); g.fillRect(0, 90 + row * 46, c.width, 360); for (let x = -40; x < c.width + 40; x += 30 + r() * 26) foliage(g, x, 80 + row * 46 + (r() - 0.5) * 20, 44 + r() * 30, 26 + r() * 14, FOL.far.map(cc => mix(cc, '#f4e6c8', 0.42 - row * 0.08)), r, [0.6, -0.8], 2.2); }
    repaint(c, 16000, 8, 42, 40, 360);
  }
  { const c = L.mid = Layer(-260, 700, 2440, 400, 0.6), g = c.g, r = rng(51);
    for (let row = 0; row < 4; row++) { g.fillStyle = mix(FOL.mid[0], '#efe0bc', 0.25 - row * 0.08); g.fillRect(0, 140 + row * 64, c.width, 400); for (let x = -40; x < c.width + 40; x += 46 + r() * 36) foliage(g, x, 90 + row * 64 + (r() - 0.5) * 26, 66 + r() * 40, 42 + r() * 18, FOL.mid.map(cc => mix(cc, '#efe0bc', 0.25 - row * 0.08)), r, [0.7, -0.7], 2); }
    repaint(c, 16000, 8, 52, 30, 400);
  }
  { const c = L.near = Layer(-320, 760, 2560, 360, 1.0), g = c.g, r = rng(61);
    // dark conifer silhouettes, lit on the sun side
    for (let x = 0; x < c.width; x += 40 + r() * 90) {
      const base = 340, h = 120 + r() * 140 + (x > 1700 ? 80 : 0);
      for (let k = 0; k < h / 8; k++) { const u = k / (h / 8), y = base - u * h, half = h * 0.22 * (1 - u) ** 0.85 + 4; for (let j = 0; j < 4; j++) blob(g, x + (r() - 0.5) * 2 * half, y + (r() - 0.5) * 6, 4 + r() * half * 0.4, 3 + r() * 5, jit(FOL.dark[0], r, 10), r, 7, 0.6); if (r() < 0.55) blob(g, x + half * 0.45, y - 3, 2 + half * 0.2, 2 + r() * 3, jit(FOL.dark[2], r, 14), r, 6, 0.6); }
    }
    g.globalCompositeOperation = 'destination-over'; for (let x = 0; x < c.width; x += 30) foliage(g, x, 300 + (r() - 0.5) * 20, 60, 40, FOL.near, r, [0.6, -0.8], 1.4);
    g.fillStyle = FOL.dark[0]; g.fillRect(0, 290, c.width, 80); g.globalCompositeOperation = 'source-over';
  }
  L.mistA = Object.assign(mistBand(2600, 140, 71, '#fdf2dc', 260), { wx: -300, wy: 640, p: 0.45 });
  L.mistB = Object.assign(mistBand(2700, 160, 73, '#f7ecd2', 220), { wx: -300, wy: 800, p: 0.7 });
  return L;
}

// ═════ BG: the clearing where it knelt (shots 2, 8, 10) ═════
// World: robot ground at y=912, x=990. Light from the upper right. Values: glowing haze far,
// mid-green trunks with gold edges, deep blue-green framing near.
function branch(g, x, y, len, ang, w, col, r, depth = 0) {
  const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
  g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = w;
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(lerp(x, ex, 0.5) + (r() - 0.5) * len * 0.2, lerp(y, ey, 0.5) - len * 0.08, ex, ey); g.stroke();
  if (depth < 2) for (let i = 0; i < 2; i++) branch(g, lerp(x, ex, 0.5 + r() * 0.5), lerp(y, ey, 0.5 + r() * 0.5), len * (0.45 + r() * 0.2), ang + (r() - 0.5) * 1.2, w * 0.55, col, r, depth + 1);
}
function paintClearing() {
  const L = {};
  { const c = L.back = Layer(-300, -150, 2520, 1240, 0.25), g = c.g, r = rng(101);
    wash(g, 0, 0, c.width, c.height, [[0, '#c9d4ae'], [0.3, '#ece3bc'], [0.55, '#fbe8bb'], [0.75, '#e8e2b6'], [1, '#bcc89c']]);
    glowAt(g, 1720, 380, 40, 1000, '#fffae6', 1);
    for (let i = 0; i < 34; i++) { const x = r() * c.width, w = 10 + r() * 22; trunk(g, x, -50, 960 + r() * 140, w, BARK.far.map(cc => mix(cc, '#f6eed6', 0.45 + r() * 0.25 + smooth(1000, 2400, x) * 0.2)), r, (r() - 0.5) * 0.6, false); }
    for (let i = 0; i < 50; i++) foliage(g, r() * c.width, r() * 340 - 30, 100 + r() * 140, 60 + r() * 60, FOL.far.map(cc => mix(cc, '#f6edd4', 0.4)), r, [0.6, -0.8], 0.6);
    repaint(c, 16000, 9, 102);
    wash(g, 0, 640, c.width, 600, [[0, 'rgba(246,236,206,0)'], [0.35, 'rgba(246,236,206,0.6)'], [1, 'rgba(206,214,170,0.7)']]);
  }
  { const c = L.far = Layer(-320, -180, 2560, 1260, 0.45), g = c.g, r = rng(105);
    // a second, bluer row of trunks, still in the haze
    for (let i = 0; i < 18; i++) { const x = r() * c.width, w = 22 + r() * 30; if (Math.abs(x - 1300) < 220) continue; trunk(g, x, -40, 1040 + r() * 60, w, BARK.mid.map(cc => mix(mix(cc, '#9fb6ae', 0.5), '#eee6c8', 0.42)), r, (r() - 0.5) * 0.4, false); }
    for (let i = 0; i < 40; i++) foliage(g, r() * c.width, r() * 300 - 40, 120 + r() * 120, 70 + r() * 60, FOL.mid.map(cc => mix(mix(cc, '#9fbfae', 0.3), '#efe6c6', 0.45)), r, [0.6, -0.8], 0.6);
    for (let x = -40; x < c.width + 40; x += 50 + r() * 60) foliage(g, x, 1060 + (r() - 0.5) * 20, 70 + r() * 50, 40 + r() * 16, FOL.mid.map(cc => mix(cc, '#e8e0bc', 0.4)), r, [0.6, -0.8], 0.8);
    repaint(c, 12000, 8, 106);
  }
  { const c = L.mid = Layer(-340, -200, 2600, 1300, 0.65), g = c.g, r = rng(111);
    // the clearing's ring of old trees: thick, branching, lit gold on the right
    for (const [x, w] of [[120, 80], [330, 46], [560, 60], [1560, 54], [1720, 90], [1960, 50], [2180, 70], [2440, 96], [860, 30], [1340, 26]]) {
      const P = BARK.mid.map(cc => mix(cc, '#d9cfae', 0.18));
      for (let k = 0; k < 4; k++) branch(g, x + (r() - 0.5) * w * 0.3, 140 + r() * 380, 100 + r() * 160, -Math.PI / 2 + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7), w * 0.3, P[0], r);
      trunk(g, x, -40, 1110 + r() * 20, w, P, r, (r() - 0.5) * 0.3);
    }
    // canopy: heavy masses across the top with dark undersides
    for (let i = 0; i < 70; i++) { const x = r() * c.width, y = r() * 380 - 60; foliage(g, x, y, 120 + r() * 130, 70 + r() * 70, FOL.mid.map(cc => mix(cc, '#e6dcb8', 0.12)), r, [0.65, -0.75], 0.8); }
    for (let i = 0; i < 26; i++) { const x = r() * c.width, y = 300 + r() * 160; if (Math.abs(x - 1300) < 400) continue; foliage(g, x, y, 90 + r() * 80, 50 + r() * 40, FOL.mid.map(cc => mix(cc, '#e6dcb8', 0.08)), r, [0.65, -0.75], 0.8); }
    // undergrowth at the edge of the clearing: bushes and ferns
    for (let x = -40; x < c.width + 40; x += 46 + r() * 50) foliage(g, x, 1100 + (r() - 0.5) * 34, 70 + r() * 60, 40 + r() * 24, FOL.mid, r, [0.65, -0.75], 0.9);
    for (let i = 0; i < 16; i++) fern(g, r() * c.width, 1150, 90 + r() * 70, [FOL.mid[0], FOL.mid[1], FOL.mid[2]], r, 2.2, 8);
    repaint(c, 18000, 7, 112);
  }
  { const c = L.ground = Layer(-400, 840, 2720, 460, 1.0), g = c.g, r = rng(121);
    wash(g, 0, 0, c.width, c.height, [[0, '#9fb571'], [0.18, '#86a25e'], [0.5, '#5f7f4c'], [1, '#3b5a3e']]);
    // tree shadows lying across the moss, and pools of sun between them
    g.globalAlpha = 0.5; for (let i = 0; i < 14; i++) { const x = r() * c.width; g.fillStyle = '#3e5c48'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 50 + r() * 60, 0); g.lineTo(x - 300 - r() * 200, c.height); g.lineTo(x - 380 - r() * 260, c.height); g.closePath(); g.fill(); }
    g.globalAlpha = 0.65; for (let i = 0; i < 70; i++) blob(g, lerp(1100, 2500, r()), lerp(20, 200, r()), 70 + r() * 140, 12 + r() * 22, jit('#d8d886', r, 20), r, 9, 0.5); g.globalAlpha = 1;
    grassField(g, 0, c.width, 0, c.height, 12000, ['#5e8550', '#7fa25e', '#a6bd6c', '#3f6444', '#c9cc7a', '#4c6e4a'], r, 18, 0.1);
    for (let i = 0; i < 120; i++) { g.fillStyle = r() < 0.7 ? '#f6f0e0' : '#efd27a'; const x = r() * c.width, y = 30 + r() * 400; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 2.6, y + Math.sin(k * 1.26) * 2.6, 2, 0, 6.283); g.fill(); } }
    repaint(c, 10000, 7, 122);
  }
  { // foreground framing: big dark trunks left and right, a heavy bough across the top, ferns below
    const c = L.fg = Layer(-500, -260, 2920, 1620, 1.6), g = c.g, r = rng(131);
    trunk(g, 200, -100, 1640, 170, BARK.near, r, 0.25); trunk(g, 2720, -100, 1640, 210, BARK.near, r, -0.2); trunk(g, 2420, -100, 1640, 64, BARK.near, r, 0.1);
    for (let i = 0; i < 30; i++) { const x = r() < 0.5 ? r() * 900 : 2000 + r() * 920; foliage(g, x, r() * 300 - 80, 150 + r() * 150, 100 + r() * 70, FOL.near, r, [0.6, -0.8], 0.8); }
    for (let i = 0; i < 16; i++) foliage(g, 700 + r() * 1500, -110 + r() * 80, 170 + r() * 120, 60 + r() * 40, FOL.near, r, [0.6, -0.8], 0.8);
    for (let i = 0; i < 11; i++) fern(g, 20 + r() * 700, 1640, 240 + r() * 180, [FOL.near[0], FOL.near[1], FOL.near[2]], r, 2.2, 9);
    for (let i = 0; i < 10; i++) fern(g, 2250 + r() * 640, 1640, 240 + r() * 180, [FOL.near[0], FOL.near[1], FOL.near[2]], r, 2.2, 9);
    repaint(c, 9000, 7, 132);
  }
  L.mistA = Object.assign(mistBand(2900, 300, 141, '#fbf2dc', 320, [20, 54]), { wx: -400, wy: 700, p: 0.5 });
  L.mistB = Object.assign(mistBand(3000, 220, 143, '#f8efd8', 240, [14, 40]), { wx: -500, wy: 880, p: 0.95 });
  return L;
}

// ═════ BG: soft forest behind the close-ups (shots 3–6, 9) ═════
function paintSoft() {
  // an out-of-focus forest: the same painting language, then softened like a background behind a close-up
  const L = {}, c = makeCanvas(2320, 1320), g = c.getContext('2d'), r = rng(201);
  wash(g, 0, 0, c.width, c.height, [[0, '#c3cf9e'], [0.35, '#eee2b4'], [0.6, '#cdd39c'], [1, '#5f7f52']]);
  glowAt(g, 1560, 260, 40, 900, '#fff6dc', 1);
  for (let i = 0; i < 14; i++) { const x = r() * c.width, w = 40 + r() * 60; trunk(g, x, -80, 1340, w, BARK.mid.map(cc => mix(cc, '#e8dcbc', 0.25 + smooth(900, 2200, x) * 0.35)), r, (r() - 0.5) * 0.4, false); }
  for (let i = 0; i < 40; i++) { const x = r() * c.width, y = r() * 520 - 60; foliage(g, x, y, 130 + r() * 150, 80 + r() * 80, FOL.mid.map(cc => mix(cc, '#efe2bc', 0.2 + smooth(900, 2200, x) * 0.3)), r, [0.6, -0.8], 0.6); }
  for (let i = 0; i < 30; i++) { const x = r() * c.width, y = 1000 + r() * 320; foliage(g, x, y, 160 + r() * 160, 100 + r() * 80, FOL.mid.map(cc => mix(cc, '#c9d39a', 0.1)), r, [0.6, -0.8], 0.6); }
  repaint(c, 14000, 12, 202);
  // dappled light spots, the way out-of-focus sun looks through leaves
  g.globalCompositeOperation = 'screen'; for (let i = 0; i < 70; i++) { g.globalAlpha = 0.18 + r() * 0.25; g.fillStyle = r() < 0.5 ? '#fff2c4' : '#e8f0b0'; g.beginPath(); g.arc(800 + r() * 1500, r() * 900, 10 + r() * 40, 0, 6.283); g.fill(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const b = L.back = Layer(-200, -120, 2320, 1320, 0.2); b.g.filter = 'blur(5px)'; b.g.drawImage(c, 0, 0); b.g.filter = 'none';
  return L;
}

// ═════ BG: above the canopy, the golden sky (shots 7, 12) ═════
function paintCanopySky() {
  const L = {};
  { const c = L.sky = Layer(-300, -500, 2520, 1700, 0.05), g = c.g, r = rng(301);
    wash(g, 0, 0, c.width, c.height, [[0, '#6f8ba8'], [0.22, '#a6b8c0'], [0.42, '#f0d6ae'], [0.6, '#fbd99c'], [0.78, '#f9c983'], [1, '#f6d7a2']]);
    hatch(g, 0, 0, c.width, 600, 2400, ['#89a0b5', '#b4c3c4', '#9fb0bd'], r, 140, 0.16, 0.04, 2.5);
    hatch(g, 0, 600, c.width, 1700, 3000, ['#fae3b8', '#f2cf9f', '#fde9c5', '#f1c58e'], r, 150, 0.16, 0.04, 2.5);
    glowAt(g, 1700, 1180, 20, 700, '#fff6d6', 0.95);
  }
  { const c = L.clouds = Layer(-400, -460, 2800, 1400, 0.15), g = c.g, r = rng(311), C = ['#b08ea6', '#e7c2b2', '#f8dab6', '#fff3da'];
    for (const [x, y, w, h] of [[400, 320, 900, 150], [1500, 220, 1100, 170], [2400, 380, 700, 120], [800, 760, 800, 80], [1900, 830, 900, 90], [200, 980, 700, 60], [2500, 1020, 600, 60], [1200, 1100, 700, 40]]) cumulus(g, x, y, w, h, r, C);
  }
  { const c = L.far = Layer(-300, 820, 2520, 420, 0.3), g = c.g, r = rng(321);
    for (let row = 0; row < 4; row++) for (let x = -40; x < c.width + 40; x += 40 + r() * 34) foliage(g, x, 60 + row * 60 + (r() - 0.5) * 20, 44 + r() * 30, 28 + r() * 14, FOL.far.map(cc => mix(cc, '#f7e7c4', 0.4 - row * 0.1)), r, [0.7, -0.7]);
    g.fillStyle = mix(FOL.far[0], '#f2e2c0', 0.2); g.fillRect(0, 300, c.width, 120);
    repaint(c, 9000, 7, 322);
  }
  { const c = L.canopy = Layer(-420, 760, 2760, 620, 1.0), g = c.g, r = rng(331);
    // the treetops, big rounded crowns lit gold on top
    for (let row = 0; row < 3; row++) { g.fillStyle = mix(FOL.mid[0], '#16302a', row * 0.15); g.fillRect(0, 330 + row * 110, c.width, 400); for (let x = -60; x < c.width + 60; x += 110 + r() * 80) foliage(g, x, 220 + row * 110 + (r() - 0.5) * 50, 150 + r() * 80, 96 + r() * 36, FOL.mid.map(cc => mix(mix(cc, '#f0dcae', 0.12 - row * 0.06), '#16302a', row * 0.15)), r, [0.7, -0.7], 1.2); }
    repaint(c, 18000, 9, 332);
  }
  { const c = L.near = Layer(-500, 700, 2920, 900, 1.5), g = c.g, r = rng(335);
    for (const [x, y, rx, ry] of [[150, 520, 420, 300], [560, 700, 360, 240], [2500, 480, 460, 320], [2100, 720, 380, 240], [1300, 820, 520, 200]]) { foliage(g, x, y, rx, ry, FOL.near, r, [0.6, -0.8], 1.3); }
    repaint(c, 8000, 9, 336);
  }
  L.mist = Object.assign(mistBand(3000, 260, 341, '#fff3dc', 300, [18, 44]), { wx: -500, wy: 820, p: 0.5 });
  return L;
}

// ═════ BG: looking up through the trees to the gap (shots 9, 11) ═════
function paintUpward() {
  const L = {};
  { const c = L.sky = Layer(-200, -200, 2320, 1500, 0.1), g = c.g, r = rng(401);
    wash(g, 0, 0, c.width, c.height, [[0, '#f6d8a2'], [0.4, '#fbe6bc'], [1, '#f2e6c4']]);
    glowAt(g, 1160, 300, 30, 800, '#fffbea', 1);
    cumulus(g, 900, 320, 800, 110, r, ['#c7a6a8', '#efcbb5', '#fbe2c2', '#fff4de']);
  }
  { const c = L.trees = Layer(-300, -300, 2520, 1700, 0.6), g = c.g, r = rng(411);
    // trunks converge toward the gap: drawn as tapering wedges from the frame edges
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1, bx = 1260 + side * (500 + r() * 900), by = 1700, tx = 1260 + side * (180 + r() * 260), ty = 260 + r() * 200, w = 70 + r() * 90;
      const P = BARK.mid.map(cc => mix(cc, '#e9d9b4', 0.2 + r() * 0.2));
      g.fillStyle = P[0]; g.beginPath(); g.moveTo(bx - w, by); g.lineTo(tx - w * 0.25, ty); g.lineTo(tx + w * 0.25, ty); g.lineTo(bx + w, by); g.closePath(); g.fill();
      g.fillStyle = P[1]; g.beginPath(); g.moveTo(bx - w * 0.2, by); g.lineTo(tx - w * 0.05, ty); g.lineTo(tx + w * 0.2, ty); g.lineTo(bx + w * 0.85, by); g.closePath(); g.fill();
      g.fillStyle = P[2]; g.beginPath(); g.moveTo(bx + w * 0.5, by); g.lineTo(tx + w * 0.12, ty); g.lineTo(tx + w * 0.22, ty); g.lineTo(bx + w * 0.85, by); g.closePath(); g.fill();
      hatch(g, Math.min(bx, tx) - w * 0.3, ty, Math.max(bx, tx) + w * 0.3, by, 120, [P[0], P[2]], r, 40, 0.3, 0.3, 2, Math.atan2(by - ty, bx - tx));
    }
    // canopy ring framing the opening
    for (let i = 0; i < 90; i++) {
      const a = r() * 6.283, d = 560 + r() * 700, x = 1260 + Math.cos(a) * d * 1.3, y = 420 + Math.sin(a) * d * 0.8;
      foliage(g, x, y, 140 + r() * 130, 100 + r() * 90, FOL.mid.map(cc => mix(cc, '#e8d6a6', d < 800 ? 0.2 : 0)), r, [(1260 - x) / d, (420 - y) / d], 0.7);
    }
    repaint(c, 16000, 9, 412);
  }
  { const c = L.fg = Layer(-500, -500, 2920, 2100, 1.5), g = c.g, r = rng(421);
    for (let i = 0; i < 40; i++) { const a = r() * 6.283, d = 1250 + r() * 700, x = 1460 + Math.cos(a) * d * 1.3, y = 540 + Math.sin(a) * d * 0.9; if (y > 900) continue; foliage(g, x, y, 220 + r() * 140, 160 + r() * 100, FOL.near, r, [(1460 - x) / d, (540 - y) / d], 0.6); }
    repaint(c, 6000, 9, 422);
  }
  return L;
}

const BACKGROUNDS = { valley: paintValley, clearing: paintClearing, soft: paintSoft, canopy: paintCanopySky, upward: paintUpward };
