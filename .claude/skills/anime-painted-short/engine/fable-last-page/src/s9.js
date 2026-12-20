// Shot 9 — The Last Page. Quiet. Pages spiral down through the sunbeams; the one
// blank page lands at the fox's paws. It looks at it, then at us, and lays its
// paw down. Ink blooms into the title; the seal; one line. A tail flick. Paper. Black.
import { W, H, rng, lerp, clamp, smooth, twos, key, canvas, vgrad, rgrad, alpha, TAU, glow, ease, spline, cel, fillPts, ink } from './lib.js';
import { dawnBoards, sun, windGrass } from './dawn.js';
import { drawFoxFront, FOX } from './fox.js';
import { lit } from './light.js';
import { loosePage, paintPage } from './paper.js';
import { painterly } from './paint.js';
import { drawTitle, paintSeal, paintLine } from './title.js';
import { blinkAt } from './s3.js';

const INSERT = 3.5;     // local time of the cut to the page
export const shot9 = {
  start: 52, end: 64, bloom: 0.24, vignette: 0.28,
  build() {
    const B = dawnBoards();
    const page = canvas(W + 160, H + 160), pg = page.getContext('2d');
    pg.drawImage(paintPage(W + 160, H + 160, 91, { age: 0.08, spots: 30 }), 0, 0);
    const pageP = painterly(page, [{ size: 4, n: 18000, steps: 2, alpha: 0.3, len: 1.4, edge: 18 }], 92, { flow: 0, fieldBlur: 3 });
    const blur = canvas(W, H), bg = blur.getContext('2d');
    bg.filter = 'blur(4px)'; bg.drawImage(B.sky, 200, 150, 1700, 800, -20, -20, W + 40, H + 40); bg.drawImage(B.cumulus, 200, 150, 1700, 800, -20, -20, W + 40, H + 40); bg.drawImage(B.sea, 200, 250, 1700, 800, -20, 120, W + 40, H + 40); bg.filter = 'none';
    return { ...B, pageP, blur, seal: paintSeal(230), line: paintLine('Every story begins with a blank page.', 40) };
  },
  draw(g, t, B) {
    const tt = twos(t);
    if (t < INSERT) {
      // a) the balcony, the fox sitting, facing us; pages come down through the light
      g.drawImage(B.blur, 0, 0);
      sun(g, 1500, 330, 0.8);
      g.drawImage(B.ledge, -40, 560, W + 80, H - 540);
      g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = vgrad(g, 0, 560, 0, H, [[0, '#f8d8c8'], [1, '#a88aa8']]); g.fillRect(0, 560, W, H - 560); g.restore();
      // sunbeams: long soft diagonals from the upper right
      g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(20px)';
      for (const [x, w, a] of [[1300, 120, 0.22], [1050, 80, 0.16], [780, 140, 0.2], [520, 70, 0.12]]) { g.fillStyle = `rgba(255,230,170,${a})`; g.beginPath(); g.moveTo(x + 500, -60); g.lineTo(x + 500 + w, -60); g.lineTo(x - 300 + w, H + 60); g.lineTo(x - 300, H + 60); g.closePath(); g.fill(); }
      g.filter = 'none'; g.restore();
      windGrass(g, t, 91, [[380, 600, 1.2], [700, 640, 1.4], [1350, 620, 1.3], [1650, 590, 1]], { wind: 0.35 });
      // the fox: looks down at the page, then up at us
      const lookDown = key(tt, [[1.9, 0], [2.3, 1], [2.75, 1], [3.05, 0]], 'io');
      const head = { turn: lerp(0.18, 0.0, smooth(2.75, 3.05, tt)), tilt: lerp(0.0, 0.05, lookDown), ears: [0.05, -0.05], blink: (() => { const b = blinkAt(t, 3.1); return [b, b]; })(), look: [0, lerp(-0.1, 0.9, lookDown)], eyeLight: '#fff0c0', mouth: 0 };
      lit(g, 0, 0, W, H, gg => drawFoxFront(gg, 960, 700, 1.75, { head, headDy: lookDown * 10 }, { line: 2.4, light: [-8, -7] }), {
        tint: '#f4d8cc', lights: [{ x: 1500, y: 200, r: 900, color: '#ffd8a0', a: 0.3 }], rim: { color: '#fff0c0', dx: 4, dy: -4, a: 0.9 } });
      // pages spiralling down; the one blank page lands at the paws
      const r = rng(9);
      for (let i = 0; i < 28; i++) { const ph = r() * TAU, sp = 0.4 + r() * 0.5, x0 = r() * W, s = 0.7 + r() * 1.3; const y = -100 + ((tt * 110 * sp + r() * 900) % 1000); const x = x0 + Math.sin(tt * 1.4 * sp + ph) * 120; loosePage(g, x, y, s, Math.sin(tt * 2 + ph) * 1.2, tt * 3 * sp + ph, i + 40, { tint: '#fff2d2', line: '#8a5a3a' }); }
      const land = clamp(tt / 1.8), lx = lerp(1560, 960, ease(land)) + Math.sin(land * 9) * 90 * (1 - land), ly = lerp(-60, 728, land ** 1.3);
      if (land < 1) loosePage(g, lx, ly, 2.4, Math.sin(land * 7) * 0.8, land * 6, 3, { blank: true, tint: '#fbf3df' });
      else { const P = [[880, 714], [1040, 714], [1070, 752], [850, 752]]; g.fillStyle = 'rgba(120,80,90,0.25)'; g.beginPath(); g.ellipse(960, 756, 120, 10, 0, 0, TAU); g.fill(); fillPts(g, P, '#fbf3df'); ink(g, P, { closed: true, w: 1.6, color: '#8a5a3a' }); }
      return;
    }
    // b) the page itself, warm in the sun. The paw comes down; ink blooms.
    const lt = t - INSERT;
    const drift = smooth(0, 8.5, lt);
    g.drawImage(B.pageP, -80 - drift * 20, -80 - drift * 10);
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = rgrad(g, 1400, -100, 100, 1700, [[0, '#fff6e6'], [1, '#d8c0a8']]); g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rgrad(g, 1500, 0, 0, 1100, [[0, 'rgba(255,220,160,0.35)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, H); g.restore();
    const ox = -drift * 20, oy = -drift * 10;
    // the paw: down at 0.2, held, lifted away at 0.75
    const paw = key(twos(lt), [[0, -1], [0.25, 0], [0.75, 0], [1.1, -1.4]], 'io');
    // title: written 0.85 → 2.6
    const k = clamp((lt - 0.85) / 1.75);
    if (k > 0) {
      // the bloom: a wet halo spreading out from under the paw for the first stroke
      const bl = clamp((lt - 0.75) / 0.5);
      if (bl > 0 && bl < 1) { g.save(); g.globalAlpha = (1 - bl) * 0.25; g.fillStyle = '#2a1a12'; g.beginPath(); g.arc(460 + ox, 340 + oy, 30 + bl * 160, 0, TAU); g.fill(); g.restore(); }
      drawTitle(g, 360 + ox, 210 + oy, 1.0, k);
    }
    // the seal pressed at 2.85: down hard, a touch of overshoot
    if (lt > 2.85) { const sk = key(lt, [[2.85, 1.12], [2.95, 0.98], [3.05, 1]], 'out'); g.save(); g.translate(1585 + ox, 330 + oy); g.scale(sk, sk); g.rotate(-0.04); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.95; g.drawImage(B.seal, -115, -115); g.restore(); }
    // the line beneath, written left to right 3.35 → 4.7
    const lk = clamp((lt - 3.35) / 1.35);
    if (lk > 0) { const L = B.line, w = L.w * lk; g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(L.c, 0, 0, w, L.c.height, 960 - L.w / 2 + ox, 520 + oy, w, L.c.height); g.restore(); }
    if (paw > -1.3) lit(g, 0, 0, W, H, gg => drawFrontPaw(gg, 480 + ox, 360 + oy + paw * 420), { tint: '#f6dccc', lights: [{ x: 1500, y: 0, r: 1200, color: '#ffd8a0', a: 0.3 }] });
    // the tail tip flicks once across the corner, 5.3 → 5.9
    const fl = key(twos(lt), [[5.3, 0], [5.55, 1], [5.9, 0]], 'io');
    if (lt > 5.25 && lt < 6.0) lit(g, 0, 0, W, H, gg => drawTailTip(gg, W + 60 - fl * 160, H - 40 - fl * 80, -0.6 - fl * 0.5), { tint: '#f6dccc', rim: { color: '#fff0c0', dx: 4, dy: 4, a: 0.7 } });
  },
  post(g, t) {
    // fade to paper, then to black
    const p = smooth(10.0, 10.9, t), b = smooth(11.0, 11.85, t);
    if (p > 0) { g.fillStyle = `rgba(244,234,212,${p})`; g.fillRect(0, 0, W, H); }
    if (b > 0) { g.fillStyle = `rgba(0,0,0,${b})`; g.fillRect(0, 0, W, H); }
  },
};

// A forepaw seen from above, pressing down from the top edge.
function drawFrontPaw(g, x, y) {
  const leg = spline([[x - 90, y - 700], [x - 70, y - 160], [x - 76, y - 40], [x - 50, y + 20], [x, y + 34], [x + 50, y + 20], [x + 76, y - 40], [x + 70, y - 160], [x + 90, y - 700]], true, 6);
  cel(g, leg, { base: FOX.base, shade: FOX.shade, light: [-12, -10], lw: 3.4, lineColor: FOX.line, extra: gg => fillPts(gg, [[x - 120, y - 120], [x + 120, y - 120], [x + 120, y + 80], [x - 120, y + 80]], FOX.dark) });
  for (const dx of [-36, -12, 12, 36]) ink(g, spline([[x + dx, y - 10], [x + dx * 1.05, y + 14], [x + dx * 1.1, y + 26]], false, 3), { w: 2.6, color: '#160a07' });
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(120,80,90,0.3)'; g.beginPath(); g.ellipse(x + 20, y + 40, 90, 20, 0, 0, TAU); g.fill(); g.restore();
}
function drawTailTip(g, x, y, a) {
  g.save(); g.translate(x, y); g.rotate(a);
  const tail = spline([[220, -90], [60, -110], [-90, -70], [-170, 0], [-90, 60], [60, 90], [220, 80]], true, 6);
  cel(g, tail, { base: FOX.base, shade: FOX.shade, light: [-10, -10], lw: 3.4, lineColor: FOX.line, extra: gg => fillPts(gg, spline([[-40, -120], [-200, -20], [-60, 120], [-60, 0]], true, 4), FOX.white) });
  for (let i = 0; i < 4; i++) ink(g, [[100 - i * 40, -40 + i * 10], [40 - i * 40, -20 + i * 14]], { w: 2, color: FOX.line });
  g.restore();
}
