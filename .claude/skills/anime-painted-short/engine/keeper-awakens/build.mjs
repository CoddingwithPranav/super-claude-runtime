// node build.mjs → awakening.html: the template with every src/*.js inlined (one self-contained file)
import fs from 'node:fs';
const ROOT = new URL('.', import.meta.url).pathname;
const order = ['core', 'robot', 'paint', 'shots', 'audio', 'player'];
const js = order.filter(n => fs.existsSync(`${ROOT}src/${n}.js`)).map(n => `// ===== ${n}.js =====\n` + fs.readFileSync(`${ROOT}src/${n}.js`, 'utf8')).join('\n');
const html = fs.readFileSync(`${ROOT}src/template.html`, 'utf8').replace('/*SCRIPTS*/', () => js);
fs.writeFileSync(`${ROOT}awakening.html`, html);
console.log('awakening.html', (html.length / 1024).toFixed(0), 'KB');
