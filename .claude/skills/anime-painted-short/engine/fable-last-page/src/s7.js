// Shot 7 — Sunrise. The sun clears the sea of clouds. The fox sits on the stone
// balcony, fur and grass whipping, tiny against the sky; a ring of wind rolls out.
import { W, H, lerp, clamp, smooth, twos, key, vgrad, rgrad, TAU, alpha, ink, cel, spline, rng, noise } from './lib.js';
import { dawnBoards, sun, windGrass } from './dawn.js';
import { drawFoxSide, standPose } from './fox.js';
import { lit } from './light.js';
import { paperBird } from './paper.js';

export function sittingFox(t, o = {}) {
  const tt = twos(t);
  const wave = Math.sin(tt * 9) * 0.35 + Math.sin(tt * 5.3) * 0.15;
  return standPose({ sit: 1, C: [26, -70], H: [-24, -24], neck: [18, -46], ha: o.ha ?? -0.75, mouth: o.mouth ?? 0.35,
    ears: o.ears ?? [-0.35 + Math.sin(tt * 11) * 0.06, -0.3], legs: { fn: [32, 0], ff: [24, 0], hn: [0, 0], hf: [0, 0] },
    tail: { a: -0.35 + wave * 0.2, curl: 0.15, wave: wave * (o.wind ?? 1), puff: 1.05 } });
}

export const shot7 = {
  start: 39, end: 44, bloom: 0.26, vignette: 0.32,
  build() { return dawnBoards(); },
  draw(g, t, B) {
    const rise = smooth(0, 5, t), S = 0.85;
    g.save(); g.translate(0, lerp(0, -26, rise));
    g.drawImage(B.sky, -100, -110, 2400 * S, 1100 * S);
    const sy = lerp(452, 360, smooth(0, 4.5, t));
    sun(g, 1010, sy, 1);
    g.drawImage(B.cumulus, -100, -110, 2400 * S, 1100 * S);
    g.drawImage(B.sea, -100, -110, 2400 * S, 1100 * S);
    // light breaking over the cloud tops toward us
    g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rgrad(g, 1010, 420, 0, 1100, [[0, 'rgba(255,220,150,0.35)'], [0.4, 'rgba(255,190,120,0.18)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(-200, 0, 2400, 1000); g.restore();
    // the ring of wind rolling outward across the cloud sea
    const rt = t - 1.9;
    if (rt > 0) {
      const rx = rt * 1250, ry = rx * 0.11, a = clamp(1 - rt / 3.2);
      g.save(); g.globalCompositeOperation = 'screen'; g.translate(1060, 470);
      g.filter = 'blur(10px)'; g.strokeStyle = `rgba(255,246,220,${a * 0.6})`; g.lineWidth = 46; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke();
      g.strokeStyle = `rgba(255,236,200,${a * 0.35})`; g.lineWidth = 120; g.beginPath(); g.ellipse(0, 6, rx * 0.93, ry * 0.9, 0, 0, TAU); g.stroke();
      g.filter = 'blur(2px)'; g.strokeStyle = `rgba(255,255,240,${a})`; g.lineWidth = 6; g.beginPath(); g.ellipse(0, -2, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, 4, rx * 0.97, ry * 0.95, 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke();
      g.filter = 'none'; g.restore();
    }
    g.restore();
    // the balcony, close and dark against the light, edge-lit in gold
    const by = 600;
    g.drawImage(B.ledge, -40, by - 16, W + 80, H - by + 30);
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = vgrad(g, 0, by, 0, H, [[0, '#f0c8b8'], [1, '#9a7aa0']]); g.fillRect(0, by, W, H - by); g.restore();
        windGrass(g, t, 71, [[240, by + 4, 1.3], [520, by + 2, 1], [760, by + 50, 1.6], [1120, by + 6, 1.1], [1580, by + 40, 1.4], [1760, by + 4, 1]], { wind: 1 + smooth(2.2, 2.8, t) * 0.6, dir: 1 });
    const fx = 1380, fyB = by + 18, FS = 1.25;
    lit(g, fx - 260, fyB - 300, 520, 340, gg => drawFoxSide(gg, 260, 300, FS, sittingFox(t, { wind: 1 + smooth(2.2, 2.8, t) }), { flip: true, light: [6, -6], line: 1.7 }), {
      tint: '#e2b4a8', lights: [{ x: 0, y: 120, r: 380, color: '#ffcf8a', a: 0.45 }], rim: { color: '#fff0b8', dx: -5, dy: -4, a: 0.95 } });
    // a few paper birds still circling high, catching the sun
    const r = rng(77);
    for (let i = 0; i < 18; i++) { const tt = twos(t), a = r() * TAU + tt * (0.3 + r() * 0.3), x = 1250 + Math.cos(a) * (200 + r() * 500), y = 160 + Math.sin(a) * 90 - tt * 20; paperBird(g, x, y, 0.35 + r() * 0.3, Math.sin(tt * 14 + i) > 0 ? 1 : -0.6, a + 1.5, i, { tint: '#ffe8b8', shade: '#d89a78', line: '#6a4030', writing: false }); }
  },
  post(g, t) { const k = 1 - smooth(0, 0.35, t); if (k > 0) { g.fillStyle = `rgba(255,236,190,${k * 0.92})`; g.fillRect(0, 0, W, H); } },
};
