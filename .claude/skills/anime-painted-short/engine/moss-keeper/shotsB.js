// Shots 8–17: the giant wakes, rises and leaves.
import { DW, DH, rng, layer, blob, cel, weather, moss, trunk, cloudStrip, crown, mix, jit, lerp, clamp, smooth, ease, noise1, particles, leaf, flame, puff, bluebird } from './lib.js';
import { PAD, forestSet, rays, motes, canopyTop, canopyHole, cloudSea } from './env.js';

const shake = (t, amt, seed = 1) => [noise1(t * 9, seed) * amt, noise1(t * 9, seed + 7) * amt];
const LEAVES = ['#6f9a3f', '#a7bf55', '#c99a3e', '#8a6a3a', '#4f7d3a'];
// moss and leaves shaken off a body around (cx, cy), spread w, since t0
function shed(g, t, t0, n, seed, cx, cy, w, h) {
  particles(n, seed, (i, q) => {
    const lt = t - t0 - q[0] * 2.5; if (lt < 0) return;
    const x = cx + (q[1] - 0.5) * w + (q[2] - 0.5) * 80 * lt + Math.sin(lt * 3 + i) * 12, y = cy + (q[3] - 0.5) * h + 30 * lt + 260 * lt * lt;
    if (y > DH + 40) return;
    if (q[4] < 0.5) leaf(g, x, y, 5 + q[5] * 8, lt * 5 + i, LEAVES[i % 5]); else { g.fillStyle = q[5] < 0.5 ? '#5d4a3a' : '#7a6f66'; g.beginPath(); g.arc(x, y, 3 + q[5] * 6, 0, 7); g.fill(); }
  });
}
// dust billowing out from (x, y) at ground level; k 0..1 grows it
function dustBurst(g, t, t0, x, y, spread, seed, { n = 18, size = 90, life = 4 } = {}) {
  const r0 = rng(seed);
  for (let i = 0; i < n; i++) {
    const q = [r0(), r0(), r0(), r0()], lt = t - t0 - q[0] * 0.4; if (lt < 0) continue;
    const k = 1 - Math.exp(-lt * 1.6), dir = q[1] < 0.5 ? -1 : 1;
    const px = x + dir * k * spread * (0.3 + q[2]), py = y - k * 60 * q[3] - lt * 12, s = size * (0.4 + k * (0.8 + q[3]));
    const a = clamp(1 - (lt - life * 0.6) / (life * 0.4));
    if (a > 0) puff(g, px, py, s, rng(seed * 31 + i), a * 0.92, { shade: '#cbb69c', body: '#e4d1b3', lit: '#f7ebd3' });
  }
}

// ---------- shot 8: the giant rises ----------
const shot8 = {
  name: 'rise', setup: () => forestSet(801, { sky: true }),
  draw(g, t, L, G) {
    const tremor = smooth(0, 1, t) * (1 - smooth(7, 10, t)), [sx, sy] = shake(t, 7 * tremor, 31);
    const camX = lerp(-20, 20, ease(t / 11)), z = lerp(1, 1.06, ease(t / 11));
    g.translate(DW / 2, DH * 0.8); g.scale(z, z); g.translate(-DW / 2, -DH * 0.8); g.translate(sx, sy);
    g.drawImage(L.bg, -PAD - camX * 0.3, 0);
    const arm = 1 - ease(clamp((t - 2.2) / 4)), lift = ease(clamp((t - 1.6) / 5));
    G.draw(g, { arm, lamp: 1, flick: noise1(t * 12) * 0.5 + 0.5, eyes: smooth(6, 8, t) * 0.5, fan: t * 0.4, look: lerp(-0.4, 0, lift) }, 900 - camX * 0.55, 912 - lift * 30, 0.72 + lift * 0.04);
    shed(g, t, 1.6, 140, 811, 900 - camX * 0.55, 600, 520, 520);
    g.drawImage(L.ground, -PAD - camX * 0.7, 0);
    dustBurst(g, t, 1.5, 900 - camX * 0.6, 905, 520, 812, { n: 26, size: 80, life: 6 });
    dustBurst(g, t, 4.5, 900 - camX * 0.6, 915, 700, 813, { n: 20, size: 70, life: 5 });
    rays(g, 0.7);
    g.drawImage(L.front, -PAD - camX, 0);
  },
};

// ---------- shot 9: low angle, the head lifts and the eyes light ----------
const shot9 = {
  name: 'eyes', setup: () => forestSet(901, { sky: true }),
  draw(g, t, L, G) {
    const z = lerp(1, 1.04, t / 4);
    g.translate(DW / 2, DH); g.scale(z, z); g.translate(-DW / 2, -DH);
    g.drawImage(L.bg, -PAD - 200, -300, (DW + 2 * PAD) * 1.35, DH * 1.35);
    const look = lerp(-1, 0.7, ease(clamp((t - 0.3) / 2))), eyes = smooth(1.6, 2.4, t);
    G.draw(g, { arm: 0.08, lamp: 1, flick: noise1(t * 12) * 0.5 + 0.5, eyes, look, fan: t * 0.5 }, 1000, 1980, 2.2);
    shed(g, t, 0, 90, 911, 1000, 300, 1400, 600);
    g.save(); g.beginPath(); g.rect(-50, -50, 330, DH + 100); g.rect(1700, -50, 300, DH + 100); g.clip(); g.drawImage(L.front, -PAD - 200, -300, (DW + 2 * PAD) * 1.25, DH * 1.25); g.restore();
  },
};

// ---------- shots 10 & 15: looking up through the canopy ----------
function holeDraw(g, t, L, G, rising) {
  const cx = DW / 2, cy = DH / 2, rot = t * 0.03, z = lerp(1, rising ? 1.08 : 1.05, t / 2);
  g.fillStyle = '#fbe8b8'; g.fillRect(0, 0, DW, DH);
  const sun = g.createRadialGradient(cx, cy, 10, cx, cy, 520); sun.addColorStop(0, '#fffbe8'); sun.addColorStop(0.4, '#fde9b4'); sun.addColorStop(1, '#f2c27e'); g.fillStyle = sun; g.fillRect(0, 0, DW, DH);
  if (rising) {
    // the giant from below: small, climbing into the sun on its flames
    const k = ease(clamp(t / 1.84)), s = lerp(0.42, 0.06, k), y = lerp(cy + 140, cy - 20, k);
    g.save(); g.translate(cx, y); g.rotate(Math.PI); G.draw(g, { arm: 0, lamp: 1, eyes: 1, thrust: 1, flick: Math.random() * 0 + (noise1(t * 20) * 0.5 + 0.5) }, 0, 0, s); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(cx, y, 10, cx, y, 400 * (1 - k * 0.5)); gl.addColorStop(0, 'rgba(255,250,220,0.95)'); gl.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gl; g.fillRect(0, 0, DW, DH); g.restore();
  }
  g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(z, z); g.drawImage(L.c, -L.c.width / 2, -L.c.height / 2); g.restore();
  // leaves spiralling down toward the lens
  particles(rising ? 70 : 40, rising ? 151 : 101, (i, q) => {
    const lt = (t + q[0] * 3) % 3, a = q[1] * 6.28 + lt * 0.8, d = 80 + lt * 300 * (0.5 + q[2]);
    leaf(g, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, 6 + lt * 10 * q[3], lt * 4 + i, LEAVES[i % 5]);
  });
}
const shot10 = { name: 'look-up', setup: () => canopyHole(1001), draw: (g, t, L, G) => holeDraw(g, t, L, G, false) };
const shot15 = { name: 'ascent', setup: () => canopyHole(1501), draw: (g, t, L, G) => holeDraw(g, t, L, G, true) };

// ---------- shot 11: the back opens; thrusters ignite ----------
const shot11 = {
  name: 'thrusters', setup: () => {
    const r = rng(1101), W = DW + 200, c = layer(W, DH), g = c.getContext('2d'), LINE = '#3d3748';
    const sky = forestSet(1102, { sky: true }).bg;
    g.drawImage(sky, -PAD, 0);
    const back = gg => { gg.beginPath(); gg.moveTo(980, 1100); gg.lineTo(1000, 420); gg.quadraticCurveTo(1300, 230, 1650, 380); gg.lineTo(1700, 1100); gg.closePath(); };
    cel(g, back, '#a9a2ba', '#6f6986', { lx: 30, ly: -30, line: LINE, lw: 5 });
    g.save(); back(g); g.clip(); weather(g, 980, 230, 1700, DH, r, { patches: 30, size: 60, colors: ['#c96b4a', '#86aba3', '#d9b38c'] }); g.fillStyle = '#c65f3d'; g.fillRect(900, 520, 900, 30); g.restore();
    // the thruster frame: two struts carrying six nozzles
    g.lineCap = 'round';
    for (const [x0, y0, x1, y1] of [[1040, 420, 520, 160], [1040, 420, 500, 700], [520, 160, 500, 700]]) { g.strokeStyle = LINE; g.lineWidth = 58; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = '#8f88a3'; g.lineWidth = 46; g.stroke(); }
    const nozzles = [[520, 160], [430, 330], [520, 430], [420, 560], [500, 700], [640, 290]];
    for (const [x, y] of nozzles) {
      cel(g, gg => { gg.beginPath(); gg.ellipse(x, y, 62, 70, 0, 0, 7); }, '#a59eb4', '#6b6580', { lx: 12, ly: -10, line: LINE, lw: 4 });
      g.fillStyle = '#211d26'; g.beginPath(); g.ellipse(x - 14, y, 36, 44, 0, 0, 7); g.fill();
    }
    for (let i = 0; i < 70; i++) { const p = nozzles[i % 6]; moss(g, p[0] + (r() - 0.5) * 220, p[1] + (r() - 0.5) * 180, 30 + r() * 40, r, { flowers: (r() * 3) | 0 }); }
    for (let i = 0; i < 30; i++) moss(g, 1000 + r() * 700, 300 + r() * 700, 40 + r() * 60, r, { flowers: 2 });
    for (let x = 0; x < W; x += 260) trunk(g, x + (x > 900 ? 1100 : 0), 0, DH, 60, r, { fog: 0, ivy: 0.5 });
    return { c, nozzles };
  },
  draw(g, t, L) {
    const [sx, sy] = shake(t, 3 + smooth(0.5, 2, t) * 8, 41);
    g.drawImage(L.c, -100 + sx, sy);
    L.nozzles.forEach(([x, y], i) => {
      const k = smooth(0.3 + i * 0.18, 0.7 + i * 0.18, t); if (k <= 0) return;
      const fl = noise1(t * 30, i) * 0.5 + 0.5;
      g.save(); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(x - 100 + sx, y + sy, 10, x - 100 + sx, y + sy, 220); gl.addColorStop(0, `rgba(255,220,140,${0.5 * k})`); gl.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gl; g.fillRect(0, 0, DW, DH); g.restore();
      flame(g, x - 110 + sx, y + 30 + sy, Math.PI * 0.62, 420 * k, 70 * k, fl);
    });
  },
};

// ---------- shot 12: from above, the shockwave ----------
const shot12 = {
  name: 'shockwave', setup: () => canopyTop(1201, { hole: { x: (DW + 2 * PAD) / 2, y: 260 + DH / 2, rx: 240, ry: 160 }, floor: 'ground' }),
  draw(g, t, L) {
    const [sx, sy] = shake(t, 6, 51), cx = DW / 2, cy = DH / 2;
    g.drawImage(L.c, -PAD + sx, -PAD + sy);
    // the giant from above: shoulders, head, the sapling's crown, glowing under its feet
    g.save(); g.translate(cx + sx, cy + sy);
    g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(0, 0, 10, 0, 0, 260); gl.addColorStop(0, `rgba(255,230,150,${0.8 * smooth(0, 0.6, t)})`); gl.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gl; g.fillRect(-300, -300, 600, 600); g.globalCompositeOperation = 'source-over';
    const r = rng(1202);
    for (const [x, y, rr, c] of [[-70, 0, 46, '#c9c0cf'], [70, 0, 46, '#c9c0cf'], [0, 0, 60, '#b9b2c4'], [0, -6, 26, '#d8cfdc']]) { blob(g, x, y, rr, rr * 0.9, '#3d3748', r, 10, 0.1); blob(g, x - 2, y - 2, rr - 4, rr * 0.9 - 4, c, r, 10, 0.1); }
    moss(g, -60, -10, 50, r); moss(g, 50, 10, 40, r); moss(g, 30, -20, 60, r, { dark: '#356b35', mid: '#69a046', hi: '#b8d771' });
    g.restore();
    // rings: the blast flattening the canopy outward
    for (let i = 0; i < 3; i++) {
      const lt = t - 0.4 - i * 0.5; if (lt < 0) continue;
      const R = 120 + lt * 900, a = clamp(1 - lt / 2);
      g.save(); g.translate(cx + sx, cy + sy); g.scale(1, 0.62);
      g.strokeStyle = `rgba(255,255,245,${0.8 * a})`; g.lineWidth = 26 * a + 4; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke();
      g.strokeStyle = `rgba(255,255,245,${0.35 * a})`; g.lineWidth = 60 * a; g.beginPath(); g.arc(0, 0, R * 0.92, 0, 7); g.stroke();
      g.fillStyle = `rgba(250,246,226,${0.18 * a})`; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
      g.restore();
    }
    // mist blown out from the clearing
    g.globalAlpha = 0.35 * smooth(0.3, 1, t); const r2 = rng(1203);
    for (let i = 0; i < 26; i++) { const a = r2() * 6.28, d = 100 + t * 380 * (0.6 + r2()); blob(g, cx + Math.cos(a) * d + sx, cy + Math.sin(a) * d * 0.62 + sy, 120, 50, '#f6f1dc', r2, 10, 0.4); }
    g.globalAlpha = 1;
  },
};

// ---------- shot 13: lift-off ----------
const shot13 = {
  name: 'liftoff', setup: () => forestSet(801, { sky: true }),
  draw(g, t, L, G) {
    const [sx, sy] = shake(t, 12, 61);
    g.translate(sx, sy);
    g.drawImage(L.bg, -PAD, 0);
    const y = 940 - 200 * t - 760 * t * t * t, fl = noise1(t * 30) * 0.5 + 0.5;
    g.save(); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(900, Math.min(y, 912), 20, 900, 912, 700); gl.addColorStop(0, 'rgba(255,230,160,0.7)'); gl.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gl; g.fillRect(0, 0, DW, DH); g.restore();
    G.draw(g, { arm: 0.05, lamp: 1, eyes: 1, thrust: 1, flick: fl }, 900, y, 0.62);
    g.drawImage(L.ground, -PAD, 0);
    dustBurst(g, t, 0, 900, 910, 900, 1301, { n: 30, size: 110, life: 3 });
    g.drawImage(L.front, -PAD, 0);
  },
};

// ---------- shot 14: the blast of dust, a pillar of light where it went ----------
const shot14 = {
  name: 'blast', setup: () => forestSet(801, { sky: true }),
  draw(g, t, L) {
    const [sx, sy] = shake(t, 14 * (1 - t / 1.4), 71);
    g.translate(sx, sy);
    g.drawImage(L.bg, -PAD, 0);
    g.save(); g.globalCompositeOperation = 'lighter';
    const pw = 160 * (1 - t / 1.6); const pl = g.createLinearGradient(900 - pw, 0, 900 + pw, 0); pl.addColorStop(0, 'rgba(255,230,160,0)'); pl.addColorStop(0.5, `rgba(255,246,210,${0.9 - t * 0.4})`); pl.addColorStop(1, 'rgba(255,230,160,0)');
    g.fillStyle = pl; g.fillRect(900 - pw, 0, pw * 2, 900); g.restore();
    g.drawImage(L.ground, -PAD, 0);
    dustBurst(g, t + 0.6, 0, 900, 900, 1300, 1401, { n: 50, size: 150, life: 6 });
    dustBurst(g, t + 0.3, 0, 900, 700, 900, 1402, { n: 30, size: 130, life: 6 });
    particles(80, 1403, (i, q) => { const lt = t + q[0] * 0.3, a = q[1] * 6.28; const x = 900 + Math.cos(a) * lt * 900 * q[2], y = 800 + Math.sin(a) * lt * 500 * q[2] - 300 * lt + 400 * lt * lt; leaf(g, x, y, 4 + q[3] * 8, lt * 8 + i, i % 3 ? '#4a3a2c' : LEAVES[i % 5]); });
    g.drawImage(L.front, -PAD, 0);
  },
};

// ---------- shot 16: above the clouds ----------
const shot16 = {
  name: 'flight', setup: () => cloudSea(1601),
  draw(g, t, L, G) {
    const k = t / 6, camX = lerp(0, 120, ease(k));
    g.drawImage(L.sky, -PAD - camX * 0.2, 0);
    g.drawImage(L.far, -PAD - camX * 0.4, 0);
    // the path it flies: from close lower-left to a speck upper-right
    const pos = u => { const e = ease(u); return [lerp(760, 1420, e) - camX * 0.6, lerp(640, 300, e) + Math.sin(u * 3.14) * -40, lerp(0.95, 0.12, Math.pow(e, 0.7))]; };
    // contrail: past positions, fading
    g.save(); g.lineCap = 'round';
    for (let i = 40; i > 0; i--) { const u0 = Math.max(0, k - i * 0.02), u1 = Math.max(0, k - (i - 1) * 0.02); const [x0, y0, s0] = pos(u0), [x1, y1] = pos(u1); g.strokeStyle = `rgba(255,252,240,${0.75 * (1 - i / 40)})`; g.lineWidth = 6 + s0 * 30; g.beginPath(); g.moveTo(x0 - 60 * s0, y0 + 120 * s0); g.lineTo(x1 - 60 * s0, y1 + 120 * s0); g.stroke(); }
    g.restore();
    const [x, y, s] = pos(k), fl = noise1(t * 30) * 0.5 + 0.5;
    G.draw(g, { arm: 0.25, lamp: 1, eyes: 1, thrust: 0.9, flick: fl, tilt: 0.42, look: 0.5 }, x, y + 480 * s, s);
    g.drawImage(L.near, -PAD - camX * 1.3, 120 - t * 14);
  },
};

// ---------- shot 17: the empty forest; a trail in the sky; the bird comes back ----------
const shot17 = {
  name: 'coda', setup: () => forestSet(201),
  draw(g, t, L) {
    const camX = lerp(10, -30, ease(t / 10));
    g.drawImage(L.bg, -PAD - camX * 0.3, 0);
    // the contrail through the gap in the trees, slowly drifting and thinning
    g.save(); g.lineCap = 'round'; g.strokeStyle = `rgba(255,255,250,${0.85 - t * 0.04})`; g.lineWidth = 9 + t * 1.2;
    g.beginPath(); g.moveTo(830 - camX * 0.3, 840); g.bezierCurveTo(820, 600, 1020 + t * 4, 520, 980 + t * 6, 260); g.bezierCurveTo(960, 120, 1060, 60, 1120 + t * 8, -20); g.stroke(); g.restore();
    g.drawImage(L.ground, -PAD - camX * 0.7, 0);
    // a few leaves still coming down
    particles(26, 1701, (i, q) => { const lt = t * (0.6 + q[0] * 0.5) + q[1] * 10; const y = (lt * 70) % 1200 - 100, x = 500 + q[2] * 900 + Math.sin(lt * 1.5 + i) * 60; leaf(g, x, y, 7 + q[3] * 6, lt * 2 + i, LEAVES[i % 5]); });
    rays(g, 0.9);
    motes(g, t, 70, 17);
    // the bluebird returns and lands in the grass at the right
    if (t > 4.6) { const u = clamp((t - 4.6) / 1.8), e = ease(u); bluebird(g, lerp(2000, 1720, e), lerp(620, 1000, e) - Math.sin(u * 3.14) * 60, 30, u < 1 ? { dir: -1, fly: true, w: Math.sin(t * 30) } : { dir: -1, hop: t > 7.4 && t < 7.7 ? Math.sin((t - 7.4) / 0.3 * 3.14) : 0 }); }
    g.drawImage(L.front, -PAD - camX, 0);
  },
};

export const SHOTS_B = [
  [37.5, 48.5, shot8], [48.5, 52.5, shot9], [52.5, 54.75, shot10], [54.75, 57.25, shot11], [57.25, 60.42, shot12],
  [60.42, 61.42, shot13], [61.42, 62.83, shot14], [62.83, 64.67, shot15], [64.67, 70.67, shot16], [70.67, 80.625, shot17],
];
