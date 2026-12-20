// Shot 3 — The Fox. Close-up: ears swivel one at a time, a sniff, a real blink.
import { W, H, lerp, clamp, smooth, twos, key, canvas, rgrad, vgrad, TAU } from './lib.js';
import { hallBoard, flickerAt } from './hall.js';
import { drawFoxFront } from './fox.js';
import { lit } from './light.js';

// The blink, on ones: open, half, closed (held), half, open.
export function blinkAt(t, t0) {
  const f = Math.round((t - t0) * 24);
  if (f < 0) return 0; if (f < 1) return 0.5; if (f < 2) return 0.85; if (f < 6) return 1; if (f < 7) return 0.6; if (f < 8) return 0.25; return 0;
}

export const shot3 = {
  start: 14, end: 18, bloom: 0.3, vignette: 0.55,
  build() {
    const hall = hallBoard(), bg = canvas(W, H), g = bg.getContext('2d');
    g.filter = 'blur(9px)'; g.drawImage(hall.c, 200, 40, 900, 520, -40, -40, W + 80, H + 80); g.filter = 'none';
    g.fillStyle = 'rgba(10,10,30,0.35)'; g.fillRect(0, 0, W, H);
    return { bg };
  },
  draw(g, t, B, T) {
    const fl = flickerAt(T), tt = twos(t);
    g.drawImage(B.bg, 0, 0);
    // warm light rising from the lantern below frame-left
    g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rgrad(g, 520, H + 120, 0, 900, [[0, `rgba(255,160,70,${0.5 + fl * 0.06})`], [0.5, 'rgba(200,100,40,0.15)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, H); g.restore();
    const earL = key(tt, [[0.5, 0], [0.75, 0.55], [2.9, 0.55], [3.2, 0.1]], 'out');
    const earR = key(tt, [[1.1, 0], [1.35, -0.45], [3.0, -0.45], [3.3, 0]], 'out');
    const sn = [1.6, 1.75, 1.92, 2.08].some(s => tt >= s && tt < s + 0.09) ? 1 : 0;
    const look = key(tt, [[0, [-0.35, -0.5]], [2.2, [-0.35, -0.5]], [3.3, [0.05, -0.1]]], 'io');
    const turn = key(tt, [[0, 0.22], [2.2, 0.22], [3.3, 0.08]], 'io');
    const tilt = key(tt, [[0, -0.06], [1.8, -0.02], [2.2, 0.04], [3.3, 0.0]], 'io');
    const b = blinkAt(t, 2.45);
    const breath = Math.sin(Math.floor(t * 8) / 8 * 2.4) * 3;
    const cx = 1040, base = H + 215 + breath;
    const head = { turn, tilt, ears: [earL, earR], blink: [b, b], look, sniff: sn, mouth: 0, eyeLight: '#ffd27a' };
    lit(g, 0, 0, W, H, gg => drawFoxFront(gg, cx, base, 4.3, { head, headDy: -4 }, { line: 4.6, light: [9, -8] }), {
      tint: '#c9c3ea',
      lights: [{ x: 600, y: H + 200, r: 1100, color: '#ffae5e', a: 0.62 }],
      rim: { color: '#c4ccff', dx: 5, dy: 6, a: 0.45 },
    });
    // the push-in: almost nothing, felt more than seen
    void smooth; void lerp; void clamp; void vgrad; void TAU;
  },
};
