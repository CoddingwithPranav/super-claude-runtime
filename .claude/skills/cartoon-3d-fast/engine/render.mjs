// Frame-by-frame renderer: serves the project, loads web/index.html in headless Chromium, calls window.renderFrame(f)
// and saves each JPEG.  node render.mjs [frames] [--out frames] [--conc 2] [--cues]
//   frames: "a-b", "1,5,9", or omitted for all.  RESUME=1 skips frames already on disk.
//   GPU: set CHROMIUM to a wrapper that adds --use-gl=angle --use-angle=gl-egl (see SKILL.md); otherwise SwiftShader.
//   --cues writes work/cues.json (story.js's sound cues) for tools/audio.py and exits.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname));
const req = createRequire(path.join(ROOT, 'x.js'));
const { chromium } = req('playwright-core');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(ROOT, opt('--out', 'frames'));
const CONC = +opt('--conc', process.env.CONC || 2);
const VALUED = new Set(['--out', '--conc']);
const list = args.find((a, i) => /^[\d,\-]+$/.test(a) && !VALUED.has(args[i - 1]));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(s);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const VW = +(process.env.W || 1080), VH = +(process.env.H || 1920);  // W=1920 H=1080 for 16:9 long form
const url = `http://127.0.0.1:${server.address().port}/web/index.html?w=${VW}&h=${VH}${process.env.SEG ? '&seg=' + process.env.SEG : ''}${process.env.DIR ? '&dir=' + process.env.DIR : ''}`;

const exe = process.env.CHROMIUM;
const gpu = exe && /gpu/.test(exe);
const browser = await chromium.launch({ executablePath: exe || undefined, args: gpu ? ['--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function openPage() {
  const page = await browser.newPage({ viewport: { width: Math.round(VW / 2), height: Math.round(VH / 2) } });
  page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
  await page.goto(url);
  await page.waitForFunction(() => window.ready || window.bootError, null, { timeout: 120000 });
  const err = await page.evaluate(() => window.bootError);
  if (err) throw new Error('page failed to boot:\n' + err);
  return page;
}
const first = await openPage();
const info = await first.evaluate(() => ({ ...window.info, gpu: window.gpu }));
console.log(`renderer: ${info.gpu}\nframes: ${info.frames} @ ${info.fps} fps, ${info.w}x${info.h}`);
if (args.includes('--cues')) {
  const cues = await first.evaluate(() => window.cues());
  fs.writeFileSync(path.join(ROOT, process.env.DIR || '', 'work/cues.json'), JSON.stringify(cues, null, 1));
  fs.writeFileSync(path.join(ROOT, process.env.DIR || '', 'work/plan.json'), JSON.stringify(await first.evaluate(() => window.plan()), null, 1));
  console.log(`work/cues.json: ${cues.length} cues`); await browser.close(); server.close(); process.exit(0);
}

let frames = [];
if (args.includes('--stills')) { // cartoon-3d-fast: one still at 35% and 80% of every shot, for the look-check sheet
  const pl = await first.evaluate(() => window.plan());
  for (const s of pl) for (const u of [0.35, 0.8]) frames.push(Math.min(info.frames - 1, Math.round(s.f0 + u * (s.f1 - s.f0))));
  fs.mkdirSync(path.join(ROOT, process.env.DIR || '', 'work'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, process.env.DIR || '', 'work/plan.json'), JSON.stringify(pl, null, 1));
} else if (!list) frames = [...Array(info.frames).keys()];
else for (const part of list.split(',')) { const [a, b] = part.split('-').map(Number); if (b === undefined) frames.push(a); else for (let f = a; f <= b; f++) frames.push(f); }
fs.mkdirSync(OUT, { recursive: true });
const name = (f) => path.join(OUT, `f${String(f).padStart(4, '0')}.jpg`);
if (process.env.RESUME === '1') frames = frames.filter((f) => !fs.existsSync(name(f)));

const pages = [first]; for (let i = 1; i < Math.min(CONC, frames.length); i++) pages.push(await openPage());
let next = 0, done = 0; const t0 = Date.now();
await Promise.all(pages.map(async (page) => {
  while (next < frames.length) {
    const f = frames[next++];
    const data = await page.evaluate((f) => window.renderFrame(f), f);
    fs.writeFileSync(name(f), Buffer.from(data.split(',')[1], 'base64'));
    if (++done % 30 === 0 || done === frames.length) { const s = (Date.now() - t0) / 1000; console.log(`${done}/${frames.length}  ${(s / done).toFixed(2)} s/frame  eta ${Math.round((s / done) * (frames.length - done))} s`); }
  }
}));
await browser.close(); server.close();
