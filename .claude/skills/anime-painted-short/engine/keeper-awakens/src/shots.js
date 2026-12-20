// ───────────────────────── the film: camera, effects, twelve shots ─────────────────────────
const on2 = t => Math.floor(t * 12) / 12, on3 = t => Math.floor(t * 8) / 8, on1 = t => Math.floor(t * 24) / 24;
const camOf = (x, y, z) => ({ x, y, z });
function layerMatrix(cam, p) {
  const cx = 960 + (cam.x - 960) * p, cy = 540 + (cam.y - 540) * p, z = cam.z ** p;
  return new DOMMatrix().translate(960 + (cam.sx || 0), 540 + (cam.sy || 0)).scale(z).translate(-cx, -cy);
}
const LM = (cam, p) => new DOMMatrix().scale(K).multiply(layerMatrix(cam, p));
function putLayer(g, L, cam, dx = 0, dy = 0, alpha = 1, p) {
  g.save(); g.setTransform(LM(cam, p ?? L.p)); g.globalAlpha = alpha; g.drawImage(L, L.wx + dx, L.wy + dy); g.restore();
}
// anime camera shake: fixed offsets on twos, decaying
function shake(t, amp, seed = 1) { const k = Math.floor(t * 12); const r = rng(k * 7 + seed); return [(r() - 0.5) * 2 * amp, (r() - 0.5) * 2 * amp]; }

// ── little hand-drawn things ──
const BIRD = { back: '#5d6f86', backS: '#3f4c66', breast: '#f0b48a', breastS: '#c98a72', belly: '#f6ead8', ink: '#2c2228', beak: '#3a2e2c' };
// a small songbird; pose: 'perch' | 'tilt' | 'look' | 'up' | 'down' | 'glide' | 'land' | 'crouch'; face = ±1
function drawBird(g, x, y, s, pose, face = 1, lw = 1) {
  g.save(); g.translate(x, y); g.scale(s * face, s);
  const I = BIRD.ink, line = (pts, w, c = I) => ink(g, spline(pts, false, 5), w * lw, c, 3, false, 0.3);
  const shape = (pts, fill, shade, w = 2.2) => { const o = spline(pts, true, 5); cel(g, o, fill, shade, null, [-0.4, -0.9], 3); ink(g, o, w * lw, I, pts.length, true); };
  const flying = pose === 'up' || pose === 'down' || pose === 'glide' || pose === 'land';
  const tilt = pose === 'tilt' ? 0.38 : pose === 'look' ? -0.5 : 0;
  // tail
  shape(flying ? [[-16, -2], [-40, -6, 1], [-42, 4, 1], [-14, 6]] : [[-12, 0], [-30, 14, 1], [-24, 20, 1], [-8, 8]], BIRD.back, BIRD.backS);
  // far wing when flying
  if (pose === 'up') shape([[-2, -6], [4, -40], [14, -46, 1], [12, -10]], BIRD.backS, BIRD.backS);
  if (pose === 'land') shape([[-4, -6], [-12, -40], [0, -44, 1], [10, -8]], BIRD.backS, BIRD.backS);
  // body
  shape([[-16, 0], [-6, -12], [10, -12], [20, -4], [18, 8], [4, 13], [-12, 8]], BIRD.belly, BIRD.breastS);
  g.save(); g.clip(pathOf(spline([[-16, 0], [-6, -12], [10, -12], [20, -4], [18, 8], [4, 13], [-12, 8]], true, 5)));
  g.fillStyle = BIRD.breast; g.beginPath(); g.ellipse(14, 2, 10, 9, 0, 0, 6.283); g.fill();
  g.fillStyle = BIRD.back; g.beginPath(); g.ellipse(-2, -12, 22, 8, -0.1, 0, 6.283); g.fill();
  g.restore(); ink(g, spline([[-16, 0], [-6, -12], [10, -12], [20, -4], [18, 8], [4, 13], [-12, 8]], true, 5), 2.2 * lw, I, 7, true);
  // head
  g.save(); g.translate(16, -12); g.rotate(tilt);
  const hd = [[-8, 2], [-6, -8], [2, -11], [9, -6], [10, 2], [2, 6]];
  shape(hd, BIRD.back, BIRD.backS);
  g.fillStyle = BIRD.breast; g.beginPath(); g.ellipse(7, 3, 4, 3, 0, 0, 6.283); g.fill();
  g.fillStyle = BIRD.beak; g.beginPath(); g.moveTo(9, -3); g.lineTo(17, -1); g.lineTo(9, 1); g.closePath(); g.fill();
  g.fillStyle = I; g.beginPath(); g.arc(4, -3, 2.2, 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(4.7, -3.8, 0.8, 0, 6.283); g.fill();
  g.restore();
  // near wing
  if (pose === 'up') shape([[-6, -6], [-14, -44], [-2, -50, 1], [10, -8]], BIRD.back, BIRD.backS);
  else if (pose === 'down') shape([[-6, -2], [-16, 30], [-6, 34, 1], [10, 0]], BIRD.back, BIRD.backS);
  else if (pose === 'glide') shape([[-8, -4], [-36, -14], [-34, -6, 1], [10, -2]], BIRD.back, BIRD.backS);
  else if (pose === 'land') shape([[-8, -6], [-26, -38], [-14, -46, 1], [10, -8]], BIRD.back, BIRD.backS);
  else shape([[-10, -6], [6, -8], [12, -2], [-4, 4], [-22, 2]], BIRD.back, BIRD.backS);
  // legs
  if (!flying || pose === 'land') { line([[2, 12], [3, 20]], 2); line([[8, 11], [10, 20]], 2); }
  g.restore();
}
// a leaf seen spinning: width follows cos(spin)
function drawLeaf(g, x, y, s, rot, spin, col, shade) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(Math.max(0.15, Math.abs(Math.cos(spin))), 1);
  const o = spline([[0, -s], [s * 0.55, -s * 0.2], [0, s], [-s * 0.55, -s * 0.2]], true, 4);
  g.fillStyle = Math.cos(spin) > 0 ? col : shade; g.beginPath(); o.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(40,40,30,0.55)'; g.lineWidth = Math.max(0.8, s * 0.08); g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s * 1.2); g.stroke();
  g.restore();
}
// a cel-drawn dust/smoke puff: two tones, eroding as it ages (anime dust dissolves in holds)
function puff(g, x, y, s, age, cols, seed) {
  const r = rng(seed), k = 1 - age;
  if (k <= 0) return;
  const lumps = Array.from({ length: 7 }, () => [x + (r() - 0.5) * s * 1.4, y + (r() - 0.5) * s * 0.7, s * (0.35 + r() * 0.35)]);
  g.save(); g.globalAlpha = Math.min(1, k * 1.6);
  for (const [px, py, ps] of lumps) blob(g, px, py, ps * (0.4 + 0.6 * k) + 3, ps * (0.36 + 0.5 * k) + 3, '#7a6656', rng(seed + px), 9, 0.4);
  for (const [px, py, ps] of lumps) blob(g, px, py, ps * (0.4 + 0.6 * k), ps * (0.36 + 0.5 * k), '#a8927a', rng(seed + px), 9, 0.4);
  for (const [px, py, ps] of lumps) blob(g, px + ps * 0.12, py - ps * 0.16, ps * (0.4 + 0.6 * k) * 0.82, ps * (0.36 + 0.5 * k) * 0.7, cols[0], rng(seed + px), 9, 0.4);
  for (const [px, py, ps] of lumps) blob(g, px + ps * 0.25, py - ps * 0.28, ps * 0.5 * k, ps * 0.32 * k, cols[1], rng(seed + py), 9, 0.4);
  g.restore();
}
// a flock of distant birds: little "m" strokes beating on twos
function flock(g, list, t, col) {
  g.fillStyle = col;
  for (const b of list) {
    const lt = t - b.t0; if (lt < 0) continue;
    const x = b.x + b.vx * lt + Math.sin(lt * 1.3 + b.ph) * 10, y = b.y + b.vy * lt + b.ay * lt * lt, s = b.s;
    const flap = Math.sin(on2(lt) * b.f + b.ph);
    g.beginPath(); g.moveTo(x - s * 1.7, y - flap * s * 0.9); g.quadraticCurveTo(x - s * 0.6, y - s * 0.35, x, y + s * 0.25);
    g.quadraticCurveTo(x + s * 0.6, y - s * 0.35, x + s * 1.7, y - flap * s * 0.9); g.quadraticCurveTo(x, y + s * 0.2, x - s * 1.7, y - flap * s * 0.9); g.fill();
  }
}
function makeFlock(n, seed, o) {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({ t0: o.t0 + r() * o.spread, x: o.x + (r() - 0.5) * o.w, y: o.y + (r() - 0.5) * o.h, vx: o.vx + (r() - 0.5) * o.vxj, vy: o.vy * (0.6 + r() * 0.6), ay: o.ay || 0, s: o.s * (0.6 + r() * 0.7), f: 14 + r() * 6, ph: r() * 6.28 }));
}
// a rotating cel jet flame: white core, yellow, orange rim — redrawn on ones
function flame(g, x, y, len, w, t, seed, a = Math.PI / 2) {
  g.save(); g.translate(x, y); g.rotate(a - Math.PI / 2);
  const r = rng(Math.floor(t * 24) * 13 + seed), j = () => 0.85 + r() * 0.3;
  const tongue = (L, W, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(-W, 0); g.quadraticCurveTo(-W * 0.9 * j(), L * 0.45, (r() - 0.5) * W * 0.4, L * j()); g.quadraticCurveTo(W * 0.9 * j(), L * 0.45, W, 0); g.closePath(); g.fill(); };
  tongue(len * 1.1, w * 1.25, 'rgba(255,170,90,0.85)'); tongue(len * 0.85, w, '#ffd36e'); tongue(len * 0.55, w * 0.62, '#fff6d8'); tongue(len * 0.25, w * 0.4, '#ffffff');
  g.restore();
}

// ── grade, shared by every shot ──
const Grade = (() => {
  let paper, bloom, bg, lb, full;
  function init() { paper = paperTexture(960, 540, 991); bloom = makeCanvas(480, 270); bg = bloom.getContext('2d'); }
  function apply(g, o = {}) {
    g.setTransform(K, 0, 0, K, 0, 0);
    bg.filter = 'blur(12px) brightness(0.8) contrast(2.2)'; bg.clearRect(0, 0, 480, 270); bg.drawImage(g.canvas, 0, 0, 480, 270); bg.filter = 'none';
    g.globalCompositeOperation = 'screen'; g.globalAlpha = o.bloom ?? 0.3; g.drawImage(bloom, 0, 0, DW, DH);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // contrast without a filter pass: a soft-light of the image's own mid-grey pushes values apart
    g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.22; g.fillStyle = '#5a4a40'; g.fillRect(0, DH * 0.55, DW, DH * 0.45);
    g.globalCompositeOperation = 'soft-light'; g.globalAlpha = o.warm ?? 0.16; g.fillStyle = o.tint || '#f2c879'; g.fillRect(0, 0, DW, DH);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const vg = g.createRadialGradient(DW * 0.52, DH * 0.48, DH * 0.36, DW * 0.5, DH * 0.5, DW * 0.7);
    vg.addColorStop(0, 'rgba(40,28,24,0)'); vg.addColorStop(1, `rgba(40,28,24,${o.vig ?? 0.34})`);
    g.fillStyle = vg; g.fillRect(0, 0, DW, DH);
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.4; g.drawImage(paper, 0, 0, DW, DH);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (o.fade) { g.fillStyle = rgba(o.fadeCol || '#0b0908', o.fade); g.fillRect(0, 0, DW, DH); }
    g.fillStyle = '#0b0908'; g.fillRect(0, 0, DW, 21); g.fillRect(0, DH - 21, DW, 21);   // 1.85:1, like the theatre
  }
  return { init, apply };
})();

// light shafts through the trees, hard-edged and soft-ended, shimmering slowly
function shafts(g, list, t, alpha = 1) {
  g.save(); g.setTransform(K, 0, 0, K, 0, 0); g.globalCompositeOperation = 'screen';
  for (const [x, w, ang, a, ph] of list) {
    const k = alpha * a * (0.8 + 0.2 * Math.sin(t * 0.7 + ph));
    const dx = Math.tan(ang) * DH;
    const gr = g.createLinearGradient(x, -40, x - dx, DH); gr.addColorStop(0, `rgba(255,236,190,${k})`); gr.addColorStop(0.7, `rgba(255,226,170,${k * 0.5})`); gr.addColorStop(1, 'rgba(255,220,160,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - w / 2, -40); g.lineTo(x + w / 2, -40); g.lineTo(x + w / 2 - dx * 1.04, DH); g.lineTo(x - w / 2 - dx * 0.96, DH); g.closePath(); g.fill();
  }
  g.restore();
}
// floating motes in the light
function motes(g, n, seed, t, box, col = '#fff4d0') {
  const r = rng(seed); g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const x0 = lerp(box[0], box[2], r()), y0 = lerp(box[1], box[3], r()), sp = 6 + r() * 14, ph = r() * 6.28, s = 1 + r() * 2.2;
    const x = x0 + Math.sin(t * 0.4 + ph) * 30 + t * sp * 0.5, y = y0 + Math.cos(t * 0.3 + ph) * 20 - t * sp * 0.2;
    g.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.5 + ph * 3); g.beginPath(); g.arc(((x - box[0]) % (box[2] - box[0]) + (box[2] - box[0])) % (box[2] - box[0]) + box[0], y, s, 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
}
// foreground grass that sways, painted (no line), on twos
function swayGrass(g, blades, t, wind = 1, push = 0) {
  g.lineCap = 'round';
  const tt = on2(t);
  for (const b of blades) {
    const sw = (Math.sin(tt * b.f + b.ph) * 0.12 + push * b.k) * wind;
    const a = -Math.PI / 2 + b.a + sw, a2 = a + sw * 1.4;
    g.strokeStyle = b.c; g.lineWidth = b.w;
    g.beginPath(); g.moveTo(b.x, b.y); g.quadraticCurveTo(b.x + Math.cos(a) * b.h * 0.55, b.y + Math.sin(a) * b.h * 0.55, b.x + Math.cos(a2) * b.h, b.y + Math.sin(a2) * b.h); g.stroke();
  }
}
function makeBlades(n, seed, box, cols, h, w = [2, 6]) {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({ x: lerp(box[0], box[2], r()), y: lerp(box[1], box[3], r()), h: h * (0.5 + r()), a: (r() - 0.5) * 0.5, f: 1.2 + r() * 1.2, ph: r() * 6.28, c: jit(cols[(r() * cols.length) | 0], r, 16), w: lerp(w[0], w[1], r()), k: 0.6 + r() * 0.8 })).sort((a, b) => a.y - b.y);
}

// ═══════════════════════════ the shots ═══════════════════════════
function buildFilm(B) {
  const RL = makeCanvas(DW * K, DH * K), rg = RL.getContext('2d');      // the robot's own cel layer
  const TMP = makeCanvas(DW * K, DH * K), tg = TMP.getContext('2d');
  const robotOn = (g, cam, gx, gy, sc, P, o) => {
    ID(rg); rg.clearRect(0, 0, RL.width, RL.height);
    const M0 = layerMatrix(cam, 1).translate(gx, gy).scale(sc);
    Robot.draw(rg, new DOMMatrix().scale(K).multiply(M0), P, { lw: o.lw ?? Math.min(1.6, 0.9 / Math.sqrt(sc)), ...o });
    ID(rg);
    if (o.haze) { rg.globalCompositeOperation = 'source-atop'; rg.fillStyle = o.haze; rg.fillRect(0, 0, RL.width, RL.height); rg.globalCompositeOperation = 'source-over'; }
    if (o.band) o.band(rg);
    ID(g); g.drawImage(RL, 0, 0); SK(g);
    return M0;
  };
  const screenPt = (M0, P, key, x, y, view) => { const w = Robot.worldPoint(P, key, x, y, view); const p = (view === 'back' ? M0.scale(-1, 1) : M0).transformPoint(new DOMPoint(w[0], w[1])); return [p.x, p.y]; };
  // where to stand the robot (identity camera) so that a point on a part lands at (sx, sy)
  const frameOn = (P, key, x, y, sx, sy, S, view) => { const [wx, wy] = Robot.worldPoint(P, key, x, y, view); return [sx - S * wx * (view === 'back' ? -1 : 1), sy - S * wy]; };

  // ── shared timing for the awakening ──
  const RISE = poseTrack([[0, 'kneel'], [0.9, 'sink', ease.in2], [1.6, 'sink'], [3.4, 'push', ease.inOut], [3.9, 'push'], [6.8, 'rise', ease.inOut], [7.2, 'rise'],
    [9.4, 'stand', ease.out], [9.75, lerpPose(POSES.stand, POSES.rise, 0.1), ease.out], [10.4, 'stand', ease.inOut]]);
  const MOSS_OFFSET = 2.6;   // the rise's clock → when moss lets go (mossT = lt - offset)

  // debris that pours off the armour during the rise: precomputed from the rig itself
  const debris = (() => {
    const r = rng(777), list = [];
    const sources = [['torso', -150, -250], ['torso', 120, -282], ['torso', -178, -150], ['paulN', 44, -58], ['paulN', -74, -30], ['paulF', -80, -20], ['paulF', 70, -30], ['thighF', 0, 10], ['thighN', 10, 6], ['pelvis', -120, 20], ['pelvis', 120, 30], ['foreN', 30, 36], ['foreF', -30, 30], ['head', 74, -78], ['torso', 60, -310], ['torso', -140, -40], ['kneeN', 0, 0], ['kneeF', 0, -30]];
    for (let i = 0; i < 260; i++) {
      const [key, x, y] = sources[(r() * sources.length) | 0], ts = 1.2 + r() * 8.4;
      const P = RISE(ts), [wx, wy] = Robot.worldPoint(P, key, x + (r() - 0.5) * 60, y + (r() - 0.5) * 30);
      const kind = r() < 0.45 ? 'soil' : r() < 0.55 ? 'leaf' : r() < 0.7 ? 'moss' : 'stone';
      list.push({ ts, wx, wy, vx: (r() - 0.5) * 120, vy: -r() * 60, kind, s: kind === 'stone' ? 4 + r() * 8 : kind === 'leaf' ? 8 + r() * 6 : 6 + r() * 14, rot: r() * 6, spin: 2 + r() * 6, c: r() });
    }
    // streams of soil from the joints as they open
    for (let i = 0; i < 160; i++) { const ts = 3.4 + r() * 4.6, key = r() < 0.5 ? 'pelvis' : 'thighN'; const [wx, wy] = Robot.worldPoint(RISE(ts), key, (r() - 0.5) * 140, 60 + r() * 30); list.push({ ts, wx, wy, vx: (r() - 0.5) * 40, vy: 0, kind: 'soil', s: 3 + r() * 7, rot: 0, spin: 0, c: r() }); }
    return list;
  })();
  function drawDebris(g, M0, lt, groundY) {
    for (const d of debris) {
      const dt = lt - d.ts; if (dt < 0) continue;
      const isLeaf = d.kind === 'leaf', G = isLeaf ? 160 : 1500;
      let x = d.wx + d.vx * dt + (isLeaf ? Math.sin(dt * 3 + d.rot) * 40 : 0), y = d.wy + d.vy * dt + 0.5 * G * dt * dt * (isLeaf ? 0.35 : 1);
      if (isLeaf) y = d.wy + 90 * dt;
      if (y > groundY) continue;
      const p = M0.transformPoint(new DOMPoint(x, y)), sc = M0.a;
      if (isLeaf) { drawLeaf(g, p.x, p.y, d.s * sc * 1.6, d.rot + dt * 2, on2(dt) * d.spin, d.c < 0.5 ? '#9cb35a' : '#c9b860', '#5f7a3e'); continue; }
      const col = d.kind === 'soil' ? (d.c < 0.5 ? '#4a3a30' : '#5e4a38') : d.kind === 'moss' ? (d.c < 0.5 ? '#4f7342' : '#86a24f') : '#7d7468';
      g.fillStyle = '#2e2426'; blob(g, p.x, p.y, d.s * sc + 1.2, d.s * sc * 0.8 + 1.2, null, rng(d.ts * 1000), 7, 0.5);
      blob(g, p.x, p.y, d.s * sc, d.s * sc * 0.8, col, rng(d.ts * 1000), 7, 0.5);
      // a trailing fall of fine soil behind the clumps (speed smear)
      if (d.kind === 'soil' && dt > 0.1) { g.fillStyle = 'rgba(70,56,46,0.35)'; g.fillRect(p.x - d.s * sc * 0.3, p.y - G * dt * 0.05 * sc, d.s * sc * 0.6, G * dt * 0.05 * sc); }
    }
  }
  const birdsBurst = makeFlock(60, 515, { t0: 0.5, spread: 1.4, x: 960, y: 760, w: 1700, h: 160, vx: 60, vxj: 300, vy: -320, ay: 30, s: 13 });
  const valleyFlock = makeFlock(14, 131, { t0: 0, spread: 0, x: 520, y: 230, w: 260, h: 50, vx: 22, vxj: 8, vy: -2, s: 4.5 });
  const fgBlades = makeBlades(260, 611, [-100, 1000, 2020, 1110], ['#2f4f38', '#3d6243', '#567a4c', '#20392e'], 90, [3, 8]);
  const nearBlades = makeBlades(200, 613, [-100, 960, 2020, 1100], ['#4f7342', '#6b8f4c', '#86a24f', '#3a5a3a'], 70, [2.5, 6]);
  const mound = (() => { const c = makeCanvas(1200, 260), g = c.getContext('2d'), r = rng(621);   // the soil and moss heaped around its knees
    for (let i = 0; i < 160; i++) blob(g, 600 + (r() - 0.5) * 1000 * Math.sqrt(r()), 170 + r() * 80 - 60 * Math.exp(-(((r() - 0.5) * 3) ** 2)), 30 + r() * 50, 16 + r() * 24, jit(r() < 0.5 ? '#3f5f3e' : '#56774a', r, 18), r, 9, 0.5);
    for (let i = 0; i < 70; i++) blob(g, 600 + (r() - 0.5) * 900, 130 + r() * 60, 16 + r() * 30, 8 + r() * 12, jit('#86a24f', r, 20), r, 9, 0.5);
    grassField(g, 120, 1080, 110, 250, 1600, ['#4f7342', '#6b8f4c', '#a3b25e', '#3a5a3a'], r, 22, 0);
    for (let i = 0; i < 6; i++) fern(g, 200 + r() * 800, 250, 70 + r() * 60, ['#2f4f38', '#4f7342', '#86a24f'], r, 2.2, 8);
    for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.7 ? '#f8f2e4' : '#f0d070'; const x = 150 + r() * 900, y = 140 + r() * 100; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 3, y + Math.sin(k * 1.26) * 3, 2.4, 0, 6.283); g.fill(); } }
    return c; })();
  const fallingLeaves = (n, seed, box) => { const r = rng(seed); return Array.from({ length: n }, () => ({ x: lerp(box[0], box[2], r()), y: lerp(box[1], box[3], r()), s: 8 + r() * 16, vy: 40 + r() * 70, sw: 40 + r() * 90, f: 0.6 + r() * 0.9, ph: r() * 6.28, spin: 1.5 + r() * 3, c: r() < 0.3 ? '#e2b860' : r() < 0.6 ? '#b8c05a' : '#88a84c' })); };
  function leaves(g, list, t, wind = 0, H = DH + 80) {
    for (const L of list) {
      const tt = on2(t), y = ((L.y + tt * L.vy) % (H + 160)) - 80, x = L.x + Math.sin(tt * L.f + L.ph) * L.sw + wind * tt;
      drawLeaf(g, x, y, L.s, Math.sin(tt * L.f + L.ph) * 0.8, tt * L.spin + L.ph, L.c, mix(L.c, '#4a5a30', 0.45));
    }
  }

  const P_DAWN = lightPal(0.25, '#6c7ca4', '#ffd8a0'), P_GOLD = lightPal(0.55, '#7a7aa8', '#ffcf86'), P_HOT = lightPal(0.8, '#8a76a0', '#ffc070');
  const kneelP = POSES.kneel;
  const ROBOT_X = 990, ROBOT_Y = 912, ROBOT_S = 0.6;

  const shots = [
    { name: 'dawn', d: 7, draw(g, t) {   // 1 · the valley at sunrise; the giant far off, a mound in the mist
      const L = B.valley, k = smooth(0, 7, t), cam = camOf(lerp(940, 1010, k), lerp(560, 540, k), lerp(1.0, 1.06, k));
      putLayer(g, L.sky, cam); putLayer(g, L.clouds, cam, -60 + t * 6);
      g.save(); g.setTransform(LM(cam, 0.15)); flock(g, valleyFlock, t, '#4a3c38'); g.restore();
      putLayer(g, L.ridge, cam); putLayer(g, L.mistA, cam, -t * 8, 0, 0.9); putLayer(g, L.far, cam);
      putLayer(g, L.mistB, cam, t * 6, 0, 0.5);
      robotOn(g, cam, 1270, 836, 0.24, kneelP, { pal: P_DAWN, t, lw: 2.4, cast: false, haze: 'rgba(226,218,196,0.3)', tree: true });
      putLayer(g, L.mid, cam); putLayer(g, L.near, cam, -40);
      shafts(g, [[1500, 260, -0.32, 0.12, 0], [1180, 140, -0.3, 0.08, 2]], t);
      return { fade: 1 - smooth(0, 2.2, t), warm: 0.14 };
    } },
    { name: 'clearing', d: 7, draw(g, t) {   // 2 · in the clearing: it has knelt here for a century
      const L = B.clearing, k = smooth(0, 7, t), cam = camOf(lerp(1000, 990, k), lerp(560, 600, k), lerp(1.0, 1.08, k));
      putLayer(g, L.back, cam); putLayer(g, L.far, cam); putLayer(g, L.mistA, cam, -t * 10, 0, 0.8); putLayer(g, L.mid, cam); putLayer(g, L.ground, cam);
      robotOn(g, cam, ROBOT_X, ROBOT_Y, ROBOT_S, kneelP, { pal: P_DAWN, t, wind: 0.6 });
      g.save(); g.setTransform(LM(cam, 1)); g.drawImage(mound, ROBOT_X - 600 * 0.85, ROBOT_Y - 170 * 0.85, 1200 * 0.85, 260 * 0.85); g.restore();
      putLayer(g, L.mistB, cam, t * 8, 0, 0.7);
      g.save(); g.setTransform(LM(cam, 1.3)); swayGrass(g, nearBlades, t, 0.6); g.restore();
      putLayer(g, L.fg, cam);
      shafts(g, [[1500, 220, -0.42, 0.22, 0], [1240, 120, -0.4, 0.16, 1.4], [1800, 300, -0.45, 0.18, 2.2], [980, 80, -0.38, 0.1, 3]], t);
      g.setTransform(K, 0, 0, K, 0, 0); motes(g, 60, 51, t, [700, 100, 1900, 900]);
      return { warm: 0.15 };
    } },
    { name: 'bird', d: 6, draw(g, t) {   // 3 · a small bird lands on its shoulder
      const cam = camOf(960, 540, 1), S = 3.4, [gx, gy] = frameOn(kneelP, 'paulN', 0, -40, 900 - t * 8, 660, S);
      const M0 = layerMatrix(cam, 1).translate(gx, gy).scale(S);
      putLayer(g, B.soft.back, camOf(960 + t * 6, 540, 1.04));
      robotOn(g, cam, gx, gy, S, kneelP, { pal: P_DAWN, t, wind: 0.5, lw: 0.55 });
      // the bird: in from the right, wings beating on twos, a landing flare, a hop, a tilt of the head
      const [px, py] = screenPt(M0, kneelP, 'paulN', 4, -76);
      const tt = on2(t), land = 2.2;
      if (tt < land) {
        const u = tt / land, x = lerp(2200, px + 10, ease.out2(u)), y = lerp(200, py - 70, ease.out2(u)) - Math.sin(u * Math.PI) * 140;
        const pose = u > 0.8 ? 'land' : Math.floor(tt * 12) % 2 ? 'up' : 'down';
        drawBird(g, x, y, 4.4, pose, -1, 1);
      } else {
        const lt = tt - land, hop = lt > 1.4 && lt < 1.75 ? Math.sin((lt - 1.4) / 0.35 * Math.PI) * 22 : 0, dx = lt > 1.4 ? -lerp(0, 46, clamp((lt - 1.4) / 0.35)) : 0;
        const pose = lt < 0.25 ? 'crouch' : lt > 2.4 && lt < 3.4 ? 'tilt' : 'perch';
        drawBird(g, px + 10 + dx * 1.6, py - hop * 1.6 - (lt < 0.25 ? -8 : 0) - 80, 4.4, pose, -1, 1.1);
      }
      shafts(g, [[1600, 260, -0.4, 0.16, 0], [1300, 120, -0.42, 0.1, 2]], t);
      return { warm: 0.15 };
    } },
    { name: 'ray', d: 6.5, draw(g, t) {   // 4 · the first ray of the sun reaches its face
      const cam = camOf(960, 540, 1), S = 3.6, RP = { ...kneelP, head: -14 * D2R }, [gx, gy] = frameOn(RP, 'head', 0, -50, 900 + t * 6, 560, S);
      putLayer(g, B.soft.back, camOf(1200 - t * 5, 700, 1.25));
      const sweep = lerp(1900, 120, ease.inOut(smooth(0.6, 5.8, t)));   // the edge of the light, moving across
      robotOn(g, cam, gx, gy, S, RP, { pal: P_DAWN, t, wind: 0.4, lw: 0.55, band: rg2 => {
        // warm, hard-edged sunlight on the parts the ray has reached (screen pass, clipped to the robot)
        ID(tg); tg.clearRect(0, 0, TMP.width, TMP.height); tg.drawImage(RL, 0, 0); SK(tg);
        tg.globalCompositeOperation = 'source-in'; tg.fillStyle = 'rgba(255,170,80,0.24)';
        tg.beginPath(); tg.moveTo(sweep, -40); tg.lineTo(DW + 400, -40); tg.lineTo(DW + 400, DH + 40); tg.lineTo(sweep - 380, DH + 40); tg.closePath(); tg.fill();
        tg.globalCompositeOperation = 'source-over';
        rg2.globalCompositeOperation = 'screen'; rg2.drawImage(TMP, 0, 0); rg2.globalCompositeOperation = 'source-over';
      } });
      shafts(g, [[sweep + 380, 520, -0.3, 0.2, 0]], t);
      motes(g, 50, 61, t, [Math.max(0, sweep - 300), 0, DW, DH], '#fff1c8');
      return { warm: 0.18 };
    } },
    { name: 'heart', d: 4.5, draw(g, t) {   // 5 · deep in its chest, a light flickers on
      const cam = camOf(960, 540, 1), S = 4.6, [gx, gy] = frameOn(kneelP, 'torso', -34, -176, 1010 - t * 6, 560, S);
      putLayer(g, B.soft.back, camOf(900, 640, 1.4));
      const fl = t < 1.2 ? 0 : t < 2.6 ? ([0, 0.5, 0, 0, 0.7, 0.1, 0, 0.9, 0.3, 0.8, 0.5, 1][Math.floor((t - 1.2) * 8)] ?? 1) : lerp(0.85, 1, smooth(2.6, 4.5, t));
      const M0 = robotOn(g, cam, gx, gy, S, kneelP, { pal: lightPal(0.25, '#6c7ca4', '#ffd8a0', 0.12), t, wind: 0.3, lw: 0.5, core: fl, cast: true });
      if (fl > 0) { const [cx, cy] = screenPt(M0, kneelP, 'torso', -34, -176); g.save(); g.globalCompositeOperation = 'screen'; glowAt(g, cx, cy, 20, 420 * (0.7 + 0.3 * fl), '#7fe8f0', 0.55 * fl); glowAt(g, cx, cy, 10, 160, '#e6ffff', 0.6 * fl); g.restore(); }
      return { warm: 0.1, vig: 0.5 };
    } },
    { name: 'eyes', d: 5, draw(g, t) {   // 6 · the lids lift; its eyes light
      putLayer(g, B.soft.back, camOf(1100, 640, 1.25));
      const lid = lerp(1, 0.42, ease.inOut(smooth(0.8, 3.0, on2(t))));
      const eyes = t < 1.6 ? 0 : t < 2.4 ? [0.4, 0, 0.7, 0.2, 1, 0.6, 1][Math.floor((t - 1.6) * 9)] ?? 1 : 1;
      const P = { ...kneelP, head: lerp(-20, -12, ease.inOut(smooth(0.8, 3.2, on2(t)))) * D2R, lid };
      const cam = camOf(960, 540, 1), S = 2.9 + t * 0.04, [gx, gy] = frameOn(kneelP, 'head', 0, -40, 960, 470, S);
      const M0 = robotOn(g, cam, gx, gy, S, P, { pal: P_DAWN, t, wind: 0.4, lw: 0.65, eyes, core: 1 });
      if (eyes > 0) for (const [ex, ey] of [[-34, -16], [14, -18]]) { const [x, y] = screenPt(M0, P, 'head', ex, ey); g.save(); g.globalCompositeOperation = 'screen'; glowAt(g, x, y, 6, 120, '#9ff2ff', 0.55 * eyes); g.restore(); }
      // the bird, still on the shoulder, turns to look up at it
      const [bx, by] = screenPt(M0, P, 'paulN', -30, -76);
      drawBird(g, bx, by, 2.8, t > 2.2 ? 'look' : 'perch', -1, 1.1);
      return { warm: 0.14 };
    } },
    { name: 'tremble', d: 4.5, draw(g, t) {   // 7 · the ground trembles; birds burst from the treetops
      const L = B.canopy, [sx, sy] = t > 0.3 ? shake(t, 9 * (1 - smooth(2.5, 4.5, t)) + 3) : [0, 0];
      const cam = { ...camOf(960, 700, 1.0), sx, sy };
      putLayer(g, L.sky, cam); putLayer(g, L.clouds, cam, t * 4); putLayer(g, L.far, cam); putLayer(g, L.mist, cam, -t * 10, 0, 0.8);
      const [jx, jy] = t > 0.3 ? shake(t + 0.04, 6, 9) : [0, 0];
      putLayer(g, L.canopy, cam, jx, jy);
      g.save(); g.setTransform(LM(cam, 1)); flock(g, birdsBurst, t, '#3a2e30'); g.restore();
      const [nx, ny] = t > 0.3 ? shake(t + 0.08, 12, 11) : [0, 0]; putLayer(g, L.near, cam, nx, ny);
      // a few leaves shaken loose
      g.setTransform(K, 0, 0, K, 0, 0); leaves(g, trembleLeaves, t, 20);
      return { warm: 0.16 };
    } },
    { name: 'rise', d: 12.5, draw(g, t) {   // 8 · it rises: soil, vines and leaves pour from its armour
      const L = B.clearing, lt = t, P = RISE(on3(lt));
      const stomp = lt > 9.4 && lt < 10.2 ? 14 * (1 - (lt - 9.4) / 0.8) : 0, groan = lt > 0.6 && lt < 2 ? 5 : lt > 3.2 && lt < 7.2 ? 3.5 : 0;
      const [sx, sy] = shake(lt, stomp + groan, 3);
      const up = smooth(3, 10, lt), cam = { ...camOf(lerp(980, 970, up), lerp(760, 560, up), lerp(1.62, 1.4, up)), sx, sy };
      putLayer(g, L.back, cam); putLayer(g, L.far, cam); putLayer(g, L.mistA, cam, -lt * 10, 0, 0.8); putLayer(g, L.mid, cam); putLayer(g, L.ground, cam);
      const mossT = lt - MOSS_OFFSET;
      const M0 = robotOn(g, cam, ROBOT_X, ROBOT_Y, ROBOT_S, { ...P, lid: 0.25 * (1 - up) }, { pal: P_DAWN, t: lt, wind: 1, swing: Math.sin(on3(lt) * 2.6) * 0.15 * smooth(1, 3, lt), mossT, vineShed: true, eyes: 1, core: 1 });
      // the mound it leaves behind cracks open
      g.save(); g.setTransform(LM(cam, 1)); g.globalAlpha = 1; g.drawImage(mound, ROBOT_X - 600 * 0.85, ROBOT_Y - 170 * 0.85 + up * 30, 1200 * 0.85, 260 * 0.85); g.restore();
      g.save(); g.setTransform(K, 0, 0, K, 0, 0); drawDebris(g, M0, lt, 30); g.restore();
      // dust kicked up where the knees leave the soil and where the foot comes down
      g.save(); g.setTransform(LM(cam, 1));
      for (const [t0, x, s] of [[3.6, ROBOT_X - 120, 120], [3.8, ROBOT_X + 60, 90], [6.4, ROBOT_X + 80, 140], [9.4, ROBOT_X + 70, 170], [9.5, ROBOT_X - 140, 150]]) { const a = (on2(lt) - t0) / 2.4; if (a > 0 && a < 1) puff(g, x + a * 60, ROBOT_Y - 20 - a * 40, s * (0.6 + a), a, ['#b9a888', '#e8dcc0'], t0 * 99); }
      g.restore();
      putLayer(g, L.mistB, cam, lt * 8, 0, 0.65);
      g.save(); g.setTransform(LM(cam, 1.3)); swayGrass(g, nearBlades, lt, 1, stomp * 0.02); g.restore();
      putLayer(g, L.fg, cam);
      shafts(g, [[1500, 220, -0.42, 0.22, 0], [1240, 120, -0.4, 0.16, 1.4], [1800, 300, -0.45, 0.18, 2.2]], lt);
      g.save(); g.setTransform(K, 0, 0, K, 0, 0); const [cx, cy] = screenPt(M0, P, 'torso', -34, -176); g.globalCompositeOperation = 'screen'; glowAt(g, cx, cy, 10, 140, '#7fe8f0', 0.35); g.restore();
      return { warm: 0.16 };
    } },
    { name: 'lookup', d: 4.5, draw(g, t) {   // 9 · it lifts its head toward the gap in the canopy
      const L = B.upward, k = ease.inOut(smooth(0.3, 3.2, t)), cam = camOf(lerp(1000, 980, k), lerp(600, 540, k), 1.0);
      putLayer(g, L.sky, cam); putLayer(g, L.trees, cam);
      const P = lerpPose(POSES.stand, POSES.look, ease.inOut(clamp(on3(t) / 3.2)));
      const [lgx, lgy] = frameOn(POSES.stand, 'torso', 0, -200, 960, 700, 1.6);
      const M0 = robotOn(g, cam, lgx, lgy, 1.6, P, { pal: P_GOLD, t, wind: 0.8, eyes: 1, core: 1, lw: 0.7, mossT: 9, light: [0.2, -1] });
      for (const [ex, ey] of [[-34, -16], [14, -18]]) { const [x, y] = screenPt(M0, P, 'head', ex, ey); g.save(); g.globalCompositeOperation = 'screen'; glowAt(g, x, y, 6, 140, '#9ff2ff', 0.55); g.restore(); }
      putLayer(g, L.fg, cam);
      shafts(g, [[1240, 340, 0.02, 0.3, 0], [1050, 140, 0.12, 0.2, 1], [1450, 160, -0.12, 0.2, 2]], t);
      return { warm: 0.2, bloom: 0.3 };
    } },
    { name: 'ignite', d: 5, draw(g, t) {   // 10 · the engines ignite; a ring of wind sweeps the forest
      const L = B.clearing, fire = smooth(0.8, 2.2, t), ring = clamp((t - 2.4) / 2.0);
      const [sx, sy] = shake(t, 3 + fire * 8, 5);
      const cam = { ...camOf(1000, 470, 1.18), sx, sy };
      putLayer(g, L.back, cam); putLayer(g, L.far, cam, ring * 4 * Math.sin(t * 30)); putLayer(g, L.mistA, cam, -t * 30 * (1 + ring * 4), 0, 0.8 * (1 - ring * 0.6)); putLayer(g, L.mid, cam, ring * 6 * Math.sin(t * 30)); putLayer(g, L.ground, cam);
      const P = lerpPose(POSES.look, POSES.crouch, ease.inOut(smooth(0.2, 2.2, on2(t))));
      const M0 = robotOn(g, cam, 1000, ROBOT_Y, 0.66, P, { pal: P_GOLD, t, view: 'back', jet: fire, mossT: 9, wind: 1 + ring * 3, swing: ring * 0.6, light: [-0.55, -0.83] });
      // the jets: glow and flame from the two nacelles
      if (fire > 0) for (const ox of [-92, 92]) {
        const [x, y] = screenPt(M0, P, 'torso', ox, -40);
        g.save(); g.globalCompositeOperation = 'screen'; glowAt(g, x, y, 10, 260 * fire, '#ffcf80', 0.7 * fire); g.restore();
        flame(g, x, y, 140 * fire + 40 * fire * ring, 24 * fire, t, ox, Math.PI / 2);
      }
      // the ring of wind: a white shock band racing outward over the ground, grass flattening under it
      if (ring > 0) {
        g.save(); g.setTransform(LM(cam, 1));
        const R = lerp(60, 1900, ease.out(ring)), a = 1 - ring;
        for (const [k, w, al] of [[1, 60, 0.5], [0.94, 26, 0.8], [0.86, 12, 0.5]]) { g.strokeStyle = `rgba(255,248,230,${al * a})`; g.lineWidth = w * (1 - ring * 0.5); g.beginPath(); g.ellipse(1000, ROBOT_Y - 10, R * k, R * k * 0.16, 0, Math.PI * 1.02, Math.PI * 1.98, true); g.stroke(); }
        g.lineCap = 'round';
        const r = rng(Math.floor(t * 12));
        for (let i = 0; i < 40; i++) { const an = r() * Math.PI, rr = R * (0.7 + r() * 0.3); const x = 1000 + Math.cos(an) * rr, y = ROBOT_Y - 10 + Math.sin(an) * rr * 0.16 * (r() < 0.5 ? 1 : -1); g.strokeStyle = `rgba(255,250,236,${0.5 * a})`; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * 80 * (r() < 0.5 ? 1 : -1) * Math.sign(x - 1000), y); g.stroke(); }
        g.restore();
      }
      g.save(); g.setTransform(K, 0, 0, K, 0, 0); drawDebris(g, M0, t + 8.5, 30); g.restore();
      putLayer(g, L.mistB, cam, t * 20 * (1 + ring * 6), 0, 0.6 * (1 - ring * 0.5));
      g.save(); g.setTransform(LM(cam, 1.3)); swayGrass(g, nearBlades, t, 1, ring > 0 ? (1 - ring) * 1.2 : 0); g.restore();
      putLayer(g, L.fg, cam, ring * 10 * Math.sin(t * 40));
      g.setTransform(K, 0, 0, K, 0, 0); if (ring > 0) leaves(g, igniteLeaves, t, 500 * ring);
      return { warm: 0.2, bloom: 0.26 + fire * 0.1 };
    } },
    { name: 'launch', d: 4, draw(g, t) {   // 11 · it tears up through the gap
      const L = B.upward, go = clamp((t - 0.35) / 1.3), [sx, sy] = shake(t, 16 * (1 - smooth(0.4, 2.4, t)) + 2, 8);
      const cam = { ...camOf(1000, 560, 1.0), sx, sy };
      putLayer(g, L.sky, cam); putLayer(g, L.trees, cam, 0, 0);
      // trail of mist and light behind it
      const y = lerp(1500, 340, ease.in(go)), s = lerp(1.5, 0.12, ease.in2(go)), x = lerp(1060, 1220, go);
      g.save(); g.setTransform(K, 0, 0, K, 0, 0); g.globalCompositeOperation = 'screen';
      const gr = g.createLinearGradient(0, y, 0, DH + 200); gr.addColorStop(0, 'rgba(255,240,200,0.85)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - 40 * s, y + 200 * s); g.lineTo(x + 40 * s, y + 200 * s); g.lineTo(x + 260, DH + 200); g.lineTo(x - 220, DH + 200); g.closePath(); g.fill(); g.restore();
      if (go < 1) {
        const P = POSES.fly;
        const M0 = robotOn(g, cam, x, y + 470 * s, s, P, { pal: P_GOLD, t, view: 'back', jet: 1, mossT: 9, wind: 3, swing: -0.8, light: [-0.3, -0.95], lw: Math.min(1.6, 0.9 / Math.sqrt(s)) });
        for (const ox of [-92, 92]) { const [fx, fy] = screenPt(M0, P, 'torso', ox, -40); flame(g, fx, fy, 380 * s, 46 * s, t, ox); g.save(); g.globalCompositeOperation = 'screen'; glowAt(g, fx, fy, 10, 500 * s + 80, '#ffd890', 0.8); g.restore(); }
      }
      // speed lines streaming down and debris thrown up
      g.save(); g.setTransform(K, 0, 0, K, 0, 0); const r = rng(Math.floor(t * 24)); g.lineCap = 'round';
      for (let i = 0; i < 26 * (1 - go * 0.5); i++) { const lx = r() * DW, ly = r() * DH, ll = 120 + r() * 300; g.strokeStyle = `rgba(255,250,230,${0.25 + r() * 0.3})`; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + (lx - 1060) * 0.08, ly + ll); g.stroke(); }
      g.restore();
      putLayer(g, L.fg, cam, 0, 0);
      g.setTransform(K, 0, 0, K, 0, 0); leaves(g, launchLeaves, t, 0);
      const flash = t > 0.25 && t < 0.6 ? 0.55 * (1 - (t - 0.25) / 0.35) : 0;
      if (flash) { g.fillStyle = `rgba(255,246,220,${flash})`; g.fillRect(0, 0, DW, DH); }
      return { warm: 0.22, bloom: 0.36 };
    } },
    { name: 'sky', d: 14, draw(g, t) {   // 12 · into the golden sky, a curving trail of light and mist; leaves spiral down
      const L = B.canopy, k = smooth(0, 14, t), cam = camOf(lerp(960, 1040, k), lerp(640, 560, k), lerp(1.05, 1.0, k));
      putLayer(g, L.sky, cam); putLayer(g, L.clouds, cam, t * 5);
      // the path: up out of the trees, a long curve across the sun
      const path = u => { const x = lerp(lerp(760, 940, u), lerp(1100, 1560, u), u), y = lerp(lerp(1060, 520, u), lerp(420, 330, u), u); return [x, y]; };
      const go = ease.out2(clamp(t / 9)), steps = 80;
      g.save(); g.setTransform(LM(cam, 0.6));
      // mist trail: puffs left behind, spreading and thinning with age
      for (let i = 0; i < steps * go; i++) {
        const u = i / steps, [px, py] = path(u), age = clamp((go - u) * 2.2);
        g.globalAlpha = 0.35 * (1 - age * 0.7); blob(g, px, py + age * 30, 14 + age * 70, 8 + age * 40, '#fff6e6', rng(i * 7), 9, 0.4);
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'screen'; g.lineCap = 'round';
      for (const [w, a] of [[26, 0.25], [12, 0.5], [4, 0.95]]) { g.strokeStyle = `rgba(255,236,190,${a})`; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= steps * go; i++) { const [px, py] = path(i / steps); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
      g.restore();
      const [hx, hy] = path(go), [ax, ay] = path(Math.max(0, go - 0.01)), dirA = Math.atan2(hy - ay, hx - ax);
      const s = lerp(0.3, 0.05, go);
      if (t < 13) {
        const M0 = layerMatrix(cam, 0.6).translate(hx, hy).rotate((dirA + Math.PI / 2) * 180 / Math.PI).translate(-hx, -hy);
        ID(rg); rg.clearRect(0, 0, RL.width, RL.height);
        Robot.draw(rg, new DOMMatrix().scale(K).multiply(M0).translate(hx, hy + 470 * s).scale(s), POSES.fly, { pal: P_HOT, t, view: 'back', jet: 1, mossT: 9, lw: Math.min(2.6, 0.9 / Math.sqrt(s)), cast: false });
        for (const ox of [-92, 92]) { const fp = M0.translate(hx, hy + 470 * s).scale(s).scale(-1, 1).transformPoint(new DOMPoint(...Robot.worldPoint(POSES.fly, 'torso', ox, -40, 'back'))); SK(rg); flame(rg, fp.x, fp.y, 360 * s * 1.6, 44 * s * 1.6, t, ox, dirA + Math.PI); }
        ID(g); g.drawImage(RL, 0, 0); SK(g);
        const p = layerMatrix(cam, 0.6).transformPoint(new DOMPoint(hx, hy));
        g.save(); g.globalCompositeOperation = 'screen'; glowAt(g, p.x - Math.cos(dirA) * 20, p.y - Math.sin(dirA) * 20, 4, 120, '#ffe0a0', 0.9); g.restore();
      }
      putLayer(g, L.far, cam); putLayer(g, L.mist, cam, -t * 6, 0, 0.85); putLayer(g, L.canopy, cam);
      shafts(g, [[1600, 300, -0.25, 0.22, 0], [1250, 160, -0.22, 0.16, 1.5], [1900, 220, -0.28, 0.14, 3]], t);
      g.setTransform(K, 0, 0, K, 0, 0); leaves(g, skyLeaves, t + 3, 14);
      return { warm: 0.2, bloom: 0.3, fade: smooth(11.5, 14, t) };
    } },
  ];
  const trembleLeaves = fallingLeaves(26, 701, [0, -600, DW, 400]);
  const igniteLeaves = fallingLeaves(30, 703, [400, -300, 1600, 900]);
  const launchLeaves = fallingLeaves(40, 705, [0, -900, DW, DH]);
  const skyLeaves = fallingLeaves(22, 707, [0, -1200, DW, 0]);

  let acc = 0; for (const s of shots) { s.t0 = acc; acc += s.d; }
  const duration = acc;
  function draw(g, t) {
    t = clamp(t, 0, duration - 1e-4);
    const s = shots.find(s => t >= s.t0 && t < s.t0 + s.d) || shots[shots.length - 1];
    g.setTransform(K, 0, 0, K, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000'; g.fillRect(0, 0, DW, DH);
    const o = s.draw(g, t - s.t0) || {};
    g.setTransform(K, 0, 0, K, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    Grade.apply(g, o);
    return s;
  }
  return { draw, duration, shots };
}
