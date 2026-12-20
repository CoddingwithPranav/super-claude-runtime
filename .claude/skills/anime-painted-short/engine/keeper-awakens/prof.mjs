import { chromium } from 'playwright-core';
const ROOT = new URL('.', import.meta.url).pathname;
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: process.argv.includes('gpu') ? ['--use-angle=gl', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-accelerated-2d-canvas'] : [] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(`file://${ROOT}awakening.html?render=1`); await p.waitForFunction(() => window.film?.ready);
const r = await p.evaluate(() => {
  const acc = { robot: 0, grade: 0, total: 0 };
  const wrap = (o, k, n) => { const f = o[k]; o[k] = (...a) => { const t0 = performance.now(); const v = f(...a); acc[n] += performance.now() - t0; return v; }; };
  wrap(Robot, 'draw', 'robot'); wrap(Grade, 'apply', 'grade');
  let n = 0; for (let t = 0; t < film.duration; t += 0.7) { const t0 = performance.now(); film.seek(t); acc.total += performance.now() - t0; n++; }
  for (const k in acc) acc[k] = (acc[k] / n).toFixed(1); return acc;
});
console.log(r); await b.close();
