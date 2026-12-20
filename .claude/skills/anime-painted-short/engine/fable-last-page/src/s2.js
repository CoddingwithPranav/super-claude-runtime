// Shot 2 — The Reading Hall. The fox pads in with its lantern, sets it down, looks up.
import { W, H, lerp, clamp, smooth, twos, key, TAU, alpha } from './lib.js';
import { hallBoard, dust, lanternPool, flickerAt } from './hall.js';
import { drawFoxSide, drawLantern, walkPose, standPose } from './fox.js';
import { lit } from './light.js';

const HS = 0.9, HX = -30, HY = -40;                     // board -> screen
export const toScreen = (x, y) => [HX + x * HS, HY + y * HS];
const FS = 1.6;                                          // fox scale

// The fox's pose and place at local time t (on twos).
export function foxAt(t) {
  const tt = twos(t);
  const walkEnd = 4.6, speed = 140;
  let x, pose, swing = 0, carried = true, lanternFloor = null;
  if (tt < walkEnd) {
    const slow = smooth(4.0, walkEnd, tt);
    const dist = speed * (tt - 0.5) - slow * 18;
    x = -130 + Math.max(0, dist);
    const phase = Math.max(0, dist) / (77 * 1);
    pose = walkPose(phase % 1);
    swing = Math.sin(phase * TAU * 2 - 0.9) * 0.12 * (1 - slow);
    if (tt > 4.2) swing += Math.sin((tt - 4.2) * 9) * 0.16 * Math.exp(-(tt - 4.2) * 3);
  } else {
    x = -130 + speed * (walkEnd - 0.5) - 18;
    // set the lantern down: head dips, lantern reaches the floor, head rises; then look up
    const ha = key(tt, [[walkEnd, 0], [4.95, 0.62], [5.25, 0.62], [5.55, 0.05], [5.75, 0.05], [6.05, -0.78]], 'io');
    const ears = key(tt, [[5.75, [0, 0]], [6.05, [-0.15, -0.1]], [6.5, [-0.15, -0.1]], [6.58, [0.25, -0.1]], [6.75, [-0.1, -0.1]]], 'out');
    const crouch = key(tt, [[walkEnd, 0], [4.95, 1], [5.25, 1], [5.55, 0]], 'io');
    pose = standPose({ ha, ears, C: [24, -54 + crouch * 6], neck: [24 + crouch * 6, -38 + crouch * 12], mouth: tt > 6.1 ? 0.25 : 0 });
    carried = tt < 5.2;
    swing = Math.sin((tt - 4.2) * 9) * 0.16 * Math.exp(-(tt - 4.2) * 3);
  }
  return { x, y: 712, pose, swing, carried };
}

// Where the lantern hangs from the mouth, in screen space.
export function mouthOf(f) {
  const p = f.pose, hc = [p.C[0] + p.neck[0], p.C[1] + p.neck[1]], a = p.ha;
  const m = [30 * 1.22, 6 * 1.22], mx = hc[0] + m[0] * Math.cos(a) - m[1] * Math.sin(a), my = hc[1] + m[0] * Math.sin(a) + m[1] * Math.cos(a);
  return [f.x + mx * FS, f.y + my * FS];
}

export function drawHallFox(g, f, o = {}) {
  const box = [460, 360], ox = 220, oy = 300;
  const mouth = mouthOf(f);
  const lamp = f.carried ? [mouth[0] + 16 * FS * 0.7, mouth[1] - 4] : f.lampFloor;
  lit(g, f.x - ox, f.y - oy, box[0], box[1], gg => drawFoxSide(gg, ox, oy, FS, f.pose, { light: [-5, -6], line: 1.8 }), {
    tint: o.tint ?? '#8c92d2',
    lights: [{ x: lamp[0] - (f.x - ox), y: lamp[1] + 20 - (f.y - oy), r: 170, color: '#ffb466', a: 0.75 }],
    rim: { color: '#c8d2ff', dx: -3, dy: -3, a: 0.55 },
  });
  return { mouth, lamp };
}

export function drawCarriedLantern(g, f, mouth, fl) {
  const hang = [mouth[0] + 16 * FS * 0.7, mouth[1] - 4];
  g.save(); g.lineCap = 'round'; g.strokeStyle = '#3a2416'; g.lineWidth = 3; g.beginPath(); g.moveTo(mouth[0] - 4, mouth[1] + 1); g.lineTo(hang[0], hang[1]); g.stroke(); g.restore();
  g.save(); g.translate(hang[0], hang[1]); g.rotate(f.swing); drawLantern(g, 0, 34 * 1.45, 1.45, 0, 0.9 + fl * 0.2, 1.8); g.restore();
  return [hang[0] + Math.sin(-f.swing) * 30, hang[1] + 30];
}

export const shot2 = {
  start: 7, end: 14, bloom: 0.32, vignette: 0.5,
  build() { return { hall: hallBoard() }; },
  draw(g, t, B) {
    const push = lerp(1, 1.04, smooth(0, 7, t));
    g.translate(W * 0.4, H * 0.7); g.scale(push, push); g.translate(-W * 0.4, -H * 0.7);
    g.drawImage(B.hall.c, HX, HY, 2200 * HS, 1000 * HS);
    g.save(); g.translate(HX, HY); g.scale(HS, HS); dust(g, t + 7, 11); g.restore();
    const f = foxAt(t), fl = flickerAt(t);
    const floorLamp = [-130 + 140 * 4.1 - 18 + 62 * FS, 712 - 20];
    f.lampFloor = floorLamp;
    const mouth = mouthOf(f), lampPos = f.carried ? [mouth[0] + 16, mouth[1] + 32] : floorLamp;
    lanternPool(g, lampPos[0], lampPos[1] + 40, 1, fl);
    // the fox's shadow on the floor, cast by the moon
    g.save(); g.fillStyle = 'rgba(10,10,30,0.45)'; g.beginPath(); g.ellipse(f.x - 10, f.y + 2, 80, 9, 0, 0, TAU); g.fill(); g.restore();
    drawHallFox(g, f);
    if (f.carried) drawCarriedLantern(g, f, mouth, fl);
    else { drawLantern(g, floorLamp[0], floorLamp[1] - 12, 1.45, 0, 0.95 + fl * 0.2, 1.8); }
  },
  post(g, t) { const a = 1 - smooth(0, 0.25, t); if (a > 0) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, W, H); } },
};
