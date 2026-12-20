import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-angle=gl', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.goto('chrome://gpu'); const t = await p.innerText('body'); console.log(t.split('\n').filter(l => /Canvas|Rasterization|GL_RENDERER|Compositing/.test(l)).slice(0, 8).join('\n')); await b.close();
