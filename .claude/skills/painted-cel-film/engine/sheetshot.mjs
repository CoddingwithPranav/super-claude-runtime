import { chromium } from '/nr/refs/claude-animation-skills/kit/node_modules/playwright/index.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = process.cwd(); const [page0, out, w = 1920, h = 1080] = process.argv.slice(2);
const srv = http.createServer((q, r) => { const p = path.join(ROOT, q.url.split('?')[0]); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', e => console.log('PAGEERROR', e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/${page0}`); await p.waitForFunction(() => window.done, null, { timeout: 30000 });
await p.screenshot({ path: out }); await b.close(); srv.close();
