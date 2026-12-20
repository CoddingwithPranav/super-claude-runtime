import { chromium } from 'playwright-core';
process.env.__NV_PRIME_RENDER_OFFLOAD = '1'; process.env.__GLX_VENDOR_LIBRARY_NAME = 'nvidia';
process.env.__EGL_VENDOR_LIBRARY_FILENAMES = '/usr/share/glvnd/egl_vendor.d/10_nvidia.json';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-gl=angle', '--use-angle=gl-egl', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
const p = await b.newPage();
const r = await p.evaluate(() => { const c = document.createElement('canvas'); const g = c.getContext('webgl2'); const e = g.getExtension('WEBGL_debug_renderer_info'); return [g.getParameter(e.UNMASKED_RENDERER_WEBGL), g.getParameter(g.MAX_TEXTURE_SIZE), !!g.getExtension('EXT_color_buffer_float'), !!g.getExtension('OES_texture_float_linear')]; });
console.log(r); await b.close();
