// "The Last Page" — the film as a pure function of time.
import { W, H, canvas } from './lib.js';
import { SHOTS, DURATION } from './shots.js';
import { renderScore } from './audio.js';

export async function create(c, q) {
  const g = c.getContext('2d');
  const bloom = canvas(W / 4, H / 4), bg = bloom.getContext('2d');
  const built = new Map();
  const shotAt = t => SHOTS.find(s => t >= s.start && t < s.end) ?? SHOTS[SHOTS.length - 1];
  function get(s) { if (!built.has(s)) built.set(s, s.build()); return built.get(s); }
  if (q?.has('prebuild')) for (const s of SHOTS) get(s);

  function seek(t) {
    const s = shotAt(t), st = get(s);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.save(); s.draw(g, t - s.start, st, t); g.restore();
    // grade: bloom, then the shot's own finishing
    const b = s.bloom ?? 0.22;
    if (b > 0) {
      bg.filter = 'blur(6px)'; bg.clearRect(0, 0, bloom.width, bloom.height); bg.drawImage(c, 0, 0, bloom.width, bloom.height); bg.filter = 'none';
      g.globalCompositeOperation = 'screen'; g.globalAlpha = b; g.drawImage(bloom, 0, 0, W, H);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
    if (s.post) s.post(g, t - s.start, st, t);
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(8,6,12,${s.vignette ?? 0.32})`);
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }
  return { seek, duration: DURATION, audio: () => renderScore() };
}
