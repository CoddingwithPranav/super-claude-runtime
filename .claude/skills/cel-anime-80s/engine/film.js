// ZERO NIGHT — 80s cel anime cut (vertical 1080×1920). Dev survives the first night.
// Grammar from the style guide: painted plates slide, cels step at 12 fps, light moves instead of drawings,
// impact frames on the hits, held stills at the peaks, a crane for arrival, side-tracking for the chase.
import { canvas, W, H, TAU, LWK, rgba, mix, vgrad, airbrush, hash, rng, poly, path, cel, line } from './cel.js';
import { PAL } from './pal.js';
import { head80, CAST } from './head80.js';
import { hand, HER } from './hands.js';
import { drawLoop, NEON } from './bg.js';
import { rain, splashes, speedLines, flare, lamp } from './fx.js';
import { runner, deadSide, deadFront, crowdFront, carSide, doorHut, bandagedArm, DEAD } from './figures.js';
import TL from './timeline.js';

const CH = Object.fromEntries(TL.chapters.map(c => [c.name, c]));
const cue = (ch, w) => CH[ch].cues.find(q => q.text.includes(w)).start;
export const DUR = TL.duration;
const f12 = t => Math.floor(t * 12 + 1e-6), q12 = t => f12(t) / 12, q8 = t => Math.floor(t * 8 + 1e-6) / 8;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, eout = u => 1 - Math.pow(1 - clamp(u), 3);
// this cut's lead is Dev (a man, red hoodie, dark jeans), the same design in every shot
CAST.male = true;
const recolor = (base, over) => { const o = JSON.parse(JSON.stringify(base)); for (const k in over) o[k] = { ...o[k], ...over[k] }; return o; };
const DEVC = { jacket: { f: '#c8442c', s: '#8e2c22', h: '#f07a5a', l: '#4a1410' }, stripe: { f: '#c8442c', s: '#8e2c22', l: '#4a1410' }, scarf: { f: '#a8382a', s: '#7a2418', h: '#d0604a', l: '#3a0e08' },
  hair: { f: '#2a2030', s: '#17121c', h: '#4a3a5a', l: '#0e0a12' }, eye: { f: '#5a3a28', s: '#2e1c12', h: '#9a6a48', l: '#160c06' }, glove: { f: '#3a3440', s: '#24202a', h: '#6a6478', l: '#100e16' },
  skin: { f: '#d9b39a', s: '#8f7474', h: '#f2d8c8', l: '#4a2a22' } };
PAL.backlit.jacket = { f: '#4a1c24', s: '#2e1016', h: '#7a3a40', l: '#16060a' };
const P = recolor(PAL.night, DEVC);
Object.assign(PAL, { night: P });
const RIM = { c: '#ff6ad0', d: [5, 5] };

// Cel layer: drawn offscreen, pasted onto the picture, silhouette stamped black into the glow layer; lights a cel
// carries (eyes, bulbs, hazard lamps) go to their own buffer and are added after the stamp
const [LC, LG] = canvas(W, H), [MC, MG] = canvas(W, H), [EC, EG] = canvas(W, H);
function celLayer(S, fn, o = {}) {
  for (const x of [LG, EG]) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  fn(LG, EG);
  S.g.save(); if (o.alpha != null) S.g.globalAlpha = o.alpha; S.g.drawImage(LC, 0, 0); S.g.restore();
  if (o.occlude !== false) {
    MG.setTransform(1, 0, 0, 1, 0, 0); MG.globalCompositeOperation = 'source-over'; MG.clearRect(0, 0, W, H); MG.drawImage(LC, 0, 0);
    MG.globalCompositeOperation = 'source-in'; MG.fillStyle = '#000'; MG.fillRect(0, 0, W, H); MG.globalCompositeOperation = 'source-over';
    S.e.drawImage(MC, 0, 0);
  }
  S.e.save(); S.e.globalCompositeOperation = 'lighter'; S.e.drawImage(EC, 0, 0); S.e.restore();
}

// —— painted street (plates scaled for the vertical frame) ——  x: scroll in px, k: plate scale, base: kerb line
function street(S, { x = 0, k = 1.6, base = 1240, skyX = 0, dark = 0 } = {}) {
  const { g, e, A } = S;
  vgrad(g, 0, 0, W, base, [[0, '#07061c'], [.45, '#1c1046'], [1, '#5a2266']]);
  const SK = A.sky, ks = 1.5;
  drawLoop(g, SK.c, SK.w * ks, skyX, base - 760 - SK.h * ks + 380, SK.w * ks, SK.h * ks);
  drawLoop(e, SK.e, SK.w * ks, skyX, base - 760 - SK.h * ks + 380, SK.w * ks, SK.h * ks);
  const ST = A.street;
  drawLoop(g, ST.c, ST.w * k, x, base - ST.h * k, ST.w * k, ST.h * k);
  if (dark < 1) { e.save(); e.globalAlpha = 1 - dark; drawLoop(e, ST.e, ST.w * k, x, base - ST.h * k, ST.w * k, ST.h * k); e.restore(); }
  if (dark > 0) { g.fillStyle = rgba('#05030c', .55 * dark); g.fillRect(0, 0, W, base); }
  g.fillStyle = '#4a3d66'; g.fillRect(0, base, W, 6);
  vgrad(g, 0, base + 6, W, H - base, [[0, '#160d28'], [1, '#07040e']]);
  const RF = A.refl;
  g.save(); g.globalAlpha = .9; drawLoop(g, RF.c, RF.w * k, x, base + 6, RF.w * k, RF.h * k * 1.4); g.restore();
  e.save(); e.globalAlpha = .7 * (1 - dark * .7); drawLoop(e, RF.e, RF.w * k, x, base + 6, RF.w * k, RF.h * k * 1.4); e.restore();
}
const tallCrop = (img) => (img.width - W) / 2;

const SH = [];
const add = (s, e, fn) => SH.push([s, e, fn]);

// ============ HOOK ============
const H1 = CH.city.start;
// 1 · the steel door in the rain; three knocks shake the frame
add(0, 4.35, S => {
  const { g, e, t } = S, kn = [.45, 1.55, 2.65].reduce((a, k) => a + (t > k ? Math.max(0, 1 - (t - k) * 8) : 0), 0);
  vgrad(g, 0, 0, W, H, [[0, '#0a0718'], [1, '#1a1030']]);
  const sx = (hash(f12(t)) - .5) * 22 * kn, s = .95 + t * .02;
  celLayer(S, (c, ee) => { c.translate(W / 2 + sx, 1780); c.scale(s, s); doorHut(c, ee, { knock: kn * (f12(t) % 2 ? 1 : -1), bulb: 1, leak: .8 }); });
  rain(g, e, f12(t), { n: 260, ang: .12, len: [60, 150], a: .3, w: 1.6, seed: 2 });
  splashes(g, f12(t) % 3, 1700, H, 26, '#bfb0ff');
  return { flick: .02 + kn * .05 };
});
// 2 · ECU on her eyes: wide open, then the lids set (she will not open it)
add(4.35, H1, S => {
  const { g, e, t, lt } = S;
  vgrad(g, 0, 0, W, H, [[0, '#14082a'], [1, '#2a1034']]);
  for (let i = 0; i < 10; i++) airbrush(g, hash(i * 7.3) * W, hash(i * 3.1) * H, 200, 200, ['#ff3fa4', '#35e7ff', '#b36bff'][i % 3], .22);
  const k = Math.floor((q8(t) - 6.0) * 8);
  const E = k < 0 ? { expr: 'surprised', look: [-.15, 0] } : k === 0 ? { expr: 'closed' } : { expr: 'determined', look: [.2, 0] };
  const s = 6.2 + lt * .08; LWK.k = .45;
  celLayer(S, c => {
    c.translate(W / 2 + 40 - 7 * s, 900 - 21 * s); c.scale(s, s);
    head80(c, P, { view: 'q', ...E, ph: (f12(t) % 4) / 4, wind: .2, reflect: '#ffb060', detail: true, rim: { c: '#ffb060', d: [1.2, .8] }, sweat: true });
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
    const by = -400 + ((lt * 700) % 2800), gr = c.createLinearGradient(0, by, 0, by + 500);
    gr.addColorStop(0, rgba('#35e7ff', 0)); gr.addColorStop(.5, rgba('#35e7ff', .18)); gr.addColorStop(1, rgba('#35e7ff', 0));
    c.fillStyle = gr; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
  });
  LWK.k = 1;
  rain(g, e, f12(t), { n: 120, ang: .1, len: [80, 160], a: .22, w: 1.6, seed: 4 });
});

// ============ CITY ============
const PH = cue('city', 'Phones died'), EMP = cue('city', 'emptied'), GRN = cue('city', 'groaning'), N0 = CH.noise.start;
// 3 · crane down the city at dusk, windows going dark in bands
add(H1, PH - .15, S => {
  const { g, e, A, u, t } = S, k = ease(clamp(u * 1.05)), F = A.tallFar, N = A.tallNear, ox = -tallCrop(F.c);
  const yF = -k * (F.h - H) * .9, yN = -k * (N.h - H);
  g.drawImage(F.c, ox, yF); g.drawImage(N.c, ox, yN);
  const dark = seg(u, .35, .95);
  e.save(); e.globalAlpha = 1 - dark * .85; e.drawImage(F.e, ox, yF); e.drawImage(N.e, ox, yN); e.restore();
  // the blackout sweeps up the frame
  const by = H - dark * H * 1.3; g.save(); g.fillStyle = rgba('#05030c', .5); g.fillRect(0, by, W, H); g.restore();
  e.save(); e.fillStyle = '#000'; e.globalAlpha = .7; e.fillRect(0, by, W, H); e.restore();
  rain(g, e, f12(t), { n: 160, ang: .06, len: [80, 170], a: .2, w: 1.2, seed: 5 });
});
// 4 · insert: her phone dies in her glove
add(PH - .15, EMP - .1, S => {
  const { g, e, t, lt } = S;
  vgrad(g, 0, 0, W, H, [[0, '#0c0820'], [1, '#1e0e2c']]);
  const R = rng(9); for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * H, r = 40 + R() * 100, col = NEON[i % NEON.length]; for (const [c, a] of [[g, .14], [e, .16]]) { c.fillStyle = rgba(col, a * (1 - seg(lt, .8, 1.6) * .7)); c.beginPath(); c.arc(x - lt * 12, y, r, 0, TAU); c.fill(); } }
  const on = lt < .9 ? 1 : lt < 1.15 ? (f12(t) % 2) : 0, bob = Math.sin(q12(t) * 3) * 4;
  celLayer(S, c => {
    c.translate(560, 1000 + bob); c.rotate(-.12); c.scale(1.25, 1.25);
    c.save(); c.translate(-30, 250); c.rotate(-1.2); hand(c, HER(P), 'back'); c.restore();
    const ph = new Path2D(); ph.roundRect(-150, -300, 300, 560, 36); cel(c, ph, { f: P.phone.f, s: P.phone.s, so: [-10, -10], h: P.phone.h, ho: [4, 4], l: '#08080c', lw: 3 });
    const sc = new Path2D(); sc.roundRect(-128, -270, 256, 500, 18); c.fillStyle = on ? '#9fd8ff' : '#0a0a12'; c.fill(sc);
    if (on) { c.fillStyle = '#1a3a6a'; c.font = '800 italic 58px Kanit'; c.textAlign = 'center'; c.fillText('NO SIGNAL', 0, -40); c.font = '600 italic 40px Kanit'; c.fillText('1%', 0, 40); }
    c.save(); c.translate(-30, 250); c.rotate(-1.2); hand(c, HER(P), 'front'); c.restore();
  });
  if (on) { e.save(); e.fillStyle = rgba('#9fd8ff', .6); e.translate(560, 1000 + bob); e.rotate(-.12); e.scale(1.25, 1.25); e.fillRect(-128, -270, 256, 500); e.restore(); }
});
// 5 · wide: an emptied street; Dev alone, small, in the rain (a small flat hero in a huge painted world)
add(EMP - .1, GRN - .1, S => {
  const { g, e, t, lt, u } = S;
  street(S, { x: -900 - lt * 18, k: 1.7, dark: .55 });
  celLayer(S, c => { c.translate(W / 2 - 60, 1560); c.scale(.36, .36); c.scale(-1, 1); runner(c, P, { ph: 0, stand: true, lean: .05, expr: 'neutral', rim: RIM }); });
  rain(g, e, f12(t), { n: 240, ang: .1, len: [60, 140], a: .28, w: 1.4, seed: 7 });
  splashes(g, f12(t) % 3, 1260, H, 40, '#bfb0ff');
});
// 6 · the dead come out of an alley, backlit by a shop sign (silhouettes, glowing eyes)
add(GRN - .1, N0, S => {
  const { g, e, t, lt, u } = S;
  street(S, { x: -2400, k: 2.1, base: 1300, dark: .3 });
  g.fillStyle = '#04020a'; g.fillRect(300, 300, 480, 1000);   // the alley mouth
  airbrush(g, 540, 900, 380, 600, '#7dffb0', .12); airbrush(e, 540, 1000, 300, 400, '#4dff9a', .2);
  const order = [[540, 1300, .5, 0], [380, 1360, .62, 1], [700, 1420, .72, 2], [470, 1560, .95, 3]];
  celLayer(S, (c, ee) => { for (const [x, y, sc, i] of order) { const z = clamp(lt * .25 - i * .08, 0, .5); c.save(); c.translate(x, y + z * 120); c.scale(sc, sc);
    deadFront(c, ee, { ph: q12(t) * .5 + i * .3, seed: i * 2.3, reach: .4 + i * .2 }); c.restore(); } });
  rain(g, e, f12(t), { n: 200, ang: .1, len: [60, 140], a: .25, w: 1.4, seed: 8 });
  return { contrast: .22 };
});

// ============ NOISE ============
const AL = cue('noise', 'car alarm'), HUN = cue('noise', 'Hundreds'), K0 = CH.chase.start;
// 7 · rule one: Dev freezes behind a parked car; the car alarm goes off (impact frame on the first flash)
add(N0, AL + 2.1, S => {
  const { g, e, t, lt } = S, on = t >= AL, fl = on ? (Math.floor((t - AL) * 4) % 2 ? 1 : 0) : 0;
  street(S, { x: -3300, k: 1.8, dark: .5 });
  if (fl) { g.fillStyle = rgba('#ff7a2a', .14); g.fillRect(0, 0, W, H); }
  celLayer(S, (c, ee) => { c.translate(560, 1640); carSide(c, ee, P, { flash: fl }); });
  celLayer(S, c => { c.translate(170, 1700); c.scale(.62, .62); runner(c, P, { ph: .25, lean: .5, expr: on ? 'surprised' : 'determined', rim: RIM }); });
  rain(g, e, f12(t), { n: 200, ang: .1, len: [60, 140], a: .25, w: 1.4, seed: 9 });
  const imp = on && t - AL < 2 / 24;
  return imp ? { expo: 1.6, contrast: .6 } : {};
});
// 8 · hundreds turn at once: a field of the dead, eyes lighting in a wave toward the sound
add(AL + 2.1, K0, S => {
  const { g, e, t, lt, u } = S;
  vgrad(g, 0, 0, W, H, [[0, '#06041a'], [.5, '#1a0d36'], [1, '#08040f']]);
  const SK = S.A.sky; drawLoop(g, SK.c, SK.w * 1.3, -200, 260, SK.w * 1.3, SK.h * 1.3); drawLoop(e, SK.e, SK.w * 1.3, -200, 260, SK.w * 1.3, SK.h * 1.3);
  const fl = Math.floor(t * 4) % 2; airbrush(g, W / 2, H + 100, 900, 500, '#ff7a2a', .25 * fl); airbrush(e, W / 2, H + 100, 700, 300, '#ff7a2a', .3 * fl);
  const wave = lt * 900;
  celLayer(S, (c, ee) => crowdFront(c, ee, { n: 70, y0: 820, y1: 1950, x0: -60, x1: W + 60, t: q12(t), seed: 3, s0: .1, s1: .6, turn: (x, y) => (H - y) < wave ? 1 : 0 }));
  rain(g, e, f12(t), { n: 220, ang: .08, len: [60, 140], a: .25, w: 1.4, seed: 10 });
  return { contrast: .2 };
});

// ============ CHASE ============
const kd = (CH.climb.start - K0) / 4, K1 = CH.climb.start;
// 9 · side tracking: Dev runs, the street plate scrolls, speed lines on the road
add(K0, K0 + kd, S => {
  const { g, e, t, lt } = S;
  street(S, { x: -t * 900, k: 1.6, skyX: -t * 40 });
  speedLines(g, f12(t), { type: 'h', n: 30, col: '#8f7cc8', a: .25, hmax: 3, seed: 7 });
  celLayer(S, (c, ee) => { for (let i = 0; i < 5; i++) { const x = -120 + i * 110 - ((lt * 30) % 60), y = 1600 + (i % 2) * 40; const C = c; C.save(); C.translate(x, y); C.scale(.5, .5); deadSide(c, ee, { ph: q12(t) * .9 + i * .23, seed: i, reach: 1 }); C.restore(); } });
  celLayer(S, c => { c.translate(620, 1660); c.scale(.62, .62); runner(c, P, { ph: (f12(t) % 6) / 6, expr: 'panting', rim: RIM }); });
  rain(g, e, f12(t), { n: 160, ang: -.5, len: [40, 90], a: .22, w: 1, seed: 1 });
  splashes(g, f12(t) % 3, 1500, H, 30, '#bfb0ff');
});
// 10 · held bust with light bands: she runs, breath ragged, neon sweeping across her face
add(K0 + kd, K0 + 2 * kd, S => {
  const { g, e, t, lt } = S;
  vgrad(g, 0, 0, W, H, [[0, '#0e0824'], [1, '#2a1034']]);
  const R = rng(61);
  for (let i = 0; i < 40; i++) { const y = R() * H, h = 8 + R() * 50, L = 300 + R() * 800, v = 1600 + R() * 2000, col = NEON[i % NEON.length]; const x = ((R() * 3000 + lt * v) % 3600) - 1200;
    for (const [c, a] of [[g, .3], [e, .35]]) { const gr = c.createLinearGradient(x, 0, x + L, 0); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(.5, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); c.fillStyle = gr; c.fillRect(x, y, L, h); } }
  const fr = f12(t), sx = (hash(fr * 2.1) - .5) * 10, sy = (hash(fr * 3.3) - .5) * 14 + Math.sin(t * 9) * 10, s = 3.6;
  celLayer(S, c => {
    c.translate(W / 2 + 60 + sx, 900 + sy); c.scale(-s, s);
    head80(c, P, { view: 'q', expr: 'panting', ph: (fr % 4) / 4, wind: 1, look: [.3, 0], reflect: '#35e7ff', rim: { c: '#7dffb0', d: [1.6, 1.2] } });
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
    for (let k = 0; k < 3; k++) { const col = ['#ff3fa4', '#35e7ff', '#ffd23f'][k], x = -300 + ((lt * 1400 + k * 700) % 2200);
      const gr = c.createLinearGradient(x - 160, 0, x + 160, 0); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(.5, rgba(col, .26)); gr.addColorStop(1, rgba(col, 0));
      c.fillStyle = gr; c.beginPath(); c.moveTo(x - 160, 0); c.lineTo(x + 160, 0); c.lineTo(x + 40, H); c.lineTo(x - 280, H); c.fill(); }
    c.globalCompositeOperation = 'source-over';
  });
  rain(g, e, fr, { n: 90, ang: .9, len: [60, 150], a: .3, w: 1.8, seed: 12 });
});
// 11 · their hands come at the lens (radial speed lines, the dead in silhouette against the neon)
add(K0 + 2 * kd, K0 + 3 * kd, S => {
  const { g, e, t, lt, u } = S;
  street(S, { x: -t * 300, k: 2.4, base: 1500, dark: .2 });
  speedLines(g, f12(t), { type: 'radial', cx: W / 2, cy: 900, n: 110, col: '#e8e0ff', a: .35, r0: 260 });
  celLayer(S, (c, ee) => { const sc = .9 + u * .5; for (const [x, y, s2, i] of [[220, 2150, 1.25, 0], [860, 2200, 1.35, 1], [540, 2400, 1.6, 2]]) { const C = c; C.save(); C.translate(x, y); C.scale(s2 * sc, s2 * sc); deadFront(c, ee, { ph: q12(t) * .7 + i * .4, seed: i * 3, reach: 1.25 }); C.restore(); } });
  rain(g, e, f12(t), { n: 140, ang: .1, len: [60, 140], a: .25, w: 1.4, seed: 13 });
  return { contrast: .25 };
});
// 12 · wider side track: the horde closer now, a long street to run
add(K0 + 3 * kd, K1, S => {
  const { g, e, t, lt } = S;
  street(S, { x: -t * 1000, k: 1.3, base: 1180, skyX: -t * 50 });
  speedLines(g, f12(t), { type: 'h', n: 30, col: '#8f7cc8', a: .25, hmax: 3, seed: 9 });
  celLayer(S, (c, ee) => { for (let i = 0; i < 12; i++) { const x = -260 + i * 70 + (lt * 20) - (i % 3) * 30, y = 1500 + (i % 4) * 34; const C = c; C.save(); C.translate(x, y); C.scale(.36 + (i % 4) * .03, .36 + (i % 4) * .03); deadSide(c, ee, { ph: q12(t) + i * .19, seed: i, reach: 1.1 }); C.restore(); } });
  celLayer(S, c => { c.translate(760, 1600); c.scale(.46, .46); runner(c, P, { ph: (f12(t) % 6) / 6, expr: 'panting', rim: RIM }); });
  rain(g, e, f12(t), { n: 160, ang: -.5, len: [40, 90], a: .22, w: 1, seed: 1 });
});

// ============ CLIMB ============
const L0 = CH.climb.start, LEAP = cue('climb', 'leapt'), GRAB = cue('climb', 'hand grabbed'), KICK = cue('climb', 'kicked'), ROOF = cue('climb', 'The roof'), SAFE = cue('climb', 'Safe'), G0 = CH.night.start;
function wall(g, e, y0, seed = 4) {   // a tall brick wall with a fire escape, painted per frame (cheap shapes)
  vgrad(g, 0, y0 - 3000, W, 3600, [[0, '#2a1a3c'], [1, '#3a2448']]);
  const R = rng(seed);
  for (let y = y0 - 3000; y < y0 + 600; y += 260) for (let x = 60; x < W; x += 300) { const lit = R() < .25; g.fillStyle = lit ? '#ffd28a' : '#140e26'; g.fillRect(x, y, 150, 170); if (lit) { e.fillStyle = rgba('#ffd28a', .3); e.fillRect(x, y, 150, 170); } }
  g.strokeStyle = '#0d0a14'; g.lineWidth = 10;
  for (let y = y0 - 2900; y < y0; y += 620) { g.fillStyle = '#120c1c'; g.fillRect(260, y, 560, 18); for (let x = 270; x < 820; x += 40) { g.fillRect(x, y - 120, 6, 120); } g.fillRect(260, y - 124, 560, 8);
    g.save(); g.translate(720, y); g.beginPath(); g.moveTo(0, 0); g.lineTo(-160, 600); g.moveTo(70, 0); g.lineTo(-90, 600); for (let k = 1; k < 10; k++) { g.moveTo(-k * 16, k * 60); g.lineTo(70 - k * 16, k * 60); } g.stroke(); g.restore(); }
  g.fillStyle = '#120c1c'; g.fillRect(560, y0 - 2900 + 620 * 4 - 40, 70, 520);   // the drop ladder
}
// 13 · low angle: she sprints at the wall and leaps for the ladder (radial lines + one-beat freeze + impact frame)
add(L0, LEAP + 1.5, S => {
  const { g, e, t, lt } = S, jt = LEAP - L0 + .4, J = seg(lt, jt, jt + .6);
  wall(g, e, 2000 - J * 300);
  vgrad(g, 0, 1640, W, 300, [[0, '#160d28'], [1, '#07040e']]);
  if (lt > jt - .3 && lt < jt + .1) speedLines(g, f12(t), { type: 'radial', cx: 600, cy: 900, n: 120, col: '#ffffff', a: .4, r0: 200 });
  celLayer(S, (c, ee) => { for (let i = 0; i < 6; i++) { const C = c; C.save(); C.translate(-100 + i * 70 + lt * 30, 1880); C.scale(.7, .7); deadSide(c, ee, { ph: q12(t) + i * .3, seed: i + 4, reach: 1.2 }); C.restore(); } });
  const x = lt < jt ? 200 + lt * 140 : 200 + jt * 140 + J * 120, y = lt < jt ? 1820 : 1820 - Math.sin(J * Math.PI * .5) * 820;
  celLayer(S, c => { c.translate(x, y); c.scale(.8, .8); c.rotate(-J * .6); runner(c, P, { ph: J > 0 ? .1 : (f12(t) % 6) / 6, expr: J > 0 ? 'determined' : 'panting', rim: RIM, lean: .24 + J * .3 }); });
  rain(g, e, f12(t), { n: 160, ang: .1, len: [60, 140], a: .25, w: 1.4, seed: 14 });
  const imp = lt > jt && lt < jt + 2 / 24;
  return imp ? { expo: 2.2, contrast: .8, sat: 0 } : {};
});
// 14 · insert: a grey hand closes on her boot; she kicks free (impact frame on the kick)
add(LEAP + 1.5, KICK + 1.1, S => {
  const { g, e, t, lt } = S, g0 = GRAB - LEAP - 1.5, k0 = KICK - LEAP - 1.5, grab = eout(seg(lt, g0 - .4, g0 + .1)), kick = eout(seg(lt, k0, k0 + .25));
  vgrad(g, 0, 0, W, H, [[0, '#120a22'], [1, '#2a1438']]);
  airbrush(g, 700, 300, 700, 500, '#ff3fa4', .2); airbrush(e, 700, 300, 500, 360, '#ff3fa4', .2);
  // the ladder rungs behind
  g.fillStyle = '#0c0814'; g.fillRect(380, 0, 30, H); g.fillRect(760, 0, 30, H); for (let y = 80; y < H; y += 220) g.fillRect(380, y, 410, 24);
  celLayer(S, c => {
    c.translate(600, 760 - kick * 260); c.rotate(.2 - kick * .4); c.scale(1.6, 1.6);
    cel(c, [[-140, -500], [40, -500], [60, -120], [-120, -120]], { f: P.pants.f, s: P.pants.s, so: [-14, 0], h: P.pants.h, ho: [4, 0], l: P.pants.l, lw: 3 });
    cel(c, [[-130, -150], [70, -150], [180, -60], [190, 20, 1], [-140, 20, 1]], { f: P.boot.f, s: P.boot.s, so: [-6, -10], h: P.boot.h, ho: [3, 4], l: P.boot.l, lw: 3 });
    line(c, [[-140, 0], [190, 4]], P.boot.l, 6);
  });
  celLayer(S, c => {
    c.translate(560 - kick * 120, 1900 - grab * 820 + kick * 300); c.rotate(-.25); c.scale(1.5, 1.5);
    const sk = { f: '#7e8f7a', s: '#4a5a46', l: '#14200f', lw: 3 };
    cel(c, poly([[-90, 0], [90, 0], [70, 520], [-70, 520]]), { f: '#2a1c3a', s: '#1a1028', so: [-10, 0], l: '#07040c', lw: 3 });
    const pr = new Path2D(); pr.ellipse(0, -40, 110, 80, 0, 0, TAU); cel(c, pr, { ...sk, so: [-10, -10] });
    for (let f = 0; f < 4; f++) { const a = -2.2 + f * .32 + grab * .25; const b = [-50 + f * 34, -90], tp = [b[0] + Math.cos(a) * 130, b[1] + Math.sin(a) * 130], tp2 = [tp[0] + Math.cos(a + .9 * grab) * 80, tp[1] + Math.sin(a + .9 * grab) * 80];
      line(c, [b, tp], sk.l, 42); line(c, [b, tp], sk.f, 34); line(c, [tp, tp2], sk.l, 36); line(c, [tp, tp2], sk.f, 28); }
  });
  rain(g, e, f12(t), { n: 120, ang: .1, len: [60, 140], a: .22, w: 1.2, seed: 15 });
  const imp = lt > k0 && lt < k0 + 2 / 24, sh = kick > 0 && kick < 1 ? (hash(f12(t)) - .5) * 30 : 0;
  return imp ? { expo: 2.2, contrast: .8, sat: 0 } : {};
});
// 15 · crane up the wall as she climbs; the dead pile up below, arms raised — they cannot climb
add(KICK + 1.1, ROOF - .2, S => {
  const { g, e, t, lt, u } = S, k = ease(u);
  const y0 = 2000 + k * 2200; wall(g, e, y0);
  vgrad(g, 0, y0 - 360, W, 600, [[0, rgba('#160d28', 0)], [1, '#07040e']]);
  celLayer(S, (c, ee) => { const C = c; for (let i = 0; i < 14; i++) { C.save(); C.translate(40 + i * 75, y0 + 40 + (i % 3) * 30); C.scale(.55, .55); deadFront(c, ee, { ph: q12(t) * .6 + i * .27, seed: i, reach: 1.4 }); C.restore(); } });
  const cy = 1150 - Math.sin(u * 40) * 10;
  celLayer(S, c => { c.translate(640, cy); c.scale(-.62, .62); const ph = (f12(t) % 8) / 8; runner(c, P, { ph, lean: -.05, expr: 'determined', rim: RIM }); });
  rain(g, e, f12(t), { n: 180, ang: .06, len: [100, 200], a: .22, w: 1.2, seed: 16 });
});
// 16 · the roof: a painted still of the skyline, slow pan; she sits against the parapet (Safe.)
add(ROOF - .2, G0, S => {
  const { g, e, t, lt, u, A } = S, F = A.tallFar, ox = -tallCrop(F.c) - u * 260;
  g.drawImage(F.c, ox, -900); e.drawImage(F.e, ox, -900);
  g.fillStyle = rgba('#05030c', .3); g.fillRect(0, 0, W, H);
  vgrad(g, 0, 1460, W, 460, [[0, '#2a1c3a'], [1, '#120a1c']]);
  g.fillStyle = '#3a2a4c'; g.fillRect(0, 1440, W, 30);
  celLayer(S, c => { c.translate(560 + u * 30, 1700); c.scale(.7, .7);
    c.scale(-1, 1); runner(c, PAL.backlit, { ph: 0, stand: true, lean: .04, expr: 'closed', rim: { c: '#ffb0d0', d: [-4, 3] } }); });
  rain(g, e, f12(t), { n: 100, ang: .06, len: [80, 160], a: .18, w: 1.2, seed: 17 });
  return { sat: .9 };
});

// ============ NIGHT ============
const FULL = cue('night', 'street was full'), KN = cue('night', 'a knock'), V0 = CH.voice.start;
// 17 · 3 AM: rain, a close shot of her huddled, cold colour model (light bands are gone; only rain light)
add(G0, FULL - .15, S => {
  const { g, e, t, lt } = S;
  vgrad(g, 0, 0, W, H, [[0, '#060a1c'], [1, '#141a34']]);
  for (let i = 0; i < 8; i++) airbrush(g, hash(i * 5.3) * W, 300 + hash(i * 2.7) * 900, 220, 220, '#3a5aa0', .18);
  const s = 3.1;
  celLayer(S, c => { c.translate(W / 2 + 20, 1000 + Math.sin(t * 1.3) * 6); c.scale(s, s);
    head80(c, PAL.night, { view: 'q', expr: 'neutral', open: .55, lid: .45, look: [0, .4], ph: (f12(t) % 4) / 4, wind: 0, rim: { c: '#8fb0ff', d: [1.2, 1] } });
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = rgba('#3a5aa0', .22); c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; });
  rain(g, e, f12(t), { n: 300, ang: .05, len: [100, 220], a: .32, w: 1.8, seed: 18 });
  return { sat: .8, tint: [.9, .95, 1.1] };
});
// 18 · high angle down: the street below, packed — a sea of glowing eyes in the rain
add(FULL - .15, KN - .1, S => {
  const { g, e, t, lt, u } = S;
  vgrad(g, 0, 0, W, H, [[0, '#0a0614'], [1, '#160d28']]);
  g.fillStyle = '#05030a'; g.fillRect(0, 0, 160, H); g.fillRect(W - 160, 0, 160, H);
  g.fillStyle = '#1e1430'; g.fillRect(150, 0, 14, H); g.fillRect(W - 164, 0, 14, H);
  const R = rng(55), push = 1 + u * .12;
  g.save(); g.translate(W / 2, H / 2); g.scale(push, push); g.translate(-W / 2, -H / 2);
  e.save(); e.translate(W / 2, H / 2); e.scale(push, push); e.translate(-W / 2, -H / 2);
  for (let i = 0; i < 260; i++) { const x = 180 + R() * (W - 360), y = R() * H, ph = R() * TAU, r = 18 + R() * 10, sx = Math.sin(t * .8 + ph) * 6;
    g.fillStyle = '#1b1129'; g.beginPath(); g.ellipse(x + sx, y, r * 1.3, r, 0, 0, TAU); g.fill();
    g.strokeStyle = rgba('#7dffb0', .35); g.lineWidth = 2; g.beginPath(); g.ellipse(x + sx, y, r * 1.3, r, 0, Math.PI * 1.1, Math.PI * 1.7); g.stroke();
    if (R() < .45) { for (const s of [-1, 1]) lamp(g, e, x + sx + s * 7, y - r * .3, 3, '#d8ff6a', .8); } }
  g.restore(); e.restore();
  rain(g, e, f12(t), { n: 260, ang: .02, len: [40, 90], a: .3, w: 1.2, seed: 19 });
});
// 19 · the knock: back on the door; three blows; the light under it flickers
add(KN - .1, KN + 2.2, S => {
  const { g, e, t, lt } = S, kk = [.4, 1.0, 1.6].reduce((a, k) => a + (lt > k ? Math.max(0, 1 - (lt - k) * 8) : 0), 0);
  vgrad(g, 0, 0, W, H, [[0, '#0a0718'], [1, '#1a1030']]);
  const s = 1.15, sx = (hash(f12(t)) - .5) * 26 * kk;
  celLayer(S, (c, ee) => { c.translate(W / 2 + sx, 1880); c.scale(s, s); doorHut(c, ee, { knock: kk * (f12(t) % 2 ? 1 : -1), bulb: 1, leak: .5 + .5 * (f12(t) % 3 ? 1 : 0) }); });
  rain(g, e, f12(t), { n: 260, ang: .12, len: [60, 150], a: .3, w: 1.6, seed: 2 });
  return kk > .7 ? { expo: 1.3 } : {};
});
// 20 · her eyes snap to the door (ECU, surprised → fixed)
add(KN + 2.2, V0, S => {
  const { g, e, t, lt } = S;
  vgrad(g, 0, 0, W, H, [[0, '#060a1c'], [1, '#141a34']]);
  airbrush(g, 1000, 900, 500, 700, '#ffb060', .25); airbrush(e, 1000, 900, 300, 400, '#ffb060', .2);
  const s = 6.0 + lt * .1; LWK.k = .45;
  const snap = Math.floor(lt * 8) < 1;
  celLayer(S, c => { c.translate(W / 2 - 7 * s + 30, 900 - 21 * s); c.scale(s, s);
    head80(c, PAL.night, { view: 'q', expr: snap ? 'closed' : 'surprised', look: [.45, 0], ph: 0, wind: 0, reflect: '#ffb060', detail: true, rim: { c: '#ffb060', d: [1.2, .8] } }); });
  LWK.k = 1;
  rain(g, e, f12(t), { n: 160, ang: .05, len: [100, 200], a: .25, w: 1.4, seed: 21 });
});

// ============ VOICE ============
const BR = cue('voice', "sister's"), PL = cue('voice', 'please'), T0 = CH.twist.start;
// 21 · push in on the door: the bulb flickers, the light under the door moves (someone standing there)
add(V0, PL + .2, S => {
  const { g, e, t, lt, u } = S, fl = (hash(f12(t) * 1.7) > .82) ? .15 : 1;
  vgrad(g, 0, 0, W, H, [[0, '#0a0718'], [1, '#1a1030']]);
  const s = 1.1 + ease(u) * .9;
  celLayer(S, (c, ee) => { c.translate(W / 2, 1880 + ease(u) * 900); c.scale(s, s); doorHut(c, ee, { bulb: fl, leak: .6 + .4 * Math.sin(lt * 3) }); });
  rain(g, e, f12(t), { n: 220, ang: .12, len: [60, 150], a: .28, w: 1.6, seed: 2 });
  return { flick: .04 };
});
// 22 · her glove rises toward the bolt; it stops a hand's width short
add(PL + .2, T0, S => {
  const { g, e, t, lt, u } = S;
  vgrad(g, 0, 0, W, H, [[0, '#2c3650'], [1, '#1a2034']]);
  g.fillStyle = '#5d6a86'; g.fillRect(0, 0, W, H);
  for (const y of [300, 1100]) { g.fillStyle = '#6c7a98'; g.fillRect(0, y, W, 50); }
  airbrush(g, 700, 200, 900, 600, '#ffb060', .25);
  celLayer(S, c => { c.translate(820, 760); const R2 = new Path2D(); R2.roundRect(-260, -60, 520, 120, 20); cel(c, R2, { f: '#aab0c0', s: '#6a7084', so: [-8, -10], h: '#ffffff', ho: [0, 4], l: '#20283c', lw: 3 });
    const B = new Path2D(); B.roundRect(-80, -100, 160, 200, 18); cel(c, B, { f: '#d8dce6', s: '#80869a', so: [-8, -8], l: '#20283c', lw: 3 }); });
  const k = ease(seg(lt, .1, (T0 - PL - .2) * .8));
  celLayer(S, c => { c.translate(-60 + k * 420, 1700 - k * 700); c.rotate(-.9); c.scale(1.3, 1.3); hand(c, HER(PAL.night), 'back', { squeeze: .3 }); hand(c, HER(PAL.night), 'front'); });
  return { sat: .9 };
});

// ============ TWIST ============
const BIT = cue('twist', 'bitten'), DONT = cue('twist', "don't open");
// 23 · flash insert: his forearm, bandaged, soaked through (red monochrome, impact-frame grammar)
add(T0, BIT + 2.4, S => {
  const { g, e, t, lt } = S;
  vgrad(g, 0, 0, W, H, [[0, '#3a0408'], [1, '#120204']]);
  speedLines(g, f12(t) % 2, { type: 'radial', cx: 560, cy: 900, n: 70, col: '#ff6a5a', a: .25, r0: 300 });
  celLayer(S, c => { c.translate(560, 950 + Math.sin(q12(t) * 2) * 8); c.rotate(-.35); c.scale(1.2, 1.2); bandagedArm(c); });
  return { sat: .7, contrast: .3 };
});
// 24 · the handle turns by itself; cut to black on "door"
add(BIT + 2.4, DUR, S => {
  const { g, e, t, lt } = S, t0 = DONT - BIT - 2.4, turn = ease(seg(lt, t0 - 1.6, t0 + .2));
  vgrad(g, 0, 0, W, H, [[0, '#0a0718'], [1, '#1a1030']]);
  const s = 3.2 + lt * .06;
  celLayer(S, (c, ee) => { c.translate(W / 2 - 170 * s + 40, 960 + 520 * s); c.scale(s, s); doorHut(c, ee, { bulb: (hash(f12(t)) > .85) ? .2 : 1, handle: turn * .7, leak: 1 }); });
  rain(g, e, f12(t), { n: 120, ang: .12, len: [60, 150], a: .25, w: 1.6, seed: 2 });
  const black = seg(lt, t0 + .9, t0 + 1.0);
  return { expo: Math.max(.001, 1.06 * (1 - black)), power: 1 - black };
});

export const SHOTS = SH;
export const shotAt = t => SH.find(s => t >= s[0] && t < s[1]) || SH[SH.length - 1];
