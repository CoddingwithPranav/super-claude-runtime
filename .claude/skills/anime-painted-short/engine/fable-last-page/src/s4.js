// Shot 4 — The Blank Book. The fox hops up onto the great book and lays a paw on
// the page; ink draws itself into a bird, which shivers, peels free and flies.
import { W, H, rng, lerp, clamp, smooth, twos, key, canvas, spline, ink, cel, fillPts, pathOf, dab, bristle, vgrad, rgrad, alpha, mix, TAU, glow, easeOut, ease } from './lib.js';
import { hallBoard, flickerAt, lanternPool } from './hall.js';
import { drawFoxSide, drawLantern, standPose, walkPose, FOX } from './fox.js';
import { paintPage, brush } from './paper.js';
import { painterly } from './paint.js';
import { lit } from './light.js';

const LINE = '#21140f';
const GUT = 1130;
const pageTop = u => lerp(330, 362, Math.sin(u * Math.PI / 2));   // u: 0 outer .. 1 gutter

function paintLectern() {
  const c = canvas(W, H), g = c.getContext('2d'), r = rng(404), hall = hallBoard();
  g.filter = 'blur(5px)'; g.drawImage(hall.c, 100, 80, 1500, 640, -30, -30, W + 60, H + 60); g.filter = 'none';
  g.fillStyle = 'rgba(8,8,26,0.45)'; g.fillRect(0, 0, W, H);
  // floor
  g.fillStyle = vgrad(g, 0, 700, 0, H, [[0, '#2b2a44'], [1, '#1c1b30']]); g.fillRect(0, 712, W, H - 712);
  for (let i = 0; i < 300; i++) bristle(g, r() * W, 714 + r() * 100, 40 + r() * 80, (r() - 0.5) * 0.05, 5, alpha(r() < 0.5 ? '#3a3858' : '#16152a', 1), r, 0.3, 3);
  ink(g, [[0, 712], [W, 712]], { w: 1.4, color: '#0e0d1c', taper: [0, 0] });
  // lectern: carved base, column, slanted desk
  const wood = '#5a3a28', woodSh = '#2e1c14';
  cel(g, spline([[960, 712], [1300, 712], [1270, 690], [1210, 676], [1050, 676], [990, 690]], true, 4), { base: wood, shade: woodSh, light: [-4, -6], lw: 2, lineColor: LINE });
  cel(g, spline([[1080, 680], [1180, 680], [1170, 600], [1186, 560], [1160, 520], [1100, 520], [1074, 560], [1090, 600]], true, 4), { base: wood, shade: woodSh, light: [-8, -4], lw: 2, lineColor: LINE,
    extra: gg => { for (let i = 0; i < 40; i++) bristle(gg, 1080 + r() * 100, 520 + r() * 160, 20 + r() * 30, Math.PI / 2, 3, '#7a5238', r, 0.3, 2); } });
  cel(g, [[700, 500], [1560, 500], [1530, 540], [730, 540]], { base: wood, shade: woodSh, light: [0, -10], lw: 2, lineColor: LINE });
  // the book: cover, page stack, two pages bowing up from the gutter
  const cover = [[728, 492], [1130, 524], [1534, 492], [1522, 470], [1130, 500], [738, 470]];
  cel(g, cover, { base: '#6a2e24', shade: '#3a1812', light: [0, -6], lw: 2, lineColor: LINE });
  for (const side of [-1, 1]) {
    const ox = side < 0 ? 760 : 1500;
    const top = [], bot = [];
    for (let i = 0; i <= 12; i++) { const u = i / 12, x = lerp(ox, GUT, u); top.push([x, pageTop(u)]); bot.push([lerp(side < 0 ? 742 : 1518, GUT, u), lerp(468, 500, Math.sin(u * Math.PI / 2))]); }
    // page stack edge
    const stack = [...bot, ...bot.slice().reverse().map(([x, y]) => [x, y + 22])];
    fillPts(g, stack, '#d9c69a'); for (let k = 0; k < 9; k++) { const kk = k / 9; g.strokeStyle = alpha('#8a7450', 0.6); g.lineWidth = 1; g.beginPath(); for (const [x, y] of bot) g.lineTo(x, y + 2 + kk * 18); g.stroke(); }
    ink(g, stack, { closed: true, w: 1.6, color: LINE });
    const page = [...top, ...bot.slice().reverse()];
    const pg = paintPage(820, 200, 7 + side, { age: 0.25 });
    g.save(); pathOf(g, page); g.clip(); g.drawImage(pg, side < 0 ? 740 : 1130, 320, 400, 190);
    g.fillStyle = vgrad(g, side < 0 ? GUT - 90 : GUT + 90, 0, GUT, 0, [[0, 'rgba(60,40,30,0)'], [1, 'rgba(60,40,30,0.45)']]); g.fillRect(side < 0 ? GUT - 90 : GUT, 300, 90, 220);
    g.restore();
    ink(g, page, { closed: true, w: 1.8, color: LINE });
  }
  ink(g, [[GUT, 362], [GUT, 500]], { w: 1.6, color: LINE, taper: [0.2, 0.2] });
  const out = painterly(c, [{ size: 3, n: 26000, steps: 2, alpha: 0.45, len: 1.2, edge: 30 }], 405, { fieldBlur: 2 });
  // night: moon from above, warm from the lantern on the floor at left
  const og = out.getContext('2d');
  og.globalCompositeOperation = 'multiply'; og.fillStyle = vgrad(og, 0, 0, 0, H, [[0, '#4a4e8e'], [1, '#6a6aa0']]); og.fillRect(0, 0, W, H);
  og.globalCompositeOperation = 'screen'; og.fillStyle = rgrad(og, 1130, 380, 20, 560, [[0, 'rgba(170,180,235,0.5)'], [0.5, 'rgba(120,130,200,0.18)'], [1, 'rgba(0,0,0,0)']]); og.fillRect(0, 0, W, H);
  og.globalCompositeOperation = 'source-over';
  return out;
}

// The insert: the page filling frame, the gutter at the left edge.
function paintInsert() {
  const c = canvas(W + 200, H + 200), g = c.getContext('2d');
  g.drawImage(paintPage(W + 200, H + 200, 41, { age: 0.12, spots: 70 }), 0, 0);
  g.fillStyle = vgrad(g, 0, 0, 260, 0, [[0, 'rgba(50,30,20,0.55)'], [1, 'rgba(50,30,20,0)']]); g.fillRect(0, 0, 260, H + 200);
  return painterly(c, [{ size: 4, n: 20000, steps: 2, alpha: 0.35, len: 1.4, edge: 20 }], 42, { flow: 0, fieldBlur: 3 });
}

// The single line: under the paw, along the belly, up to the head and beak,
// back down the nape, out into a lifted wing and home through the tail.
const BIRD = spline([[600, 640], [700, 590], [820, 545], [930, 505], [1010, 455], [1058, 398], [1090, 352], [1150, 338], [1098, 318], [1060, 322], [1030, 345], [985, 372], [940, 310], [885, 232], [820, 162], [846, 214], [866, 226], [878, 258], [898, 270], [906, 306], [926, 318], [934, 360], [900, 400], [840, 428], [740, 446], [806, 446], [724, 506], [790, 470]], false, 10);

function inkBirdFlying(g, x, y, s, f, seed) {
  // f: 0 up, 1 mid, 2 down; paper body behind the ink
  const wing = [[-70, -0.9], [-40, 0], [-20, 0.85]][f];
  g.save(); g.translate(x, y); g.scale(s, s);
  const body = spline([[-60, 10], [-20, 0], [30, -6], [56, -16], [72, -14], [56, -4], [20, 10], [-30, 18]], true, 6);
  fillPts(g, body, alpha('#efe2c2', 0.96));
  const wingFar = spline([[0, -2], [-14, wing[0] * 0.7], [-50, wing[0] * 0.95 - wing[1] * 20]], false, 6);
  const wingNear = spline([[6, 0], [-10, wing[0]], [-60, wing[0] * 1.1 - wing[1] * 30], [-30, wing[0] * 0.6 + 10], [0, 6]], false, 6);
  fillPts(g, [[6, 0], ...wingNear], alpha('#f3e8cc', 0.96));
  brush(g, wingFar, { w: 4 / s * s, seed: seed + 1, dry: 0.2 });
  brush(g, body, { w: 5, seed, dry: 0.3, taper: [0.05, 0.15] });
  brush(g, wingNear, { w: 5.5, seed: seed + 2, dry: 0.3 });
  g.fillStyle = '#1c1410'; g.beginPath(); g.arc(52, -12, 3, 0, TAU); g.fill();
  brush(g, [[-56, 14], [-86, 6], [-100, 18]], { w: 4, seed: seed + 3 });
  g.restore();
}

function hopFox(t) {
  const tt = twos(t);
  const floor = [560, 712], land = [870, 470];
  if (tt < 0.3) return { pos: floor, pose: standPose({ ha: -0.35, ears: [0, 0] }) };
  if (tt < 0.62) { const c = key(tt, [[0.3, 0], [0.55, 1]], 'out'); return { pos: floor, pose: standPose({ ha: -0.5, C: [24 + c * 2, -54 + c * 16], H: [-28, -52 + c * 22], neck: [24, -38 + c * 6], legs: { fn: [28, 0], ff: [20, 0], hn: [-22, 0], hf: [-30, 0] }, tail: { a: 0.1, curl: 0.2 } }) }; }
  if (tt < 1.0) { // in the air: stretched, then tucking
    const k = (tt - 0.62) / 0.38, x = lerp(floor[0], land[0], k), y = lerp(floor[1], land[1], k) - Math.sin(k * Math.PI) * 120;
    const st = k < 0.5;
    return { pos: [x, y], smear: k < 0.25, pose: standPose({ ha: st ? -0.4 : 0.1, C: [30, -60], H: [-34, -48], neck: [26, -42],
      legs: st ? { fn: [62, -30], ff: [56, -24], hn: [-70, -4], hf: [-74, 0] } : { fn: [40, -6], ff: [34, -4], hn: [-14, -16], hf: [-20, -12] }, tail: { a: st ? 0.0 : 0.5, curl: 0.1 } }) };
  }
  if (tt < 1.35) { const c = key(tt, [[1.0, 1], [1.35, 0]], 'out'); return { pos: land, pose: standPose({ ha: 0.15, C: [24, -54 + c * 12], H: [-28, -52 + c * 14], neck: [24, -38 + c * 6], tail: { a: 0.45 - c * 0.3, curl: 0.4 } }) }; }
  // looks down at the page, lifts a forepaw, sets it down
  const lift = key(tt, [[1.6, 0], [1.85, 1], [2.05, 1], [2.2, 0]], 'io');
  const ha = key(tt, [[1.35, 0.15], [1.6, 0.5]], 'io');
  return { pos: land, pose: standPose({ ha, ears: [0.1, 0.1], legs: { fn: [28 + lift * 22, -lift * 22], ff: [20, 0], hn: [-26, 0], hf: [-34, 0] }, tail: { a: 0.35, curl: 0.4 } }) };
}

export const shot4 = {
  start: 18, end: 25, bloom: 0.3, vignette: 0.5,
  build() { return { lectern: paintLectern(), insert: paintInsert() }; },
  draw(g, t, B, T) {
    const fl = flickerAt(T);
    if (t < 2.5) {
      g.drawImage(B.lectern, 0, 0);
      lanternPool(g, 430, 720, 1.05, fl);
      drawLantern(g, 430, 700, 1.45, 0, 0.95 + fl * 0.2, 1.8);
      const f = hopFox(t), FS = 1.25;
      const draw = (alphaK = 1, dx = 0) => lit(g, f.pos[0] - 240 + dx, f.pos[1] - 260, 480, 320, gg => { gg.globalAlpha = alphaK; drawFoxSide(gg, 240, 260, FS, f.pose, { light: [-5, -6], line: 1.7 }); }, {
        tint: '#9aa0dc', lights: [{ x: 430 - (f.pos[0] - 240 + dx), y: 740 - (f.pos[1] - 260), r: 520, color: '#ffae60', a: 0.6 }], rim: { color: '#c4ccff', dx: -2, dy: -3, a: 0.5 } });
      if (f.smear) { draw(0.25, -70); draw(0.45, -35); }
      draw();
      if (f.smear) for (let i = 0; i < 5; i++) ink(g, [[f.pos[0] - 120 - i * 14, f.pos[1] - 40 - i * 16], [f.pos[0] - 30 - i * 14, f.pos[1] - 60 - i * 16]], { w: 2, color: 'rgba(200,210,255,0.5)' });
      return;
    }
    // ---- the insert ----
    const lt = t - 2.5;
    const drift = lerp(0, -30, smooth(0, 4.5, lt));
    g.drawImage(B.insert, -100 + drift * 0.3, -100 + drift * 0.2);
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = vgrad(g, 0, 0, 0, H, [[0, '#a6a4d2'], [1, '#c8bcc8']]); g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = rgrad(g, 260, H + 160, 0, 1000, [[0, `rgba(255,160,70,${0.55 + fl * 0.05})`], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, W, H); g.restore();
    // the ink draws itself: fast through the body, easing into the tail
    const k = clamp((lt - 0.25) / 1.6), up = k < 1 ? easeOut(k) : 1;
    const bt = lt - 1.9, shiver = bt > 0 && bt < 0.55 ? [Math.sin(Math.floor(bt * 12) * 2.3) * 2.5, Math.cos(Math.floor(bt * 12) * 3.1) * 1.5] : [0, 0];
    const peel = clamp((lt - 2.45) / 0.55), fly = lt - 3.0;
    if (fly < 0) {
      g.save();
      if (peel > 0) {   // lifting off: a soft shadow separates from the line
        g.save(); g.translate(18 * peel, 26 * peel); g.globalAlpha = 0.35 * peel; g.filter = `blur(${4 + peel * 6}px)`; brush(g, BIRD, { w: 13, color: '#3a3060', upto: 1, seed: 5, dry: 0 }); g.restore();
        g.translate(960, 400); g.scale(1 + peel * 0.07, 1 + peel * 0.07); g.rotate(-peel * 0.05); g.translate(-960 - peel * 6, -400 - peel * 14);
      }
      g.translate(shiver[0], shiver[1]);
      brush(g, BIRD, { w: 11, upto: up, seed: 5, dry: 0.22 });
      if (lt > 1.85) { g.fillStyle = '#1c1410'; g.beginPath(); g.arc(1094, 334, 6, 0, TAU); g.fill(); }
      // the wet bead of ink at the tip, while drawing
      if (k > 0 && k < 1) { const i = Math.floor((BIRD.length - 1) * up), p = BIRD[i]; g.fillStyle = 'rgba(20,14,10,0.9)'; g.beginPath(); g.arc(p[0], p[1], 7, 0, TAU); g.fill(); }
      g.restore();
    } else {
      // free: it flaps up and away toward the dark of the stacks, on twos
      const ft = twos(fly), f = Math.floor(ft * 12 / 2) % 3, path = key(ft, [[0, [960, 400]], [2.2, [1500, -160]]], 'in');
      g.save(); g.globalAlpha = clamp(1 - ft * 1.5) * 0.3; g.filter = 'blur(8px)'; inkBirdFlying(g, path[0] + 30, path[1] + 50, 1.6, f, 9); g.restore();
      inkBirdFlying(g, path[0], path[1], lerp(1.6, 2.2, ft / 2.2), f, 9);
    }
    // the fox's forepaw, pressed at frame left, lifting away as the bird leaves
    const pawUp = key(lt, [[0, 0], [2.3, 0], [2.7, 1]], 'io');
    lit(g, 0, 0, W, H, gg => drawPaw(gg, 540 - pawUp * 160, 610 + pawUp * 360), { tint: '#d2c8e4', lights: [{ x: 260, y: H + 160, r: 900, color: '#ffae60', a: 0.55 }] });
  },
};

function drawPaw(g, x, y) {
  // a foreleg entering from the lower left, paw resting on the page
  const leg = spline([[x - 520, y + 420], [x - 220, y + 160], [x - 70, y + 30], [x + 10, y - 10], [x + 70, y + 10], [x + 60, y + 60], [x - 20, y + 120], [x - 220, y + 300], [x - 440, y + 520]], true, 6);
  cel(g, leg, { base: FOX.base, shade: FOX.shade, light: [10, -12], lw: 4, lineColor: FOX.line, extra: gg => {
    fillPts(gg, spline([[x - 250, y + 120], [x - 80, y - 20], [x + 90, y - 30], [x + 110, y + 120], [x - 60, y + 250]], true, 4), FOX.dark);
    fillPts(gg, spline([[x - 200, y + 160], [x - 70, y + 50], [x + 40, y + 40], [x - 60, y + 200]], true, 4), FOX.darkShade);
  } });
  // toes splayed on the page, fur tufts between them
  for (const [dx, dy, a] of [[-34, -2, 0.5], [6, -16, 0.2], [48, -6, -0.2], [70, 30, -0.5]]) {
    const toe = spline([[x + dx - 16, y + dy + 12], [x + dx - 12, y + dy - 8], [x + dx + 4, y + dy - 14], [x + dx + 16, y + dy - 2], [x + dx + 14, y + dy + 16]], true, 4);
    cel(g, toe, { base: FOX.dark, shade: FOX.darkShade, light: [6, -6], lw: 3, lineColor: FOX.line }); void a;
  }
  // the paw's own shadow on the page
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(90,70,110,0.35)'; g.beginPath(); g.ellipse(x + 30, y + 64, 90, 22, -0.1, 0, TAU); g.fill(); g.restore();
}
