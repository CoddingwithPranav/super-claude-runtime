// node snapPage.mjs page.html out.png
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright-core';
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const server = http.createServer((q, s) => { const p = path.join(ROOT, new URL(q.url, 'http://x').pathname); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(p).pipe(s); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/chromium' }); const pg = await b.newPage({ viewport: { width: 1920, height: 1040 } });
pg.on('pageerror', e => console.error('PAGE ERROR', e.message)); pg.on('console', m => console.error('console', m.text()));
await pg.goto(`http://127.0.0.1:${server.address().port}/${process.argv[2]}`); await pg.waitForFunction(() => window.reconstruction?.ready, null, { timeout: 60000 });
fs.writeFileSync(process.argv[3], Buffer.from(await pg.evaluate(() => document.querySelector('canvas').toDataURL('image/png').split(',')[1]), 'base64'));
await b.close(); server.close();
