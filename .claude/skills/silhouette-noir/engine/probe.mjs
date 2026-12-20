// Load index.html headless, seek the root timeline, report page errors and screenshot (debug aid).
import { chromium } from '/nr/refs/claude-animation-skills/kit/node_modules/playwright/index.mjs';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('pageerror', e => console.log('PAGEERROR', e.message)); p.on('console', m => console.log('CONSOLE', m.type(), m.text().slice(0, 200)));
await p.addInitScript(() => { window.__timelines = {}; });
await p.goto('file:///nr/zombie/hf/index.html'); await p.waitForTimeout(500);
for (const t of [2, 49]) { const n = await p.evaluate(t => { window.__timelines.main.seek(t); return document.getElementById('stage').innerHTML.length; }, t); console.log('t', t, 'svg chars', n); await p.screenshot({ path: `/nr/zombie/hf/out/probe_${t}.png` }); }
await b.close();
