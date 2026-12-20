// Headless Motion Canvas render (the e2e test's method): start Vite with the plugin, open the editor in Chromium,
// press Render, wait for the image sequence in output/, then encode it. usage: node render.mjs out.mp4
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const server = await createServer({ configFile: './vite.config.ts', server: { host: '127.0.0.1', port: 9010 } });
await server.listen();
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
page.on('pageerror', e => console.log('PAGEERROR', e.message));
page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
await page.goto('http://127.0.0.1:9010/');
await page.waitForSelector('#render', { timeout: 120000 });
fs.rmSync('output', { recursive: true, force: true });
const T0 = Date.now();
await page.click('#render');
await page.waitForTimeout(3000);
await page.waitForSelector('#render:not([data-rendering="true"])', { timeout: 0 });
console.log('rendered in', ((Date.now() - T0) / 1000).toFixed(0), 's');
await browser.close(); await server.close();
const dir = fs.existsSync('output/project') ? 'output/project' : 'output';
const files = fs.readdirSync(dir).filter(f => /\.(jpe?g|png)$/.test(f)).sort();
console.log(files.length, 'frames in', dir);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', '30', '-i', `${dir}/%06d.${files[0].split('.').pop()}`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', process.argv[2] || 'out/picture.mp4'], { stdio: 'inherit' });
