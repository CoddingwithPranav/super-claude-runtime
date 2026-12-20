// node render.mjs snap <module> <t...>          -> stills/<name>-<t>.png
// node render.mjs frames <from> <to>             -> frames/%05d.png (film frames, inclusive-exclusive)
// node render.mjs audio                          -> out/score.wav
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const types = { '.js': 'text/javascript', '.html': 'text/html', '.ttc': 'font/collection', '.otf': 'font/otf', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const [cmd, ...args] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--disable-gpu-vsync', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 816 } });
page.on('pageerror', e => console.error('PAGE ERROR', e.message));
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning' || m.type() === 'log') console.error('console:', m.text()); });
const mod = cmd === 'snap' ? args.shift() : 'src/film.js';
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?m=./${mod}`);
await page.waitForFunction(() => window.filmReady, null, { timeout: 600000 });
const grab = t => page.evaluate(async t => { await window.film.seek(t); return document.getElementById('c').toDataURL('image/png').split(',')[1]; }, t);

if (cmd === 'snap') {
  const name = path.basename(mod, '.js');
  for (const t of args) { fs.writeFileSync(path.join(ROOT, 'stills', `${name}-${t}.png`), Buffer.from(await grab(+t), 'base64')); }
} else if (cmd === 'frames') {
  const [from, to] = args.map(Number); const t0 = Date.now();
  for (let i = from; i < to; i++) {
    fs.writeFileSync(path.join(ROOT, 'frames', String(i).padStart(5, '0') + '.png'), Buffer.from(await grab(i / 24), 'base64'));
    if ((i - from) % 48 === 0) console.error(`${i} (${((i - from + 1) / ((Date.now() - t0) / 1000)).toFixed(2)} fps)`);
  }
} else if (cmd === 'audio') {
  const b64 = await page.evaluate(async () => window.film.audio());
  fs.writeFileSync(path.join(ROOT, 'out', 'score.wav'), Buffer.from(b64, 'base64'));
}
await browser.close(); server.close();
