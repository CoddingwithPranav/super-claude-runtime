// Shot 5 — The Library Stirs. Held key poses cut on the beat: one book, a whole
// row, the lantern flame leaning with no wind, the fox's ears going flat, stillness.
import { W, H, rng, lerp, clamp, smooth, twos, key, noise, canvas, vgrad, rgrad, alpha, TAU } from './lib.js';
import { hallBoard, dust, lanternPool, flickerAt } from './hall.js';
import { paintShelfWall } from './env.js';
import { painterly } from './paint.js';
import { drawFoxFront, drawLantern } from './fox.js';
import { lit } from './light.js';
import { foxAt, mouthOf, drawHallFox } from './s2.js';

function nightGrade(c, top = '#2a2e66', bot = '#565a96') {
  const g = c.getContext('2d'); g.globalCompositeOperation = 'multiply';
  g.fillStyle = vgrad(g, 0, 0, 0, c.height, [[0, top], [1, bot]]); g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-over'; return c;
}

// Shelves drawn in vertical strips, each strip rattling on its own: books shaking in place.
export function rattle(g, img, sx, sy, sw, sh, dx, dy, dw, dh, t, amt, x0 = 0, x1 = 1e9, seed = 1) {
  const tt = Math.floor(t * 12), strip = 18, k = dw / sw;
  for (let x = 0; x < sw; x += strip) {
    const wx = dx + x * k, inside = wx >= x0 && wx <= x1;
    const j = inside ? (noise(x * 0.13, tt * 0.9, seed) - 0.5) * 2 * amt : 0;
    const jx = inside ? (noise(x * 0.11, tt * 1.3, seed + 3) - 0.5) * amt * 0.6 : 0;
    g.drawImage(img, sx + x, sy, strip + 1, sh, wx + jx, dy + j, (strip + 1) * k, dh);
  }
}
// Dust sifting down from a shelf edge in thin streams.
export function sift(g, t, sources, seed, light = 1) {
  const r = rng(seed), tt = twos(t);
  for (const [sx, sy, start, len] of sources) {
    const age = tt - start; if (age < 0) continue;
    for (let i = 0; i < 70; i++) {
      const ph = r(), x = sx + (r() - 0.5) * 10 + Math.sin(i + tt * 2) * 2, fall = ((age * 0.9 + ph) % 1) * (len ?? 300) * Math.min(1, age * 2);
      const y = sy + fall;
      g.fillStyle = `rgba(210,214,250,${(0.18 + r() * 0.35) * light * (1 - fall / (len ?? 300))})`; g.fillRect(x, y, 1.4 + r(), 2 + r() * 3);
    }
  }
}

export const shot5 = {
  start: 25, end: 32, bloom: 0.3, vignette: 0.55,
  build() {
    const close = nightGrade(painterly(paintShelfWall(760, 360, 551, { gap: 150, bay: 760, moss: 0.4, scale: 2.6 }), [{ size: 4, n: 26000, steps: 2, alpha: 0.5, len: 1.3, edge: 40 }], 552, { flow: Math.PI / 2, fieldBlur: 2 }), '#2c3070', '#5c60a0');
    const rows = nightGrade(painterly(paintShelfWall(1300, 620, 561, { gap: 130, bay: 430, moss: 0.35, scale: 1.6 }), [{ size: 4, n: 30000, steps: 2, alpha: 0.5, len: 1.3, edge: 40 }], 562, { flow: Math.PI / 2, fieldBlur: 2 }), '#1c1e4a', '#4a4e8a');
    const hall = hallBoard();
    const blur = canvas(W, H), bg = blur.getContext('2d'); bg.filter = 'blur(10px)'; bg.drawImage(hall.c, 0, 400, 1100, 600, -40, -40, W + 80, H + 80); bg.filter = 'none'; bg.fillStyle = 'rgba(6,6,20,0.55)'; bg.fillRect(0, 0, W, H);
    return { close, rows, hall, blur };
  },
  draw(g, t, B, T) {
    const fl = flickerAt(T);
    if (t < 1.5) {                       // a) one book on a high shelf trembles
      const cw = B.close.width;
      g.drawImage(B.close, 0, 0, cw, B.close.height, -60, -80, W + 120, (W + 120) * B.close.height / cw);
      g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rgrad(g, 1300, 0, 0, 900, [[0, 'rgba(140,155,225,0.35)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, H); g.restore();
      const amt = t > 0.35 ? 3.5 : 0;
      if (amt) rattle(g, B.close, 820, 0, 160, B.close.height, -60 + 820 * (W + 120) / cw, -80, 160 * (W + 120) / cw, B.close.height * (W + 120) / cw, t, amt, 0, W, 4);
      sift(g, t, [[1000, 240, 0.5, 420], [1040, 236, 0.75, 400]], 1);
      return;
    }
    if (t < 3.0) {                       // b) the whole row, from a tilted angle
      const lt = t - 1.5;
      g.save(); g.translate(W / 2, H / 2); g.rotate(-0.07); g.scale(1.08, 1.08); g.translate(-W / 2, -H / 2);
      const sh = Math.floor(lt * 12) % 2 ? 2 : -2;
      rattle(g, B.rows, 0, 0, B.rows.width, B.rows.height, -40, -60 + sh, W + 80, (W + 80) * B.rows.height / B.rows.width, lt, 4.5, 0, W, 8);
      g.restore();
      g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rgrad(g, 1500, -100, 0, 1000, [[0, 'rgba(140,155,225,0.3)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, H); g.restore();
      sift(g, lt, [[260, 150, 0, 600], [520, 330, 0.15, 500], [880, 150, 0.1, 650], [1210, 330, 0.25, 500], [1500, 520, 0.05, 300], [1700, 150, 0.3, 650]], 2, 1.3);
      return;
    }
    if (t < 4.3) {                       // c) the lantern flame leans with no wind to lean it
      const lt = t - 3.0, lean = key(twos(lt), [[0.2, 0], [0.45, 1], [1.3, 1]], 'out');
      g.drawImage(B.blur, 0, 0);
      lanternPool(g, 960 + lean * 60, 690, 2.2, fl);
      g.fillStyle = 'rgba(10,8,20,0.55)'; g.beginPath(); g.ellipse(960 - lean * 30, 676, 120, 16, 0, 0, TAU); g.fill();
      g.save(); g.translate(960, 600); drawLantern(g, 0, 0, 7, lean * 0.04, 1, 4); g.restore();
      // the flame's light pulled to one side inside the paper
      g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rgrad(g, 960 + lean * 46, 550 - lean * 10, 0, 90, [[0, 'rgba(255,250,210,0.9)'], [1, 'rgba(255,190,90,0)']]); g.fillRect(800, 380, 320, 360); g.restore();
      return;
    }
    if (t < 5.8) {                       // d) the fox: ears go flat in two hard poses
      const lt = twos(t - 4.3), flat = key(lt, [[0.25, 0], [0.33, 0.55], [0.75, 0.55], [0.83, 1]], 'out');
      g.drawImage(B.blur, 0, 0);
      g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rgrad(g, 600, H + 100, 0, 900, [[0, 'rgba(255,150,70,0.5)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, H); g.restore();
      const head = { turn: -0.12, tilt: 0.03, flat, ears: [0, 0], blink: [0, 0], look: [0.25, -0.7], eyeLight: '#ffd27a', mouth: 0 };
      lit(g, 0, 0, W, H, gg => drawFoxFront(gg, 980, H + 40, 3.2, { head, headDy: lerp(0, 8, flat) }, { line: 3.8, light: [9, -8] }), {
        tint: '#b8b4e4', lights: [{ x: 600, y: H + 200, r: 1000, color: '#ffae5e', a: 0.6 }], rim: { color: '#c4ccff', dx: 5, dy: 6, a: 0.45 } });
      return;
    }
    // e) total stillness: the wide, nothing moves, the beat held
    g.drawImage(B.hall.c, -30, -40, 2200 * 0.9, 1000 * 0.9);
    g.save(); g.translate(-30, -40); g.scale(0.9, 0.9); dust(g, 14, 11); g.restore();
    const f = foxAt(7.0);
    const floorLamp = [-130 + 140 * 4.1 - 18 + 62 * 1.6, 712 - 20];
    f.lampFloor = floorLamp; f.carried = false;
    lanternPool(g, floorLamp[0], floorLamp[1] + 40, 1, 0);
    g.save(); g.fillStyle = 'rgba(10,10,30,0.45)'; g.beginPath(); g.ellipse(f.x - 10, f.y + 2, 80, 9, 0, 0, TAU); g.fill(); g.restore();
    f.pose.ears = [-1.0, -1.0];
    drawHallFox(g, f);
    drawLantern(g, floorLamp[0], floorLamp[1] - 12, 1.45, 0, 1, 1.8);
    void mouthOf;
  },
};
