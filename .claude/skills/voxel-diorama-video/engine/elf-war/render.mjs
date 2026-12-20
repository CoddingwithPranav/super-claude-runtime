// node render.mjs frames <from> <to> [fps]   -> frames/%05d.png  (1920x1080, the page's own renderer at 3x)
// node render.mjs snap <seconds...>          -> out/snap-<s>.png
// node render.mjs audio                      -> out/soundtrack.wav (audio.js, run inside the page)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const server = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); fs.createReadStream(path.join(ROOT, 'index.html')).pipe(res); }).listen(0);
const [cmd, ...args] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
const page = await browser.newPage({ viewport: { width: 1080, height: 990 } });
page.on('pageerror', e => console.error('PAGE ERROR', e.message));
// the page's own loop must not run: frames are drawn only when asked for
await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
await page.goto(`http://127.0.0.1:${server.address().port}/`);

await page.evaluate(() => {
  const K = 3, OW = 1920, OH = 1080, LW = OW / K, LH = OH / K, CX = (LW - W) / 2, CY = (LH - H) / 2;
  const out = new Uint32Array(W * K * H * K);
  const cv = document.createElement('canvas'); cv.width = OW; cv.height = OH;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(OW, OH), frame = new Uint32Array(img.data.buffer);
  window.grab = (time) => {
    const idx = Math.min(SCENES.length - 1, Math.floor(time / SCENE_SECONDS)), p = (time - idx * SCENE_SECONDS) / SCENE_SECONDS;
    const q = renderScene(idx, p);
    upscale(out, K);
    drawUI(out, K, SCENES[idx], idx, q, p);
    // the margin continues the page's dithered day-to-night background
    const m = state.bgMix, A = state.bgA, B = state.bgB;
    for (let Y = 0; Y < LH; Y++) for (let X = 0; X < LW; X++) {
      const xs = X - CX, ys = Y - CY;
      if (xs >= 0 && xs < W && ys >= 0 && ys < H) continue;
      const th = BAYER8[(ys & 7) * 8 + (xs & 7)], c = m > 0 && th < m * 1.75 - clamp(ys / H) * .75 ? B : A;
      for (let b = 0; b < K; b++) frame.fill(c, (Y * K + b) * OW + X * K, (Y * K + b) * OW + X * K + K);
    }
    const ow = W * K, x0 = CX * K, y0 = CY * K;
    for (let y = 0; y < H * K; y++) frame.set(out.subarray(y * ow, y * ow + ow), (y0 + y) * OW + x0);
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL('image/png').split(',')[1];
  };
});
const grab = t => page.evaluate(t => window.grab(t), t);

if (cmd === 'audio') {
  await page.addScriptTag({ content: fs.readFileSync(path.join(ROOT, 'audio.js'), 'utf8') });
  fs.writeFileSync(path.join(ROOT, 'out', 'soundtrack.wav'), Buffer.from(await page.evaluate(() => window.renderSoundtrack()), 'base64'));
} else if (cmd === 'snap') for (const s of args) fs.writeFileSync(path.join(ROOT, 'out', `snap-${s}.png`), Buffer.from(await grab(+s), 'base64'));
else if (cmd === 'frames') {
  const [from, to] = args.map(Number), fps = +(args[2] || 30), t0 = Date.now();
  for (let i = from; i < to; i++) {
    fs.writeFileSync(path.join(ROOT, 'frames', String(i).padStart(5, '0') + '.png'), Buffer.from(await grab(i / fps), 'base64'));
    if ((i - from) % 60 === 0) console.error(`${i} (${((i - from + 1) / ((Date.now() - t0) / 1000)).toFixed(1)} fps)`);
  }
}
await browser.close(); server.close();
