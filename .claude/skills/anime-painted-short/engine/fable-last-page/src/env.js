// Background paintings. Each is painted once into a canvas from seeded brush
// marks, the way a background artist works a board: big masses, then
// individual stones, books and leaves, then a pass of dry brush over all.
import { rng, lerp, clamp, smooth, noise, fbm, mix, mixA, css, rgb, jit, alpha, canvas, spline, pathOf, fillPts, ink, cel, dab, bristle, repaint, paintTexture, vgrad, rgrad, glow, TAU, translate, xform } from './lib.js';

// ---------------- palettes ----------------
export const NIGHT = { sky: ['#0c0f2e', '#1d2252', '#3a3c78', '#6a5e98', '#a888b0'], shadow: '#2c2f63', mid: '#565a9a', lit: '#8f8fc6', rim: '#cfc6ea', haze: '#7b78b4' };
export const DAWN = { sky: ['#5a7fc0', '#8fb0dc', '#f2c79a', '#ffd690', '#ffe6b0'], shadow: '#b27f9e', mid: '#eaa983', lit: '#ffd8a2', rim: '#fff4d6', haze: '#ffd9a8' };

// ---------------- sky ----------------
export function paintSky(w, h, pal, seed, o = {}) {
  const c = canvas(w, h), g = c.getContext('2d'), r = rng(seed);
  const s = pal.sky;
  g.fillStyle = vgrad(g, 0, 0, 0, h, [[0, s[0]], [0.35, s[1]], [0.62, s[2]], [0.82, s[3]], [1, s[4]]]); g.fillRect(0, 0, w, h);
  // long soft horizontal strokes of neighbouring tones: a painted sky, not a gradient
  for (let i = 0; i < 2600; i++) {
    const y = r() * h, k = y / h, base = k < 0.35 ? mix(s[0], s[1], k / 0.35) : k < 0.62 ? mix(s[1], s[2], (k - 0.35) / 0.27) : k < 0.82 ? mix(s[2], s[3], (k - 0.62) / 0.2) : mix(s[3], s[4], (k - 0.82) / 0.18);
    bristle(g, r() * w - 60, y, 80 + r() * 180, (r() - 0.5) * 0.04, 6 + r() * 10, jit(base, r, 18), r, 0.16, 4);
  }
  if (o.stars) for (let i = 0; i < o.stars; i++) {
    const x = r() * w, y = Math.pow(r(), 1.6) * h * 0.6, b = r();
    g.fillStyle = `rgba(235,232,255,${0.25 + b * 0.6})`; g.beginPath(); g.arc(x, y, 0.6 + b * 1.3, 0, TAU); g.fill();
    if (b > 0.93) { g.fillStyle = 'rgba(220,220,255,0.12)'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
  }
  return c;
}

// ---------------- clouds ----------------
// One billow bank: circles along a top edge, shadow first, then mid and lit
// tones stepped toward the light, edges broken with dabs. Hard shape, soft paint.
export function billow(g, x, y, w, hgt, pal, r, light = [-0.4, -1], o = {}) {
  const bumps = [], n = Math.max(3, Math.round(w / (hgt * 0.55)));
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; bumps.push([x + (u - 0.5) * w + (r() - 0.5) * w / n * 0.5, y - Math.sin(Math.PI * u) ** 0.7 * hgt * (0.55 + r() * 0.5), hgt * (0.35 + r() * 0.35) * (0.6 + Math.sin(Math.PI * u) * 0.6)]); }
  const bottom = y + hgt * (o.depth ?? 0.6);
  const shape = gg => { gg.beginPath(); for (const [bx, by, br] of bumps) { gg.moveTo(bx + br, by); gg.arc(bx, by, br, 0, TAU); } gg.rect(x - w / 2 + hgt * 0.2, y - hgt * 0.15, w - hgt * 0.4, bottom - y + hgt * 0.15); };
  g.fillStyle = pal.shadow; shape(g); g.fill();
  g.save(); shape(g); g.clip();
  const [lx, ly] = light, L = Math.hypot(lx, ly); const ux = lx / L, uy = ly / L;
  // lower body sinks into haze
  g.fillStyle = vgrad(g, 0, y, 0, bottom, [[0, alpha(pal.shadow, 0)], [1, alpha(pal.haze, 0.55)]]); g.fillRect(x - w, y, w * 2, bottom - y + 2);
  for (const [bx, by, br] of bumps) {
    const k1 = br * 0.28, k2 = br * 0.55;
    g.fillStyle = pal.mid; g.beginPath(); g.arc(bx + ux * k1, by + uy * k1, br * 0.9, 0, TAU); g.fill();
    g.fillStyle = pal.lit; g.beginPath(); g.arc(bx + ux * k2, by + uy * k2, br * 0.72, 0, TAU); g.fill();
  }
  // brush breakup on the terminator
  for (const [bx, by, br] of bumps) for (let i = 0; i < 10; i++) {
    const a = r() * TAU, d = br * (0.55 + r() * 0.45);
    dab(g, bx + Math.cos(a) * d + ux * br * 0.3, by + Math.sin(a) * d + uy * br * 0.3, br * (0.08 + r() * 0.12), br * (0.06 + r() * 0.08), jit(r() < 0.5 ? pal.mid : pal.lit, r, 16, 0.8), r, 7, 0.5, r() * TAU);
  }
  g.restore();
  // a thin rim of light on the lit edges
  g.save(); g.globalCompositeOperation = 'source-over';
  for (const [bx, by, br] of bumps) {
    const a0 = Math.atan2(uy, ux); g.strokeStyle = alpha(pal.rim, 0.75); g.lineWidth = Math.max(1, br * 0.05); g.lineCap = 'round';
    g.beginPath(); g.arc(bx, by, br * 0.98, a0 - 0.9 - r() * 0.3, a0 + 0.7 + r() * 0.3); g.stroke();
  }
  g.restore();
}

// The sea of clouds: rows from the horizon toward the viewer, each row larger.
export function paintCloudSea(w, h, horizon, pal, seed, light = [-0.4, -1]) {
  const c = canvas(w, h), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = vgrad(g, 0, horizon - 20, 0, h, [[0, pal.haze], [1, pal.shadow]]); g.fillRect(0, horizon - 4, w, h - horizon + 4);
  const rows = 9;
  for (let i = 0; i < rows; i++) {
    const k = i / (rows - 1), y = horizon + Math.pow(k, 1.6) * (h - horizon) * 1.05 + 6, size = lerp(10, 150, Math.pow(k, 1.5));
    const fade = 1 - k;
    const P = { shadow: mix(pal.shadow, pal.haze, fade * 0.75), mid: mix(pal.mid, pal.haze, fade * 0.6), lit: mix(pal.lit, pal.haze, fade * 0.35), rim: pal.rim, haze: pal.haze };
    for (let x = -size * 2; x < w + size * 2;) { const bw = size * (2.5 + r() * 4.5); billow(g, x + bw / 2, y + (r() - 0.5) * size * 0.3, bw, size * (0.7 + r() * 0.5), P, r, light, { depth: 1.4 }); x += bw * (0.55 + r() * 0.35); }
  }
  repaint(c, 9000, 5, seed + 3, [0, horizon, w, h], 0.08);
  return c;
}

// Tall cumulus towers far off, for the sunrise.
export function paintCumulus(w, h, pal, seed, spots) {
  const c = canvas(w, h), g = c.getContext('2d'), r = rng(seed);
  for (const [x, y, cw, ch] of spots) {
    for (let j = 0; j < 5; j++) billow(g, x + (r() - 0.5) * cw * 0.3, y - j * ch * 0.22, cw * (1 - j * 0.15), ch * 0.4, pal, r, [0.6, -1], { depth: 0.9 });
  }
  repaint(c, 3000, 4, seed + 1, null, 0.08);
  return c;
}

// ---------------- rock, pines, ivy ----------------
function rockMass(g, pts, pal, r, o = {}) {
  fillPts(g, pts, pal.dark);
  g.save(); pathOf(g, pts); g.clip();
  const minx = Math.min(...pts.map(p => p[0])), maxx = Math.max(...pts.map(p => p[0])), miny = Math.min(...pts.map(p => p[1])), maxy = Math.max(...pts.map(p => p[1]));
  // faceted strata: angular planes catching the light
  for (let i = 0; i < (o.facets ?? 160); i++) {
    const x = lerp(minx, maxx, r()), y = lerp(miny, maxy, r()), s = 20 + r() * 70;
    const lit = noise(x * 0.006, y * 0.006, 3) > 0.45;
    g.fillStyle = jit(lit ? pal.lit : pal.mid, r, 18);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * (0.4 + r() * 0.6), y - s * 0.1 * r()); g.lineTo(x + s * 0.7 * r(), y + s * (0.3 + r() * 0.5)); g.lineTo(x - s * 0.2 * r(), y + s * 0.4 * r()); g.closePath(); g.fill();
  }
  for (let i = 0; i < 900; i++) bristle(g, lerp(minx, maxx, r()), lerp(miny, maxy, r()), 10 + r() * 20, 1.2 + (r() - 0.5) * 0.6, 4, jit(pal.dark, r, 20), r, 0.4, 3);
  g.restore();
  ink(g, pts, { closed: true, w: o.lw ?? 1.6, color: pal.line ?? '#14122a', seed: 5 });
}

// A Japanese black pine: a twisting trunk carrying flat cloud-pads of needles.
export function pine(g, x, y, s, pal, r) {
  const trunk = [[x, y]]; let tx = x, ty = y, a = -Math.PI / 2 + (r() - 0.5) * 0.5;
  for (let i = 0; i < 6; i++) { a += (r() - 0.5) * 0.7; tx += Math.cos(a) * s * 0.18; ty += Math.sin(a) * s * 0.18; trunk.push([tx, ty]); }
  const sp = spline(trunk, false, 5);
  for (let i = 1; i < sp.length; i++) { const u = i / sp.length; g.strokeStyle = pal.trunk; g.lineWidth = s * 0.07 * (1 - u * 0.7); g.lineCap = 'round'; g.beginPath(); g.moveTo(sp[i - 1][0], sp[i - 1][1]); g.lineTo(sp[i][0], sp[i][1]); g.stroke(); }
  const pads = 4 + (r() * 4 | 0);
  for (let i = 0; i < pads; i++) {
    const p = sp[Math.floor(sp.length * (0.35 + 0.65 * (i / pads)))], side = i % 2 ? 1 : -1;
    const px = p[0] + side * s * (0.12 + r() * 0.28), py = p[1] - s * 0.02 * r(), pw = s * (0.22 + r() * 0.18), ph = pw * 0.32;
    g.strokeStyle = pal.trunk; g.lineWidth = s * 0.025; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(lerp(p[0], px, 0.5), p[1] - s * 0.04, px, py); g.stroke();
    for (let j = 0; j < 22; j++) dab(g, px + (r() - 0.5) * pw * 1.6, py + (r() - 0.5) * ph + ph * 0.2, pw * (0.14 + r() * 0.16), ph * (0.25 + r() * 0.3), jit(pal.needle, r, 14), r, 7, 0.6);
    for (let j = 0; j < 12; j++) dab(g, px + (r() - 0.3) * pw * 1.2, py - ph * 0.3 + (r() - 0.5) * ph * 0.5, pw * (0.08 + r() * 0.1), ph * (0.15 + r() * 0.2), jit(pal.needleLit, r, 14), r, 7, 0.6);
  }
}

export function ivy(g, x0, y0, x1, y1, n, pal, r, size = 6) {
  for (let i = 0; i < n; i++) {
    const k = r(), x = lerp(x0, x1, r()), y = lerp(y0, y1, k ** 0.7);
    const leaf = size * (0.6 + r() * 0.8);
    const lit = r() < 0.35;
    dab(g, x, y, leaf, leaf * 0.75, jit(lit ? pal.ivyLit : pal.ivy, r, 18), r, 5, 0.6, r() * TAU);
  }
}

// ---------------- the tower ----------------
// Drawn into its own canvas: stone drum, windows, verdigris dome, cupola, ivy.
export function paintTower(pal, seed) {
  const W2 = 420, H2 = 760, c = canvas(W2, H2), g = c.getContext('2d'), r = rng(seed);
  const cx = W2 / 2, top = 250, bot = H2, rad = 105;
  // drum: stone courses with cylindrical value
  const drum = [[cx - rad, top], [cx + rad, top], [cx + rad * 1.06, bot], [cx - rad * 1.06, bot]];
  fillPts(g, drum, pal.stoneDark);
  g.save(); pathOf(g, drum); g.clip();
  for (let y = top; y < bot; y += 16 + r() * 4) {
    const rw = rad * lerp(1, 1.06, (y - top) / (bot - top));
    let a = -Math.PI / 2 + r() * 0.3;
    while (a < Math.PI / 2) {
      const da = 0.18 + r() * 0.16, a1 = Math.min(Math.PI / 2, a + da);
      const xa = cx + Math.sin(a) * rw, xb = cx + Math.sin(a1) * rw, lam = clamp(0.55 - Math.sin((a + a1) / 2) * 0.55 + (r() - 0.5) * 0.18);
      g.fillStyle = mix(pal.stoneDark, pal.stoneLit, lam); g.fillRect(xa + 0.6, y + 0.8, xb - xa - 1.2, 14);
      if (r() < 0.25) { g.fillStyle = alpha(pal.stain, 0.35); g.fillRect(xa + 1, y + 4, xb - xa - 2, 10); }
      a = a1;
    }
  }
  // vertical rain-streak stains
  for (let i = 0; i < 70; i++) { const x = cx + (r() - 0.5) * rad * 2, y = top + r() * (bot - top); bristle(g, x, y, 30 + r() * 80, Math.PI / 2, 4, alpha(pal.stain, 1), r, 0.25, 3); }
  // windows: a gallery of four arched openings, and tall slits below
  const win = (x, y, w, hh) => {
    const pts = [[x - w / 2, y + hh], [x - w / 2, y], ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI + (i / 8) * Math.PI; return [x + Math.cos(a) * w / 2, y + Math.sin(a) * w / 2]; }), [x + w / 2, y], [x + w / 2, y + hh]];
    fillPts(g, pts, pal.window); ink(g, pts, { closed: true, w: 1.6, color: pal.line });
    g.fillStyle = mix(pal.stoneLit, '#ffffff', 0.1); g.fillRect(x - w / 2 - 3, y + hh, w + 6, 4);
    return pts;
  };
  const gallery = [];
  for (let i = 0; i < 4; i++) { const a = -0.95 + i * 0.63; gallery.push({ x: cx + Math.sin(a) * rad * 0.98, y: top + 70, w: 24 * Math.cos(a) + 4, h: 46 }); }
  for (const wv of gallery) win(wv.x, wv.y, wv.w, wv.h);
  for (const [a, y] of [[-0.4, 250], [0.5, 330], [-0.1, 420]]) win(cx + Math.sin(a) * rad, top + y, 12 * Math.cos(a) + 2, 52);
  g.restore();
  ink(g, [[cx - rad, top], [cx - rad * 1.06, bot]], { w: 2, color: pal.line, taper: [0, 0] });
  ink(g, [[cx + rad, top], [cx + rad * 1.06, bot]], { w: 2.4, color: pal.line, taper: [0, 0] });
  // cornice
  const cor = [[cx - rad - 12, top - 4], [cx + rad + 12, top - 4], [cx + rad + 8, top + 12], [cx - rad - 8, top + 12]];
  cel(g, cor, { base: pal.stoneLit, shade: pal.stoneDark, light: [-3, -6], lw: 1.6, lineColor: pal.line });
  // dome: verdigris copper, ribbed, cracked; it sits on the cornice
  const dome = [];
  for (let i = 0; i <= 32; i++) { const a = Math.PI + (i / 32) * Math.PI; dome.push([cx + Math.cos(a) * (rad + 4), top - 4 + Math.sin(a) * 118 * (1 - 0.12 * Math.abs(Math.cos(a)) ** 3)]); }
  cel(g, dome, { base: pal.copper, shade: pal.copperDark, light: [-22, -16], lw: 2.2, lineColor: pal.line, extra: gg => {
    for (let i = 0; i < 260; i++) bristle(gg, cx + (r() - 0.5) * 2 * rad, top - 120 + r() * 120, 12 + r() * 26, Math.PI / 2 + (r() - 0.5) * 0.2, 3, jit(r() < 0.5 ? pal.copperLit : pal.copperDark, r, 22), r, 0.45, 3);
    // the warm patina where old copper still shows
    for (let i = 0; i < 26; i++) dab(gg, cx + (r() - 0.5) * 2 * rad, top - r() * 100, 4 + r() * 8, 2 + r() * 4, alpha('#a0683e', 0.55), r, 6, 0.6);
  } });
  for (let i = 1; i < 8; i++) { const a = Math.PI + (i / 8) * Math.PI, pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([cx + Math.cos(a) * (rad + 4) * Math.sin(t * Math.PI / 2 + 0.0001) , top - 4 - 118 * Math.cos(t * Math.PI / 2) * 0.98 + 0]); } ink(g, pts.map(([px, py], k) => [cx + (px - cx), top - 4 - (top - 4 - py)]), { w: 1.3, color: pal.line, taper: [0.1, 0.1] }); }
  // cracks
  const crack = (x, y, n) => { const pts = [[x, y]]; let a = Math.PI / 2 + (r() - 0.5); for (let i = 0; i < n; i++) { a += (r() - 0.5) * 1.1; pts.push([pts[i][0] + Math.cos(a) * 9, pts[i][1] + Math.sin(a) * 9]); } ink(g, pts, { w: 1.6, color: '#1e2a2a', taper: [0.1, 0.5] }); };
  crack(cx - 30, top - 100, 8); crack(cx + 40, top - 70, 6); crack(cx - 70, top - 50, 5);
  // a missing copper sheet showing the dark ribs inside
  const hole = [[cx + 28, top - 92], [cx + 52, top - 84], [cx + 58, top - 60], [cx + 36, top - 58], [cx + 26, top - 74]];
  fillPts(g, hole, '#151a26'); ink(g, hole, { closed: true, w: 1.4, color: pal.line });
  ink(g, [[cx + 30, top - 86], [cx + 46, top - 60]], { w: 2, color: pal.copperDark, taper: [0, 0] });
  // cupola with closed copper shutters (they break open in shot 6)
  const cup = [[cx - 26, top - 120], [cx + 26, top - 120], [cx + 24, top - 160], [cx - 24, top - 160]];
  cel(g, cup, { base: pal.stoneLit, shade: pal.stoneDark, light: [-6, -4], lw: 1.6, lineColor: pal.line });
  for (let i = 0; i < 3; i++) { const sx = cx - 18 + i * 13; cel(g, [[sx, top - 154], [sx + 10, top - 154], [sx + 10, top - 124], [sx, top - 124]], { base: pal.copper, shade: pal.copperDark, light: [-2, -3], lw: 1, lineColor: pal.line }); }
  const cap = []; for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI; cap.push([cx + Math.cos(a) * 34, top - 160 + Math.sin(a) * 30]); }
  cel(g, cap, { base: pal.copper, shade: pal.copperDark, light: [-8, -6], lw: 1.8, lineColor: pal.line });
  ink(g, [[cx, top - 190], [cx, top - 226]], { w: 2.6, color: pal.line, taper: [0, 0.6] });
  // ivy climbing from the cliff, thickest on the shadow side, a few hanging runners
  ivy(g, cx - rad * 1.05, top + 120, cx - rad * 0.2, bot, 900, pal, r, 5);
  ivy(g, cx + rad * 0.1, top + 260, cx + rad * 1.05, bot, 700, pal, r, 5);
  ivy(g, cx - rad * 0.9, top - 10, cx - rad * 0.4, top + 120, 200, pal, r, 4);
  for (let i = 0; i < 14; i++) { const x = cx + (r() - 0.5) * rad * 1.8, y = top + 10 + r() * 200, l = 30 + r() * 90; for (let k = 0; k < l; k += 5) dab(g, x + Math.sin(k * 0.08) * 3, y + k, 3 + r() * 2, 2.4, jit(pal.ivy, r, 18), r, 5, 0.6, r() * TAU); }
  return { c, cx, top, gallery, rad };
}

// ---------------- books and shelves ----------------
const BOOK_COLORS = ['#7d3a2e', '#4d5c3a', '#2f4260', '#8c6a38', '#5d3a4c', '#6b4c3c', '#3c4e4a', '#9a8662', '#8a4a2a', '#45365a', '#5b6a52', '#a0603e', '#2c3a3c', '#7a6a4a'];
// One book standing on a shelf, bottom-left at (x, y).
export function book(g, x, y, bw, bh, r, o = {}) {
  const base = mix(BOOK_COLORS[(r() * BOOK_COLORS.length) | 0], '#cbb995', o.fade ?? r() * r() * 0.55);
  const lean = o.lean ?? 0, sag = (r() < 0.3 ? 1 : 0) * bh * 0.03;
  g.save(); g.translate(x, y); g.rotate(lean);
  const pts = [[0, 0], [0, -bh], [bw * 0.5, -bh - (r() < 0.4 ? 2 : 0) + sag], [bw, -bh], [bw, 0]];
  const spine = spline(pts.slice(1, 4), false, 4);
  const shape = [[0, 0], ...spine, [bw, 0]];
  cel(g, shape, { base, shade: shadeC(base, 0.7), light: o.light ?? [3, 0], lw: o.lw ?? 1.1, lineColor: o.line ?? '#21140f', seed: (r() * 99) | 0,
    extra: gg => {
      // the rounded spine: dark at the edges, a soft sheen a third of the way across
      const sp = gg.createLinearGradient(0, 0, bw, 0);
      sp.addColorStop(0, 'rgba(0,0,0,0.38)'); sp.addColorStop(0.28, 'rgba(255,240,210,0.16)'); sp.addColorStop(0.45, 'rgba(255,240,210,0.04)'); sp.addColorStop(1, 'rgba(0,0,0,0.42)');
      gg.fillStyle = sp; gg.fillRect(0, -bh - 4, bw, bh + 4);
      // cloth grain
      for (let k = 0; k < bw * 0.6; k++) { gg.fillStyle = `rgba(${r() < 0.5 ? '255,240,220' : '0,0,0'},${0.04 + r() * 0.05})`; gg.fillRect(r() * bw, -bh, 0.8, bh); }
      const gold = mix('#c9a45e', base, 0.3);
      const bands = 2 + ((r() * 3) | 0), style = r();
      for (let i = 0; i < bands; i++) {   // raised bands with a lit top and a shadowed foot
        const yy = -bh * (i < 2 ? 0.07 + i * 0.075 : 0.8 + (i - 2) * 0.07), th = Math.max(2, bh * 0.022);
        gg.fillStyle = shadeC(base, 0.62); gg.fillRect(0, yy, bw, th);
        gg.fillStyle = alpha('#fff0d0', 0.25); gg.fillRect(0, yy - 1, bw, 1);
        if (style < 0.6) { gg.fillStyle = alpha(gold, 0.85); gg.fillRect(0, yy + th + 1, bw, 0.9); gg.fillRect(0, yy - 2.5, bw, 0.9); }
      }
      if (bw > 11) {
        // a title label or gold-tooled title
        const ly = -bh * (0.5 + r() * 0.12), lh = bh * (0.12 + r() * 0.06);
        if (r() < 0.55) { gg.fillStyle = mix(base, '#e4d6b2', 0.55); gg.fillRect(bw * 0.18, ly, bw * 0.64, lh); gg.strokeStyle = alpha('#3a2a1c', 0.5); gg.lineWidth = 0.7; gg.strokeRect(bw * 0.18, ly, bw * 0.64, lh); }
        gg.fillStyle = alpha(r() < 0.55 ? '#3a2a1c' : gold, 0.75);
        const lines = 1 + ((r() * 3) | 0);
        for (let k = 0; k < lines; k++) for (let q = 0; q < 5; q++) if (r() < 0.75) gg.fillRect(bw * (0.26 + q * 0.1), ly + lh * (0.3 + k * 0.25), bw * 0.07, Math.max(1, lh * 0.1));
        if (r() < 0.35) { gg.fillStyle = alpha(gold, 0.7); gg.beginPath(); gg.arc(bw / 2, -bh * 0.3, Math.min(bw * 0.18, 4), 0, TAU); gg.fill(); }
      }
      // sun-bleached top, scuffs, a frayed head
      gg.fillStyle = alpha('#e8dcc0', 0.12 + r() * 0.2); gg.fillRect(0, -bh, bw, bh * (0.08 + r() * 0.3));
      for (let k = 0; k < 6; k++) bristle(gg, r() * bw, -bh * r(), 6 + r() * 14, Math.PI / 2, 2, alpha('#efe2c8', 1), r, 0.16, 2);
      if (r() < 0.3) for (let k = 0; k < 4; k++) bristle(gg, r() * bw, -bh, 4 + r() * 6, Math.PI / 2, 2, '#e9dcbc', r, 0.4, 2);
    } });
  // moss creeping along the spine's foot
  if (o.moss && r() < o.moss) for (let k = 0; k < 10 + bw; k++) dab(g, r() * bw, -r() * bh * 0.25 * r(), 1.5 + r() * 3, 1.2 + r() * 2, jit(r() < 0.4 ? '#9aac5a' : '#5e7a3a', r, 20), r, 6, 0.6);
  g.restore();
}
const shadeC = (c, k) => css(rgb(c).map(v => v * k));

// A full shelf wall painted flat (frontal); side walls are made by warping it.
export function paintShelfWall(w, h, seed, o = {}) {
  const sc = o.scale ?? 1, c = canvas(w * sc, h * sc), g = c.getContext('2d'), r = rng(seed);
  g.scale(sc, sc);
  const wood = o.wood ?? '#4a3226', woodLit = o.woodLit ?? '#6e4c36', line = '#1c110c';
  g.fillStyle = '#20150f'; g.fillRect(0, 0, w, h);
  const gap = o.gap ?? 120, bayW = o.bay ?? 300;
  for (let y0 = h - 8; y0 > 0; y0 -= gap) {
    // a shelf plank
    for (let bx = 0; bx < w; bx += bayW) {
      let x = bx + 10, end = bx + bayW - 10;
      while (x < end - 8) {
        const kind = r();
        if (kind < 0.06) { x += 10 + r() * 30; continue; }                          // a gap
        if (kind < 0.12) {                                                          // a lying stack
          let sy = y0, sw = 40 + r() * 40; const n = 2 + (r() * 4 | 0);
          for (let i = 0; i < n && x + sw < end; i++) { const bh = 8 + r() * 10, bw2 = sw * (0.8 + r() * 0.3); book(g, x + (r() - 0.5) * 6, sy, bw2, bh, r, { moss: o.moss, lw: o.lw }); sy -= bh; }
          x += sw + 4; continue;
        }
        const bw = 9 + r() * 22 + (r() < 0.1 ? 14 : 0), bh = gap * (0.55 + r() * 0.38);
        if (x + bw > end) break;
        const leanIt = r() < 0.07 && x + bw + 30 < end;
        if (leanIt) { book(g, x + 2, y0, bw, bh, r, { lean: 0.32 + r() * 0.2, moss: o.moss, lw: o.lw }); x += bw + bh * 0.4; }
        else { book(g, x, y0, bw, bh, r, { moss: o.moss, lw: o.lw }); x += bw + (r() < 0.2 ? 1.5 : 0); }
      }
    }
    // shadow inside the shelf above the books
    g.fillStyle = vgrad(g, 0, y0 - gap, 0, y0 - gap + 26, [[0, 'rgba(10,6,4,0.75)'], [1, 'rgba(10,6,4,0)']]); g.fillRect(0, y0 - gap + 8, w, 26);
    const plank = [[0, y0], [w, y0], [w, y0 + 9], [0, y0 + 9]];
    fillPts(g, plank, wood); g.fillStyle = woodLit; g.fillRect(0, y0, w, 2.5);
    ink(g, [[0, y0 + 9], [w, y0 + 9]], { w: 1.4, color: line, taper: [0, 0] });
    if (o.moss) for (let i = 0; i < w / 40; i++) { const mx = r() * w; for (let k = 0; k < 10; k++) dab(g, mx + (r() - 0.5) * 30, y0 + 6 + r() * 6, 2 + r() * 4, 1.5 + r() * 3, jit(r() < 0.4 ? '#8fa257' : '#4f6a35', r, 18), r, 6, 0.6); }
  }
  // uprights
  for (let bx = 0; bx <= w; bx += bayW) { const p = [[bx - 9, 0], [bx + 9, 0], [bx + 9, h], [bx - 9, h]]; cel(g, p, { base: wood, shade: '#2e1f17', light: [-5, 0], lw: 1.4, lineColor: line }); for (let i = 0; i < 30; i++) bristle(g, bx + (r() - 0.5) * 14, r() * h, 20 + r() * 40, Math.PI / 2, 3, woodLit, r, 0.25, 2); }
  return c;
}

// Warp a frontal wall into a receding side wall (column strips).
export function sideWall(g, tex, x0, x1, nearTop, nearBot, farTop, farBot, flip = false) {
  const steps = Math.ceil(Math.abs(x1 - x0) / 2);
  for (let i = 0; i < steps; i++) {
    const k = i / steps, k2 = (i + 1) / steps;
    // perspective-correct texture coordinate
    const zk = (u) => u / lerp(1, 0.35, u) * 0.35;
    const u0 = zk(k), u1 = zk(k2);
    const sx = flip ? (1 - u1) * tex.width : u0 * tex.width, sw = Math.max(1, (u1 - u0) * tex.width);
    const dx = lerp(x0, x1, k), top = lerp(nearTop, farTop, k), bot = lerp(nearBot, farBot, k);
    g.drawImage(tex, sx, 0, sw, tex.height, dx, top, (x1 - x0) / steps + (x1 > x0 ? 0.8 : -0.8), bot - top);
  }
}

// ---------------- the reading hall ----------------
export function paintHall(seed) {
  const w = 2200, h = 1000, c = canvas(w, h), g = c.getContext('2d'), r = rng(seed);
  // back wall of shelves, faced toward us, climbing beyond the frame
  const back = paintShelfWall(1500, 1000, seed + 1, { gap: 112, bay: 290, moss: 0.25 });
  const left = paintShelfWall(1300, 1500, seed + 2, { gap: 150, bay: 330, moss: 0.3, lw: 1.4 });
  const right = paintShelfWall(1300, 1500, seed + 3, { gap: 150, bay: 330, moss: 0.3, lw: 1.4 });
  // floor: worn flagstones in perspective
  const floorY = 760, vpX = 1100, vpY = 420;
  g.fillStyle = '#2a2622'; g.fillRect(0, floorY - 30, w, h - floorY + 30);
  for (let row = 0; row < 9; row++) {
    const y0 = floorY - 6 + Math.pow(row / 9, 1.8) * (h - floorY + 60), y1 = floorY - 6 + Math.pow((row + 1) / 9, 1.8) * (h - floorY + 60);
    for (let col = -14; col < 14; col++) {
      const off = (row % 2) * 0.5, xa = vpX + (col + off) * 150 * ((y0 - vpY) / (floorY - vpY)), xb = vpX + (col + off + 1) * 150 * ((y0 - vpY) / (floorY - vpY));
      const xc = vpX + (col + off + 1) * 150 * ((y1 - vpY) / (floorY - vpY)), xd = vpX + (col + off) * 150 * ((y1 - vpY) / (floorY - vpY));
      const stone = [[xa + 2, y0 + 1], [xb - 2, y0 + 1], [xc - 2, y1 - 1], [xd + 2, y1 - 1]];
      fillPts(g, stone, jit('#58524a', r, 22));
      g.save(); pathOf(g, stone); g.clip(); for (let i = 0; i < 18; i++) bristle(g, lerp(xa, xb, r()), lerp(y0, y1, r()), 20 + r() * 40, (r() - 0.5) * 0.3, 5, jit('#6c665c', r, 20), r, 0.35, 3); g.restore();
      ink(g, stone, { closed: true, w: 1, color: '#1a1714' });
    }
  }
  // back wall
  g.drawImage(back, 350, -240, 1500, 1000);
  // a strip of floor shadow under the back shelves
  g.fillStyle = vgrad(g, 0, floorY - 40, 0, floorY + 30, [[0, 'rgba(10,8,8,0)'], [1, 'rgba(10,8,8,0.5)']]); g.fillRect(350, floorY - 40, 1500, 70);
  // side walls recede into the back
  sideWall(g, left, 0, 350, -700, 1000, -240, 760, false);
  sideWall(g, right, w, 1850, -700, 1000, -240, 760, false);
  // a ladder leaning on the back wall
  const lad = [[1520, 760], [1600, -40]];
  for (const dx of [0, 46]) ink(g, [[lad[0][0] + dx, lad[0][1]], [lad[1][0] + dx, lad[1][1]]], { w: 7, color: '#3a2618', taper: [0, 0] });
  for (let k = 0; k < 12; k++) { const t = k / 12, y = lerp(760, -40, t), x = lerp(1520, 1600, t); ink(g, [[x, y], [x + 46, y]], { w: 4, color: '#3a2618', taper: [0, 0] }); }
  paintTexture(c, seed + 7, 0.07, 0.01);
  return { c, floorY };
}

// ---------------- the balcony at sunrise ----------------
export function paintBalcony(w, h, seed, o = {}) {
  const c = canvas(w, h), g = c.getContext('2d'), r = rng(seed);
  const top = o.top ?? 520, rail = o.rail ?? 360;
  const stone = '#c9a888', stoneSh = '#8a6a78', stoneLit = '#ffe0b0', line = '#3a2420';
  // floor slabs (seen from slightly above)
  const floor = [[0, top], [w, top], [w, h], [0, h]];
  fillPts(g, floor, stoneSh);
  for (let row = 0; row < 6; row++) {
    const y0 = top + Math.pow(row / 6, 1.5) * (h - top), y1 = top + Math.pow((row + 1) / 6, 1.5) * (h - top);
    for (let x = -(row * 37 % 120); x < w; x += 120 + row * 40) {
      const sw = 120 + row * 40, slab = [[x + 2, y0 + 1], [x + sw - 2, y0 + 1], [x + sw - 2, y1 - 1], [x + 2, y1 - 1]];
      fillPts(g, slab, jit(mix(stone, stoneSh, 0.35), r, 18));
      g.save(); pathOf(g, slab); g.clip();
      for (let i = 0; i < 20; i++) bristle(g, x + r() * sw, lerp(y0, y1, r()), 30 + r() * 50, (r() - 0.5) * 0.2, 6, jit(r() < 0.5 ? stoneLit : stoneSh, r, 20), r, 0.25, 3);
      g.fillStyle = alpha(stoneLit, 0.35); g.fillRect(x, y0, sw, 3);
      g.restore();
      ink(g, slab, { closed: true, w: 1.3, color: line });
      // grass and moss in the joints
      for (let k = 0; k < 6; k++) if (r() < 0.6) { const gx = x + r() * sw, gy = y1; for (let m = 0; m < 6; m++) dab(g, gx + (r() - 0.5) * 20, gy + (r() - 0.5) * 3, 2 + r() * 4, 1.5 + r() * 2, jit(r() < 0.5 ? '#9db45a' : '#647c3a', r, 20), r, 6, 0.6); }
    }
  }
  // the balustrade: plinth, balusters, rail; the sunlit face is warm, the shade violet
  if (o.balustrade !== false) {
    const by = top, bh = top - rail;
    cel(g, [[0, by - 24], [w, by - 24], [w, by + 4], [0, by + 4]], { base: stone, shade: stoneSh, light: [0, -10], lw: 1.6, lineColor: line });
    for (let x = 20; x < w; x += 54) {
      const bw = 30, prof = [[0, 0], [0.38, -0.04], [0.42, -0.14], [0.3, -0.24], [0.26, -0.4], [0.48, -0.62], [0.5, -0.78], [0.34, -0.86], [0.36, -0.96], [0.4, -1]];
      const pts = [...prof.map(([px, py]) => [x - px * bw, by - 24 + py * (bh - 46)]), ...prof.slice().reverse().map(([px, py]) => [x + px * bw, by - 24 + py * (bh - 46)])];
      const sp = spline(pts, true, 3);
      cel(g, sp, { base: stone, shade: stoneSh, light: [8, -2], lw: 1.4, lineColor: line, extra: gg => { gg.fillStyle = alpha(stoneLit, 0.7); gg.fillRect(x + 4, by - bh, 6, bh); } });
    }
    cel(g, [[0, rail - 12], [w, rail - 12], [w, rail + 22], [0, rail + 22]], { base: stone, shade: stoneSh, light: [0, -16], lw: 1.8, lineColor: line, extra: gg => { gg.fillStyle = stoneLit; gg.fillRect(0, rail - 12, w, 7); for (let i = 0; i < 200; i++) bristle(gg, r() * w, rail - 10 + r() * 30, 30 + r() * 60, (r() - 0.5) * 0.1, 5, jit(stoneSh, r, 20), r, 0.25, 3); } });
    // moss cushions on the rail, ivy spilling over
    for (let i = 0; i < 12; i++) { const mx = r() * w; for (let k = 0; k < 30; k++) dab(g, mx + (r() - 0.5) * 70, rail - 12 + (r() - 0.5) * 8, 3 + r() * 6, 2 + r() * 4, jit(r() < 0.4 ? '#b8c46a' : '#6d8a40', r, 20), r, 6, 0.6); }
  }
  paintTexture(c, seed + 3, 0.05, 0.012);
  return c;
}
