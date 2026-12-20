// The Moss Keeper — the whole film. draw(t) is a pure function of t.
import { DW, DH, rng, layer, hatch, smooth, clamp } from './lib.js';
import { createGiant } from './giant.js';
import { SHOTS_A } from './shotsA.js';
import { SHOTS_B } from './shotsB.js';

export const SHOTS = [...SHOTS_A, ...SHOTS_B].map(([t0, t1, s]) => ({ t0, t1, ...s }));
export const DURATION = 80.625;

export function createFilm(canvas) {
  const ctx = canvas.getContext('2d'), G = createGiant();
  const paper = layer(DW, DH); hatch(paper.getContext('2d'), 0, 0, DW, DH, 14000, ['#ffffff', '#000000'], rng(73), 7, 0.06, 0.6);
  const bloom = layer(480, 260), bg = bloom.getContext('2d');
  const states = new Map();
  const state = s => { if (!states.has(s)) { for (const k of states.keys()) if (k.t1 < s.t0 - 1 && k.setup !== s.setup) states.delete(k); states.set(s, s.setup(G)); } return states.get(s); };

  function draw(t) {
    const W = canvas.width, H = canvas.height, k = W / DW;
    const s = SHOTS.find(x => t < x.t1) ?? SHOTS[SHOTS.length - 1];
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.scale(k, k); ctx.beginPath(); ctx.rect(0, 0, DW, DH); ctx.clip();
    s.draw(ctx, t - s.t0, state(s), G);
    ctx.restore();
    // grade: bloom, warm soft-light, vignette, paper tooth
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    bg.filter = 'blur(10px)'; bg.clearRect(0, 0, 480, 260); bg.drawImage(canvas, 0, 0, 480, 260); bg.filter = 'none';
    ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.22; ctx.drawImage(bloom, 0, 0, W, H);
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.18; ctx.fillStyle = '#f2c879'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const vg = ctx.createRadialGradient(W * 0.55, H * 0.45, H * 0.35, W * 0.5, H * 0.5, W * 0.72);
    vg.addColorStop(0, 'rgba(40,30,20,0)'); vg.addColorStop(1, 'rgba(40,30,20,0.38)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(paper, 0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    // the flash as it leaves the ground
    const flash = t >= 61.42 && t < 61.9 ? 1 - (t - 61.42) / 0.48 : 0;
    if (flash > 0) { ctx.fillStyle = `rgba(255,250,232,${flash})`; ctx.fillRect(0, 0, W, H); }
    const dark = Math.max(1 - smooth(0, 1.8, t), smooth(79.3, 80.5, t));
    if (dark > 0) { ctx.fillStyle = `rgba(12,8,10,${clamp(dark * 0.97)})`; ctx.fillRect(0, 0, W, H); }
  }
  return { draw, duration: DURATION, shots: () => SHOTS.map(({ name, t0, t1 }) => ({ name, t0, t1 })) };
}
