// Z3 · bake every painted layer to a transparent PNG (assets/layers/<name>.png) at 1 px per world unit.
import { chromium } from '/nr/refs/claude-animation-skills/kit/node_modules/playwright/index.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = process.cwd(), only = process.argv.slice(2);
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT)) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': p.endsWith('.js') || p.endsWith('.mjs') ? 'text/javascript' : 'text/html' }); r.end(d); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] }); const p = await b.newPage();
p.on('pageerror', e => console.log('PAGEERROR', e.message));
fs.writeFileSync(path.join(ROOT, 'bake.html'), `<!doctype html><html><body style="margin:0;background:transparent"><div id="h"></div><script type="module">
import { LAYERS } from './film.js'; import { DEFS } from './paint.js'; import { boxOf } from './stage.js';
window.names = Object.keys(LAYERS);
window.show = n => { const v = LAYERS[n], fn = typeof v === 'function' ? v : v.svg, [x, y, w, h] = boxOf(n);
  document.getElementById('h').innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="' + [x, y, w, h].join(' ') + '" style="display:block">' + DEFS + fn() + '</svg>'; return [w, h]; };
window.ready = true;</script></body></html>`);
await p.goto(`http://127.0.0.1:${srv.address().port}/bake.html`); await p.waitForFunction(() => window.ready);
const names = (await p.evaluate(() => window.names)).filter(n => !only.length || only.includes(n));
for (const n of names) { const t0 = Date.now(); const [w, h] = await p.evaluate(n => window.show(n), n); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
  await p.screenshot({ path: `assets/layers/${n}.png`, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } }); console.log(n, w + 'x' + h, Date.now() - t0, 'ms'); }
await b.close(); srv.close(); fs.unlinkSync(path.join(ROOT, 'bake.html'));
