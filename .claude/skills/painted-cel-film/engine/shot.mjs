// Rasterize an SVG to PNG in headless Chromium (review aid): node shot.mjs in.svg out.png
import { chromium } from '/nr/refs/claude-animation-skills/kit/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const [inp, out] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.setContent(`<html><body style="margin:0">${fs.readFileSync(inp, 'utf8')}</body></html>`); await p.waitForTimeout(300);
await p.screenshot({ path: out }); await b.close();
