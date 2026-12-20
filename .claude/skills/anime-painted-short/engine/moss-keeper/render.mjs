// node render.mjs snap <t> [<t> …]      → shots/<t>.png at 1920×1040
// node render.mjs sheet [frac]          → shots/sheet.jpg: one frame per shot (at frac of each shot, default 0.5)
// node render.mjs video [t0 t1]         → renders/film-master.mp4 (CRF 12), the whole film unless a range is given
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const ROOT = path.dirname(new URL(import.meta.url).pathname), W = 1920, H = 1040, FPS = 24;
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' });
  fs.createReadStream(p).pipe(res);
}).listen(0);

const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', e => console.error('PAGE ERROR', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?w=${W}&h=${H}`);
await page.waitForFunction(() => window.reconstruction?.ready, null, { timeout: 120000 });
const grab = (t, type = 'image/png') => page.evaluate(([t, type]) => { window.reconstruction.seek(t); return document.querySelector('canvas').toDataURL(type, 0.95).split(',')[1]; }, [t, type]);

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'snap') {
  for (const t of args) fs.writeFileSync(path.join(ROOT, 'shots', `${t}.png`), Buffer.from(await grab(+t), 'base64'));
} else if (cmd === 'sheet') {
  const shots = await page.evaluate(() => window.reconstruction.shots()), f = +(args[0] ?? 0.5);
  const dir = fs.mkdtempSync('/tmp/claude-1000/mk-sheet-');
  for (const [i, s] of shots.entries()) fs.writeFileSync(`${dir}/${String(i).padStart(2, '0')}.jpg`, Buffer.from(await grab(s.t0 + (s.t1 - s.t0) * f, 'image/jpeg'), 'base64'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', `${dir}/*.jpg`, '-vf', 'scale=640:-1,tile=3x6', path.join(ROOT, 'shots/sheet.jpg')]);
  fs.rmSync(dir, { recursive: true });
} else if (cmd === 'video') {
  const dur = await page.evaluate(() => window.reconstruction.duration);
  const t0 = +(args[0] ?? 0), t1 = +(args[1] ?? dur), f0 = Math.round(t0 * FPS), f1 = Math.round(t1 * FPS);
  const out = path.join(ROOT, args[0] ? `renders/part-${t0}-${t1}.mp4` : 'renders/film-master.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const start = Date.now();
  for (let i = f0; i < f1; i++) {
    const buf = Buffer.from(await grab(i / FPS, 'image/jpeg'), 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 120 === 0) console.error(`${i}/${f1}  ${((i - f0 + 1) / ((Date.now() - start) / 1000)).toFixed(1)} fps`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.error(`done → ${out} in ${((Date.now() - start) / 1000).toFixed(0)} s`);
}
await browser.close();
server.close();
