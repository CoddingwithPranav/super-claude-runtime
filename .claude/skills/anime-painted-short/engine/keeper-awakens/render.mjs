// node render.mjs → out/preview.mp4 (every frame, 1920×1080, 24 fps)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
const ROOT = new URL('.', import.meta.url).pathname;
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-angle=gl', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', e => console.error('ERR', e.message));
await p.goto(`file://${ROOT}awakening.html?render=1`); await p.waitForFunction(() => window.film?.ready);
const dur = await p.evaluate(() => film.duration), n = Math.round(dur * 24);
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '24', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-tune', 'animation', '-crf', '18', '-pix_fmt', 'yuv420p', `${ROOT}out/preview.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now();
for (let i = 0; i < n; i++) {
  const d = await p.evaluate(t => { film.seek(t); return document.querySelector('canvas').toDataURL('image/jpeg', 0.92).split(',')[1]; }, i / 24);
  if (!ff.stdin.write(Buffer.from(d, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  if (i % 240 === 0) console.error(`${i}/${n} ${((Date.now() - t0) / 1000) | 0}s`);
}
ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); console.error('done', ((Date.now() - t0) / 1000) | 0, 's');
