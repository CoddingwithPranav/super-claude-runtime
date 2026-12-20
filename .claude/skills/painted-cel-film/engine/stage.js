// Z3 · the stage. The baked layers live once in the DOM (so their PNGs are decoded once); each frame moves them with
// the parallax camera, re-orders them with the live SVG between them, draws the pixel memory on its canvas, and lays
// the title, grain, vignette and fades on top. Driven by HyperFrames' GSAP clock (index.html).
import { W, H, DEFS } from './paint.js';
import { SHOTS, LAYERS, END, camAt } from './film.js';
import { drawMemory } from './pixel.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), f = n => (+n).toFixed(2);
export function boxOf(name) { const v = LAYERS[name]; return (v && v.box) || [-270, -480, 1620, 2880]; }
export function layerMarkup() {   // static <image> per layer, written into index.html so the load event waits for them
  return Object.keys(LAYERS).map(n => { const [x, y, w, h] = boxOf(n), two = LAYERS[n].tile;
    return `<g id="L_${n}" style="display:none"><image href="assets/layers/${n}.png" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>${two ? `<image href="assets/layers/${n}.png" x="${x + w}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>` : ''}</g>`; }).join('');
}
const par = (d, cam, dx = 0, dy = 0) => `translate(${W / 2} ${H / 2}) scale(${f(1 + (cam.z - 1) * d)}) translate(${f(-W / 2 - cam.x * d + dx)} ${f(-H / 2 - cam.y * d + dy)})`;

export function makeStage() {
  const world = document.getElementById('world'), dynDefs = document.getElementById('dyndefs'), over = document.getElementById('over'), px = document.getElementById('px'), pctx = px.getContext('2d');
  const layerG = {}; for (const n of Object.keys(LAYERS)) layerG[n] = document.getElementById('L_' + n);
  const pool = [];
  return function render(t) {
    const sh = SHOTS.find(s => t >= s.s && t < s.e) || SHOTS[SHOTS.length - 1], lt = t - sh.s, cam = camAt(sh.cam, lt);
    const items = sh.draw(lt, sh.e - sh.s, t, cam);
    for (const n in layerG) layerG[n].style.display = 'none';
    let di = 0, defs = '';
    world.setAttribute('transform', `rotate(${f(cam.r || 0)} ${W / 2} ${H / 2})`);
    for (const it of items) {
      if (it.L) { const g = layerG[it.L], [, , bw] = boxOf(it.L);
        const sx = it.scrollX ? -(it.scrollX % bw) : 0, sk = it.shake ? (Math.sin(t * 97) * it.shake) : 0;
        g.setAttribute('transform', par(it.d, cam, sx + sk, it.oy || 0)); g.style.display = '';
        if (it.sweep !== undefined) {   // blackout: the lit street survives only outside a growing circle from the vanishing point
          const r = it.sweep * 2200;
          defs += `<radialGradient id="swg" gradientUnits="userSpaceOnUse" cx="540" cy="880" r="${f(r + 160)}"><stop offset="${f(Math.max(0, r - 160) / (r + 160))}" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient><mask id="swm" maskUnits="userSpaceOnUse" x="-400" y="-600" width="1900" height="3200"><rect x="-400" y="-600" width="1900" height="3200" fill="url(#swg)"/></mask>`;
          g.setAttribute('mask', 'url(#swm)'); g.style.display = it.sweep >= 1 ? 'none' : '';
        } else g.removeAttribute('mask');
        world.appendChild(g);
      } else { let g = pool[di++]; if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); pool.push(g); }
        g.setAttribute('transform', par(it.d, cam)); g.innerHTML = it.svg; world.appendChild(g); }
    }
    for (let k = di; k < pool.length; k++) pool[k].innerHTML = '';
    dynDefs.innerHTML = defs;
    px.style.display = sh.pixel ? 'block' : 'none'; if (sh.pixel) drawMemory(pctx, lt, sh.e - sh.s);
    // overlay: title over the first wide, end card at dawn, dips to black, grain, vignette
    let o = '';
    const title = seg(t, 8.2, 9.8) * (1 - seg(t, 12.2, 12.9)), card = seg(t, 89.4, 90.6);
    if (title > 0) o += `<g opacity="${f(title)}"><text x="540" y="560" text-anchor="middle" font-family="Cinzel" font-size="118" letter-spacing="22" fill="#fff3dc" style="filter:drop-shadow(0 4px 24px rgba(60,20,10,.6))">ZERO NIGHT</text><text x="540" y="636" text-anchor="middle" font-family="Cinzel" font-size="30" letter-spacing="14" fill="#ffe2b8" opacity=".85">MUMBAI · THE NIGHT THE LIGHTS WENT OUT</text></g>`;
    if (card > 0) o += `<g opacity="${f(card)}"><text x="540" y="860" text-anchor="middle" font-family="Cinzel" font-size="108" letter-spacing="20" fill="#2a1c2c">ZERO NIGHT</text><text x="540" y="930" text-anchor="middle" font-family="Cinzel" font-size="28" letter-spacing="12" fill="#3a2a3a">SEASON ONE</text></g>`;
    const black = Math.max(1 - seg(t, 0, .4), seg(t, 72.3, 72.5) * (1 - seg(t, 72.5, 73.1)), seg(t, 78.8, 79) * (1 - seg(t, 79, 79.25)), (t >= 86.25 && t < 86.5) ? 1 : 0, seg(t, 91.3, 92));
    o += `<rect width="${W}" height="${H}" fill="url(#vig)"/><rect width="${W}" height="${H}" filter="url(#grainf)" opacity=".5" style="mix-blend-mode:overlay"/>`;
    if (black > 0) o += `<rect width="${W}" height="${H}" fill="#000" opacity="${f(black)}"/>`;
    over.innerHTML = `<defs><filter id="grainf" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="${Math.floor(t * 24) % 97}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .5 0"/></filter><radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient></defs>` + o;
  };
}
export { END, DEFS };
