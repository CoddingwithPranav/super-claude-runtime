// The Moss Keeper: a stone-and-iron giant, cel-shaded, overgrown. A rig of pre-painted parts.
// Local units: feet at y=0, up is −y, ~1000 units tall to the top of the raised fans.
// draw(g, pose, x, y, scale) — pose: { arm (0 hanging … 1 raised to the bar), lamp, eyes, look (head pitch −1 down … 1 up),
//   tilt (radians), thrust (feet flames 0..1), flick, fan (rotation), shed (0..1 moss falling), bob }
import { rng, layer, blob, cel, weather, moss, jit, lerp, clamp, ease, flame } from './lib.js';

const RES = 1.6;                         // sprite pixels per unit
const STONE = '#b8b0c2', STONE_D = '#77718d', TAN = '#e2c49e', TAN_D = '#b8977a', RUST = '#c45f3c', LINE = '#3d3748';

function part(w, h, px, py, paint, seed) {
  const pad = 40, c = layer((w + pad * 2) * RES, (h + pad * 2) * RES), g = c.getContext('2d'), r = rng(seed);
  g.scale(RES, RES); g.translate(pad, pad);
  paint(g, r, w, h);
  return { c, ox: px + pad, oy: py + pad };
}
const rr = (x, y, w, h, rad) => g => { g.beginPath(); g.roundRect(x, y, w, h, rad); };
const ell = (x, y, rx, ry) => g => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); };

function surface(g, path, x, y, w, h, r, { light = STONE, dark = STONE_D, patches = 8, rust = true, mossy = 1, flowers = 2 } = {}) {
  cel(g, path, light, dark, { lx: 0.12 * w, ly: -0.1 * h, line: LINE, lw: 3.2 });
  g.save(); path(g); g.clip();
  weather(g, x, y, x + w, y + h, r, { patches, size: Math.min(w, h) * 0.22, colors: [TAN, TAN_D, '#86aba3', '#a6a2b8'], cracks: 3 });
  if (rust) { g.fillStyle = RUST; g.fillRect(x, y + h * (0.25 + r() * 0.4), w, Math.max(6, h * 0.05)); }
  g.restore();
  if (mossy > 0) {
    const n = Math.round(mossy * (w * h) / 5500) + 1;
    for (let i = 0; i < n; i++) moss(g, x + r() * w, y + Math.pow(r(), 1.6) * h, 20 + r() * 36 * mossy, r, { flowers: (r() * flowers) | 0 });
  }
}

export function createGiant(seed = 7) {
  const P = {};
  P.foot = part(180, 80, 90, 80, (g, r) => surface(g, rr(0, 0, 180, 80, 24), 0, 0, 180, 80, r, { light: TAN, dark: TAN_D, rust: false, mossy: 0.6 }), seed + 1);
  P.leg = part(150, 310, 75, 0, (g, r) => { surface(g, rr(0, 0, 150, 310, 50), 0, 0, 150, 310, r, { mossy: 1.2 }); surface(g, ell(75, 165, 62, 42), 13, 123, 124, 84, r, { light: TAN, dark: TAN_D, rust: false, mossy: 0.4 }); }, seed + 2);
  P.pelvis = part(310, 110, 155, 55, (g, r) => surface(g, rr(0, 0, 310, 110, 40), 0, 0, 310, 110, r, { mossy: 1.4, rust: false }), seed + 3);
  P.torso = part(450, 350, 225, 350, (g, r) => {
    surface(g, rr(0, 0, 450, 350, 90), 0, 0, 450, 350, r, { mossy: 0, patches: 14 });
    g.fillStyle = RUST; g.fillRect(8, 250, 434, 16); g.strokeStyle = LINE; g.lineWidth = 2.5; g.strokeRect(8, 250, 434, 16);
    // lamp bezel (the glass is drawn per frame)
    cel(g, ell(225, 170, 86, 86), '#b9b2c4', '#6e6884', { lx: 10, ly: -8, line: LINE, lw: 3.5 });
    // moss clear of the lamp
    for (let i = 0; i < 26; i++) { const x = r() * 450, y = r() * 330; if (Math.hypot(x - 225, y - 170) < 110) continue; moss(g, x, y, 24 + r() * 40, r, { flowers: (r() * 3) | 0 }); }
    for (let i = 0; i < 10; i++) moss(g, 20 + r() * 100, 40 + r() * 280, 30 + r() * 30, r, { flowers: 1 });
  }, seed + 4);
  P.shoulder = part(200, 190, 100, 95, (g, r) => { surface(g, ell(100, 95, 100, 92), 0, 3, 200, 184, r, { light: '#d6cdd8', mossy: 1.3, flowers: 3 }); }, seed + 5);
  P.upper = part(120, 240, 60, 20, (g, r) => surface(g, rr(0, 0, 120, 240, 46), 0, 0, 120, 240, r, { mossy: 1.1 }), seed + 6);
  P.fore = part(110, 230, 55, 15, (g, r) => surface(g, rr(0, 0, 110, 230, 42), 0, 0, 110, 230, r, { light: TAN, dark: TAN_D, mossy: 0.9 }), seed + 7);
  P.hand = part(130, 120, 65, 10, (g, r) => surface(g, rr(0, 0, 130, 120, 34), 0, 0, 130, 120, r, { mossy: 0.5, rust: false }), seed + 8);
  P.head = part(200, 160, 100, 160, (g, r) => {
    surface(g, g2 => { g2.beginPath(); g2.moveTo(10, 160); g2.lineTo(10, 70); g2.quadraticCurveTo(100, -30, 190, 70); g2.lineTo(190, 160); g2.closePath(); }, 10, 0, 180, 160, r, { mossy: 0.5, rust: false });
    g.fillStyle = '#d4733f'; g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.roundRect(92, -24, 16, 50, 6); g.fill(); g.stroke();
  }, seed + 9);
  P.fan = part(120, 120, 60, 60, (g, r) => {
    cel(g, ell(60, 60, 56, 56), '#f1ebe3', '#c7bfc4', { lx: 8, ly: -6, line: LINE, lw: 3 });
    g.fillStyle = '#c4523c'; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.3; g.beginPath(); g.moveTo(60, 60); g.quadraticCurveTo(60 + Math.cos(a + 0.4) * 50, 60 + Math.sin(a + 0.4) * 50, 60 + Math.cos(a + 0.75) * 44, 60 + Math.sin(a + 0.75) * 44); g.closePath(); g.fill(); }
    g.fillStyle = LINE; g.beginPath(); g.arc(60, 60, 7, 0, 7); g.fill();
  }, seed + 10);
  P.bar = part(330, 30, 165, 15, (g, r) => { cel(g, rr(0, 0, 330, 30, 12), '#a9a2b6', '#6f6985', { lx: 0, ly: -6, line: LINE, lw: 2.5 }); for (let i = 0; i < 6; i++) moss(g, r() * 330, 6, 22, r); }, seed + 11);
  P.tree = part(240, 330, 120, 330, (g, r) => {
    g.strokeStyle = '#5a4433'; g.lineCap = 'round';
    g.lineWidth = 12; g.beginPath(); g.moveTo(120, 330); g.quadraticCurveTo(110, 220, 130, 120); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(124, 180); g.quadraticCurveTo(80, 140, 60, 120); g.moveTo(128, 160); g.quadraticCurveTo(170, 130, 190, 110); g.stroke();
    for (const [x, y, s] of [[60, 100, 70], [130, 70, 90], [190, 95, 70], [120, 130, 60]]) moss(g, x, y, s, r, { dark: '#356b35', mid: '#69a046', hi: '#b8d771', n: 2 });
  }, seed + 12);

  const put = (g, p, x, y, rot = 0, sx = 1) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1) g.scale(sx, 1); g.drawImage(p.c, -p.ox, -p.oy, p.c.width / RES, p.c.height / RES); g.restore(); };

  function arm(g, side, a, pose) {
    // a: 0 hanging … 1 raised. side −1 = screen-left.
    const up = lerp(-0.15, 3.49, a), bend = lerp(0.1, -0.85, a);
    g.save(); g.translate(side * 250, -700); g.scale(side, 1);
    g.rotate(up);
    put(g, P.upper, 0, -20);
    g.translate(0, 205); g.rotate(bend);
    put(g, P.fore, 0, -15);
    g.translate(0, 205);
    put(g, P.hand, 0, -10);
    if (a > 0.5) { g.save(); g.translate(0, 60); g.rotate(pose.fan * side); put(g, P.fan, 0, 0); g.restore(); }
    g.restore();
  }

  function lamp(g, k, flick) {
    const x = 0, y = -580, R = 66;
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    g.fillStyle = '#2b2733'; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    if (k > 0) {
      const a = clamp(k * (0.92 + flick * 0.08));
      const gr = g.createRadialGradient(x, y, 4, x, y, R);
      gr.addColorStop(0, `rgba(255,236,170,${a})`); gr.addColorStop(0.6, `rgba(250,180,90,${a})`); gr.addColorStop(1, `rgba(196,110,50,${a})`);
      g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    }
    g.strokeStyle = k > 0.3 ? '#5b3a2a' : '#7c7690'; g.lineWidth = 7;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); g.stroke(); }
    g.beginPath(); g.arc(x, y, R * 0.55, 0, 7); g.stroke();
    g.restore();
    g.strokeStyle = LINE; g.lineWidth = 4; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke();
    if (k > 0) { // glow spilling out
      g.save(); g.globalCompositeOperation = 'lighter';
      const gl = g.createRadialGradient(x, y, R * 0.5, x, y, R * 3.2); gl.addColorStop(0, `rgba(255,190,100,${0.45 * k})`); gl.addColorStop(1, 'rgba(255,170,80,0)');
      g.fillStyle = gl; g.fillRect(x - R * 3.2, y - R * 3.2, R * 6.4, R * 6.4); g.restore();
    }
  }

  function head(g, pose) {
    g.save(); g.translate(0, -735); g.rotate(-pose.look * 0.08); g.translate(0, pose.look * -6);
    put(g, P.head, 0, 0);
    // visor: two lenses
    for (const s of [-1, 1]) {
      g.save(); g.translate(s * 40, -70);
      g.beginPath(); g.ellipse(0, 0, 36, 24, s * 0.12, 0, 7); g.fillStyle = '#7fb3a8'; g.fill(); g.strokeStyle = LINE; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.ellipse(0, 4 - pose.look * 4, 30, 12, s * 0.12, 0, 7); g.fillStyle = '#3f6e6c'; g.fill();
      if (pose.eyes > 0) { g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(0, 0, 2, 0, 0, 70); gl.addColorStop(0, `rgba(255,230,150,${pose.eyes})`); gl.addColorStop(0.35, `rgba(255,200,110,${pose.eyes * 0.6})`); gl.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = gl; g.fillRect(-70, -70, 140, 140); }
      g.restore();
    }
    g.restore();
  }

  function draw(g, pose, x, y, scale) {
    const p = { arm: 0, lamp: 0, eyes: 0, look: 0, tilt: 0, thrust: 0, flick: 0, fan: 0, bob: 0, ...pose };
    g.save(); g.translate(x, y); g.scale(scale, scale); g.rotate(p.tilt); g.translate(0, p.bob);
    if (p.thrust > 0) for (const s of [-1, 1]) flame(g, s * 95, 10, Math.PI / 2, 260 * p.thrust, 110 * Math.min(1, p.thrust * 1.5), p.flick);
    for (const s of [-1, 1]) { put(g, P.leg, s * 95, -380); put(g, P.foot, s * 100, 0, 0, s); }
    put(g, P.pelvis, 0, -350);
    // the far arm behind the torso when raised
    if (p.arm > 0.6) { const k = ease(clamp((p.arm - 0.6) * 2.5)); g.save(); g.globalAlpha = k; g.translate(0, -1085); g.scale(1.38, 1); put(g, P.bar, 0, 0); g.restore(); }
    put(g, P.tree, 175, -770);
    for (const s of [-1, 1]) arm(g, s, p.arm, p);
    put(g, P.torso, 0, -400);
    lamp(g, p.lamp, p.flick);
    head(g, p);
    for (const s of [-1, 1]) put(g, P.shoulder, s * 235, -705, 0, s);
    g.restore();
  }
  return { draw };
}
