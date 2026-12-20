// Canvas textures painted in code: flat base + soft blotches + dark seams/strokes, repeat-wrapped, sRGB.
// Nothing here is an image file — every surface, sign and map is drawn by a function you can read and change.
import * as THREE from './lib/three.module.js';
import { Pen, INK, rgba, mul, ellPts, blob } from './pen.js';

const srand = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
export const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function toTex(c, { repeat = true, mips = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (!mips) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  return t;
}

/** A tileable surface. seams: planks | rows | shingles | bricks | grass | waves | weave | none. */
export function surface({ base, dark = mul(base, 0.7), light = mul(base, 1.12), size = 256, blotches = 26, blotchA = 0.18, seams = 'none', seamCol = mul(base, 0.55), strokes = 0, seed = 1 } = {}) {
  const c = canvas(size), g = c.getContext('2d'), r = srand(seed * 7919 + 13), p = new Pen(g);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  // soft blotches, wrapped so the tile repeats without a seam
  for (let i = 0; i < blotches; i++) {
    const x = r() * size, y = r() * size, rr = size * (0.05 + r() * 0.12), col = r() < 0.5 ? dark : light;
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rr);
      gr.addColorStop(0, rgba(col, blotchA)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(x + dx - rr, y + dy - rr, rr * 2, rr * 2);
    }
  }
  g.strokeStyle = seamCol; g.lineCap = 'round';
  if (seams === 'planks') { const n = 4, hgt = size / n; for (let i = 0; i < n; i++) { g.lineWidth = 3; g.beginPath(); g.moveTo(0, i * hgt + 1); g.lineTo(size, i * hgt + 1); g.stroke(); const j = ((i * 0.37 + r() * 0.2) % 1) * size; g.beginPath(); g.moveTo(j, i * hgt); g.lineTo(j, (i + 1) * hgt); g.stroke(); g.lineWidth = 1.5; for (let k = 0; k < 3; k++) { const y = i * hgt + hgt * (0.3 + 0.4 * r()); g.globalAlpha = 0.4; g.beginPath(); g.moveTo(r() * size, y); g.lineTo(r() * size, y + 2); g.stroke(); g.globalAlpha = 1; } } }
  if (seams === 'rows') { const n = 6; for (let i = 0; i < n; i++) { const y = (i + 0.5) * (size / n); g.lineWidth = size / n * 0.32; g.strokeStyle = rgba(dark, 0.55); g.beginPath(); g.moveTo(0, y); g.lineTo(size, y); g.stroke(); g.lineWidth = 2; g.strokeStyle = rgba(light, 0.6); g.beginPath(); g.moveTo(0, y - size / n * 0.3); g.lineTo(size, y - size / n * 0.3); g.stroke(); } }
  if (seams === 'shingles') { const n = 6, hgt = size / n; for (let i = 0; i < n; i++) { g.lineWidth = 3; g.beginPath(); g.moveTo(0, (i + 1) * hgt); g.lineTo(size, (i + 1) * hgt); g.stroke(); for (let k = 0; k < 4; k++) { const x = ((k + (i % 2) * 0.5) / 4) * size; g.beginPath(); g.moveTo(x, i * hgt); g.lineTo(x, (i + 1) * hgt); g.stroke(); } } }
  if (seams === 'bricks') { const n = 8, hgt = size / n; for (let i = 0; i < n; i++) { g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, i * hgt); g.lineTo(size, i * hgt); g.stroke(); for (let k = 0; k < 4; k++) { const x = ((k + (i % 2) * 0.5) / 4) * size; g.beginPath(); g.moveTo(x, i * hgt); g.lineTo(x, (i + 1) * hgt); g.stroke(); } } }
  if (seams === 'grass') { for (let i = 0; i < 260; i++) { const x = r() * size, y = r() * size, l = 4 + r() * 7; g.lineWidth = 1.6; g.strokeStyle = rgba(r() < 0.6 ? dark : light, 0.55); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - l); g.stroke(); } }
  if (seams === 'waves') { for (let i = 0; i < 26; i++) { const x = r() * size, y = r() * size, w = 14 + r() * 26; g.lineWidth = 2.5; g.strokeStyle = rgba(light, 0.7); g.beginPath(); g.ellipse(x, y, w, w * 0.35, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } }
  if (seams === 'weave') { g.globalAlpha = 0.25; for (let i = 0; i < size; i += 6) { g.lineWidth = 1; g.beginPath(); g.moveTo(i, 0); g.lineTo(i, size); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(size, i); g.stroke(); } g.globalAlpha = 1; }
  for (let i = 0; i < strokes; i++) { const x = r() * size, y = r() * size; g.lineWidth = 2; g.strokeStyle = rgba(seamCol, 0.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 18, y + (r() - 0.5) * 8); g.stroke(); }
  return toTex(c);
}

/** Soft dark radial blob for under feet. */
export function blobShadow() {
  const c = canvas(128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(20,12,24,0.75)'); gr.addColorStop(0.55, 'rgba(20,12,24,0.35)'); gr.addColorStop(1, 'rgba(20,12,24,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return toTex(c, { repeat: false });
}

/** A painted cloud billboard: stacked soft blobs, light on top, transparent around. */
export function cloud(seed = 1, tint = '#ffffff', shadeCol = '#c9d6ea') {
  const c = canvas(512, 256), g = c.getContext('2d'), r = srand(seed * 131 + 7);
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 9; i++) {
    const x = 90 + r() * 330, y = 150 - Math.sin(((x - 90) / 330) * Math.PI) * 60 + r() * 20, rr = 40 + r() * 46;
    const gr = g.createRadialGradient(x, y - rr * 0.3, rr * 0.2, x, y, rr);
    gr.addColorStop(0, pass ? tint : shadeCol); gr.addColorStop(0.85, pass ? rgba(tint, 0.95) : rgba(shadeCol, 0.9)); gr.addColorStop(1, rgba(tint, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y + (pass ? -6 : 8), rr, 0, Math.PI * 2); g.fill();
  }
  return toTex(c, { repeat: false });
}

/** A flat label: text on a board, plaque or stone face. */
export function label(text, { w = 512, h = 256, bg = '#e8d3a2', ink = '#3a1e14', size = 120, font = 'bold {s}px "DejaVu Serif", serif', border = 10, lines = null } = {}) {
  const c = canvas(w, h), g = c.getContext('2d'), p = new Pen(g);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (border) { g.strokeStyle = mul(bg, 0.6); g.lineWidth = border; g.strokeRect(border / 2, border / 2, w - border, h - border); }
  const L = lines || [text];
  L.forEach((s, i) => p.text(s, w / 2, h / 2 + (i - (L.length - 1) / 2) * size * 1.05, { size, col: ink, font }));
  return toTex(c, { repeat: false });
}

/** 1850s flags, simplified: stars-and-stripes ('us') and the red ensign ('uk'). */
export function flag(kind) {
  const c = canvas(384, 256), g = c.getContext('2d');
  if (kind === 'us') {
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f4efe4' : '#b8312f'; g.fillRect(0, (i * 256) / 13, 384, 256 / 13 + 1); }
    g.fillStyle = '#2a3d7a'; g.fillRect(0, 0, 160, 138);
    g.fillStyle = '#f4efe4'; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { g.beginPath(); g.arc(16 + x * 26 + (y % 2) * 8, 16 + y * 26, 5, 0, Math.PI * 2); g.fill(); }
  } else {
    g.fillStyle = '#b8312f'; g.fillRect(0, 0, 384, 256);
    const W = 192, H = 128; g.fillStyle = '#23356e'; g.fillRect(0, 0, W, H);
    g.lineCap = 'butt';
    const X = (col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, H); g.moveTo(W, 0); g.lineTo(0, H); g.stroke(); };
    X('#f4efe4', 26); X('#b8312f', 9);
    g.fillStyle = '#f4efe4'; g.fillRect(W / 2 - 20, 0, 40, H); g.fillRect(0, H / 2 - 20, W, 40);
    g.fillStyle = '#b8312f'; g.fillRect(W / 2 - 11, 0, 22, H); g.fillRect(0, H / 2 - 11, W, 22);
  }
  return toTex(c, { repeat: false });
}

/** The treaty map. state: line (0..1, the border "down the middle"), two (0..1, both channels), stamp (0/1 HARO). */
export function drawMap(g, s = {}) {
  const W = 1024, p = new Pen(g), r = srand(77);
  g.fillStyle = '#e9dbb4'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * W, rr = 40 + r() * 120, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(150,110,60,0.10)'); gr.addColorStop(1, 'rgba(150,110,60,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  g.fillStyle = 'rgba(70,120,160,0.22)'; g.fillRect(60, 150, W - 120, W - 230);
  const land = (pts, col = '#cdb98a') => { p.poly(pts, col, 5); };
  // Vancouver Island (left), the mainland (right), San Juan in the middle
  land([[60, 150], [330, 150], [360, 300], [300, 520], [340, 700], [260, 920], [60, 920]]);
  land([[W - 60, 150], [700, 150], [660, 320], [730, 520], [680, 720], [740, 920], [W - 60, 920]]);
  const sj = blob(505, 540, 92, 120, { n: 2, egg: 0.1, seed: 9, jit: 0.12 }); p.poly(sj, '#d8c48f', 5);
  for (const [x, y, rx] of [[600, 380, 34], [590, 690, 40], [430, 360, 22]]) p.poly(blob(x, y, rx, rx * 0.7, { n: 2, seed: x, jit: 0.15 }), '#d8c48f', 4);
  p.text('TREATY OF 1846', W / 2, 90, { size: 62, col: '#4a2a18' });
  p.text('VANCOUVER I.', 190, 560, { size: 34, col: '#5a3a24' }); p.text('SAN JUAN', 505, 548, { size: 30, col: '#5a3a24' }); p.text('MAINLAND', 860, 560, { size: 34, col: '#5a3a24' });
  g.setLineDash([22, 14]); g.lineCap = 'round';
  if (s.line > 0) { g.strokeStyle = '#a3242a'; g.lineWidth = 10; g.beginPath(); g.moveTo(505, 150); g.lineTo(505, 150 + (920 - 150) * s.line); g.stroke(); }
  if (s.two > 0) {
    g.globalAlpha = Math.min(1, s.two * 1.6);
    for (const [x0, x1, name] of [[380, 360, 'HARO'], [630, 650, 'ROSARIO']]) { g.strokeStyle = '#a3242a'; g.lineWidth = 9; g.beginPath(); g.moveTo(x0, 150); g.bezierCurveTo(x0 + 30, 400, x1 - 30, 650, x1, 920); g.stroke(); g.setLineDash([]); p.text(name, (x0 + x1) / 2 + (name === 'HARO' ? -10 : 40), 830, { size: 30, col: '#a3242a' }); g.setLineDash([22, 14]); }
    g.globalAlpha = 1;
  }
  g.setLineDash([]);
  if (s.stamp) { g.save(); g.translate(330, 300); g.rotate(-0.22); g.strokeStyle = '#b02a2a'; g.lineWidth = 12; g.strokeRect(-140, -60, 280, 120); p.text('HARO', 0, 4, { size: 86, col: '#b02a2a' }); g.restore(); }
  // compass rose
  p.ell(900, 860, 46, 46, null, 4); p.poly([[900, 800], [912, 860], [900, 920], [888, 860]], '#4a2a18', 3); p.text('N', 900, 785, { size: 30, col: '#4a2a18' });
}

/** A grave marker face: rounded stone with a name and year. */
export function headstone(lines = ['HERE LIES', 'PIG', '1859']) {
  const c = canvas(256, 320), g = c.getContext('2d'), p = new Pen(g);
  g.fillStyle = '#9aa0a8'; g.fillRect(0, 0, 256, 320);
  p.text(lines[0], 128, 120, { size: 26, col: '#3b3f46' }); p.text(lines[1], 128, 180, { size: 72, col: '#2f333a' }); p.text(lines[2], 128, 244, { size: 36, col: '#3b3f46' });
  return toTex(c, { repeat: false });
}

/** Cake top: pink icing, sprinkles and the two cherries that make two middles. */
export function cakeTop() {
  const c = canvas(512), g = c.getContext('2d'), r = srand(5);
  g.fillStyle = '#f6b8c8'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) { g.fillStyle = ['#ffffff', '#ffd23f', '#6ec6ff', '#7bd389'][i % 4]; g.save(); g.translate(r() * 512, r() * 512); g.rotate(r() * 6); g.fillRect(-6, -2, 12, 4); g.restore(); }
  return toTex(c, { repeat: false });
}

/** Rain streaks: a tileable texture of thin slanted soft lines (scrolled, never redrawn). */
export function rainTex(seed = 3) {
  const c = canvas(512), g = c.getContext('2d'), r = srand(seed * 53 + 9);
  g.lineCap = 'round';
  for (let i = 0; i < 140; i++) {
    const x = r() * 512, y = r() * 512, l = 26 + r() * 50, a = 0.18 + r() * 0.35;
    for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { g.strokeStyle = `rgba(225,235,245,${a})`; g.lineWidth = 1.2 + r() * 1.3; g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx - l * 0.12, y + dy + l); g.stroke(); }
  }
  const t = toTex(c); return t;
}
