// Sets reused across shots. Each returns painted layers; shots composite them.
import { DW, DH, rng, layer, blob, hatch, repaint, crown, crownTop, trunk, vine, leafCanopy, grass, moss, cloudStrip, cloudBank, mix, jit, lerp, smooth, clamp } from './lib.js';

export const PAD = 260;   // extra width for camera moves
const W = DW + 2 * PAD;

// The forest the giant sleeps in, seen from the side. sky: pink-clouded morning sky behind the trunks (else white mist).
const forests = new Map();
export function forestSet(seed, { sky = false } = {}) {
  const key = seed + ':' + sky; if (!forests.has(key)) forests.set(key, paintForest(seed, sky)); return forests.get(key);
}
function paintForest(seed, sky) {
  const r = rng(seed);
  const bg = layer(W, DH), g = bg.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, DH);
  if (sky) { gr.addColorStop(0, '#8fa9a9'); gr.addColorStop(0.18, '#e4d2b8'); gr.addColorStop(0.45, '#fae2b0'); gr.addColorStop(1, '#f6dcae'); }
  else { gr.addColorStop(0, '#dfe3d2'); gr.addColorStop(0.5, '#f4efdc'); gr.addColorStop(1, '#efe7cf'); }
  g.fillStyle = gr; g.fillRect(0, 0, W, DH);
  if (sky) { for (const [x, y, l, t] of [[80, 110, 700, 36], [700, 70, 900, 30], [1500, 120, 800, 34], [300, 200, 600, 22], [1300, 230, 700, 20]]) cloudStrip(g, x, y, l, t, r); }
  const haze = sky ? '#f3e2bd' : '#eeeadb';
  // far crowns and pale trunks
  for (let x = 0; x < W; x += 160 + r() * 220) trunk(g, x, 0, 900, 16 + r() * 14, r, { fog: 0.72, haze, ivy: 0.2 });
  for (const [y0, fog] of [[sky ? 520 : 320, 0.66], [sky ? 600 : 500, 0.55], [sky ? 690 : 650, 0.45]]) for (let x = -40; x < W + 40; x += 70 + r() * 60) crown(g, x, y0 + r() * 80, 70 + r() * 60, fog, r, { haze });
  g.fillStyle = sky ? 'rgba(246,228,190,0.22)' : 'rgba(244,240,224,0.25)'; g.fillRect(0, 0, W, DH);
  // mid-depth: a few thick trunks and leafy masses hanging between them
  for (let x = 60; x < W; x += 260 + r() * 300) trunk(g, x, 0, 905, 40 + r() * 30, r, { fog: 0.3, haze, ivy: 0.6 });
  for (let i = 0; i < 26; i++) { const x = r() * W, y = 60 + r() * 520; crown(g, x, y, 60 + r() * 70, 0.25 + r() * 0.15, r, { haze, base: '#3f7350', mid: '#7fae5a', hi: '#cfe08a' }); }
  // low mist band
  for (let i = 0; i < 90; i++) { g.globalAlpha = 0.12 + r() * 0.16; blob(g, r() * W, 760 + r() * 120, 120 + r() * 200, 20 + r() * 34, haze, r, 10, 0.4); }
  g.globalAlpha = 1;

  // the clearing floor, sun-dappled
  const ground = layer(W, DH), gg = ground.getContext('2d');
  const fl = gg.createLinearGradient(0, 840, 0, DH);
  fl.addColorStop(0, '#b9c77f'); fl.addColorStop(0.3, '#7fa257'); fl.addColorStop(1, '#2f5a3a');
  gg.fillStyle = fl; gg.beginPath(); gg.moveTo(0, 860); for (let x = 0; x <= W; x += 40) gg.lineTo(x, 850 + Math.sin(x * 0.01) * 6 + r() * 6); gg.lineTo(W, DH); gg.lineTo(0, DH); gg.fill();
  for (let i = 0; i < 700; i++) { const x = r() * W, y = 850 + r() * 190; blob(gg, x, y, 6 + r() * 16, 3 + r() * 5, jit(y < 900 ? '#d2d98e' : '#5f8a48', r, 30), r, 7, 0.5); }
  for (let i = 0; i < 140; i++) { const x = r() * W, y = 860 + r() * 120; gg.fillStyle = r() < 0.7 ? '#f6f3ea' : '#cdb8e8'; gg.beginPath(); gg.arc(x, y, 2 + r() * 1.5, 0, 7); gg.fill(); }

  // foreground: big dark trunks at the sides, an overhanging canopy, vines, tall grass
  const front = layer(W, DH), fg = front.getContext('2d');
  const near = [[PAD - 60, 150], [PAD + 230, 64], [PAD + 520, 46], [PAD + 1320, 58], [PAD + 1560, 96], [PAD + 1900, 140], [60, 90], [PAD + 2140, 70]];
  for (const [x, w] of near) trunk(fg, x + (r() - 0.5) * 40, 0, 960, w, r, { fog: 0, ivy: 0.6 });
  leafCanopy(fg, -40, W + 40, -20, 150, r);
  for (let i = 0; i < 30; i++) crown(fg, r() * W, 20 + r() * 120, 70 + r() * 60, 0, r, { base: '#1f4a30', mid: '#4f8a40', hi: '#a9c866' });
  for (let x = 0; x < W; x += 30 + r() * 70) vine(fg, x, 40 + r() * 60, 80 + r() * (sky ? 260 : 380), r);
  grass(fg, -20, W + 20, DH + 6, 120, r, { density: 1.1 });
  return { bg, ground, front };
}

// Diagonal god-rays from the top right.
export function rays(g, k, x0 = 1500, angle = 0.42) {
  if (k <= 0) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x = x0 - i * 170 + Math.sin(i * 7.3) * 60, w = 40 + (i % 3) * 30;
    const gr = g.createLinearGradient(x, 0, x - Math.tan(angle) * DH, DH);
    gr.addColorStop(0, `rgba(255,236,190,${0.1 * k})`); gr.addColorStop(1, 'rgba(255,236,190,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, -10); g.lineTo(x + w, -10); g.lineTo(x + w - Math.tan(angle) * DH, DH); g.lineTo(x - Math.tan(angle) * DH, DH); g.fill();
  }
  g.restore();
}

// Floating dust motes in sunlight.
export function motes(g, t, n = 60, seed = 5) {
  const r = rng(seed);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x0 = r() * DW, y0 = r() * DH, sp = 6 + r() * 14, ph = r() * 6.28;
    const x = (x0 + t * sp) % DW, y = y0 + Math.sin(t * 0.6 + ph) * 18;
    g.fillStyle = `rgba(255,240,200,${0.25 + 0.25 * Math.sin(t * 1.3 + ph)})`; g.beginPath(); g.arc(x, y, 1.5 + r() * 1.8, 0, 7); g.fill();
  }
  g.restore();
}

// Forest roof from straight above, with an optional clearing (an irregular hole showing the floor).
export function canopyTop(seed, { hole = null, floor = 'pond' } = {}) {
  const r = rng(seed), c = layer(W, DH + 2 * PAD), g = c.getContext('2d');
  g.fillStyle = '#163c27'; g.fillRect(0, 0, c.width, c.height);
  for (let y = -40; y < c.height + 60; y += 48) for (let x = -40; x < c.width + 60; x += 52) crownTop(g, x + (r() - 0.5) * 30, y + (r() - 0.5) * 30, 34 + r() * 26, r);
  repaint(c, 30000, 6, seed + 3);
  if (!hole) return { c };
  const { x, y, rx, ry } = hole, pts = [];
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, k = 1 + 0.18 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 7) + (r() - 0.5) * 0.08; pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  const path = gg => { gg.beginPath(); pts.forEach((p, i) => i ? gg.lineTo(...p) : gg.moveTo(...p)); gg.closePath(); };
  const fl = layer(c.width, c.height), f = fl.getContext('2d');
  f.fillStyle = '#e8d2a6'; path(f); f.fill();
  f.save(); path(f); f.clip();
  for (let i = 0; i < 70; i++) blob(f, x + (r() - 0.5) * rx * 2, y + (r() - 0.5) * ry * 2, 20 + r() * 50, 10 + r() * 24, jit(r() < 0.5 ? '#c7a77d' : '#86a99c', r, 20), r, 11, 0.6);
  if (floor === 'pond') { f.fillStyle = '#7fb0b0'; blob(f, x, y + ry * 0.35, rx * 0.6, ry * 0.25, '#7fb0ab', r, 14, 0.3); }
  for (let i = 0; i < 50; i++) { const a = r() * 6.28, k = 0.85 + r() * 0.2; blob(f, x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k, 14 + r() * 22, 10 + r() * 14, jit('#8b8a85', r, 30), r, 9, 0.5); }
  f.restore();
  // the canopy rim casts a shadow into the hole
  f.save(); path(f); f.clip(); f.translate(24, 30); f.lineWidth = 50; f.strokeStyle = 'rgba(30,40,30,0.35)'; path(f); f.stroke(); f.restore();
  // cut the hole, put the floor under
  g.save(); g.globalCompositeOperation = 'destination-out'; path(g); g.fill(); g.restore();
  g.globalCompositeOperation = 'destination-over'; g.drawImage(fl, 0, 0); g.globalCompositeOperation = 'source-over';
  // ferns fringing the rim
  for (let i = 0; i < 60; i++) { const p = pts[(r() * 40) | 0]; moss(g, p[0] + (r() - 0.5) * 30, p[1] + (r() - 0.5) * 20, 30 + r() * 30, r, { dark: '#2f6a37', mid: '#64a346', hi: '#bfdc72' }); }
  return { c, hole: { x, y: y, pts } };
}

// Looking straight up through a ring of crowns at a bright sky.
export function canopyHole(seed) {
  const r = rng(seed), c = layer(W, DH + 2 * PAD), g = c.getContext('2d');
  g.fillStyle = '#2a5a35'; g.fillRect(0, 0, c.width, c.height);
  for (let y = -40; y < c.height + 60; y += 44) for (let x = -40; x < c.width + 60; x += 48) crownTop(g, x + (r() - 0.5) * 30, y + (r() - 0.5) * 30, 32 + r() * 30, r, { dark: '#1d4a2c', mid: '#5f9a46', hi: '#d8e48a' });
  repaint(c, 26000, 6, seed + 2);
  const cx = c.width / 2, cy = c.height / 2, pts = [];
  for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, k = 1 + 0.22 * Math.sin(a * 3) + 0.12 * Math.sin(a * 5 + 2) + (r() - 0.5) * 0.12; pts.push([cx + Math.cos(a) * 470 * k, cy + Math.sin(a) * 330 * k]); }
  g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); g.restore();
  // rim leaves breaking into the opening
  for (let i = 0; i < 160; i++) { const p = pts[(r() * 48) | 0], a = Math.atan2(p[1] - cy, p[0] - cx), d = -r() * 50; moss(g, p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, 18 + r() * 26, r, { dark: '#3a7a3a', mid: '#8dbb55', hi: '#e7ea9a' }); }
  return { c };
}

// The sea of clouds above the forest: layered banks.
export function cloudSea(seed) {
  const r = rng(seed);
  const sky = layer(W, DH), g = sky.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, DH); gr.addColorStop(0, '#f6d9a0'); gr.addColorStop(0.5, '#fbe4b4'); gr.addColorStop(1, '#f8d39b');
  g.fillStyle = gr; g.fillRect(0, 0, W, DH);
  for (const [x, y, l, t] of [[100, 90, 600, 18], [900, 60, 700, 14], [1600, 130, 600, 16], [400, 220, 500, 12]]) cloudStrip(g, x, y, l, t, r, { shade: '#d8a99c', body: '#f6dcc4', lit: '#fff1dc' });
  const far = layer(W, DH), f = far.getContext('2d'); cloudBank(f, -60, W + 60, 560, 700, r, { size: 50, shade: '#d9b3a5', body: '#f5dcc2', lit: '#fff0dc' });
  const near = layer(W + 600, DH + 200), n = near.getContext('2d'); cloudBank(n, -60, W + 660, 780, 1240, r, { size: 170, shade: '#d29e9e', body: '#f7dcc2', lit: '#fff6e6' });
  return { sky, far, near };
}
