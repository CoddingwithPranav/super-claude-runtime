// Carved set pieces on mostly empty lit cloth: one lace piece per element (style guide §2).
import { piece, fill, cut, cutLine, ink, scales, lattice, beadLine, waves, meander, strata, coin, cutTaper, smooth } from './carve.js';
import { mulberry } from '/core/lib.js';

export const GROUND = 1180;                     // ground line on the 1080×1920 cloth; below it a carved earth strip
const C = {
  leaf: 'rgba(40,96,52,.88)', leaf2: 'rgba(66,120,58,.85)', bark: 'rgba(84,58,38,.92)', earth: 'rgba(58,40,26,.96)',
  water: 'rgba(52,104,150,.75)', road: 'rgba(60,58,56,.92)', truck: 'rgba(150,62,34,.9)', truck2: 'rgba(196,150,60,.88)', moon: 'rgba(250,236,190,.55)',
};
export const S = {};

function tree(seed, h, w) {
  const r = mulberry(seed);
  return piece([-w, -h - 40, w, 20], g => {
    fill(g, C.bark, q => smooth(q, [[-28, 0], [-20, -h * .5], [-14, -h * .82], [14, -h * .82], [22, -h * .5], [30, 0]]));
    strata(g, -20, 20, x => -h * .2 + x * .1, 8, h * .07, 1.4);
    for (let k = 0; k < 3; k++) {                                       // canopy blobs, lace-carved with leaf holes
      const cx = (r() - .5) * w * .7, cy = -h * (.78 + r() * .2), rx = w * (.55 + r() * .25), ry = h * .16;
      fill(g, k % 2 ? C.leaf : C.leaf2, q => q.ellipse(cx, cy, rx, ry, (r() - .5) * .3, 0, 6.3));
      for (let n = 0; n < 60; n++) {
        const a = r() * 6.28, d = Math.sqrt(r()), x = cx + Math.cos(a) * rx * d * .9, y = cy + Math.sin(a) * ry * d * .9;
        cutTaper(g, [[x, y], [x + Math.cos(a + 1.2) * 14, y + Math.sin(a + 1.2) * 14]], 3.2);
      }
    }
    for (let k = 0; k < 4; k++) { const y0 = -h * (.3 + k * .12); cutLine(g, 2.2, q => { q.moveTo(0, y0); q.quadraticCurveTo(14, y0 + 40, 4 + (r() - .5) * 20, y0 + 110); }); }   // hanging vines
  }, { seed });
}
function fern(seed, s) {
  const r = mulberry(seed);
  return piece([-130 * s, -150 * s, 130 * s, 10], g => {
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + (k - 3) * .38, L = (90 + r() * 50) * s, ex = Math.cos(a) * L, ey = Math.sin(a) * L;
      fill(g, C.leaf, q => { q.moveTo(0, 0); q.quadraticCurveTo(ex * .5 - ey * .12, ey * .5 + ex * .12, ex, ey); q.quadraticCurveTo(ex * .5 + ey * .12, ey * .5 - ex * .12, 0, 0); });
      for (let j = 1; j < 6; j++) { const u = j / 6; cutLine(g, 1.6, q => { q.moveTo(ex * u, ey * u); q.lineTo(ex * u + Math.cos(a + 1.3) * 10 * s, ey * u + Math.sin(a + 1.3) * 10 * s); }); }
    }
  }, { seed });
}
export function buildScenery() {
  S.trees = [tree(31, 980, 210), tree(32, 860, 180), tree(33, 1040, 230), tree(34, 760, 160), tree(35, 920, 200)];
  S.ferns = [fern(41, 1), fern(42, 1.3), fern(43, .8)];
  S.earth = piece([0, GROUND - 10, 1080, 1920], g => {
    fill(g, C.earth, q => { q.moveTo(0, GROUND); for (let x = 0; x <= 1080; x += 40) q.lineTo(x, GROUND + Math.sin(x / 90) * 8); q.lineTo(1080, 1920); q.lineTo(0, 1920); });
    meander(g, 20, GROUND + 60, 1060, 9, 1.6); beadLine(g, 30, GROUND + 110, 1050, GROUND + 110, 3.4, 26);
    const r = mulberry(5); for (let k = 0; k < 24; k++) { const x = r() * 1080, y = GROUND + 160 + r() * 560; cutTaper(g, [[x, y], [x + 20 + r() * 40, y + (r() - .5) * 30], [x + 60 + r() * 40, y + 20]], 2.4); }   // roots in the earth
  }, { seed: 6, tex: true });
  S.prints = piece([-260, -40, 260, 40], g => {               // muddy patch with backward footprints (toes on the heel side)
    fill(g, 'rgba(70,50,34,.9)', q => q.ellipse(0, 0, 250, 36, 0, 0, 6.3));
    for (let k = 0; k < 4; k++) { const x = -180 + k * 120, y = k % 2 ? -8 : 10; cut(g, q => q.ellipse(x, y, 26, 11, 0, 0, 6.3)); for (let j = 0; j < 5; j++) cut(g, q => q.arc(x + 32 + j * 2, y - 8 + j * 4, 3.2, 0, 6.3)); }
  }, { seed: 7 });
  S.river = piece([0, -90, 1400, 90], g => { fill(g, C.water, q => q.rect(0, -80, 1400, 160)); waves(g, 10, -70, 1390, 70, 12, 1.8); }, { seed: 8 });
  S.banyan = piece([-520, -1180, 520, 30], g => {
    const r = mulberry(51);
    fill(g, C.bark, q => smooth(q, [[-120, 0], [-90, -500], [-150, -760], [150, -760], [100, -500], [130, 0]]));
    strata(g, -100, 100, x => -300 + x * .2, 14, 40, 1.6);
    fill(g, C.leaf, q => q.ellipse(0, -900, 500, 230, 0, 0, 6.3));
    for (let n = 0; n < 220; n++) { const a = r() * 6.28, d = Math.sqrt(r()), x = Math.cos(a) * 470 * d, y = -900 + Math.sin(a) * 210 * d; cutTaper(g, [[x, y], [x + 16, y + 9]], 3.4); }
    for (let k = 0; k < 26; k++) { const x = -480 + k * 38 + (r() - .5) * 12, top = -760 + Math.abs(x) * .18; fill(g, C.bark, q => { q.moveTo(x - 4, top); q.lineTo(x + 4, top); q.lineTo(x + 2 + (r() - .5) * 8, 0); q.lineTo(x - 2, 0); }); }
  }, { seed: 9 });
  S.road = piece([0, -40, 1080, 140], g => { fill(g, C.road, q => q.rect(0, 0, 1080, 130)); for (let x = 20; x < 1080; x += 110) cut(g, q => q.rect(x, 58, 60, 10)); }, { seed: 10 });
  S.truck = piece([-230, -260, 230, 20], g => {
    fill(g, C.truck, q => q.rect(60, -230, 150, 170)); fill(g, C.truck2, q => q.rect(-220, -200, 290, 150));
    cut(g, q => q.rect(90, -210, 90, 60)); lattice(g, -200, -180, 50, -70, 22, 2.4);
    for (const x of [-140, 140]) { fill(g, 'rgba(26,24,22,.97)', q => q.arc(x, -40, 40, 0, 6.3)); coin(g, x, -40, 18); }
    cut(g, q => q.arc(204, -90, 11, 0, 6.3));                                    // headlight hole: the lamp shines through
  }, { seed: 11 });
  S.moon = piece([-90, -90, 90, 90], g => { fill(g, C.moon, q => q.arc(0, 0, 80, 0, 6.3)); for (let k = 0; k < 7; k++) cut(g, q => q.arc(-30 + k * 11, -20 + Math.sin(k) * 24, 4 + (k % 3) * 2, 0, 6.3)); }, { seed: 12 });
  S.camera = piece([-300, -220, 300, 220], g => {                               // his camera: the photo window is carved, its picture drawn per frame
    fill(g, 'rgba(26,26,30,.96)', q => q.rect(-290, -200, 580, 400)); cut(g, q => q.rect(-250, -160, 400, 320));
    fill(g, 'rgba(26,26,30,.96)', q => q.arc(220, -150, 26, 0, 6.3)); cut(g, q => q.arc(220, -150, 12, 0, 6.3));
  }, { seed: 13 });
  S.bird = piece([-40, -18, 40, 18], g => fill(g, 'rgba(30,24,20,.95)', q => { q.moveTo(-36, -4); q.quadraticCurveTo(-14, -18, 0, 0); q.quadraticCurveTo(14, -18, 36, -4); q.quadraticCurveTo(10, 4, 0, 10); q.quadraticCurveTo(-10, 4, -36, -4); }), { seed: 14, tex: false });
}
export const draw = (g, p, x, y, s = 1, o = {}) => { g.save(); g.globalAlpha = o.alpha ?? 1; if (o.blur) g.filter = `blur(${o.blur}px)`; g.translate(x, y); g.scale(s * (o.flip ?? 1), s); if (o.rot) g.rotate(o.rot); g.drawImage(p.c, p.x0, p.y0, p.w, p.h); g.restore(); };
