// Headless renderer on the laptop's RTX 3050 (PRIME offload).
//   node render.mjs sheet                 model-sheet views → design/
//   node render.mjs snap <t...>           stills at film times → stills/
//   node render.mjs frames <a> <b>        frames a..b-1 (48 fps) → frames/%05d.png
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

process.env.__NV_PRIME_RENDER_OFFLOAD = '1'; process.env.__GLX_VENDOR_LIBRARY_NAME = 'nvidia';
process.env.__EGL_VENDOR_LIBRARY_FILENAMES = '/usr/share/glvnd/egl_vendor.d/10_nvidia.json';
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-gl=angle', '--use-angle=gl-egl', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--disable-features=GpuWatchdog'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', e => console.error('PAGE ERROR', e.message));
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.error('console', m.text()); });
await page.goto(`http://127.0.0.1:${port}/film.html`);
await page.waitForFunction(() => window.film?.ready || window.filmError, null, { timeout: 120000 });

async function grab(file) {
  const b64 = await page.evaluate(() => document.getElementById('c').toDataURL('image/png').split(',')[1]);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
}

const [mode, ...args] = process.argv.slice(2);
const t0 = Date.now();
if (mode === 'sheet') {
  const views = await page.evaluate(() => (window.SHEET_VIEWS || []).length);
  for (let i = 0; i < views; i++) {
    const name = await page.evaluate(i => { window.film.renderSheet(window.SHEET_VIEWS[i]); window.film.gl.finish(); return window.SHEET_VIEWS[i].name; }, i);
    await grab(path.join(ROOT, 'design', `${name}.png`));
    console.log(name, Date.now() - t0, 'ms');
  }
} else if (mode === 'debug') {
  // node render.mjs debug <t> "<js body taking env>" name
  const [t, body, name] = args;
  await page.evaluate(([t, body]) => { window.DEBUG_ENV = new Function('env', body); window.film.render(+t); window.film.gl.finish(); }, [t, body]);
  await grab(path.join(ROOT, 'stills', `debug-${name}.png`));
} else if (mode === 'snap') {
  for (const t of args.map(Number)) {
    await page.evaluate(t => { window.film.render(t); window.film.gl.finish(); }, t);
    await grab(path.join(ROOT, 'stills', `${t.toFixed(2)}.png`));
    console.log(t, Date.now() - t0, 'ms');
  }
} else if (mode === 'frames') {
  const [a, b] = args.map(Number);
  for (let i = a; i < b; i++) {
    await page.evaluate(i => { window.film.render(i / 48); window.film.gl.finish(); }, i);
    await grab(path.join(ROOT, 'frames', `${String(i).padStart(5, '0')}.png`));
    if ((i - a) % 48 === 0) console.log(i, ((Date.now() - t0) / (i - a + 1)) | 0, 'ms/frame');
  }
}
await browser.close();
server.close();
