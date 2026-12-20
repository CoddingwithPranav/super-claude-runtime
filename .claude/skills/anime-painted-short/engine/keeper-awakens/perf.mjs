import { chromium } from 'playwright-core';
const ROOT = new URL('.', import.meta.url).pathname;
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', e => console.error('ERR', e.message));
await p.goto(`file://${ROOT}awakening.html?render=1`); await p.waitForFunction(() => window.film?.ready);
const r = await p.evaluate(() => { const out = {}; for (let t = 0; t < film.duration; t += 0.5) { const t0 = performance.now(); film.seek(t); film.seek(t + 1 / 24); out[t] = ((performance.now() - t0) / 2) | 0; } return out; });
const slow = Object.entries(r).filter(([, v]) => v > 30); console.log('max', Math.max(...Object.values(r)), 'avg', (Object.values(r).reduce((a, b) => a + b) / Object.values(r).length).toFixed(1), 'slow:', slow.map(([t, v]) => `${t}:${v}`).join(' '));
await b.close();
