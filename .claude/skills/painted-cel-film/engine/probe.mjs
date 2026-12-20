// Z3 · seek the composition to given times and screenshot (review aid): node probe.mjs t1 t2 ... → out/probe/<t>.png
import { chromium } from '/nr/refs/claude-animation-skills/kit/node_modules/playwright/index.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = process.cwd(), TYPES = { js: 'text/javascript', png: 'image/png', ttf: 'font/ttf', html: 'text/html' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT)) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] || 'application/octet-stream' }); r.end(d); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('pageerror', e => console.log('PAGEERROR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CONSOLE', m.text().slice(0, 200)));
console.log('goto'); await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`, { waitUntil: 'load', timeout: 60000 }); console.log('loaded'); console.log('fonts?'); await Promise.race([p.evaluate(() => document.fonts.ready.then(() => 1)), new Promise(r => setTimeout(r, 5000))]); console.log('fonts ok');
fs.mkdirSync('out/probe', { recursive: true });
for (const t of process.argv.slice(2).map(Number)) { const t0 = Date.now(); await p.evaluate(t => { window.__timelines.main.seek(t); }, t); const ms = Date.now() - t0; console.log('seeked', t, ms);
  await p.screenshot({ path: `out/probe/${String(t.toFixed(2)).padStart(6, '0')}.png` }); console.log('t', t, 'draw', ms, 'ms'); }
await b.close(); srv.close();
