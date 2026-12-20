// Shots 0–7: the giant asleep, then stirring.
import { DW, DH, rng, layer, blob, hatch, repaint, crown, conifer, cel, weather, moss, cloudStrip, trunk, leafCanopy, mix, jit, lerp, clamp, smooth, ease, noise1, particles, leaf, flyer, bluebird } from './lib.js';
import { PAD, forestSet, rays, motes, canopyTop } from './env.js';

const M = 180;
const shake = (t, amt, seed = 1) => [noise1(t * 9, seed) * amt, noise1(t * 9, seed + 7) * amt];

// ---------- shot 0: sunrise over the misty forest (the 10 s test, now 6.25 s) ----------
function paintSky() {
  const c = layer(DW + 2 * M), g = c.getContext('2d'), r = rng(11);
  const gr = g.createLinearGradient(0, 0, 0, 640);
  gr.addColorStop(0, '#879b9c'); gr.addColorStop(0.16, '#a6b8b3'); gr.addColorStop(0.32, '#e6d3b6'); gr.addColorStop(0.55, '#f8e2b2'); gr.addColorStop(0.78, '#f6cf92'); gr.addColorStop(1, '#f3d8a8');
  g.fillStyle = gr; g.fillRect(0, 0, c.width, DH);
  hatch(g, 0, 0, c.width, 160, 900, ['#94adad', '#b4c4b8', '#8aa1a6'], r, 90, 0.18, 0.04);
  hatch(g, 0, 150, c.width, 520, 1400, ['#f7e3bd', '#efd0aa', '#fbe9c6', '#e9c79a'], r, 110, 0.16, 0.04);
  return c;
}
function paintClouds() {
  const c = layer(DW + 2 * M + 400), g = c.getContext('2d'), r = rng(23);
  for (const [x, y, l, t] of [[60, 190, 620, 44], [480, 125, 760, 40], [980, 180, 1150, 42], [120, 270, 760, 34], [1380, 300, 860, 30], [-80, 345, 360, 18], [1950, 125, 520, 34]]) cloudStrip(g, x, y, l, t, r);
  return c;
}
function paintRidge() {
  const c = layer(DW + 2 * M), g = c.getContext('2d'), r = rng(31);
  g.save(); g.beginPath(); g.moveTo(0, 620);
  for (let x = 0; x <= c.width; x += 14) g.lineTo(x, 470 + Math.sin(x * 0.004) * 10 + Math.sin(x * 0.013 + 1) * 6 + (r() - 0.5) * 9 - smooth(200, 900, x) * 12 + smooth(1500, 2200, x) * 22);
  g.lineTo(c.width, 620); g.closePath(); g.clip();
  const gr = g.createLinearGradient(0, 460, 0, 620); gr.addColorStop(0, '#d8d6e0'); gr.addColorStop(0.5, '#c7c6d6'); gr.addColorStop(1, '#e9dfd2');
  g.fillStyle = gr; g.fillRect(0, 440, c.width, 200);
  hatch(g, 0, 455, c.width, 610, 5200, ['#eeeaf0', '#b8b7cc', '#d2cfdc', '#fbf3e8', '#a9abc2'], r, 22, 0.42, 0.5);
  g.restore(); return c;
}
function paintMist(seed, y0, y1, color) {
  const c = layer(DW + 2 * M + 300), g = c.getContext('2d'), r = rng(seed);
  for (let i = 0; i < 260; i++) { g.globalAlpha = 0.08 + r() * 0.12; blob(g, r() * c.width, lerp(y0, y1, r()), 60 + r() * 160, 8 + r() * 18, color, r, 10, 0.4); }
  g.globalAlpha = 1; return c;
}
function paintCanopy(seed, rows) {
  const c = layer(DW + 2 * M), g = c.getContext('2d'), r = rng(seed);
  for (const [y, s, fog, gap] of rows) {
    for (let x = -40; x < c.width + 40; x += gap * (0.6 + r() * 0.6)) crown(g, x, y + (r() - 0.5) * s * 0.6, s * (0.75 + r() * 0.5), clamp(fog + (r() - 0.5) * 0.1), r);
    const gr = g.createLinearGradient(0, y, 0, y + s * 2.4); gr.addColorStop(0, mix('#8fae8e', '#efe1c0', fog)); gr.addColorStop(1, mix('#6f9580', '#e6d9bd', fog));
    g.globalCompositeOperation = 'destination-over'; g.fillStyle = gr; g.fillRect(0, y + s * 0.3, c.width, s * 2.4); g.globalCompositeOperation = 'source-over';
  }
  repaint(c, 26000, 5, seed + 1, rows[0][0] - rows[0][1] * 1.2, DH);
  return c;
}
function paintFirs() {
  const c = layer(DW + 2 * M + 200), g = c.getContext('2d'), r = rng(47);
  for (let x = 0; x < c.width; x += 26 + r() * 50) conifer(g, x, 975 + r() * 10, 80 + r() * 90 + smooth(1100, 2100, x) * 60, r);
  g.fillStyle = 'rgba(214,214,180,0.18)'; g.fillRect(0, 760, c.width, 280);
  for (let x = 0; x < c.width; x += 60 + r() * 110) conifer(g, x, 1000 + r() * 18, 90 + r() * 110 + smooth(1000, 1900, x) * 170, r);
  for (let x = -20; x < c.width + 20; x += 18) blob(g, x, 1010 + (r() - 0.5) * 12, 30 + r() * 20, 26 + r() * 12, jit('#173f37', r, 12), r);
  g.fillStyle = '#143832'; g.fillRect(0, 1022, c.width, 30);
  hatch(g, 0, 940, c.width, 1040, 900, ['#2e5a4c', '#0f2f2b', '#3b6a55'], r, 10, 0.5, 2.2);
  return c;
}
const shot0 = {
  name: 'sunrise', setup: G => {
    const giant = layer(600, 600), gg = giant.getContext('2d');
    G.draw(gg, { arm: 1, fan: 0.3 }, 300, 590, 0.5);
    gg.globalCompositeOperation = 'source-atop'; const f = gg.createLinearGradient(0, 0, 0, 600); f.addColorStop(0, 'rgba(236,226,206,0.25)'); f.addColorStop(1, 'rgba(240,232,200,0.6)'); gg.fillStyle = f; gg.fillRect(0, 0, 600, 600);
    const birds = (() => { const r = rng(131); return Array.from({ length: 13 }, () => ({ dx: (r() - 0.5) * 260, dy: (r() - 0.5) * 50, ph: r() * 6.28, f: 5 + r() * 3, s: 0.7 + r() * 0.6, w: r() * 6.28 })); })();
    return { sky: paintSky(), clouds: paintClouds(), ridge: paintRidge(), mistA: paintMist(83, 590, 640, '#fbf1dc'), giant, birds,
      back: paintCanopy(97, [[612, 34, 0.62, 46], [642, 40, 0.5, 52], [676, 46, 0.42, 58], [714, 50, 0.36, 60], [752, 50, 0.32, 62]]),
      mistB: paintMist(101, 745, 800, '#f6ead0'), front: paintCanopy(109, [[800, 50, 0.28, 62], [850, 56, 0.18, 66], [900, 60, 0.1, 70]]), firs: paintFirs() };
  },
  draw(g, t, L) {
    const p = smooth(0, 6.25, t), camX = lerp(0, 50, p), zoom = lerp(1, 1.035, p);
    g.translate(DW / 2, DH * 0.58); g.scale(zoom, zoom); g.translate(-DW / 2, -DH * 0.58);
    const put = (img, depth, dx = 0, a = 1) => { g.globalAlpha = a; g.drawImage(img, -M - camX * depth + dx, 0); g.globalAlpha = 1; };
    put(L.sky, 0.1);
    const sx = 1380 - camX * 0.12, sy = 470 - t * 3, glow = lerp(0.35, 0.6, smooth(0, 6, t));
    const sg = g.createRadialGradient(sx, sy, 10, sx, sy, 560); sg.addColorStop(0, `rgba(255,246,214,${glow})`); sg.addColorStop(0.35, `rgba(255,226,170,${glow * 0.45})`); sg.addColorStop(1, 'rgba(255,220,160,0)');
    g.fillStyle = sg; g.fillRect(-M, 0, DW + 2 * M, DH);
    put(L.clouds, 0.18, -120 + t * 7);
    const fx = lerp(300, 460, t / 6.25) - camX * 0.25, fy = 196 - t * 1.5;
    for (const b of L.birds) flyer(g, fx + b.dx + Math.sin(t * 0.7 + b.w) * 8, fy + b.dy + Math.cos(t * 0.9 + b.w) * 4, 4.2 * b.s, Math.sin(t * b.f + b.ph));
    put(L.ridge, 0.25, Math.sin(t * 0.2) * 4);
    put(L.mistA, 0.3, -150 - t * 6, 0.85 + 0.15 * Math.sin(t * 0.6));
    put(L.back, 0.4);
    const hz = g.createLinearGradient(0, 600, 0, 900); hz.addColorStop(0, 'rgba(246,234,206,0.3)'); hz.addColorStop(1, 'rgba(246,234,206,0)'); g.fillStyle = hz; g.fillRect(-M, 600, DW + 2 * M, 300);
    g.drawImage(L.giant, 900 - 150 - camX * 0.42, 512, 300, 300);
    put(L.mistB, 0.45, -120 + t * 5, 0.7);
    put(L.front, 0.55);
    put(L.firs, 1.0, -60);
  },
};

// ---------- shot 1: the giant asleep among the trunks, arms raised to the fans ----------
const shot1 = {
  name: 'forest-asleep', setup: () => forestSet(201),
  draw(g, t, L, G) {
    const camX = lerp(-30, 40, ease(t / 6.25));
    g.drawImage(L.bg, -PAD - camX * 0.3, 0);
    G.draw(g, { arm: 1, fan: 0.3 + t * 0.05, bob: Math.sin(t * 0.8) * 2 }, 820 - camX * 0.55, 905, 0.82);
    const mist = g.createLinearGradient(0, 640, 0, 960); mist.addColorStop(0, 'rgba(240,236,214,0)'); mist.addColorStop(1, 'rgba(240,236,214,0.4)'); g.fillStyle = mist; g.fillRect(0, 640, DW, 320);
    g.drawImage(L.ground, -PAD - camX * 0.7, 0);
    rays(g, 0.8 + 0.2 * Math.sin(t * 0.7));
    motes(g, t);
    g.drawImage(L.front, -PAD - camX, 0);
  },
};

// ---------- shots 2 & 6: a sapling rooted in the giant's shoulder, the bluebird ----------
function shoulderClose() {
  const r = rng(301), W = DW + 200;
  const bg = layer(W, DH), b = bg.getContext('2d');
  const gr = b.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#9fb79a'); gr.addColorStop(0.6, '#e9ebd6'); gr.addColorStop(1, '#c9d3b2'); b.fillStyle = gr; b.fillRect(0, 0, W, DH);
  for (let x = 0; x < W; x += 90 + r() * 120) trunk(b, x, 0, DH, 30 + r() * 40, r, { fog: 0.45, haze: '#e6e9d4', ivy: 0.3 });
  for (let i = 0; i < 40; i++) crown(b, r() * W, r() * 300, 80 + r() * 60, 0.35, r, { haze: '#e6e9d4' });
  const blurred = layer(W, DH), bb = blurred.getContext('2d'); bb.filter = 'blur(9px)'; bb.drawImage(bg, 0, 0);
  // the giant's shoulder: big stone masses
  const fg = layer(W, DH), g = fg.getContext('2d');
  const STONE = '#e5cba6', SH = '#b99877', LINE = '#3d3748';
  const masses = [
    gg => { gg.beginPath(); gg.moveTo(-40, 560); gg.quadraticCurveTo(420, 380, 900, 640); gg.quadraticCurveTo(1300, 860, 1500, 1100); gg.lineTo(-40, 1100); gg.closePath(); },
    gg => { gg.beginPath(); gg.ellipse(140, 250, 260, 230, 0.2, 0, 7); },
    gg => { gg.beginPath(); gg.ellipse(1620, 420, 300, 300, 0, 0, 7); },
    gg => { gg.beginPath(); gg.moveTo(1150, 1100); gg.quadraticCurveTo(1500, 720, 2120, 760); gg.lineTo(2120, 1100); gg.closePath(); },
  ];
  for (const m of masses) { cel(g, m, STONE, SH, { lx: 40, ly: -40, line: LINE, lw: 4 }); g.save(); m(g); g.clip(); weather(g, -40, 0, W, DH, r, { patches: 50, size: 70, colors: ['#7fa7a0', '#c96b4a', '#a6a0b9', '#d7b48d'], cracks: 18 }); g.restore(); }
  g.fillStyle = '#c65f3d'; g.save(); masses[1](g); g.clip(); g.fillRect(-200, 200, 700, 34); g.restore();
  g.save(); masses[2](g); g.clip(); g.fillRect(1300, 330, 700, 30); g.restore();
  // moss beds along the top of the stone, with flowers
  for (let i = 0; i < 70; i++) { const x = r() * W, y = 420 + r() * 600; moss(g, x, y, 50 + r() * 90, r, { flowers: (r() * 6) | 0, n: 1.4 }); }
  for (let i = 0; i < 26; i++) moss(g, r() * 400, 60 + r() * 380, 50 + r() * 60, r, { flowers: 3 });
  for (let i = 0; i < 26; i++) moss(g, 1450 + r() * 600, 200 + r() * 400, 50 + r() * 60, r, { flowers: 3 });
  // the sapling: trunk rising out of frame, roots gripping the stone
  const tr = { x: 980, y: 760 };
  g.lineCap = 'round';
  const root = (pts, w) => { for (const [col, ww, dx] of [[LINE, w + 5, 0], ['#5a4433', w, 0], ['#8a6a4f', w * 0.35, -w * 0.2]]) { g.strokeStyle = col; g.lineWidth = ww; g.beginPath(); g.moveTo(pts[0][0] + dx, pts[0][1]); for (let i = 1; i < pts.length - 1; i += 2) g.quadraticCurveTo(pts[i][0] + dx, pts[i][1], pts[i + 1][0] + dx, pts[i + 1][1]); g.stroke(); } };
  root([[tr.x, tr.y], [880, 820], [760, 1000]], 26); root([[tr.x, tr.y], [1060, 860], [1210, 920]], 24); root([[tr.x, tr.y], [930, 880], [960, 1080]], 20);
  root([[tr.x, tr.y], [1150, 760], [1330, 700]], 16); root([[tr.x, tr.y], [800, 760], [640, 820]], 14);
  root([[tr.x, tr.y + 10], [900, 400], [760, -40]], 46);
  // leaves at the top of frame
  for (let i = 0; i < 40; i++) moss(g, 560 + r() * 500, r() * 260, 60 + r() * 80, r, { dark: '#4a7a3a', mid: '#8bb35a', hi: '#d6e48e' });
  return { blurred, fg, perch: { x: 1060, y: 820 } };
}
function shoulderDraw(g, t, L, phase) {
  const [sx, sy] = phase === 'flee' ? shake(t, 6, 3) : [0, 0];
  const camX = lerp(0, 40, t / 6);
  g.drawImage(L.blurred, -100 - camX * 0.3, 0);
  g.drawImage(L.fg, -100 - camX + sx, sy);
  const p = L.perch;
  if (phase === 'arrive') {
    // flies in from the right, lands at 2.0 s, hops twice, looks around
    if (t < 2.0) { const k = ease(t / 2.0); bluebird(g, lerp(2050, p.x, k) - camX, lerp(420, p.y, k) - Math.sin(k * 3.14) * 120, 46, { dir: -1, fly: true, w: Math.sin(t * 30) }); }
    else { const h = t > 3 && t < 3.3 ? Math.sin((t - 3) / 0.3 * 3.14) : t > 4.2 && t < 4.5 ? Math.sin((t - 4.2) / 0.3 * 3.14) : 0; const dx = t > 3 ? (t > 4.2 ? -60 : -30) : 0; bluebird(g, p.x + dx - camX, p.y, 46, { dir: t > 4.6 ? 1 : -1, hop: h, tilt: Math.sin(t * 2) * 0.08 }); }
  } else {
    const gx = p.x - 60 - camX;
    if (t < 0.55) bluebird(g, gx, p.y, 46, { dir: -1, tilt: t > 0.3 ? -0.2 : 0 });
    else { const k = (t - 0.55) / 1.2; bluebird(g, gx - k * 200, p.y - k * k * 900 - k * 200, 46 + k * 30, { dir: -1, fly: true, w: Math.sin(t * 34) }); }
    // bits of stone and moss shaken loose
    particles(30, 77, (i, q) => { const t0 = q[0] * 1.2, lt = t - t0; if (lt < 0) return; g.fillStyle = q[1] < 0.5 ? '#5d4a3a' : '#5f8a45'; g.beginPath(); g.arc(700 + q[2] * 700 + sx, 600 + q[3] * 300 + 400 * lt * lt, 3 + q[4] * 6, 0, 7); g.fill(); });
  }
}
const shot2 = { name: 'bird-arrives', setup: shoulderClose, draw: (g, t, L) => shoulderDraw(g, t, L, 'arrive') };
const shot6 = { name: 'bird-flees', setup: shoulderClose, draw: (g, t, L) => shoulderDraw(g, t, L, 'flee') };

// ---------- shot 3: the sleeping face, the sun creeping across it ----------
function faceClose() {
  const r = rng(401), W = DW + 200;
  const bg = layer(W, DH), b = bg.getContext('2d');
  const gr = b.createLinearGradient(0, 0, 0, DH); gr.addColorStop(0, '#a5b9a8'); gr.addColorStop(1, '#d9dcc3'); b.fillStyle = gr; b.fillRect(0, 0, W, DH);
  for (let x = 0; x < W; x += 120 + r() * 160) trunk(b, x, 0, DH, 50 + r() * 50, r, { fog: 0.5, haze: '#dfe2cc', ivy: 0.3 });
  b.filter = 'blur(10px)'; b.drawImage(bg, 0, 0); b.filter = 'none';
  // the face (shadow pass and lit pass painted separately; the light sweeps between them)
  const paint = (lit) => {
    const c = layer(W, DH), g = c.getContext('2d'), rr = rng(402);
    const S = lit ? '#e9d3b2' : '#9b97ad', S2 = lit ? '#cfb08d' : '#7a768f', LINE = '#3d3748';
    const dome = gg => { gg.beginPath(); gg.moveTo(330, 1100); gg.lineTo(360, 500); gg.quadraticCurveTo(900, -40, 1500, 470); gg.lineTo(1560, 1100); gg.closePath(); };
    cel(g, dome, S, S2, { lx: 60, ly: -50, line: LINE, lw: 5 });
    g.save(); dome(g); g.clip(); weather(g, 330, 0, 1560, DH, rr, { patches: 40, size: 80, colors: lit ? ['#c96b4a', '#86aba3', '#d9b38c'] : ['#8e4f43', '#5f7e80', '#8a7f8c'], cracks: 14 }); g.restore();
    // visor: two big lenses
    for (const [x, rot] of [[720, 0.1], [1170, -0.1]]) {
      const lens = gg => { gg.beginPath(); gg.ellipse(x, 640, 230, 140, rot, 0, 7); };
      cel(g, lens, lit ? '#8fc0b2' : '#5b8580', lit ? '#5f8f88' : '#3e5d5c', { lx: 0, ly: -40, line: LINE, lw: 6 });
      g.strokeStyle = 'rgba(30,30,40,0.6)'; g.lineWidth = 8; g.beginPath(); g.moveTo(x - 200, 640); g.lineTo(x + 200, 640 - rot * 300); g.stroke();
    }
    g.fillStyle = lit ? '#2f3b3f' : '#232a2e'; g.beginPath(); g.roundRect(905, 520, 90, 300, 20); g.fill();
    // rust brow and shoulder fans
    g.fillStyle = lit ? '#c65f3d' : '#7f3d2d'; g.beginPath(); g.roundRect(560, 300, 220, 160, 40); g.fill(); g.beginPath(); g.roundRect(1040, 250, 160, 120, 40); g.fill();
    for (const [x, y, s] of [[1720, 640, 120], [1200, 120, 90], [420, 160, 80]]) {
      cel(g, gg => { gg.beginPath(); gg.arc(x, y, s, 0, 7); }, lit ? '#f1ebe3' : '#a9a4b0', lit ? '#c7bfc4' : '#8a8494', { lx: 10, ly: -8, line: LINE, lw: 4 });
      g.fillStyle = lit ? '#c4523c' : '#7d3a30'; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.4) * s * 0.9, y + Math.sin(a + 0.4) * s * 0.9, x + Math.cos(a + 0.75) * s * 0.8, y + Math.sin(a + 0.75) * s * 0.8); g.closePath(); g.fill(); }
    }
    // chin plate
    cel(g, gg => { gg.beginPath(); gg.roundRect(250, 860, 1450, 260, 40); }, lit ? '#e7c9a0' : '#8f8aa0', lit ? '#c3a07c' : '#6f6a85', { lx: 30, ly: -30, line: LINE, lw: 5 });
    g.save(); g.beginPath(); g.roundRect(250, 860, 1450, 260, 40); g.clip(); weather(g, 250, 860, 1700, 1100, rr, { patches: 20, size: 70, colors: lit ? ['#c96b4a', '#a3876c'] : ['#7d4c43', '#6b6070'] }); g.restore();
    // moss: big clumps on the brow and cheeks
    const md = lit ? {} : { dark: '#2c4b33', mid: '#4f7442', hi: '#7f9a5c' };
    for (const [x, y, s] of [[300, 700, 160], [420, 900, 150], [1500, 300, 140], [1650, 900, 170], [1400, 820, 120], [880, 260, 110], [180, 380, 130], [1820, 360, 120]]) moss(g, x, y, s, rr, { ...md, n: 1.5, flowers: lit ? 4 : 0 });
    return c;
  };
  return { bg, dark: paint(false), lit: paint(true) };
}
const shot3 = {
  name: 'face', setup: faceClose,
  draw(g, t, L) {
    const z = lerp(1, 1.05, t / 6.5); g.translate(DW / 2, DH / 2); g.scale(z, z); g.translate(-DW / 2, -DH / 2);
    g.drawImage(L.bg, -100, 0);
    g.drawImage(L.dark, -100, 0);
    // sunlight sweeps right→left across the face
    const edge = lerp(1900, 500, ease(clamp(t / 6))), lit = layer(DW, DH);
    const lg = lit.getContext('2d'); lg.drawImage(L.lit, -100, 0);
    lg.globalCompositeOperation = 'destination-in'; const m = lg.createLinearGradient(edge - 160, 0, edge + 160, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)');
    lg.fillStyle = m; lg.fillRect(0, 0, DW, DH);
    g.drawImage(lit, 0, 0);
    motes(g, t, 40, 9);
  },
};

// ---------- shot 4: the chest lamp kindles ----------
function chestClose() {
  const r = rng(501), W = DW + 200, c = layer(W, DH), g = c.getContext('2d'), LINE = '#3d3748';
  g.fillStyle = '#4f5a49'; g.fillRect(0, 0, W, DH);
  for (let x = 0; x < W; x += 140 + r() * 120) trunk(g, x, 0, DH, 40 + r() * 40, r, { fog: 0.3, haze: '#9fae94', ivy: 0.2 });
  g.filter = 'blur(8px)'; g.drawImage(c, 0, 0); g.filter = 'none';
  const plate = gg => { gg.beginPath(); gg.moveTo(150, 1100); gg.lineTo(260, 120); gg.quadraticCurveTo(1060, -60, 1900, 140); gg.lineTo(2000, 1100); gg.closePath(); };
  cel(g, plate, '#bdb4c4', '#8a839c', { lx: 40, ly: -30, line: LINE, lw: 5 });
  g.save(); plate(g); g.clip(); weather(g, 150, 0, 2000, DH, r, { patches: 60, size: 80, colors: ['#c96b4a', '#86aba3', '#d9b38c', '#a39bb5'], cracks: 20 }); g.fillStyle = '#c65f3d'; g.fillRect(0, 300, W, 50); g.fillRect(0, 760, W, 40); g.restore();
  // bezel
  cel(g, gg => { gg.beginPath(); gg.arc(1060, 520, 330, 0, 7); }, '#a39cb0', '#6a6480', { lx: 20, ly: -16, line: LINE, lw: 6 });
  cel(g, gg => { gg.beginPath(); gg.arc(1060, 520, 280, 0, 7); }, '#8d86a0', '#5b5670', { lx: -10, ly: 12, line: LINE, lw: 5 });
  // moss and flowers around the bezel and along the bottom
  for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = 340 + r() * 500, x = 1060 + Math.cos(a) * d, y = 520 + Math.sin(a) * d * 0.8; moss(g, x, y, 50 + r() * 90, r, { flowers: (r() * 5) | 0, n: 1.4 }); }
  for (let i = 0; i < 40; i++) moss(g, r() * W, 880 + r() * 200, 60 + r() * 70, r, { flowers: 5, n: 1.6 });
  // a vine across the top right
  g.strokeStyle = '#3e2e24'; g.lineWidth = 14; g.beginPath(); g.moveTo(1500, -20); g.quadraticCurveTo(1600, 120, 1820, 80); g.stroke();
  return { c };
}
const shot4 = {
  name: 'lamp', setup: chestClose,
  draw(g, t, L) {
    const z = lerp(1, 1.06, t / 5.5); g.translate(1060 - 100, 520); g.scale(z, z); g.translate(-(1060 - 100), -520);
    g.drawImage(L.c, -100, 0);
    const k = smooth(0.6, 4.6, t), flick = noise1(t * 14, 4) * 0.5 + 0.5;
    const x = 960, y = 520, R = 270;
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    g.fillStyle = '#211d26'; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    const a = clamp(k * (0.85 + flick * 0.15));
    const gr = g.createRadialGradient(x - 40, y - 40, 10, x, y, R); gr.addColorStop(0, `rgba(255,232,160,${a})`); gr.addColorStop(0.55, `rgba(248,176,88,${a})`); gr.addColorStop(1, `rgba(170,90,40,${a})`);
    g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    g.strokeStyle = mix('#5c566c', '#5a3626', k); g.lineWidth = 26; g.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * R, y + Math.sin(an) * R); g.stroke(); }
    g.beginPath(); g.arc(x, y, R * 0.55, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 30, 0, 7); g.fillStyle = mix('#5c566c', '#5a3626', k); g.fill();
    g.restore();
    g.strokeStyle = '#3d3748'; g.lineWidth = 8; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke();
    g.save(); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(x, y, R * 0.6, x, y, R * 2.6); gl.addColorStop(0, `rgba(255,180,90,${0.4 * k})`); gl.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = gl; g.fillRect(0, 0, DW, DH); g.restore();
  },
};

// ---------- shot 5: the clearing from above; the ground trembles ----------
const shot5 = {
  name: 'clearing-above', setup: () => canopyTop(601, { hole: { x: (DW + 2 * PAD) / 2, y: 260 + DH / 2, rx: 420, ry: 210 } }),
  draw(g, t, L) {
    const [sx, sy] = shake(t, smooth(0.5, 2.5, t) * 5, 11), z = lerp(1, 1.04, t / 2.5);
    g.translate(DW / 2, DH / 2); g.scale(z, z); g.translate(-DW / 2, -DH / 2);
    g.drawImage(L.c, -PAD + sx, -PAD + sy);
    // the pond shivers
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const k = ((t * 0.9 + i / 3) % 1); g.globalAlpha = (1 - k) * smooth(0.4, 1.2, t); g.beginPath(); g.ellipse(DW / 2 + sx, DH / 2 + 74 + sy, 40 + k * 220, 12 + k * 50, 0, 0, 7); g.stroke(); }
    g.restore();
    // drifting mist over the canopy
    g.globalAlpha = 0.18; const r = rng(66); for (let i = 0; i < 14; i++) blob(g, (r() * DW + t * 30) % (DW + 400) - 200, r() * DH, 200, 60, '#f3efd8', r, 10, 0.4); g.globalAlpha = 1;
  },
};

// ---------- shot 7: the canopy and the morning sky; every bird lifts at once ----------
const shot7 = {
  name: 'flock', setup: () => {
    const r = rng(701), W = DW + 2 * PAD;
    const sky = layer(W, DH), s = sky.getContext('2d');
    const gr = s.createLinearGradient(0, 0, 0, 600); gr.addColorStop(0, '#93aaa6'); gr.addColorStop(0.35, '#ead5b6'); gr.addColorStop(1, '#f8dda6'); s.fillStyle = gr; s.fillRect(0, 0, W, DH);
    for (const [x, y, l, t] of [[60, 70, 700, 36], [840, 120, 900, 30], [1700, 60, 700, 32]]) cloudStrip(s, x, y, l, t, r);
    const far = layer(W, DH), f = far.getContext('2d');
    for (let x = -40; x < W + 40; x += 60) crown(f, x, 520 + r() * 30, 70 + r() * 30, 0.45, r);
    f.fillStyle = 'rgba(246,230,196,0.35)'; f.fillRect(0, 0, W, DH);
    const near = layer(W, DH), n = near.getContext('2d');
    for (let x = -40; x < W + 40; x += 110) crown(n, x, 640 + r() * 60, 160 + r() * 60, 0.05, r, { base: '#2f6a46', mid: '#5f9a4c', hi: '#c6d67a' });
    n.fillStyle = '#2f5a3a'; n.fillRect(0, 760, W, 400);
    for (let x = -40; x < W + 40; x += 130) crown(n, x, 860 + r() * 80, 200 + r() * 70, 0, r, { base: '#1f4d36', mid: '#3f7a40', hi: '#9cbf5f' });
    repaint(near, 26000, 7, 702, 400, DH);
    return { sky, far, near };
  },
  draw(g, t, L) {
    const [sx, sy] = shake(t, 4, 21);
    g.drawImage(L.sky, -PAD, 0); g.drawImage(L.far, -PAD + sx * 0.3, sy * 0.3);
    // birds burst up out of the canopy and wheel away
    particles(320, 703, (i, q) => {
      const t0 = q[0] * 1.3, lt = t - t0; if (lt < 0) return;
      const x0 = q[1] * DW, y0 = 620 + q[2] * 200, vx = (q[3] - 0.4) * 320, vy = -(260 + q[4] * 260);
      const x = x0 + vx * lt + Math.sin(lt * 2 + i) * 30, y = y0 + vy * lt + 70 * lt * lt;
      const s = 3.5 + q[5] * 4; flyer(g, x, y, s, Math.sin(t * (14 + q[5] * 6) + i), '#2f2a28');
    });
    g.drawImage(L.near, -PAD + sx, sy);
  },
};

export const SHOTS_A = [
  [0, 6.25, shot0], [6.25, 12.5, shot1], [12.5, 18.5, shot2], [18.5, 25.0, shot3], [25.0, 30.5, shot4],
  [30.5, 33.0, shot5], [33.0, 34.75, shot6], [34.75, 37.5, shot7],
];
