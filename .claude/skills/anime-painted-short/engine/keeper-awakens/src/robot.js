// ───────────────────────── the Keeper: an original moss-grown giant ─────────────────────────
// Drawn, not modelled: every part is a hand-placed outline in its own coordinates, inked with a
// pressure line and cel-shaded with hard two/three-tone shadows. Pose = absolute angles per part.
const INK = '#3a2a2c';
const BASE_PAL = {
  paint: ['#87a094', '#536079', '#bccfb6'],   // sage-teal enamel: base, shade, highlight
  cream: ['#ddcfb0', '#948597', '#f6ead0'],
  metal: ['#727080', '#46435a', '#9c98a8'],
  stripe: ['#c2603f', '#86454f', '#e08a5c'],
  glass: ['#22323a', '#141c24', '#5e7c84'],
  rust: '#8b5a3f', rust2: '#a77048', primer: '#a39b90', soot: '#4e4552',
  moss: ['#2c4a35', '#4f7342', '#86a24f', '#c4c972'],   // outline, shade, base, highlight
  wood: ['#6d5444', '#4a3a36', '#957358'],
};
// A shot's light re-tints the materials: lit tones warm toward the sun, shades toward the sky.
function lightPal(warm = 0, sky = '#6a7aa0', sun = '#ffd89a', dim = 0) {
  const P = {};
  for (const [k, v] of Object.entries(BASE_PAL)) {
    if (Array.isArray(v) && v.length === 3) P[k] = [mix(mix(v[0], sun, warm * 0.32), '#3a3448', dim), mix(mix(v[1], sky, warm * 0.18), '#2a2638', dim), mix(mix(v[2], sun, warm * 0.4), '#3a3448', dim)];
    else if (Array.isArray(v)) P[k] = v.map((c, i) => mix(mix(c, i ? sun : sky, warm * (i ? 0.22 : 0.12)), '#2a2a38', dim));
    else P[k] = mix(v, '#2a2638', dim);
  }
  return P;
}

const Robot = (() => {
  const r0 = rng(901);
  // ── part outlines (control points; [x,y,1] = corner) ──
  const S = {
    torso: [[-150, -8], [-186, -118], [-178, -232], [-122, -298], [-20, -322], [88, -308], [158, -244], [176, -132], [142, -24], [62, 10], [-64, 10]],
    torsoSide: [[96, -300], [150, -250], [172, -140], [140, -26], [80, 4], [112, -140]],
    pelvis: [[-150, -6, 1], [150, -6, 1], [170, 40], [148, 86], [40, 98], [-40, 98], [-156, 86], [-172, 40]],
    cod: [[-46, 6, 1], [46, 6, 1], [40, 84], [0, 100], [-40, 84]],
    dome: [[-80, -44, 1], [-74, -92], [-34, -128], [22, -132], [66, -108], [86, -66], [88, -44, 1]],
    brim: [[-96, -50], [-60, -62], [0, -64], [60, -60], [92, -50], [84, -36], [30, -34], [-40, -34], [-92, -38]],
    face: [[-74, -40, 1], [70, -40, 1], [66, 0], [40, 18], [-30, 20], [-70, 4]],
    cheek: [[46, -40, 1], [90, -42, 1], [92, -6], [70, 14], [44, 16]],
    upperArm: [[-38, 0], [38, 0], [42, 140], [30, 160], [-30, 162], [-38, 145]],
    pauldron: [[-88, 40, 1], [-94, -6], [-62, -60], [-4, -80], [56, -66], [92, -14], [90, 40, 1], [40, 52], [-40, 52]],
    pauldronLip: [[-92, 20, 1], [92, 20, 1], [90, 42], [40, 54], [-40, 54], [-90, 42]],
    forearm: [[-42, 0], [42, 0], [64, 160, 1], [64, 214], [0, 222], [-62, 214], [-60, 160, 1]],
    cuff: [[-62, 160, 1], [64, 160, 1], [66, 214], [0, 224], [-64, 214]],
    palm: [[-54, -6], [54, -6], [60, 54], [30, 66], [-30, 66], [-56, 54]],
    thigh: [[-56, 0], [56, 0], [62, 160], [40, 178], [-40, 178], [-60, 160]],
    thighPlate: [[-44, 18], [40, 14], [46, 140], [0, 156], [-46, 140]],
    shin: [[-56, 0], [56, 0], [80, 180, 1], [76, 228], [-74, 228], [-80, 180, 1]],
    shinPlate: [[-40, 26], [36, 24], [56, 168], [0, 182], [-56, 170]],
    foot: [[-96, -8], [70, -14], [124, 22], [132, 62, 1], [-104, 62, 1], [-112, 24]],
    toe: [[60, -10], [124, 22], [132, 62, 1], [70, 62, 1], [56, 24]],
    pod: [[-36, 40, 1], [-40, -60], [-26, -110], [0, -122], [26, -110], [40, -60], [36, 40, 1]],
    podBack: [[-46, 100, 1], [-50, -40], [-36, -100], [0, -116], [36, -100], [50, -40], [46, 100, 1]],
    torsoBack: [[-176, -10], [-196, -130], [-176, -250], [-110, -310], [0, -330], [110, -310], [176, -250], [196, -130], [176, -10], [80, 16], [-80, 16]],
    domeBack: [[-86, -30, 1], [-80, -90], [-40, -128], [0, -134], [40, -128], [80, -90], [86, -30, 1], [40, -20], [-40, -20]],
  };
  // weathering per part, generated once in part-local coords
  function chips(bounds, n, seed, sizes = [3, 14]) {
    const r = rng(seed), out = [];
    for (let i = 0; i < n; i++) {
      const x = lerp(bounds[0], bounds[2], r()), y = lerp(bounds[1], bounds[3], r()), s = lerp(sizes[0], sizes[1], r() ** 2);
      const pts = []; const k = 5 + ((r() * 4) | 0);
      for (let j = 0; j < k; j++) { const a = (j / k) * 6.283 + r() * 0.5, d = s * (0.45 + r() * 0.75); pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d * (0.6 + r() * 0.5)]); }
      out.push({ pts, col: r() < 0.55 ? 'rust' : r() < 0.6 ? 'primer' : 'rust2', streak: r() < 0.25 ? s * (2 + r() * 5) : 0 });
    }
    return out;
  }
  const W = {
    torso: chips([-180, -320, 175, 8], 46, 11), pelvis: chips([-170, -5, 170, 98], 16, 12), dome: chips([-88, -132, 88, -40], 16, 13),
    upperArm: chips([-40, 0, 42, 160], 10, 14), pauldron: chips([-92, -80, 92, 52], 22, 15), forearm: chips([-62, 0, 64, 222], 18, 16),
    thigh: chips([-60, 0, 62, 178], 12, 17), shin: chips([-80, 0, 80, 228], 20, 18), foot: chips([-110, -14, 132, 62], 12, 19),
    palm: chips([-56, -6, 60, 66], 6, 20), torsoBack: chips([-196, -330, 196, 16], 50, 21), pod: chips([-40, -122, 40, 40], 8, 22),
  };
  // moss clumps in part-local coords: [x, y, size, lumps, flowers, fallsAt]  (fallsAt: seconds into the rise, or 0 = stays)
  function clumps(spec, seed) {
    const r = rng(seed);
    return spec.map(([x, y, s, n, fl, fall]) => {
      const lumps = []; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = s * Math.sqrt(r()) * 0.9; lumps.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.55 - r() * s * 0.25, s * (0.32 + r() * 0.3)]); }
      lumps.sort((a, b) => a[1] - b[1]);
      const flowers = []; for (let i = 0; i < fl; i++) { const L = lumps[(r() * lumps.length) | 0]; flowers.push([L[0] + (r() - 0.5) * L[2], L[1] - L[2] * (0.5 + r() * 0.4), r() < 0.7 ? '#fbf6ec' : r() < 0.5 ? '#f3d36a' : '#c9b8e8']); }
      const blades = []; for (let i = 0; i < n * 0.8; i++) { const L = lumps[(r() * lumps.length) | 0]; blades.push([L[0] + (r() - 0.5) * L[2] * 1.4, L[1] - L[2] * 0.4, s * (0.35 + r() * 0.5), (r() - 0.5) * 0.7]); }
      return { x, y, s, lumps, flowers, blades, fall: fall || 0, seed: (r() * 1e6) | 0 };
    });
  }
  const MOSS = {
    head: clumps([[-30, -118, 34, 9, 2, 0], [36, -118, 26, 7, 1, 3.6], [74, -78, 18, 5, 0, 2.2]], 31),
    torso: clumps([[-150, -250, 40, 10, 2, 1.2], [-110, -296, 34, 9, 1, 0], [120, -282, 34, 8, 2, 1.5], [158, -200, 22, 6, 0, 2.6], [-178, -150, 26, 7, 1, 2.0], [60, -310, 22, 6, 1, 3.0], [-140, -40, 26, 7, 1, 1.0], [130, -60, 22, 6, 0, 1.8]], 32),
    pauldronF: clumps([[-30, -64, 46, 13, 3, 0], [40, -62, 34, 9, 2, 0], [-80, -20, 24, 6, 1, 1.4], [70, -30, 22, 6, 0, 2.4]], 33),
    pauldronN: clumps([[-20, -70, 40, 11, 3, 0], [44, -58, 32, 9, 2, 2.8], [-74, -30, 26, 7, 1, 1.6], [84, -10, 18, 5, 0, 1.9]], 34),
    forearmF: clumps([[-30, 30, 28, 8, 1, 1.3], [40, 120, 22, 6, 1, 2.1]], 35),
    forearmN: clumps([[30, 36, 30, 8, 2, 1.7], [-30, 140, 24, 6, 1, 2.5]], 36),
    thighF: clumps([[0, 10, 44, 12, 3, 1.1], [-30, 100, 26, 7, 1, 1.9]], 37),
    thighN: clumps([[10, 6, 46, 12, 2, 1.0], [30, 110, 24, 6, 1, 2.2]], 38),
    pelvis: clumps([[-120, 20, 30, 8, 1, 1.5], [120, 30, 26, 7, 1, 2.1]], 39),
    shinF: clumps([[-40, 200, 30, 8, 2, 0]], 40), shinN: clumps([[50, 196, 34, 9, 2, 0]], 41),
    footF: clumps([[0, -6, 40, 10, 2, 0]], 42), footN: clumps([[-20, -10, 44, 11, 3, 0]], 43),
    torsoBack: clumps([[-130, -280, 46, 12, 2, 0], [100, -300, 40, 10, 1, 0], [-170, -160, 30, 8, 1, 0], [150, -120, 30, 7, 1, 0], [0, -330, 30, 8, 1, 0]], 44),
  };
  // hanging vines: anchor in part-local, length, leaves
  const VINES = {
    pauldronF: [[-70, 40, 150, 1], [-20, 50, 90, 2], [60, 46, 120, 3]], pauldronN: [[-60, 48, 120, 4], [70, 44, 170, 5]],
    torso: [[-160, -60, 110, 6], [150, -100, 140, 7], [-40, -10, 80, 8]], forearmF: [[50, 214, 90, 9]], forearmN: [[-50, 214, 110, 10]],
    head: [[-86, -46, 60, 11], [80, -44, 46, 12]], torsoBack: [[-180, -100, 170, 13], [-60, -10, 120, 14], [160, -60, 150, 15], [40, -20, 90, 16]],
  };

  // ── drawing helpers (in part-local space; L = light dir in local space) ──
  function panel(g, ctrl, mat, D, opts = {}) {
    const pts = outline(ctrl), P = D.pal[mat];
    const p = cel(g, pts, P[0], P[1], P[2], D.L, opts.s ?? 18, opts.h ?? 7);
    if (opts.chips) weather(g, p, opts.chips, D);
    if (opts.after) { g.save(); g.clip(p); opts.after(p); g.restore(); }
    if (opts.ink !== false) ink(g, pts, (opts.lw ?? 4.2) * D.lw, D.ink, opts.seed ?? ctrl.length * 7 + 3, true);
    return p;
  }
  function carpet(g, clipPath, seed, bounds, n, D, mossT, fallAt = 0) {
    if (fallAt && mossT >= fallAt) return;
    const r = rng(seed), M = D.pal.moss;
    g.save(); g.clip(clipPath);
    const pts = []; for (let i = 0; i < n; i++) pts.push([lerp(bounds[0], bounds[2], r()), lerp(bounds[1], bounds[3], r() ** 1.6), 10 + r() * 22]);
    for (const [x, y, s] of pts) blob(g, x, y, s * 1.25, s * 0.7, M[0], rng(x * 9 + y), 9, 0.5);
    for (const [x, y, s] of pts) blob(g, x, y, s, s * 0.55, M[1], rng(x * 9 + y), 9, 0.5);
    for (const [x, y, s] of pts) blob(g, x + D.L[0] * s * 0.35, y + D.L[1] * s * 0.35, s * 0.7, s * 0.36, M[2], rng(x + y * 3), 9, 0.5);
    g.restore();
  }
  function weather(g, clipPath, list, D) {
    g.save(); g.clip(clipPath);
    for (const c of list) {
      g.fillStyle = D.pal[c.col]; g.beginPath(); g.moveTo(...c.pts[0]); for (const q of c.pts) g.lineTo(q[0], q[1]); g.closePath(); g.fill();
      if (c.streak) { const [x, y] = c.pts[0]; g.fillStyle = rgba(D.pal.rust, 0.55); g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 3, y); g.lineTo(x + 0.8, y + c.streak); g.closePath(); g.fill(); }
    }
    g.restore();
  }
  function seam(g, pts, D, w = 2.2, seed = 5) { ink(g, spline(pts, false, 6), w * D.lw, D.ink, seed, false, 0.25); }
  function rivets(g, pts, D, s = 4) {
    for (const [x, y] of pts) { g.fillStyle = D.ink; g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill(); g.fillStyle = D.pal.cream[2]; g.beginPath(); g.arc(x + D.L[0] * s * 0.4, y + D.L[1] * s * 0.4, s * 0.45, 0, 6.283); g.fill(); }
  }
  function along(a, b, n) { return Array.from({ length: n }, (_, i) => [lerp(a[0], b[0], (i + 0.5) / n), lerp(a[1], b[1], (i + 0.5) / n)]); }
  function stripeBand(g, clipPath, y0, y1, bow, D, x0 = -260, x1 = 260) {
    g.save(); g.clip(clipPath);
    const P = D.pal.stripe, band = [];
    for (let i = 0; i <= 12; i++) { const x = lerp(x0, x1, i / 12); band.push([x, y0 - bow * Math.sin(Math.PI * i / 12)]); }
    for (let i = 12; i >= 0; i--) { const x = lerp(x0, x1, i / 12); band.push([x, y1 - bow * Math.sin(Math.PI * i / 12)]); }
    const bp = cel(g, band, P[0], P[1], P[2], D.L, 10, 0);
    // the paint is old: worn through in patches
    const r = rng(Math.round(y0 * 7 + x0)); g.fillStyle = D.pal.cream[1];
    for (let i = 0; i < 9; i++) blob(g, lerp(x0, x1, r()), lerp(y0, y1, r()) - bow * 0.6, 6 + r() * 16, 3 + r() * 6, null, r, 7, 0.7);
    g.restore();
  }
  function mossClumps(g, list, D, mossT) {
    const M = D.pal.moss;
    for (const c of list) {
      if (c.fall && mossT >= c.fall) continue;
      const lw = 2.2 * D.lw;
      for (const [x, y, s] of c.lumps) { const r = rng(c.seed + x); blob(g, x, y, s * 1.15 + lw, s * 0.62 + lw, M[0], r, 11, 0.42); }
      for (const [x, y, s] of c.lumps) { const r = rng(c.seed + x); blob(g, x, y, s * 1.15, s * 0.62, M[1], r, 11, 0.42); }
      for (const [x, y, s] of c.lumps) { const r = rng(c.seed + y); blob(g, x + D.L[0] * s * 0.32, y + D.L[1] * s * 0.3, s * 0.85, s * 0.42, M[2], r, 11, 0.45); }
      for (const [x, y, s] of c.lumps) { const r = rng(c.seed + x + y); if (r() < 0.6) blob(g, x + D.L[0] * s * 0.55, y + D.L[1] * s * 0.45, s * 0.4, s * 0.16, M[3], r, 7, 0.5); }
      // the texture of moss: tiny shadowed dots and lit flecks, and a leafy fringe on the rim
      for (const [x, y, s] of c.lumps) { const r = rng(c.seed * 3 + x); for (let k = 0; k < 9; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * s * 0.9; const lit = Math.cos(a) * D.L[0] + Math.sin(a) * D.L[1] > 0; g.fillStyle = lit ? M[3] : M[0]; g.globalAlpha = lit ? 0.8 : 0.5; g.beginPath(); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, s * 0.09, s * 0.06, a, 0, 6.283); g.fill(); } g.globalAlpha = 1;
        for (let k = 0; k < 5; k++) { const a = Math.PI * (0.1 + r() * 0.8), px = x + Math.cos(a) * s * 1.12, py = y + Math.sin(a) * s * 0.6; g.fillStyle = M[1]; g.beginPath(); g.ellipse(px, py + s * 0.06, s * 0.1, s * 0.16, a - 1.57, 0, 6.283); g.fill(); } }
      // grass blades and flowers poking out
      g.lineCap = 'round';
      for (const [x, y, h, a] of c.blades) {
        const sw = Math.sin(D.t * 1.7 + x * 0.05) * 0.08 * D.wind;
        ink(g, spline([[x, y], [x + Math.sin(a + sw) * h * 0.5, y - h * 0.55], [x + Math.sin(a + sw) * h * 1.1, y - h]], false, 4), 3.2 * D.lw, M[0], (x * 13) | 0, false, 0.5);
      }
      for (const [x, y, col] of c.flowers) {
        g.fillStyle = M[0]; g.beginPath(); g.arc(x, y, 5.2, 0, 6.283); g.fill();
        g.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.beginPath(); g.arc(x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, 2.3, 0, 6.283); g.fill(); }
        g.fillStyle = '#e8b448'; g.beginPath(); g.arc(x, y, 1.5, 0, 6.283); g.fill();
      }
    }
  }
  function vines(g, list, D, ang, mossT) {
    const M = D.pal.moss;
    for (const [x, y, len, sd] of list) {
      const shed = D.vineShed ? clamp((mossT - 0.6 - (sd % 5) * 0.35) / 1.2) : 0;   // vines tear and drop during the rise
      const L = len * (1 - shed);
      if (L < 6) continue;
      // hang toward world-down: local direction of gravity
      const gx = Math.sin(ang), gy = Math.cos(ang);
      const sw = (Math.sin(D.t * 1.3 + sd) * 0.12 + D.swing) * D.wind;
      const pts = []; for (let i = 0; i <= 6; i++) { const u = i / 6, bend = Math.sin(u * 3.1) * 10 * Math.sin(sd), s = u * L; pts.push([x + gx * s + (gy * (sw * s * u + bend)), y + gy * s - gx * (sw * s * u + bend)]); }
      const sp = spline(pts, false, 4);
      ink(g, sp, 5 * D.lw, M[0], sd, false, 0.15);
      ink(g, sp, 2.4 * D.lw, M[1], sd + 1, false, 0.15);
      const r = rng(sd * 31);
      for (let i = 3; i < sp.length; i += 3) {
        const [px, py] = sp[i], side = i % 6 ? 1 : -1, a = Math.atan2(gy, gx) + side * (0.9 + r() * 0.4);
        const lx = px + Math.cos(a) * 9, ly = py + Math.sin(a) * 9;
        g.save(); g.translate(lx, ly); g.rotate(a);
        g.fillStyle = M[0]; g.beginPath(); g.ellipse(0, 0, 9.5, 5.5, 0, 0, 6.283); g.fill();
        g.fillStyle = r() < 0.5 ? M[2] : M[1]; g.beginPath(); g.ellipse(0, -0.5, 7.5, 3.8, 0, 0, 6.283); g.fill();
        g.restore();
      }
    }
  }
  function sapling(g, D, mossT) {   // the young tree that grew out of the far shoulder
    const W = D.pal.wood, M = D.pal.moss, sw = Math.sin(D.t * 0.9) * 4 * D.wind + D.swing * 30 * D.wind;
    const trunk = spline([[-6, -60], [-14, -130], [2, -200], [-6 + sw * 0.4, -270], [sw, -320]], false, 6);
    ink(g, trunk, 22 * D.lw, D.ink, 77, false, 0.6); ink(g, trunk, 15 * D.lw, W[0], 78, false, 0.6);
    ink(g, spline([[-6, -60], [-12, -140], [0, -220]], false, 5), 5 * D.lw, W[2], 79, false, 0.5);
    for (const [x0, y0, x1, y1] of [[-8, -180, -64 + sw * 0.5, -236], [-2, -230, 52 + sw * 0.7, -282], [-6, -150, 40 + sw * 0.4, -176]]) ink(g, spline([[x0, y0], [lerp(x0, x1, 0.5), lerp(y0, y1, 0.6) + 6], [x1, y1]], false, 4), 8 * D.lw, W[1], x1 | 0, false, 0.5);
    // roots gripping the pauldron
    for (const [x1, y1] of [[-60, -20], [52, -10], [-20, 6]]) ink(g, spline([[-6, -66], [x1 * 0.5, -40], [x1, y1]], false, 4), 9 * D.lw, W[1], (x1 * 3) | 0, false, 0.4);
    const crown = [[-60 + sw * 0.5, -250, 52], [40 + sw * 0.7, -300, 58], [-10 + sw, -350, 62], [64 + sw * 0.6, -236, 40], [-70 + sw * 0.6, -310, 40], [10 + sw * 0.8, -270, 50]];
    const r = rng(81);
    const leaves = crown.flatMap(([x, y, s]) => Array.from({ length: 7 }, () => [x + (r() - 0.5) * s * 1.3, y + (r() - 0.5) * s * 0.9, s * (0.32 + r() * 0.22)]));
    for (const [x, y, s] of leaves) { const q = rng(x * 3 + y); blob(g, x, y, s + 2.4 * D.lw, s * 0.8 + 2.4 * D.lw, M[0], q, 9, 0.35); }
    for (const [x, y, s] of leaves) { const q = rng(x * 3 + y); blob(g, x, y, s, s * 0.8, mix(M[1], '#3f6f55', 0.3), q, 9, 0.35); }
    for (const [x, y, s] of leaves) { const q = rng(x + y * 5); blob(g, x + D.L[0] * s * 0.32, y + D.L[1] * s * 0.32, s * 0.72, s * 0.55, M[2], q, 9, 0.4); }
    for (const [x, y, s] of leaves) { const q = rng(x * 7 + y); if (q() < 0.6) blob(g, x + D.L[0] * s * 0.55, y + D.L[1] * s * 0.55, s * 0.3, s * 0.2, M[3], q, 7, 0.4); }
  }

  // ── individual parts ──
  const parts = {
    head(g, D) {
      // antenna (a perch)
      seam(g, [[18, -128], [20, -150], [22, -168]], D, 7, 3); seam(g, [[18, -128], [20, -150], [22, -168]], { ...D, ink: D.pal.metal[0], lw: D.lw * 0.6 }, 7, 4);
      g.fillStyle = D.ink; g.beginPath(); g.arc(22, -172, 9 * D.lw ** 0.3, 0, 6.283); g.fill(); g.fillStyle = D.pal.stripe[0]; g.beginPath(); g.arc(22, -172, 6, 0, 6.283); g.fill();
      const dome = panel(g, S.dome, 'cream', D, { chips: W.dome, s: 22, h: 7, after: p => { stripeBand(g, p, -112, -96, -4, D, -10, 30); carpet(g, p, 341, [-80, -134, 60, -96], 8, D, D.mossT); } });
      seam(g, [[-60, -104], [-10, -126], [56, -114]], D, 1.8, 8);
      rivets(g, along([-70, -60], [80, -58], 9), D, 3.4);
      // the face recess, eyes behind it
      const face = panel(g, S.face, 'metal', D, { s: 8, h: 0, lw: 3.6 });
      g.save(); g.clip(face);
      g.fillStyle = D.pal.metal[1]; g.fillRect(-90, -42, 180, 16);   // brim's shadow on the face
      for (const [ex, ey, rx, ry] of [[-34, -16, 17, 17], [14, -18, 12.5, 15]]) {
        g.fillStyle = D.ink; g.beginPath(); g.ellipse(ex, ey, rx + 4, ry + 4, 0, 0, 6.283); g.fill();
        const on = D.eyes;
        g.fillStyle = on > 0.02 ? mix(D.pal.glass[0], '#a8f4ff', on) : D.pal.glass[0]; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, 6.283); g.fill();
        if (on > 0.02) { g.fillStyle = mix(D.pal.glass[0], '#f2feff', on); g.beginPath(); g.ellipse(ex - 1, ey + 1, rx * 0.5, ry * 0.5, 0, 0, 6.283); g.fill(); }
        else { g.fillStyle = D.pal.glass[2]; g.beginPath(); g.ellipse(ex + rx * 0.35, ey - ry * 0.35, rx * 0.3, ry * 0.22, -0.6, 0, 6.283); g.fill(); }
        // the lid: a heavy shutter that sits low while it sleeps
        const lid = D.lid; if (lid > 0) { g.fillStyle = D.pal.metal[0]; g.fillRect(ex - rx - 5, ey - ry - 6, rx * 2 + 10, (ry * 2 + 6) * lid + 2); ink(g, [[ex - rx - 5, ey - ry - 6 + (ry * 2 + 6) * lid + 2], [ex + rx + 5, ey - ry - 6 + (ry * 2 + 6) * lid + 2]], 3 * D.lw, D.ink, ex | 0, false, 0.2); }
      }
      // mouth grille
      for (let i = 0; i < 3; i++) seam(g, [[-36, 2 + i * 5], [-4, 3 + i * 5]], D, 2, 20 + i);
      g.restore();
      panel(g, S.cheek, 'cream', D, { s: 10, h: 5, lw: 3.6 });
      g.fillStyle = D.ink; g.beginPath(); g.arc(68, -14, 17, 0, 6.283); g.fill();
      cel(g, ellipsePts(68, -14, 13, 13, 12), D.pal.metal[0], D.pal.metal[1], D.pal.metal[2], D.L, 4, 2);
      g.fillStyle = D.ink; g.beginPath(); g.arc(68, -14, 4, 0, 6.283); g.fill();
      panel(g, S.brim, 'paint', D, { s: 6, h: 3, lw: 4 });
      mossClumps(g, MOSS.head, D, D.mossT);
      vines(g, VINES.head, D, D.ang, D.mossT);
    },
    torso(g, D) {
      const body = panel(g, S.torso, 'paint', D, { s: 64, h: 12, chips: W.torso, after: p => {
        cel(g, outline(S.torsoSide), D.pal.paint[2], D.pal.paint[0], null, D.L, 10, 0);
        stripeBand(g, p, -246, -214, 16, D);
        // the plating seams and ribs
        g.fillStyle = rgba(D.pal.paint[1], 0.9); g.fillRect(-200, -52, 400, 8);
        carpet(g, p, 301, [-190, -320, 40, -200], 16, D, D.mossT, 1.4); carpet(g, p, 302, [60, -320, 180, -230], 9, D, D.mossT, 2.0);
        carpet(g, p, 303, [-190, -120, -100, 10], 7, D, D.mossT, 1.1);
      } });
      seam(g, [[96, -300], [146, -200], [150, -120], [112, -40], [80, 4]], D, 2.6, 30);
      seam(g, [[-172, -150], [-60, -136], [40, -134], [168, -150]], D, 1.8, 31);
      seam(g, [[-150, -58], [0, -46], [150, -58]], D, 2.2, 32); seam(g, [[-140, -34], [0, -22], [140, -34]], D, 1.6, 33);
      rivets(g, along([-160, -142], [160, -140], 13), D, 3.6);
      rivets(g, [[120, -270], [140, -230], [152, -186], [150, -100], [130, -60]], D, 3.6);
      // collar socket
      cel(g, ellipsePts(-14, -300, 66, 20, 16), D.pal.metal[1], D.pal.metal[1], null, D.L, null);
      ink(g, spline(ellipsePts(-14, -300, 66, 20, 16), true), 3.6 * D.lw, D.ink, 34, true);
      // the chest port — the heart that wakes
      const cx = -34, cy = -176, R = 54;
      g.fillStyle = D.ink; g.beginPath(); g.arc(cx, cy, R + 6, 0, 6.283); g.fill();
      cel(g, ellipsePts(cx, cy, R, R, 24, 0, 0.02, 9), D.pal.cream[0], D.pal.cream[1], D.pal.cream[2], D.L, 8, 4);
      g.fillStyle = D.ink; g.beginPath(); g.arc(cx, cy, R - 12, 0, 6.283); g.fill();
      const on = D.core;
      g.fillStyle = mix(D.pal.glass[0], '#7ee6ee', on * 0.85); g.beginPath(); g.arc(cx, cy, R - 15, 0, 6.283); g.fill();
      if (on > 0.02) {
        g.fillStyle = mix(D.pal.glass[0], '#dffcff', on); g.beginPath(); g.arc(cx + 2, cy + 2, (R - 15) * (0.45 + 0.2 * on), 0, 6.283); g.fill();
      } else { g.fillStyle = D.pal.glass[2]; g.beginPath(); g.ellipse(cx + 14, cy - 16, 12, 7, -0.7, 0, 6.283); g.fill(); }
      g.lineCap = 'round';
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.26; ink(g, [[cx + Math.cos(a) * 9, cy + Math.sin(a) * 9], [cx + Math.cos(a) * (R - 14), cy + Math.sin(a) * (R - 14)]], 5.6 * D.lw, D.ink, 40 + i, false, 0.1); }
      g.fillStyle = D.ink; g.beginPath(); g.arc(cx, cy, 11, 0, 6.283); g.fill();
      rivets(g, Array.from({ length: 10 }, (_, i) => [cx + Math.cos(i * 0.628) * (R - 6), cy + Math.sin(i * 0.628) * (R - 6)]), D, 2.6);
      mossClumps(g, MOSS.torso, D, D.mossT);
      vines(g, VINES.torso, D, D.ang, D.mossT);
    },
    torsoBack(g, D) {
      const body = panel(g, S.torsoBack, 'paint', D, { s: 26, h: 10, chips: W.torsoBack, after: p => { stripeBand(g, p, -226, -196, 10, D); } });
      seam(g, [[0, -320], [6, -170], [0, -10]], D, 2.4, 50);
      seam(g, [[-186, -120], [0, -104], [186, -120]], D, 1.8, 51);
      rivets(g, along([-170, -116], [170, -116], 15), D, 3.6);
      // the two engine nacelles on its back
      for (const ox of [-92, 92]) {
        g.save(); g.translate(ox, -150);
        panel(g, S.podBack, 'metal', D, { s: 14, h: 6, chips: W.pod });
        cel(g, ellipsePts(0, 100, 46, 16, 16), D.pal.metal[1], D.pal.metal[1], null, D.L, null);
        g.fillStyle = D.ink; g.beginPath(); g.ellipse(0, 102, 34, 11, 0, 0, 6.283); g.fill();
        const f = D.jet; if (f > 0) { g.fillStyle = mix('#5a3a2a', '#fff4c8', f); g.beginPath(); g.ellipse(0, 102, 30 * (0.6 + 0.4 * f), 9, 0, 0, 6.283); g.fill(); }
        ink(g, spline(ellipsePts(0, 100, 46, 16, 16), true), 3.4 * D.lw, D.ink, 52, true);
        for (const y of [-60, 10, 60]) seam(g, [[-48, y], [0, y + 8], [48, y]], D, 1.8, 53 + y);
        g.restore();
      }
      mossClumps(g, MOSS.torsoBack, D, D.mossT);
      vines(g, VINES.torsoBack, D, D.ang, D.mossT);
    },
    pods(g, D) {   // tops of the nacelles, peeking over the shoulders from the front
      for (const [ox, oy] of [[-86, -318], [74, -328]]) { g.save(); g.translate(ox, oy); panel(g, S.pod, 'metal', D, { s: 10, h: 5, chips: W.pod, lw: 3.6 }); seam(g, [[-36, -50], [0, -42], [36, -50]], D, 1.8, ox | 0); g.restore(); }
    },
    pelvis(g, D) {
      panel(g, S.pelvis, 'metal', D, { s: 14, h: 4, chips: W.pelvis });
      panel(g, S.cod, 'cream', D, { s: 10, h: 4 });
      seam(g, [[-150, 40], [-60, 48], [60, 48], [150, 40]], D, 1.8, 60);
      mossClumps(g, MOSS.pelvis, D, D.mossT);
    },
    upperArm(g, D) {
      panel(g, S.upperArm, 'metal', D, { s: 22, h: 5, chips: W.upperArm });
      for (const y of [40, 80, 120]) seam(g, [[-38, y], [0, y + 6], [40, y]], D, 1.6, y);
      g.fillStyle = D.ink; g.beginPath(); g.arc(0, 172, 50, 0, 6.283); g.fill();
      cel(g, ellipsePts(0, 172, 45, 45, 16), D.pal.metal[0], D.pal.metal[1], D.pal.metal[2], D.L, 12, 6);
    },
    pauldron(g, D, side) {
      panel(g, S.pauldron, 'paint', D, { s: 30, h: 9, chips: W.pauldron, after: p => { stripeBand(g, p, -34, -12, 10, D); carpet(g, p, side === 'F' ? 311 : 312, [-94, -82, 94, -10], 14, D, D.mossT); } });
      panel(g, S.pauldronLip, 'cream', D, { s: 6, h: 3, lw: 3.4 });
      rivets(g, along([-84, 36], [84, 36], 9), D, 3.4);
      if (side === 'F' && D.tree) sapling(g, D, D.mossT);
      mossClumps(g, side === 'F' ? MOSS.pauldronF : MOSS.pauldronN, D, D.mossT);
      vines(g, side === 'F' ? VINES.pauldronF : VINES.pauldronN, D, D.ang, D.mossT);
    },
    forearm(g, D, side) {
      panel(g, S.forearm, 'paint', D, { s: 26, h: 8, chips: W.forearm, after: p => carpet(g, p, side === 'F' ? 321 : 322, [-60, 0, 60, 90], 7, D, D.mossT, 1.5) });
      panel(g, S.cuff, 'cream', D, { s: 8, h: 4, lw: 3.6, after: p => stripeBand(g, p, 178, 194, -4, D) });
      seam(g, [[-6, 6], [-2, 90], [4, 160]], D, 1.6, 70);
      rivets(g, along([-56, 168], [58, 168], 7), D, 3);
      mossClumps(g, side === 'F' ? MOSS.forearmF : MOSS.forearmN, D, D.mossT);
      vines(g, side === 'F' ? VINES.forearmF : VINES.forearmN, D, D.ang, D.mossT);
    },
    hand(g, D, side) {
      const c = D.curl ?? 0.4;
      // three thick fingers and a thumb, knuckle-segmented
      const fingers = [[-34, 1.0], [0, 1.08], [34, 0.96]];
      for (const [fx, k] of fingers) {
        const len = 70 * k, bend = c * 0.9;
        const f = [[fx - 15, 54], [fx + 15, 54], [fx + 15 + bend * 10, 54 + len * 0.55], [fx + 12 + bend * 20, 54 + len * (1 - bend * 0.3)], [fx + bend * 18, 58 + len * (1.04 - bend * 0.3)], [fx - 13 + bend * 14, 54 + len * (1 - bend * 0.3)], [fx - 15 + bend * 6, 54 + len * 0.5]];
        panel(g, f, 'metal', D, { s: 8, h: 4, lw: 3.4, seed: fx + 99 });
        seam(g, [[fx - 14 + bend * 8, 54 + len * 0.5], [fx + 14 + bend * 10, 54 + len * 0.52]], D, 1.6, fx + 7);
      }
      const th = side === 'N' ? 1 : -1;
      panel(g, [[th * 40, 10], [th * 60, 6], [th * 80, 40], [th * 76, 70], [th * 60, 72], [th * 52, 40]], 'metal', D, { s: 8, h: 3, lw: 3.4, seed: 11 });
      panel(g, S.palm, 'cream', D, { s: 10, h: 4, chips: W.palm, lw: 3.8 });
      rivets(g, [[-30, 20], [30, 20]], D, 3.4);
    },
    thigh(g, D, side) {
      panel(g, S.thigh, 'metal', D, { s: 22, h: 5, chips: W.thigh });
      panel(g, S.thighPlate, 'paint', D, { s: 22, h: 6, lw: 3.4 });
      mossClumps(g, side === 'F' ? MOSS.thighF : MOSS.thighN, D, D.mossT);
    },
    knee(g, D) {
      g.fillStyle = D.ink; g.beginPath(); g.ellipse(0, 0, 66, 60, 0, 0, 6.283); g.fill();
      const p = cel(g, ellipsePts(0, 0, 61, 55, 18, 0, 0.03, 3), D.pal.cream[0], D.pal.cream[1], D.pal.cream[2], D.L, 16, 7);
      g.save(); g.clip(p); stripeBand(g, p, -10, 8, 4, D, -70, 70); g.restore();
      weather(g, p, W.palm, D);
      rivets(g, [[0, -38], [-34, 18], [34, 18]], D, 3.4);
    },
    shin(g, D, side) {
      panel(g, S.shin, 'paint', D, { s: 26, h: 8, chips: W.shin, after: p => carpet(g, p, side === 'F' ? 331 : 332, [-80, 150, 80, 230], 8, D, D.mossT) });
      panel(g, S.shinPlate, 'cream', D, { s: 10, h: 5, lw: 3.4 });
      for (const y of [70, 110, 150]) seam(g, [[-46, y], [0, y + 6], [50, y]], D, 1.6, y + 3);
      mossClumps(g, side === 'F' ? MOSS.shinF : MOSS.shinN, D, D.mossT);
    },
    foot(g, D, side) {
      panel(g, S.foot, 'metal', D, { s: 12, h: 5, chips: W.foot });
      panel(g, S.toe, 'cream', D, { s: 8, h: 4, lw: 3.4 });
      seam(g, [[-100, 30], [0, 26], [60, 28]], D, 1.6, 80);
      mossClumps(g, side === 'F' ? MOSS.footF : MOSS.footN, D, D.mossT);
    },
  };

  // ── rig: pose → part matrices (robot space: ground at y=0, x centre) ──
  const LEN = { upper: 160, fore: 200, thigh: 178, shin: 222, torso: 300 };
  function rig(P, view) {
    const M = {};
    const at = (x, y, a, fs = 1) => new DOMMatrix().translate(x, y).rotate(a * 180 / Math.PI).scale(1, fs);
    const pt = (m, x, y) => { const p = m.transformPoint(new DOMPoint(x, y)); return [p.x, p.y]; };
    M.pelvis = at(P.px, P.py, P.torso * 0.35);
    M.torso = at(P.px, P.py, P.torso, P.torsoFs ?? 1);
    const neck = pt(M.torso, view === 'back' ? 0 : -14, (view === 'back' ? -318 : -306) + (P.headDy ?? 0));
    M.head = at(neck[0], neck[1], P.head).scale(1.32, 1.32);
    M.pods = M.torso;
    for (const s of ['F', 'N']) {
      const A = P['arm' + s], sh = pt(M.torso, view === 'back' ? (s === 'F' ? -186 : 186) : s === 'F' ? -182 : 170, -256);
      M['upper' + s] = at(sh[0], sh[1], A[0], A[3] ?? 1).scale(1, 160 / 172);
      M['paul' + s] = at(sh[0], sh[1], P.torso * 0.6 + A[0] * 0.25, 1);
      const el = pt(M['upper' + s], 0, 172);
      M['fore' + s] = at(el[0], el[1], A[1], A[4] ?? 1).scale(0.95, 200 / 214);
      const wr = pt(M['fore' + s], 0, 214);
      M['hand' + s] = at(wr[0], wr[1], A[2], 1);
      const Lg = P['leg' + s], hip = pt(M.pelvis, s === 'F' ? -84 : 88, 56);
      M['thigh' + s] = at(hip[0], hip[1], Lg[0], Lg[2] ?? 1);
      const kn = pt(M['thigh' + s], 0, LEN.thigh);
      M['knee' + s] = at(kn[0], kn[1], Lg[0] * 0.5, 1);
      M['shin' + s] = at(kn[0], kn[1], Lg[1], Lg[3] ?? 1);
      const an = pt(M['shin' + s], 0, LEN.shin);
      M['foot' + s] = at(an[0], an[1] - 6, Lg[4] ?? 0, Lg[5] ?? 1);
    }
    return M;
  }
  const angOf = m => Math.atan2(m.b, m.a);

  // what to draw, back to front, for a pose
  function order(P, view) {
    if (view === 'back') return [
      ['footF', 'foot', 'F'], ['footN', 'foot', 'N'], ['shinF', 'shinBack', 'F'], ['shinN', 'shinBack', 'N'],
      ['thighF', 'thigh', 'F'], ['thighN', 'thigh', 'N'], ['pelvis', 'pelvis'],
      ['upperN', 'upperArm', 'N'], ['foreN', 'forearm', 'N'], ['handN', 'handBack', 'N'],
      ['upperF', 'upperArm', 'F'], ['foreF', 'forearm', 'F'], ['handF', 'handBack', 'F'],
      ['torso', 'torsoBack'], ['head', 'headBack'], ['paulF', 'pauldron', 'F'], ['paulN', 'pauldron', 'N'],
    ];
    if (P.kneelOrder) return [
      ['shinF', 'shin', 'F'], ['footF', 'foot', 'F'], ['thighF', 'thigh', 'F'], ['kneeF', 'knee'],
      ['upperF', 'upperArm', 'F'], ['paulF', 'pauldron', 'F'], ['pelvis', 'pelvis'],
      ['shinN', 'shin', 'N'], ['footN', 'foot', 'N'], ['thighN', 'thigh', 'N'], ['kneeN', 'knee'],
      ['torso', 'torso'], ['head', 'head'], ['foreF', 'forearm', 'F'], ['handF', 'hand', 'F'],
      ['upperN', 'upperArm', 'N'], ['foreN', 'forearm', 'N'], ['handN', 'hand', 'N'], ['paulN', 'pauldron', 'N'],
    ];
    const kneel = false;
    const legs = s => kneel
      ? [['foot' + s, 'foot', s], ['shin' + s, 'shin', s], ['thigh' + s, 'thigh', s], ['knee' + s, 'knee']]
      : [['thigh' + s, 'thigh', s], ['shin' + s, 'shin', s], ['knee' + s, 'knee'], ['foot' + s, 'foot', s]];
    return [
      ['upperF', 'upperArm', 'F'], ['foreF', 'forearm', 'F'], ['handF', 'hand', 'F'], ['paulF', 'pauldron', 'F'],
      ...legs('F'), ['pelvis', 'pelvis'], ...(P.nearLegFront ? [] : legs('N')),
      ['torso', 'torso'], ['head', 'head'], ...(P.nearLegFront ? legs('N') : []),
      ['upperN', 'upperArm', 'N'], ['foreN', 'forearm', 'N'], ['handN', 'hand', 'N'], ['paulN', 'pauldron', 'N'],
    ];
  }
  parts.headBack = (g, D) => {
    g.save(); g.translate(0, 26);
    panel(g, S.domeBack, 'cream', D, { chips: W.dome, s: 22, h: 7, after: p => { stripeBand(g, p, -100, -84, -4, D, -90, 90); carpet(g, p, 351, [-80, -134, 80, -90], 8, D, D.mossT); } });
    seam(g, [[-80, -60], [0, -50], [80, -60]], D, 1.8, 90);
    seam(g, [[18, -128], [20, -150], [22, -168]], D, 7, 3); g.fillStyle = D.pal.stripe[0]; g.beginPath(); g.arc(22, -172, 6, 0, 6.283); g.fill();
    mossClumps(g, MOSS.head, D, D.mossT);
    g.restore();
  };
  parts.shinBack = (g, D, side) => {
    panel(g, S.shin, 'paint', D, { s: 26, h: 8, chips: W.shin, after: p => carpet(g, p, side === 'F' ? 361 : 362, [-80, 0, 80, 120], 9, D, D.mossT) });
    for (const y of [40, 80, 120, 160]) seam(g, [[-60, y], [0, y - 6], [66, y]], D, 1.8, y + 5);
    rivets(g, along([-50, 200], [50, 200], 5), D, 3.2);
  };
  parts.handBack = (g, D, side) => {
    parts.hand(g, D, side);
    panel(g, S.palm, 'metal', D, { s: 10, h: 4, lw: 3.8 });
    for (const x of [-34, 0, 34]) { g.fillStyle = D.ink; g.beginPath(); g.arc(x, 50, 9, 0, 6.283); g.fill(); g.fillStyle = D.pal.metal[2]; g.beginPath(); g.arc(x + 1, 48, 6, 0, 6.283); g.fill(); }
  };

  const SIL = { torso: S.torso, torsoBack: S.torsoBack, pauldron: S.pauldron, upperArm: S.upperArm, forearm: S.forearm, hand: S.palm,
    thigh: S.thigh, shin: S.shin, foot: S.foot, pelvis: S.pelvis, head: S.dome.concat(S.face.slice(2)), headBack: S.domeBack, knee: ellipsePts(0, 0, 62, 56, 14) };
  // draw the whole robot. M0: screen matrix for robot space. opts: pose + look.
  // g must be the robot's own layer: cast shadows land only on what is already drawn.
  function draw(g, M0, P, o) {
    if (o.view === 'back') M0 = M0.scale(-1, 1);
    const M = rig(P, o.view), L = o.light || [0.55, -0.83];
    const D = { pal: o.pal, ink: o.ink || INK, lw: o.lw || 1, t: o.t || 0, wind: o.wind ?? 1, swing: o.swing || 0, mossT: o.mossT ?? -1, eyes: o.eyes || 0, core: o.core || 0, lid: P.lid ?? 0, jet: o.jet || 0, tree: o.tree !== false, vineShed: !!o.vineShed, curl: P.curl };
    for (const [key, fn, side] of order(P, o.view)) {
      const m = M[key]; if (!m) continue;
      const full = M0.multiply(m), inv = full.inverse();
      const lx = inv.a * L[0] + inv.c * L[1], ly = inv.b * L[0] + inv.d * L[1], ll = Math.hypot(lx, ly) || 1;
      D.L = [lx / ll, ly / ll];
      // world-down in local space, for vines
      D.ang = Math.atan2(inv.c, inv.d);
      if (SIL[fn] && o.cast !== false) {
        const k = o.castLen ?? 26;
        g.save(); g.setTransform(M0.translate(-L[0] * k, -L[1] * k).multiply(m)); g.globalCompositeOperation = 'source-atop';
        g.fillStyle = o.castCol || 'rgba(52,40,78,0.34)'; g.fill(pathOf(outline(SIL[fn]))); g.restore();
      }
      g.save(); g.setTransform(M0.multiply(m)); parts[fn](g, D, side); g.restore();
    }
  }
  // where a local point of a part is, in robot space, for a pose (for debris that falls off it)
  function worldPoint(P, key, x, y, view) { const p = rig(P, view)[key].transformPoint(new DOMPoint(x, y)); return [p.x, p.y]; }
  return { draw, rig, worldPoint, MOSS, parts, S };
})();

// ── key poses (absolute angles in radians; 0 = limb hanging straight down, torso upright) ──
const D2R = Math.PI / 180;
const POSES = {
  // knelt for a century like a resting knight: near knee up, far knee sunk in the soil, head bowed,
  // near hand on the raised knee, far knuckles in the moss
  kneel: { px: 0, py: -272, torso: -10 * D2R, torsoFs: 0.97, head: -20 * D2R, headDy: 16, lid: 1, kneelOrder: true,
    armF: [6 * D2R, 62 * D2R, 16 * D2R], armN: [-6 * D2R, 2 * D2R, 8 * D2R],
    legF: [90 * D2R, 0, 0.72, 0.74, 0, 1], legN: [-4 * D2R, -100 * D2R, 0.9, 0.4, -60 * D2R, 0.35], curl: 0.25 },
  // the groan: settles lower before the effort
  sink: { px: 4, py: -262, torso: -15 * D2R, torsoFs: 0.95, head: -27 * D2R, headDy: 22, lid: 0.45, kneelOrder: true,
    armF: [8 * D2R, 66 * D2R, 22 * D2R], armN: [-2 * D2R, 6 * D2R, 14 * D2R],
    legF: [93 * D2R, 0, 0.72, 0.74, 0, 1], legN: [-4 * D2R, -100 * D2R, 0.9, 0.4, -60 * D2R, 0.35], curl: 0.3 },
  // pushing down on the raised knee, weight forward
  push: { px: -34, py: -296, torso: -24 * D2R, torsoFs: 0.95, head: -12 * D2R, headDy: 10, lid: 0.3, kneelOrder: true,
    armF: [14 * D2R, 24 * D2R, 30 * D2R], armN: [-4 * D2R, 10 * D2R, 20 * D2R],
    legF: [84 * D2R, -4 * D2R, 0.74, 0.76, 0, 1], legN: [-10 * D2R, -86 * D2R, 0.9, 0.6, -50 * D2R, 0.75], curl: 0.65 },
  // half-way: back knee off the ground
  rise: { px: -40, py: -384, torso: -14 * D2R, torsoFs: 0.98, head: -4 * D2R, headDy: 6, lid: 0.2,
    armF: [8 * D2R, 12 * D2R, 12 * D2R], armN: [-4 * D2R, 6 * D2R, 8 * D2R],
    legF: [42 * D2R, -6 * D2R, 0.9, 0.9, 0, 1], legN: [-14 * D2R, -40 * D2R, 0.95, 0.85, -20 * D2R, 1], curl: 0.4 },
  // standing, settling its weight
  stand: { px: 0, py: -458, torso: -2 * D2R, torsoFs: 1, head: 0, headDy: 0, lid: 0.15,
    armF: [6 * D2R, 2 * D2R, 0], armN: [-6 * D2R, -4 * D2R, -6 * D2R],
    legF: [6 * D2R, 4 * D2R, 1, 1, 0, 1], legN: [-6 * D2R, -4 * D2R, 1, 1, 0, 1], curl: 0.35 },
  // looking up at the gap in the canopy, arms opening
  look: { px: 0, py: -462, torso: 5 * D2R, torsoFs: 1, head: 24 * D2R, headDy: -4, lid: 0,
    armF: [18 * D2R, 8 * D2R, 6 * D2R], armN: [-18 * D2R, -12 * D2R, -18 * D2R],
    legF: [6 * D2R, 4 * D2R, 1, 1, 0, 1], legN: [-6 * D2R, -4 * D2R, 1, 1, 0, 1], curl: 0.2 },
  // crouch before the launch
  crouch: { px: 0, py: -404, torso: -8 * D2R, torsoFs: 0.97, head: 16 * D2R, headDy: 4, lid: 0,
    armF: [28 * D2R, 12 * D2R, 12 * D2R], armN: [-28 * D2R, -18 * D2R, -22 * D2R],
    legF: [22 * D2R, -12 * D2R, 0.9, 1, 0, 1], legN: [-22 * D2R, 12 * D2R, 0.9, 1, 0, 1], curl: 0.6 },
  // launch: arms swept back, legs trailing
  fly: { px: 0, py: -470, torso: 0, torsoFs: 1, head: 12 * D2R, headDy: -2, lid: 0,
    armF: [34 * D2R, 22 * D2R, 22 * D2R], armN: [-34 * D2R, -22 * D2R, -26 * D2R],
    legF: [6 * D2R, 14 * D2R, 1, 1, 30 * D2R, 1], legN: [-4 * D2R, 10 * D2R, 1, 1, 30 * D2R, 1], curl: 0.7 },
};
function lerpPose(A, B, k) {
  const out = {};
  for (const key of Object.keys(A)) {
    const a = A[key], b = B[key] ?? a;
    if (Array.isArray(a)) out[key] = a.map((v, i) => lerp(v, b[i] ?? v, k));
    else if (typeof a === 'number') out[key] = lerp(a, b, k);
    else out[key] = k < 0.5 ? a : b;
  }
  for (const key of Object.keys(B)) if (!(key in out)) out[key] = k < 0.5 ? A[key] : B[key];
  return out;
}
// A timed sequence of keys, each reached with its own ease; holds between.
function poseTrack(keys) {   // keys: [[time, poseName|pose, easeFn], ...]
  return t => {
    let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
    const [t0, p0] = keys[i], P0 = typeof p0 === 'string' ? POSES[p0] : p0;
    if (i === keys.length - 1) return P0;
    const [t1, p1, e] = keys[i + 1], P1 = typeof p1 === 'string' ? POSES[p1] : p1;
    return lerpPose(P0, P1, (e || ease.inOut)(clamp((t - t0) / (t1 - t0))));
  };
}
