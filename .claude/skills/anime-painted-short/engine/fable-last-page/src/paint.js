// The background painter's engine.
// 1) Forms are shaded per pixel (sphere puffs for cloud, heightfields for rock),
// 2) shading is quantised into a few anime tone bands with soft-hard steps,
// 3) a painterly pass lays real brush strokes that follow the form, sampled
//    from the shaded image, then the silhouette is restored crisp.
import { rng, lerp, clamp, noise, fbm, rgb, canvas, TAU } from './lib.js';

export function buf(w, h) { return { w, h, d: new Float32Array(w * h * 4), z: new Float32Array(w * h).fill(1e9) }; }
export function toCanvas(b) {
  const c = canvas(b.w, b.h), g = c.getContext('2d'), img = g.createImageData(b.w, b.h), o = img.data, d = b.d;
  for (let i = 0; i < d.length; i++) o[i] = clamp(d[i], 0, 255);
  g.putImageData(img, 0, 0); return c;
}
export function fromCanvas(c) {
  const b = buf(c.width, c.height), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  for (let i = 0; i < d.length; i++) b.d[i] = d[i]; return b;
}

// Tone bands: v in 0..1 -> colour, stepping through stops with a soft edge.
export function toner(stops, soft = 0.03) {
  const S = stops.map(([k, c]) => [k, rgb(c)]);
  return v => {
    let col = S[0][1];
    for (let i = 1; i < S.length; i++) { const e = clamp((v - S[i][0]) / soft + 0.5); if (e > 0) col = col.map((x, j) => lerp(x, S[i][1][j], e)); }
    return col;
  };
}
const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// Cloud puffs. Each: {x, y, r, z (depth, lower = nearer), tone fn, haze 0..1, hazeCol}.
// Light L = [lx, ly, lz] toward the light. Drawn back to front.
export function puffs(b, list, L, o = {}) {
  const [lx, ly, lz] = L, ll = Math.hypot(lx, ly, lz), Lx = lx / ll, Ly = ly / ll, Lz = lz / ll;
  const seed = o.seed ?? 1, rough = o.rough ?? 0.16;
  list.sort((a, c) => c.z - a.z);
  for (const p of list) {
    const R = p.r * (1 + rough), x0 = Math.max(0, Math.floor(p.x - R)), x1 = Math.min(b.w - 1, Math.ceil(p.x + R)), y0 = Math.max(0, Math.floor(p.y - R)), y1 = Math.min(b.h - 1, Math.ceil(p.y + R * (p.flat ?? 1)));
    const hz = rgb(p.hazeCol ?? '#808080'), sq = p.squash ?? 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = (x - p.x) / p.r, dy = (y - p.y) / (p.r * sq);
      const ang = Math.atan2(dy, dx);
      const edge = 1 + rough * (fbm(Math.cos(ang) * 2.2 + p.x * 0.01, Math.sin(ang) * 2.2 + p.y * 0.01, seed, 3) - 0.5) * 2;
      const d2 = (dx * dx + dy * dy) / (edge * edge);
      if (d2 > 1) continue;
      if (p.cut != null && y > p.cut) continue;
      const i = y * b.w + x;
      const nz = Math.sqrt(1 - d2), nx = dx / edge, ny = dy / edge;
      const bump = (fbm(x * 0.03 / (p.r / 60), y * 0.03 / (p.r / 60), seed + 5, 3) - 0.5) * (o.bump ?? 0.5);
      let v = (nx * Lx + ny * Ly + nz * Lz) * 0.5 + 0.5 + bump;
      v *= lerp(0.72, 1, sstep(0.0, 0.5, nz)) ; // occlusion toward the rim
      if (p.dim) v *= p.dim;
      let col = p.tone(clamp(v));
      const hzk = p.haze ?? 0; if (hzk > 0) col = col.map((c, j) => lerp(c, hz[j], hzk));
      // silver lining: a thin bright rim on the side facing the light
      if (o.rim && d2 > 0.86 && (nx * Lx + ny * Ly) > 0.35) { const rk = sstep(0.86, 0.97, d2) * (o.rim.k ?? 0.8); const rc = rgb(o.rim.c); col = col.map((c, j) => lerp(c, rc[j], rk)); }
      const k = i * 4; b.d[k] = col[0]; b.d[k + 1] = col[1]; b.d[k + 2] = col[2]; b.d[k + 3] = 255;
    }
  }
}

// Shade a masked heightfield: h(x,y) -> height; tone(v, x, y, h) -> colour.
export function heightShade(b, mask, hfn, L, tone, o = {}) {
  const [lx, ly, lz] = L, ll = Math.hypot(lx, ly, lz), e = o.eps ?? 1.5, k = o.k ?? 1;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    const i = y * b.w + x; if (mask && mask[i] < 128) continue;
    const h0 = hfn(x, y), hx = hfn(x + e, y) - h0, hy = hfn(x, y + e) - h0;
    let nx = -hx * k, ny = -hy * k, nz = 1; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    const v = clamp((nx * lx + ny * ly + nz * lz) / ll * 0.5 + 0.5);
    const col = tone(v, x, y, h0), q = i * 4;
    b.d[q] = col[0]; b.d[q + 1] = col[1]; b.d[q + 2] = col[2]; b.d[q + 3] = mask ? mask[i] : 255;
  }
}

// Rasterise a drawing into a mask (alpha channel).
export function maskOf(w, h, draw) { const c = canvas(w, h), g = c.getContext('2d'); g.fillStyle = '#fff'; draw(g); const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3]; return m; }

// The painterly pass. Strokes follow the iso-lines of the image's value,
// coarse to fine, each one a loaded round brush that thins as it runs dry.
export function painterly(src, layers, seed, o = {}) {
  const w = src.width, h = src.height, sg = src.getContext('2d'), sd = sg.getImageData(0, 0, w, h).data;
  // a blurred luminance for the direction field
  const bl = canvas(w, h), bgx = bl.getContext('2d'); bgx.filter = `blur(${o.fieldBlur ?? 6}px)`; bgx.drawImage(src, 0, 0); const ld = bgx.getImageData(0, 0, w, h).data;
  const lum = i => ld[i] * 0.3 + ld[i + 1] * 0.59 + ld[i + 2] * 0.11;
  const out = canvas(w, h), g = out.getContext('2d'); g.drawImage(src, 0, 0);
  const r = rng(seed); g.lineCap = 'round'; g.lineJoin = 'round';
  const dirAt = (x, y) => {
    x = clamp(x | 0, 1, w - 2); y = clamp(y | 0, 1, h - 2);
    const i = (y * w + x) * 4, gx = lum(i + 4) - lum(i - 4), gy = lum(i + w * 4) - lum(i - w * 4);
    if (Math.abs(gx) + Math.abs(gy) < 0.6) return o.flow ?? 0;          // flat: fall back to a house direction
    return Math.atan2(gy, gx) + Math.PI / 2;
  };
  for (const L of layers) {
    for (let n = 0; n < L.n; n++) {
      let x = r() * w, y = r() * h; const i = ((y | 0) * w + (x | 0)) * 4;
      if (sd[i + 3] < 200) continue;
      const jitter = L.jitter ?? 10;
      g.strokeStyle = `rgba(${clamp(sd[i] + (r() - 0.5) * jitter, 0, 255) | 0},${clamp(sd[i + 1] + (r() - 0.5) * jitter, 0, 255) | 0},${clamp(sd[i + 2] + (r() - 0.5) * jitter, 0, 255) | 0},${L.alpha ?? 0.8})`;
      g.lineWidth = L.size * (0.6 + r() * 0.6);
      g.beginPath(); g.moveTo(x, y);
      let a = dirAt(x, y) + (r() - 0.5) * (L.wobble ?? 0.3), dirSign = r() < 0.5 ? -1 : 1;
      const steps = L.steps ?? 3;
      for (let s = 0; s < steps; s++) {
        const na = dirAt(x, y); let da = na - a; while (da > Math.PI / 2) da -= Math.PI; while (da < -Math.PI / 2) da += Math.PI; a += da * 0.7;
        const seg = L.size * (L.len ?? 1.4);
        const nx = x + Math.cos(a) * seg * dirSign, ny = y + Math.sin(a) * seg * dirSign;
        const j = ((clamp(ny | 0, 0, h - 1)) * w + clamp(nx | 0, 0, w - 1)) * 4;
        // stop where the colour changes too much: the stroke stays inside its form
        if (Math.abs(sd[j] - sd[i]) + Math.abs(sd[j + 1] - sd[i + 1]) + Math.abs(sd[j + 2] - sd[i + 2]) > (L.edge ?? 60)) break;
        g.lineTo(nx, ny); x = nx; y = ny;
      }
      g.stroke();
    }
  }
  if (o.keepEdge !== false) { g.globalCompositeOperation = 'destination-in'; g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-over'; }
  return out;
}
