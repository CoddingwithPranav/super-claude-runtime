// node snap.mjs <t> [<t>…]   → out/<t>.png        node snap.mjs test <name>  → out/test-<name>.png
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const ROOT = new URL('.', import.meta.url).pathname;
const W = 1920, H = 1080;
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', e => console.error('PAGE ERROR', e.message));
page.on('console', m => { if (m.type() === 'error' || m.text().startsWith('[')) console.error(m.text()); });
const args = process.argv.slice(2);
const t0 = Date.now();
await page.goto(`file://${ROOT}awakening.html?render=1`);
await page.waitForFunction(() => window.film?.ready, null, { timeout: 300000 });
console.error(`ready in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
const grab = (fn, arg) => page.evaluate(([fn, arg]) => { window.film[fn](arg); return document.querySelector('canvas').toDataURL('image/png').split(',')[1]; }, [fn, arg]);
if (args[0] === 'test') for (const n of args.slice(1)) fs.writeFileSync(`${ROOT}out/test-${n}.png`, Buffer.from(await grab('test', n), 'base64'));
else for (const t of args) fs.writeFileSync(`${ROOT}out/${t}.png`, Buffer.from(await grab('seek', +t), 'base64'));
await browser.close();
