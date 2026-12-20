// Shot 1 — Before Dawn. The tower on its cliff above a sea of clouds.
import { W, H, rng, lerp, clamp, smooth, noise, fbm, mix, alpha, rgb, canvas, spline, ink, dab, glow, threes, TAU, pathOf, rgrad } from './lib.js';
import { paintSky, paintTower, pine, ivy } from './env.js';
import { buf, toCanvas, toner, puffs, heightShade, maskOf, painterly } from './paint.js';

const TPAL = { stoneDark: '#26284a', stoneLit: '#6c6e9c', stain: '#18183a', window: '#0b0b1c', line: '#0d0b1b', copper: '#3e7c7c', copperDark: '#1f4550', copperLit: '#74aca2', ivy: '#16302f', ivyLit: '#2f5452' };
const PINE = { trunk: '#121026', needle: '#132234', needleLit: '#28405a' };
export const NIGHT_TONE2 = toner([[0, '#181d48'], [0.45, '#262f64'], [0.66, '#3a4784'], [0.84, '#5d6ea8'], [0.95, '#8c9cd0']], 0.06);
export const NIGHT_TONE = toner([[0, '#1b2150'], [0.4, '#2e3870'], [0.6, '#4a5996'], [0.78, '#7d8fc6'], [0.92, '#b9c6ea']], 0.04);

// A sea of cumulus heads, row by row from the horizon to our feet.
export function cloudSea(w, h, horizon, tone, hazeCol, L, seed, o = {}) {
  const b = buf(w, h), r = rng(seed), list = [];
  const rows = o.rows ?? 14;
  for (let i = 0; i < rows; i++) {
    const k = i / (rows - 1), y = horizon + Math.pow(k, 1.9) * (h - horizon) * 1.1 + 4, s = lerp(7, o.near ?? 230, Math.pow(k, 1.7));
    const haze = clamp(Math.pow(1 - k, 1.6) * (o.hazeK ?? 0.85));
    for (let x = -s * 3 + r() * s * 2; x < w + s * 3;) {
      const cw = s * (2.4 + r() * 3.4), heads = 2 + (r() * 3 | 0), cz = 1 - k + r() * 0.01;
      for (let j = 0; j < heads; j++) {
        const px = x + (j / heads) * cw + r() * s * 0.4, pr = s * (0.55 + r() * 0.45);
        list.push({ x: px, y: y + r() * s * 0.15, r: pr, z: cz + 0.002 * j, squash: 0.85, tone, haze, hazeCol });
      }
      const towers = r() < 0.5 ? 1 + (r() * 3 | 0) : 0;
      for (let j = 0; j < towers; j++) { const px = x + cw * (0.25 + r() * 0.5), pr = s * (0.35 + r() * 0.35); list.push({ x: px, y: y - s * (0.45 + j * 0.35) - r() * s * 0.2, r: pr, z: cz + 0.003, squash: 0.9, tone, haze, hazeCol }); }
      x += cw * (0.65 + r() * 0.4);
    }
  }
  puffs(b, list, L, { seed, rough: o.rough ?? 0.15, bump: o.bump ?? 0.22, rim: o.rim });
  const deep = tone(0.05), hz = rgb(hazeCol);
  for (let y = horizon; y < h; y++) for (let x = 0; x < w; x++) { const q = (y * w + x) * 4; if (b.d[q + 3] === 0) { const k = clamp(1 - (y - horizon) / 300); b.d[q] = lerp(deep[0], hz[0], k * 0.8); b.d[q + 1] = lerp(deep[1], hz[1], k * 0.8); b.d[q + 2] = lerp(deep[2], hz[2], k * 0.8); b.d[q + 3] = 255; } }
  const c = toCanvas(b);
  return painterly(c, [{ size: 9, n: 26000, steps: 3, alpha: 0.55, len: 1.6, edge: 40 }, { size: 4, n: 50000, steps: 3, alpha: 0.6, len: 1.6, edge: 30 }], seed + 1, { flow: 0, fieldBlur: 4 });
}

function paintCliff(tower) {
  const w = 1100, h = 900, ox = 1000;
  const r = rng(31);
  const sil = spline([[30, 900], [60, 720], [100, 590], [130, 520], [150, 470], [190, 452], [210, 410], [250, 396], [330, 392], [420, 386], [560, 390], [640, 394], [700, 412], [730, 450], [790, 462], [840, 500], [880, 548], [960, 566], [1030, 600], [1100, 610], [1100, 900]], false, 8);
  const mask = maskOf(w, h, g => { pathOf(g, sil); g.fill(); });
  const b = buf(w, h);
  const ROCKT = toner([[0, '#121029'], [0.42, '#1f2148'], [0.6, '#33376a'], [0.76, '#50558e'], [0.9, '#7378ac']], 0.03);
  const hf = (x, y) => {
    const cols = Math.abs(noise(x * 0.02, y * 0.003, 4) - 0.5) * 2;
    const strata = Math.sin(y * 0.09 + fbm(x * 0.01, y * 0.01, 2) * 6) * 0.15;
    return (1 - cols) * 18 + strata * 10 + fbm(x * 0.03, y * 0.03, 9, 4) * 14;
  };
  heightShade(b, mask, hf, [-0.75, -0.45, 0.55], (v, x, y) => ROCKT(clamp(v - clamp((y - 400) / 500) * 0.28 + (x < 300 ? 0.05 : 0))), { k: 1.2 });
  let c = toCanvas(b);
  c = painterly(c, [{ size: 7, n: 9000, steps: 4, alpha: 0.6, len: 1.5, edge: 50 }, { size: 3, n: 16000, steps: 3, alpha: 0.7, edge: 40 }], 33, { flow: Math.PI / 2 });
  const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) { let x = 80 + r() * 900, y = 420 + r() * 300; const pts = [[x, y]]; for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 10; y += 10 + r() * 14; pts.push([x, y]); } g.save(); pathOf(g, sil); g.clip(); ink(g, pts, { w: 1.6 + r() * 1.5, color: '#0b0a1c', taper: [0.2, 0.6] }); g.restore(); }
  ivy(g, 150, 395, 900, 470, 1500, TPAL, r, 4);
  for (let i = 0; i < 300; i++) { const x = 140 + r() * 800, y = 388 + r() * 20 + Math.max(0, (Math.abs(x - 470) - 300)) * 0.4; dab(g, x, y, 3 + r() * 5, 2 + r() * 3, mix('#1c3b3a', '#3a6462', r()), r, 6, 0.6); }
  ink(g, sil, { w: 2, color: '#0a0918', taper: [0, 0], seed: 3 });
  const ts = 0.62, tw = tower.c.width * ts, th = tower.c.height * ts, tx = 470;
  for (const [x, y, s] of [[300, 400, 200], [680, 400, 190]]) pine(g, x, y, s, PINE, r);
  g.drawImage(tower.c, tx - tw / 2, 392 - th, tw, th);
  for (const [x, y, s] of [[200, 430, 170], [380, 404, 150], [600, 404, 160], [800, 440, 210], [900, 520, 140]]) pine(g, x, y, s, PINE, r);
  ivy(g, tx - 70, 392 - 40, tx + 70, 396, 300, TPAL, r, 3.5);
  const unified = painterly(c, [{ size: 3, n: 30000, steps: 2, alpha: 0.5, len: 1.2, edge: 36 }], 35, { flow: Math.PI / 2, fieldBlur: 2 });
  return { c: unified, ox, tower: { x: ox + tx - tw / 2, y: 392 - th, s: ts } };
}

function paintMoon() {
  const c = canvas(300, 300), g = c.getContext('2d'), r = rng(5);
  glow(g, 150, 150, 150, '#aeb6ee', 0.32, 'source-over');
  g.save(); g.beginPath(); g.arc(150, 150, 30, 0, TAU); g.clip();
  g.fillStyle = '#f4eedc'; g.fillRect(100, 100, 100, 100);
  for (let i = 0; i < 30; i++) dab(g, 130 + r() * 40, 130 + r() * 40, 3 + r() * 5, 2 + r() * 4, alpha('#d3cbcb', 0.4), r, 6, 0.6);
  g.fillStyle = '#1a2152'; g.beginPath(); g.arc(165, 142, 29, 0, TAU); g.fill();
  g.restore();
  return c;
}

function mistStrip(seed, w, color, n = 120) {
  const c = canvas(w, 200), g = c.getContext('2d'), r = rng(seed);
  g.filter = 'blur(6px)';
  for (let i = 0; i < n; i++) { g.globalAlpha = 0.05 + r() * 0.08; dab(g, r() * w, 100 + (r() - 0.5) * 50, 90 + r() * 220, 7 + r() * 14, color, r, 10, 0.4); }
  return c;
}

// Pampas grass: soft silky plumes, silhouetted and rimmed by the light; sways on threes.
export function pampas(g, t, seed, x0, x1, baseY, o = {}) {
  const r = rng(seed), tt = threes(t), n = o.n ?? 13;
  const dark = o.dark ?? '#110f24', plume = o.plume ?? '#3e3a62', rimC = o.rim ?? '#9894c0';
  const gust = (noise(tt * 0.45, 0, 7) - 0.35) * (o.wind ?? 1);
  for (let i = 0; i < 60; i++) {
    const x = lerp(x0, x1, r()), l = 140 + r() * 300, a = -Math.PI / 2 + (r() - 0.45) * 0.9, bend = (0.25 + r() * 0.5) * (a < -Math.PI / 2 ? -1 : 1);
    const sw = Math.sin(tt * 1.3 + i) * 0.04 + gust * 0.12;
    const pts = []; let px = x, py = baseY; for (let k = 0; k <= 10; k++) { const u = k / 10, aa = a + (bend + sw * 2) * u * u * 1.6; pts.push([px, py]); px += Math.cos(aa) * l / 10; py += Math.sin(aa) * l / 10; }
    ink(g, pts, { w: 4 + r() * 4, color: mix(dark, o.blade ?? '#24224a', r() * 0.6), taper: [0.0, 0.95] });
  }
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, r()), hgt = (o.h ?? 300) + r() * 280, lean = (r() - 0.55) * 0.3;
    const sway = Math.sin(tt * 1.05 + i * 0.8) * 0.03 + gust * 0.08;
    const stem = []; for (let k = 0; k <= 12; k++) { const u = k / 12; const a = lean + sway * u * u * 1.6; stem.push([x + Math.sin(a) * hgt * u, baseY - Math.cos(a) * hgt * u]); }
    ink(g, stem, { w: 2.2, color: dark, taper: [0, 0.2] });
    const tip = stem[12], d = Math.atan2(stem[12][1] - stem[10][1], stem[12][0] - stem[10][0]);
    const pl = 110 + r() * 60;
    for (let k = 0; k < 260; k++) {
      const u = r(), px = tip[0] - Math.cos(d) * u * pl, py = tip[1] - Math.sin(d) * u * pl;
      const side = r() < 0.5 ? 1 : -1, la = d + Math.PI * 0.92 * (1 - u * 0.15) + side * (0.08 + r() * 0.3) + sway * 3 + gust * 0.4, ll = (18 + r() * 34) * (0.4 + Math.sin(Math.PI * (1 - u) * 0.9));
      const isRim = side * (o.light ?? -1) > 0 && r() < 0.55;
      g.strokeStyle = isRim ? alpha(rimC, 0.32) : alpha(plume, 0.42); g.lineWidth = 0.8 + r() * 1.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(la) * ll * 0.6, py + Math.sin(la) * ll * 0.6, px + Math.cos(la) * ll, py + Math.sin(la) * ll + ll * 0.35); g.stroke();
    }
  }
}

export const shot1 = {
  start: 0, end: 7, bloom: 0.3, vignette: 0.42,
  build() {
    const sky = paintSky(2200, 960, { sky: ['#070a24', '#141a46', '#262e66', '#46468a', '#7a6aa0'] }, 11, { stars: 900 });
    const sea = cloudSea(2200, 960, 560, NIGHT_TONE2, '#343a72', [-0.5, -0.7, 0.35], 21, { rim: { c: '#c8d2f4', k: 0.45 }, near: 150, rows: 18, bump: 0.12, rough: 0.12, hazeK: 0.95 });
    const tower = paintTower(TPAL, 41);
    const cliff = paintCliff(tower);
    return { sky, sea, cliff, tower, moon: paintMoon(), mistA: mistStrip(3, 2800, '#a8a4d8'), mistB: mistStrip(4, 2800, '#c4bce6', 90) };
  },
  draw(g, t, B) {
    const zoom = lerp(1.0, 1.05, smooth(0, 7.5, t));
    g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2 - 140, -H / 2 - 90);
    const at = (img, depth, dx = 0, dy = 0) => g.drawImage(img, dx - (zoom - 1) * 260 * depth, dy);
    at(B.sky, 0);
    g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rgrad(g, 2000, 560, 0, 900, [[0, 'rgba(170,110,140,0.4)'], [0.5, 'rgba(110,70,120,0.12)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, 2200, 960); g.restore();
    g.drawImage(B.moon, 360, 90, 300, 300);
    at(B.sea, 0.3);
    g.save(); g.fillStyle = 'rgba(60,66,120,0.35)'; g.fillRect(0, 760, 2200, 300); g.restore();
    g.globalAlpha = 0.7; at(B.mistA, 0.35, -300 + t * 8, 470); g.globalAlpha = 1;
    g.globalAlpha = 0.9; at(B.mistA, 0.4, -900 + t * 11, 760); at(B.mistB, 0.4, -200 + t * 7, 840); g.globalAlpha = 1;
    g.globalAlpha = 0.45; at(B.mistB, 0.45, -600 + t * 13, 600); g.globalAlpha = 1;
    at(B.cliff.c, 0.5, B.cliff.ox, 160);
    const T = B.cliff.tower, u = clamp((t - 1.8) / 4.4) * 3.6 - 0.3;
    for (let i = 0; i < 4; i++) {
      const wv = B.tower.gallery[i], on = clamp(1 - Math.abs(u - i) * 1.5);
      if (on <= 0) continue;
      const x = T.x + wv.x * T.s - (zoom - 1) * 260 * 0.5, y = 160 + T.y + (wv.y + wv.h * 0.55) * T.s;
      g.fillStyle = `rgba(255,196,110,${0.9 * on})`; g.beginPath(); g.ellipse(x, y, wv.w * T.s * 0.36, wv.h * T.s * 0.4, 0, 0, TAU); g.fill();
      glow(g, x, y, 26, '#ffb35a', 0.55 * on);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    pampas(g, t, 77, -60, 420, H + 30);
  },
  post(g, t) { const a = 1 - smooth(0.4, 2.8, t); if (a > 0) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, W, H); } },
};
