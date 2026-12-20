// ZERO NIGHT, 1987 — 80s cel anime cut on the lemo-opuscar cel engine (vertical). window.render(t) draws one frame.
import { canvas, W, H } from './cel.js';
import { makePost } from './post.js';
import { streetPlate, skylinePlate, reflectPlate, tallFar, tallNear } from './bg.js';
import { SHOTS, shotAt, DUR } from './film.js';

const [sc, g] = canvas(W, H), [gc, e] = canvas(W, H);
const post = makePost(document.getElementById('gl'));
await document.fonts.load('60px "Dela Gothic One"', 'HOTELCHAIPAANLODGE');
await document.fonts.load('italic 800 56px Kanit'); await document.fonts.load('italic 600 40px Kanit');

const A = {};
{ const st = streetPlate(4800, 700, 3, 'night'); A.street = st; A.refl = reflectPlate(st, 340, .8);
  A.sky = skylinePlate(3840, 560, 9, 'night'); A.tallFar = tallFar(3200); A.tallNear = tallNear(st, 3600); }

window.DURATION = DUR;
window.render = t => {
  for (const x of [g, e]) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; }
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  const [t0, t1, fn] = shotAt(t);
  const over = fn({ t, lt: t - t0, u: (t - t0) / (t1 - t0), g, e, A }) || {};
  post.render(sc, gc, Math.round(t * 30), null, { power: Math.min(1, t / .5), ...over });
  return SHOTS.indexOf(shotAt(t));
};
window.READY = true;
