// SURVIVE TILL DAWN — Version C: shadow puppetry (lemo-opuscar engine: gl.js + carve.js).
// image = tonemap(lamps × hide transmission × cloth). Night is one cold moon lamp and a torch;
// dawn lights the lamps one by one. The cloth is 1080×1920; the camera moves over it.
import { makeGL } from './gl.js';
import { canvas } from './carve.js';
import { clamp, lerp, seg, ss, eo, ei, vnoise } from '/core/lib.js';
import { buildArjun, drawArjun, arjunHand, cycle, AREST, buildGhost, drawGhost } from './puppets.js';
import { buildScenery, S, draw, GROUND } from './scenery.js';

const W = 1080, H = 1920;
const GLX = makeGL(document.getElementById('gl'));
const [trc, tr] = canvas(W, H), [frc, fr] = canvas(W, H);
const TL = await (await fetch('timeline.json')).json();
const CH = Object.fromEntries(TL.chapters.map(c => [c.name, c]));
const cue = (ch, w) => CH[ch].cues.find(q => q.text.includes(w)).start;
const at = (ch, k = 0) => CH[ch].start + k, end = ch => CH[ch].start + CH[ch].duration;
buildArjun(); buildGhost(); buildScenery();
window.DUR = TL.duration;

const CS = 1.3, HIP = GROUND - 340 * CS;            // character scale on the tall frame                        // Arjun's hip height when standing on the ground
const NIGHT = { lcol: [.6, .74, 1.0], hotcol: [.9, .94, 1], expo: .78, amb: .02, sat: 1.05, bloom: .45, sig: 330 };
const WARM = { lcol: [1, .74, .44], hotcol: [1, .86, .6], expo: 1.05, amb: .12, sat: 1.12, bloom: .34, sig: 520 };
const mixL = (A, B, u) => Object.fromEntries(Object.keys(A).map(k => [k, Array.isArray(A[k]) ? A[k].map((v, i) => lerp(v, B[k][i], u)) : lerp(A[k], B[k], u)]));
const flick = (t, k) => 1 + .06 * (vnoise(t * 7 + k * 13) - .5) * 2 + .03 * Math.sin(t * 23 + k);
const rods = (g, pts) => { g.save(); g.globalAlpha = .28; g.filter = 'blur(2px)'; g.strokeStyle = '#555'; g.lineWidth = 3; for (const [x, y] of pts) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 40, H + 60); g.stroke(); } g.restore(); };
const FAR = [-80, 120, 330, 520, 700, 880, 1080, 1260].map((x, k) => [x, k + 2, .78 + (k % 3) * .08]);
const trees = (g, xs, depth = 0) => {                     // a far, blurred, lighter layer always sits behind (depth)
  FAR.forEach(([x, k, s]) => draw(g, S.trees[k % S.trees.length], x, GROUND - 40, s, { alpha: .45, blur: 5 }));
  xs.forEach(([x, k, s]) => draw(g, S.trees[k % S.trees.length], x, GROUND + 10, (s ?? 1) * 1.15));
};

function scene(t) {
  const L = [], o = { cam: [W / 2, H / 2, 1], light: NIGHT };
  const torch = (p, I = 1) => { const [hx, hy] = arjunHand(p); L.push([hx + 120 * (p.flip ?? 1), hy - 40, I * 1.8 * flick(t, 3), 2.2]); };
  const moon = (I = .55) => L.push([820, 260, I * 1.1, .8]);
  const ghostLamp = (x, y, I = .5) => L.push([x, y, I * flick(t, 9), .9]);
  let A = null, G = null, back = [], front = [], extra = null;

  if (t < end('hook')) {                                         // HOOK: his face; her hair arrives at his shoulder
    const k = ss(seg(t, 0, end('hook')));
    A = { ...AREST, s: CS, x: 430, y: HIP, head: -.05 + .12 * ss(seg(t, 3.4, 4.6)), sF: .9, eF: -1.3, prop: 'torch' };
    G = { x: 640 - 30 * k, y: GROUND + 10, flip: 1, alpha: ss(seg(t, .3, 2.2)), blur: lerp(6, 0, ss(seg(t, .3, 3))), lean: -.08, sway: .5 };
    back = [[[150, 0, 1.05], [960, 2, 1.1]], 1]; torch(A, .9); moon(.35); ghostLamp(640, 420, .7);
    o.cam = [500, lerp(430, 470, k), lerp(2.6, 3.0, k)];
  } else if (t < end('lost')) {                                  // LOST: dusk walk; the phone dies
    const u = seg(t, at('lost'), end('lost')), x = lerp(140, 900, u);
    const died = cue('lost', 'phone died');
    A = { ...AREST, s: CS, ...cycle('walk', x), x, y: HIP + cycle('walk', x).y, prop: t < died + .6 ? 'phone' : 'torch', sF: t < died + .6 ? 1.6 : .9, eF: t < died + .6 ? -1.9 : -1.2 };
    back = [[[60, 1, 1.1], [420, 3, .95], [780, 0, 1.05], [1120, 2, 1]], 0];
    front = [[180, 0, 1.1], [620, 2, .8], [980, 1, 1.2]];
    const dusk = 1 - ss(seg(t, at('lost'), cue('lost', 'went silent') + 1));
    L.push([-160, 1050, 1.6 * dusk + .05, .4]); moon(.25 + .3 * (1 - dusk));
    if (t < died + .3) { const [hx, hy] = arjunHand(A); L.push([hx, hy - 20, .35 * flick(t, 5) * (t > died ? 1 - seg(t, died, died + .3) : 1), 2]); }
    else torch(A, .8);
    o.light = mixL(NIGHT, WARM, dusk);
    o.cam = [clamp(x, 380, 700), 1000, 1.25];
  } else if (t < end('appears')) {                               // SHE APPEARS: humming, the footprints, her lamp far off
    const fp = cue('appears', 'Footprints'), late = end('appears') - 5;
    const aim = Math.sin((t - at('appears')) * .9) * .5;
    A = { ...AREST, s: CS, x: 330, y: HIP, sF: 1.1, eF: -1.0 + aim * .3, aim, head: aim * .3, prop: 'torch' };
    back = [[[80, 4, 1], [640, 1, .9], [1000, 3, 1.1]], 1];
    extra = g => draw(g, S.prints, 640, GROUND - 6, 1);
    torch(A, 1); moon(.3);
    if (t > late) { G = { x: 900, y: GROUND + 4, flip: 1, s: .62, alpha: ss(seg(t, late, late + 1.6)), blur: 2.4, sway: .3 }; ghostLamp(900, 840, .45 * ss(seg(t, late, late + 1.6))); }
    const zFp = ss(seg(t, fp - .3, fp + .6)) * (1 - ss(seg(t, late - .6, late)));
    o.cam = [lerp(560, 640, zFp), lerp(980, GROUND - 40, zFp), lerp(1.2, 2.4, zFp)];
  } else if (t < end('chase')) {                                 // CHASE: the world scrolls, she glides closer
    const u = seg(t, at('chase'), end('chase')), d = (t - at('chase')) * 520;
    const run = cycle('run', d);
    A = { ...AREST, s: CS, ...run, x: 360, y: HIP + run.y, prop: 'torch', head: Math.sin(t * 2) > .7 ? -.5 : run.head };
    const gap = lerp(700, 270, eo(u));
    G = { x: 360 + gap, y: GROUND + 4, flip: 1, s: .95, lean: -.22, arms: .55, sway: 1.4, lift: .3 };
    const wrap = (x, span = 1500) => ((x % span) + span) % span - 200;
    back = [[[wrap(300 - d * .5), 1, 1], [wrap(900 - d * .5), 3, 1.1], [wrap(1300 - d * .5), 0, .95]], 1];
    front = [[wrap(200 - d), 2, 1.2], [wrap(900 - d), 4, 1.1]];
    torch(A, 1.1); moon(.25); ghostLamp(360 + gap, 760, .55);
    const close = ss(seg(t, cue('chase', "She didn't.") - .1, cue('chase', "She didn't.") + .3)) * (1 - ss(seg(t, cue('chase', 'She just') - .2, cue('chase', 'She just') + .2)));
    o.cam = [lerp(560, 360 + gap, close) + (vnoise(t * 3) - .5) * 14, lerp(980, 720, close), lerp(1.12, 1.9, close)];
  } else if (t < end('river')) {                                 // RIVER: he dives through; she stops at the bank (the micro-payoff)
    const dv = cue('river', 'dove'), st = cue('river', 'stopped');
    const x = t < dv ? lerp(120, 380, seg(t, at('river'), dv)) : lerp(380, 820, ss(seg(t, dv, st)));
    const inW = t > dv && x < 800;
    const pose = t < dv ? cycle('run', x * 3) : inW ? cycle('walk', x * 2) : { ...AREST, s: CS, sF: 1.1, eF: -1, head: -.1 };
    A = { ...AREST, s: CS, ...pose, x, y: HIP + (pose.y ?? 0) + (inW ? 90 : 0), flip: t > st + .8 ? -1 : 1, prop: 'torch' };
    const gx = Math.min(260, lerp(-200, 260, seg(t, at('river'), dv + 1.2)));
    G = { x: gx, y: GROUND + 4, flip: -1, s: .95, lean: .05, sway: 1, lift: .55 * ss(seg(t, st, st + 1.5)) };
    back = [[[90, 2, 1], [560, 0, .9], [960, 4, 1.05]], 1];
    extra = g => draw(g, S.river, -100 + ((t * 40) % 60), GROUND + 30, 1);
    torch(A, .9); moon(.6); L.push([600, GROUND + 40, .35, .5]); ghostLamp(gx, 760, .5);
    const watch = ss(seg(t, cue('river', 'watched') - .3, cue('river', 'watched') + .5));
    o.cam = [lerp(560, 300, watch), lerp(960, 760, watch), lerp(1.12, 1.7, watch)];
  } else if (t < end('banyan')) {                                // BANYAN: trapped; she rises; iron; she screams apart
    const rise = cue('banyan', 'She rose'), iron = cue('banyan', 'Iron.'), raise = cue('banyan', 'raised'), scream = cue('banyan', 'She screamed') + .4;
    const x = lerp(820, 600, ss(seg(t, at('banyan'), cue('banyan', 'roots trapped') + 1)));
    const up = ss(seg(t, raise, raise + .7));
    A = { ...AREST, s: CS, x, y: HIP, flip: -1, rot: .05, head: .15, sF: lerp(.4, -2.3, up), eF: lerp(-.3, -.15, up), sB: .5, eB: -1.4, prop: up > .05 ? 'key' : 'torch' };
    const sc = ss(seg(t, scream, scream + 1.4));
    G = { x: lerp(260, 400, ss(seg(t, rise, rise + 2))), y: GROUND + 4, flip: -1, s: lerp(.95, 1.15, ss(seg(t, rise, rise + 2))), rise: ss(seg(t, rise - .6, rise + 1.2)),
      lean: .25 * ss(seg(t, rise + 1, rise + 2)), arms: .7 * ss(seg(t, rise + 1.2, rise + 2.2)), sway: 1.2, lift: .2 + .8 * sc, scatter: sc, blur: sc * 18, alpha: 1 - ss(seg(t, scream + .6, scream + 2.2)) };
    extra = g => draw(g, S.banyan, 640, GROUND + 10, 1);
    if (up < .05) torch(A, .7);
    moon(.35); if (G.alpha > .01) ghostLamp(G.x, 700, .55 * (1 - sc));
    if (up > .05) { const [hx, hy] = arjunHand(A); L.push([hx, hy - 60, (.4 + 2.2 * ss(seg(t, raise + .3, scream))) * flick(t, 11) * (1 - .6 * ss(seg(t, scream + 1, scream + 3))), 2.2]); }
    const warmK = ss(seg(t, raise, scream)) * (1 - ss(seg(t, scream + 1.5, scream + 4)));
    o.light = mixL(NIGHT, WARM, warmK * .8);
    o.flash = Math.max(0, 1 - Math.abs(t - scream) * 5) * .9;
    const close = ss(seg(t, rise, rise + 1.5)) * (1 - ss(seg(t, scream + 1.5, scream + 3)));
    o.cam = [lerp(560, (x + G.x) / 2, close) + (t > scream && t < scream + .8 ? (vnoise(t * 30) - .5) * 30 : 0), lerp(960, 720, close), lerp(1.1, 1.75, close)];
  } else if (t < end('dawn')) {                                  // DAWN: lamps light one by one, birds, the road, the truck
    const u = seg(t, at('dawn'), end('dawn')), bird = cue('dawn', 'bird sang');
    const x = lerp(260, 640, ss(u));
    A = { ...AREST, s: CS, ...cycle('walk', x * 1.2), x, y: HIP + cycle('walk', x).y, prop: null, sF: u > .82 ? lerp(.2, 2.6, ss(seg(u, .82, .9))) : .25 };
    back = [[[60, 3, 1], [980, 1, .95]], 1];
    extra = g => { draw(g, S.road, 0, GROUND - 120, 1, { alpha: .9 }); draw(g, S.truck, lerp(-300, 340, ss(seg(u, .55, .95))), GROUND - 20, .9);
      for (let k = 0; k < 5; k++) { const bt = t - bird - k * .4; if (bt > 0) draw(g, S.bird, -60 + bt * 140 + k * 70, 420 + k * 40 + Math.sin(bt * 3 + k) * 20, .9, { rot: Math.sin(bt * 12 + k) * .25 }); } };
    for (let k = 0; k < 5; k++) { const on = bird + k * .55; L.push([120 + k * 210, 820 - Math.sin(k / 4 * Math.PI) * 120, .75 * eo(seg(t, on, on + .5)) * flick(t, k), .5]); }
    L.push([0, 0, .0001, 0]);
    if (u > .55) L.push([lerp(-300, 340, ss(seg(u, .55, .95))) + 180, GROUND - 110, .6, 1.4]);
    o.light = mixL(NIGHT, WARM, ss(seg(t, bird - .5, bird + 2.5)));
    o.cam = [lerp(540, 560, u), lerp(980, 1000, u), lerp(1.08, 1.18, u)];
  } else {                                                      // TWIST: the camera roll; the last photo; her shadow presses through
    const photos = [cue('twist', 'scrolled') + 1, cue('twist', 'every photo'), cue('twist', 'every photo') + .9, cue('twist', 'last photo')];
    let ph = 0; for (let k = 0; k < photos.length; k++) if (t >= photos[k]) ph = k;
    const last = cue('twist', 'taken this morning'), lp = ss(seg(t, last, last + 1.2));
    extra = g => {
      g.save(); g.translate(540, 900); g.scale(1.3, 1.3); g.rotate((vnoise(t * 2) - .5) * .02);
      g.save(); g.beginPath(); g.rect(-250, -160, 400, 320); g.clip();            // the photo inside the camera
      g.fillStyle = 'rgba(200,190,170,.55)'; g.fillRect(-250, -160, 400, 320);
      if (ph < 3) { draw(g, S.trees[ph], -150 + ph * 40, 150, .22); draw(g, S.trees[ph + 1], 80, 150, .2); drawGhost(g, { x: 20 + ph * 30, y: 150, s: .14, flip: -1, sway: .5 }, t); }
      else { draw(g, S.road, -250, 110, .37); draw(g, S.truck, -60, 140, .35); drawGhost(g, { x: 70 + lp * 10, y: 140, s: .26 + lp * .04, flip: -1 }, t); }
      g.restore();
      draw(g, S.camera, 0, 0, 1); g.restore();
    };
    L.push([540, 760, .7 * flick(t, 2) * (1 - .55 * lp), .5]); L.push([300, 1300, .3, .3]);
    o.light = mixL(WARM, NIGHT, ss(seg(t, last - .5, last + 1)));
    const shadow = ss(seg(t, last + 1.2, last + 3.4));
    if (shadow > 0) o.post = g => { g.save(); g.globalCompositeOperation = 'multiply'; g.filter = `blur(${lerp(60, 14, shadow)}px)`; drawGhost(g, { x: 540, y: 2350 - shadow * 260, s: 2.6, flip: -1, sway: .2, alpha: .9 * shadow }, t); g.restore(); };
    o.cam = [540, 900, lerp(1.0, 1.12, seg(t, at('twist'), 120))];
  }

  // ---- paint the transmission canvas (white = clear cloth) through the camera
  const [cx, cy, z] = o.cam;
  tr.setTransform(1, 0, 0, 1, 0, 0); tr.globalCompositeOperation = 'source-over'; tr.filter = 'none'; tr.globalAlpha = 1; tr.fillStyle = '#fff'; tr.fillRect(0, 0, W, H);
  tr.setTransform(z, 0, 0, z, W / 2 - cx * z, H / 2 - cy * z); tr.globalCompositeOperation = 'multiply';
  if (back[0]) trees(tr, back[0], back[1]);
  draw(tr, S.earth, 0, 0, 1);
  if (extra && !(t >= end('river') && t < end('banyan'))) extra(tr);
  if (t >= end('river') && t < end('banyan')) extra(tr);
  if (G) drawGhost(tr, { ...G, s: (G.s ?? 1) * CS }, t);
  if (A) { drawArjun(tr, A); rods(tr, [arjunHand(A), [A.x, A.y - 260]]); }
  if (t >= end('chase') && t < end('river')) draw(tr, S.river, -100 + ((t * 40) % 60), GROUND + 30, 1, { alpha: .9 });   // water over his legs
  front.forEach(([x, k, s]) => draw(tr, S.ferns[k % 3], x, GROUND + 40, s ?? 1));
  if (o.post) o.post(tr);
  fr.setTransform(1, 0, 0, 1, 0, 0); fr.clearRect(0, 0, W, H);
  return { L, o };
}

window.render = t => {
  const { L, o } = scene(t);
  const li = o.light;
  GLX.render(trc, frc, { cam: o.cam, rect: [-4000, -4000, 5000, 6000], lamps: L.slice(0, 10), sigB: li.sig, sigC: 120, amb: li.amb, expo: li.expo * (1 + (o.flash || 0) * 2.5),
    lcol: li.lcol, hotcol: li.hotcol, sat: li.sat, bloom: li.bloom, vign: .42, contrast: .14, cloth: 1, time: t });
};
render(0); window.READY = true;
