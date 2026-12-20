// THE RIVER BETWEEN — six dioramas of one valley: an elven forest kingdom and a
// human village on either side of a river, from the first axe to the first
// shared spring. Every chapter is the same ground, so the scars carry over.
(() => {
  // ---------- the valley, shared by every chapter ----------
  const RIV = x => 74 + Math.sin(x * .045) * 5 + (vn(x * .08, 3) - .5) * 4;      // river centre line (y) at x
  const inRiver = (x, y, m = 0) => Math.abs(y - RIV(x)) < 6 + m;
  const elfSide = (x, y) => y < RIV(x) - 7;
  const humanSide = (x, y) => y > RIV(x) + 7;
  const GT = [104, 30];                          // the great tree
  const VIL = [62, 124];                         // the village green
  const BRIDGE_X = 66;                           // where the stone bridge will stand
  const WALL = x => Math.round(RIV(x) - 11);     // the elven river wall (chapter 3)
  const GATE = [74, 84];

  const ELF_TREES = [], BANK_TREES = [];
  for (let gy = 0; gy < 9; gy++) for (let gx = 0; gx < 16; gx++) {
    const x = gx * 9.5 + 4 + h2(gx, gy) * 5 | 0, y = gy * 8.5 + 3 + h2(gx + 7, gy) * 5 | 0;
    if (!elfSide(x, y - 6) || Math.hypot(x - GT[0], y - GT[1]) < 26) continue;
    ELF_TREES.push([x, y, 5 + h2(gx + 3, gy) * 2.5]);
  }
  for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 16; gx++) {
    const x = gx * 9.5 + 4 + h2(gx + 30, gy) * 5 | 0, y = gy * 9 + h2(gx + 40, gy) * 5 | 0;
    const yy = RIV(x) + 12 + y;
    if (yy > 146) continue;
    BANK_TREES.push([x, yy | 0, 5 + h2(gx + 33, gy) * 2]);
  }
  const HOUSES = [[50, 108, 12, 9, 9], [70, 106, 11, 9, 8], [88, 112, 10, 8, 8], [40, 124, 10, 9, 8], [78, 126, 12, 10, 9], [96, 130, 10, 8, 7], [52, 138, 11, 8, 8], [26, 110, 9, 8, 7], [108, 114, 10, 8, 7], [30, 136, 10, 8, 7]];
  const FIELDS = [[100, 92, 140, 106], [112, 120, 146, 146], [8, 92, 34, 104], [10, 140, 26, 148]];

  // ramps every chapter needs; seasons recolour them
  function baseRamps(R, o = {}) {
    R.grass = ramp(o.grass || [112, 156, 72]); R.grassE = ramp(o.grassE || [84, 138, 76]); R.dirt = ramp([162, 132, 96]); R.sand = ramp([206, 186, 140]);
    R.water = ramp([70, 136, 170]); R.waterD = ramp([52, 110, 150]); R.bark = ramp([92, 70, 56]); R.wood = ramp([132, 98, 70]); R.stone = ramp([170, 164, 154]); R.stoneD = ramp([126, 120, 116]);
    R.leaf = [ramp([78, 136, 70]), ramp([102, 156, 76]), ramp([64, 116, 72])]; R.gold = ramp([226, 196, 92]);
    R.gbark = ramp([116, 96, 82]); R.gleaf = [ramp([96, 168, 98]), ramp([128, 186, 104]), ramp([80, 146, 96])];
    R.wall = ramp([226, 210, 176]); R.roof = ramp([170, 84, 60]); R.thatch = ramp([196, 166, 96]); R.wheat = ramp([212, 178, 84]);
    R.lamp = ramp([255, 220, 140], true); R.elfLamp = ramp([190, 255, 210], true); R.smoke = ramp([224, 222, 226]);
    R.elf = ramp([70, 140, 96]); R.elfC = ramp([226, 200, 110]); R.skin = ramp([232, 196, 168]); R.man = ramp([190, 58, 48]); R.helm = ramp([150, 152, 160]);
    R.pod = ramp([226, 232, 214]); R.podRoof = ramp([96, 160, 150]); R.ash = ramp([66, 60, 62]); R.snow = ramp([238, 242, 250]);
  }
  // the ground, the river, the banks
  function valley(R, o = {}) {
    const grass = mat(R.grass, { noise: .7, edge: 0, flags: F_COVER }), grassE = mat(R.grassE, { noise: .9, edge: 0, flags: F_COVER }), sand = mat(R.sand, { noise: .6, edge: 0, flags: F_COVER }), dirt = mat(R.dirt, { noise: .8, edge: 0, flags: F_COVER });
    const onPath = (x, y) => { const j = (vn(x * .2, y * .2) - .5) * 4; return (Math.abs(x - BRIDGE_X + j) < 2.5 && humanSide(x, y)) || (Math.hypot(x - VIL[0], y - VIL[1]) < 11) || (Math.abs(y - 118 - j) < 2 && x > 20 && x < 116); };
    soilSlab((x, y) => {
      if (inRiver(x, y, 3)) return sand;
      if (elfSide(x, y)) return grassE;
      if (o.paths !== false && onPath(x, y)) return dirt;
      return grass;
    }, { soil: [100, 74, 56] });
    const wS = mat(R.water, { edge: 0, flags: F_WATER }), wD = mat(R.waterD, { edge: 0, flags: F_WATER });
    for (let y = 0; y <= WORLD; y++) for (let x = 0; x <= WORLD; x++) {
      if (!inRiver(x, y)) continue;
      set(x, y, G - 1, 0); set(x, y, G - 2, inRiver(x, y, -3) ? wD : wS);
    }
    // flowers on the elven side, the old-growth floor
    for (let y = 0; y <= WORLD; y++) for (let x = 0; x <= WORLD; x++) {
      if (!elfSide(x, y)) continue;
      const r = h3(x, y, 51);
      if (r > .985) set(x, y, G, fm(r > .993 ? R.gold : R.pod, 4, { edge: 0, flags: F_COVER }));
      else if (r < .05) set(x, y, G, fm(R.grassE, 3.6, { edge: 0, flags: F_WIND | F_COVER }));
    }
  }
  // the canopy filler: overlapping blobs with baked light, like the engine's own trees
  function canopy(blobs, matOf, o = {}) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [x, y, z, r] of blobs) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); }
    for (let z = Math.floor(z0); z <= z1; z++) for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      let best = -1, bn = null;
      for (const [bx, by, bz, r] of blobs) { const dx = x - bx, dy = y - by, dz = (z - bz) * 1.25, dd = (dx * dx + dy * dy + dz * dz) / (r * r); if (dd <= 1 && dd > best) { best = dd; bn = [dx / r, dy / r, dz / r]; } }
      if (!bn) continue;
      const lvl = clamp(Math.round(roundLevel(bn[0], bn[1], bn[2]) + (h3(x >> 1, y >> 1, z >> 1) - .5) * 1.3), 0, 5);
      if (o.when) { const w = o.when(x, y, z); when(w[0], w[1]); }
      set(x, y, z, matOf(x, y, z, lvl));
    }
    when();
  }
  // the great tree: a flared trunk, five limbs, a crown of light, elven platforms with lanterns
  function greatTree(R, o = {}) {
    const [cx, cy] = GT, barkOf = (z, x, y) => R.gbark;
    for (let z = G; z <= G + 46; z++) {
      const k = z - G, r = 6.5 - k * .05 + Math.max(0, 5 - k) * 1.1;
      roundCyl(cx, cy, z, z, r, barkOf);
    }
    for (let i = 0; i < 6; i++) { // roots
      const a = i * 1.05 + .3;
      for (let s = 0; s < 14; s++) cyl(cx + Math.cos(a) * (6 + s), cy + Math.sin(a) * (6 + s), G, G + Math.max(0, 3 - s * .25), 1.6, fm(R.gbark, 2.4, { edge: 2 }));
    }
    const limbs = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + .4, ex = cx + Math.cos(a) * 20, ey = cy + Math.sin(a) * 20, ez = G + 58 + h1(i + 3) * 8;
      for (let s = 0; s <= 24; s++) { const k = s / 24; cyl(lerp(cx, ex, k), lerp(cy, ey, k), lerp(G + 38, ez, k) | 0, (lerp(G + 38, ez, k) | 0) + 1, 3 - k * 1.6, fm(R.gbark, k < .5 ? 2.2 : 3, { edge: 2 })); }
      limbs.push([ex, ey, ez, 13 + h1(i + 9) * 3]);
    }
    if (o.crown !== false) {
      const blobs = [...limbs, [cx, cy, G + 74, 16]];
      canopy(blobs, (x, y, z, lvl) => (h3(x, y, z + 77) > .985 ? fm(R.elfLamp, 3, { edge: 0, flags: F_EMIT }) : fm(R.gleaf[h3(x >> 1, y >> 1, z >> 1) * 3 | 0], lvl, { edge: 1, flags: F_COVER })), { when: o.crownWhen });
    }
    // elven platforms ringed with lanterns, and pod houses at the roots
    if (o.platforms !== false) for (const [z, rr] of [[G + 16, 11], [G + 30, 9.5]]) {
      if (o.platWhen) when(...o.platWhen);
      for (let a = 0; a < 360; a += 2) { const ang = a * Math.PI / 180; for (let r = 6; r <= rr; r++) set(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, z, fm(R.wood, 3, { edge: 2 })); if (a % 30 === 0) set(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, z + 1, fm(R.elfLamp, 3, { edge: 0, flags: F_EMIT })); }
      when();
    }
    if (o.pods !== false) for (const [x, y] of [[84, 22], [124, 40], [88, 46], [118, 14], [128, 24]]) {
      if (o.podWhen) when(...o.podWhen);
      roundCyl(x, y, G, G + 5, 4.4, R.pod); dome(x, y, G + 6, 5.2, 4, R.podRoof);
      set(x + 4, y, G + 3, fm(R.elfLamp, 3, { edge: 0, flags: F_EMIT }));
      when();
    }
  }
  function house(R, x, y, w, d, h, o = {}) {
    const wall = fm(R.wall, 3, { edge: 2 }), wallD = fm(R.wall, 1.8, { edge: 2 });
    box(x, y, G, x + w, y + d, G + h, (X, Y) => (X === x + w || Y === y + d ? wall : wallD));
    gableX(x, x + w, y, y + d, G + h + 1, o.roof ?? R.roof, wall, { over: 1, slope: .75 });
    box(x + w, y + 3, G, x + w, y + 4, G + 4, fm(R.wood, 2, { edge: 0 }));
    box(x + 3, y + d, G + 4, x + 4, y + d, G + 6, fm(o.lit ? R.lamp : R.waterD, 3, { edge: 0, flags: o.lit ? F_EMIT : 0 }));
    box(x + 2, y + 2, G + h + 3, x + 3, y + 3, G + h + 8, fm(R.stoneD, 2.4, { edge: 2 }));
  }
  function field(R, [x0, y0, x1, y1]) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (humanSide(x, y) && y % 3 !== 0) for (let z = 0; z < 3 + (h2(x, y) * 2 | 0); z++) set(x, y, G + z, fm(R.wheat, clamp(1.5 + z * .8, 0, 5), { edge: 0, flags: F_WIND | F_COVER }));
  }
  // a person, two voxels of clothing and a head; elves green and gold, humans red under steel
  const person = (R, x, y, z, elf, o = {}) => {
    // a chunky figure you can read at a glance: 2x2 body, skin face, gold hair or a steel helm
    const b = fm(elf ? R.elf : R.man, o.lvl ?? 3, { edge: 2 }), sk = fm(R.skin, 3.4, { edge: 2 }), hd = fm(elf ? R.elfC : R.helm, 3.8, { edge: 2 });
    dbox(x, y, z, x + 1, y + 1, z + 2, b); dbox(x, y, z + 3, x + 1, y + 1, z + 3, sk); dbox(x, y, z + 4, x + 1, y + 1, z + 4, hd);
    if (elf) dyn(x + 1, y + 1, z + 3, hd);
    if (o.spear) dbox(x + 2, y + 1, z + 1, x + 2, y + 1, z + 7, fm(R.helm, 4.4, { edge: 0 }));
    if (o.bow) dbox(x + 2, y, z + 2, x + 2, y, z + 5, fm(R.wood, 3.4, { edge: 0 }));
    if (o.crown) { dbox(x, y, z + 5, x + 1, y + 1, z + 5, fm(R.gold, 4.6, { edge: 0 })); dyn(x, y, z + 6, fm(R.gold, 4.6, { edge: 0 })); dyn(x + 1, y + 1, z + 6, fm(R.gold, 4.6, { edge: 0 })); }
  };
  const smokeFrom = (R, x, y, z, t, n = 5) => { for (let i = 0; i < n; i++) { const k = (t * .3 + i / n) % 1; puff(x - k * 4, y + k * 4, z + k * 26, 1.4 + k * 3, R.smoke, { seed: i, lift: 1.4, edge: 3, thin: sstep(.6, 1, k) }); } };
  const firePuff = (R, x, y, z, r, seed) => puff(x, y, z, r, R.fire, { seed, lift: 1.2, flags: F_EMIT, edge: 0, bump: .3 });
  const caption = lines => q => { let s = lines[0][1]; for (const [t, l] of lines) if (q >= t) s = l; return s; };
  const yearLabel = (a, b) => q => 'YEAR ' + Math.round(lerp(a, b, q));
  const clock = (h0, h1_) => q => { const h = (h0 + q * (h1_ - h0) + 24) % 24, hh = Math.floor(h), mm = Math.floor((h - hh) * 6) * 10; return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };
  const arrow = (from, to, k, c) => { const p = [lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k) + Math.sin(k * Math.PI) * 14]; const p2 = [lerp(from[0], to[0], k + .06), lerp(from[1], to[1], k + .06), lerp(from[2], to[2], k + .06) + Math.sin((k + .06) * Math.PI) * 14]; pLine(p[0], p[1], p[2], p2[0], p2[1], p2[2], c); };

  // ================= 1  THE BORDER =================
  SCENES.push((() => {
    const R = {};
    const cutAt = (x, y) => .2 + .72 * clamp(Math.hypot(x - VIL[0], y - VIL[1]) / 95 + (h2(x, y) - .5) * .15);
    return {
      id: 'border', title: 'THE BORDER', accent: [96, 150, 84], ticks: 10, majorEvery: 2, baseShift: -6,
      label: yearLabel(1, 60),
      caption: caption([[0, 'THE ELVES KEPT THE OLD FOREST'], [.32, 'THE HUMANS NEEDED LAND'], [.68, 'AND THE AXES CAME TO THE RIVER']]),
      build() {
        baseRamps(R);
        valley(R);
        greatTree(R);
        const bark = mat(R.bark, { edge: 2 });
        ELF_TREES.forEach(([x, y, r], i) => blobTree(x, y, G, { r, trunk: 5, sets: R.leaf, trunkM: bark, seed: i * 7 }));
        BANK_TREES.forEach(([x, y, r], i) => {
          const cut = cutAt(x, y);
          blobTree(x, y, G, { r, trunk: 5, sets: R.leaf, trunkM: bark, seed: i * 11 + 5, trunkWhen: [0, cut], when: () => [0, cut] });
          set(x, y, G, fm(R.wood, 3.6, { edge: 2 })); set(x + 1, y, G, fm(R.wood, 3.6, { edge: 2 }));          // the stump stays
        });
        HOUSES.forEach(([x, y, w, d, h], i) => { when(.04 + i * .085); house(R, x, y, w, d, h); when(); });
        FIELDS.forEach((f, i) => { when(.3 + i * .14); field(R, f); when(); });
        // a palisade along the near bank, last of all
        when(.86);
        for (let x = 6; x < 146; x++) { const y = Math.round(RIV(x) + 10); if (Math.abs(x - BRIDGE_X) < 3) continue; set(x, y, G, fm(R.wood, 2.6, { edge: 2 })); if (x % 2) box(x, y, G + 1, x, y, G + 4, fm(R.wood, x % 4 === 1 ? 3 : 2.2, { edge: 2 })); }
        when();
      },
      update(q, t) {
        setSun(-1, .35, .78, 1);
        HOUSES.forEach(([x, y, w, d, h], i) => { if (q > .06 + i * .085) smokeFrom(R, x + 2.5, y + 2.5, G + h + 9, t + i, 3); });
        // a few woodcutters at the cutting edge, elves watching from the far bank late on
        for (let i = 0; i < 5; i++) { const a = t * .4 + i * 1.3, rr = lerp(20, 50, q), X = VIL[0] + Math.cos(a) * rr * .6 + 10, Y = Math.max(RIV(X) + 9, VIL[1] - rr * .7 + Math.sin(a) * 6); person(R, X, Y, G, false); }
        if (q > .6) for (let i = 0; i < 6; i++) { const X = 30 + i * 18, Y = RIV(X) - 9; person(R, X, Y, G, true); }
      },
      post(q, t) {
        const ink = col(52, 50, 62);
        for (let i = 0; i < 6; i++) { const X = (h1(i + 3) * W + t * (9 + i)) % W, Y = 30 + h1(i + 5) * 50 + Math.sin(t * 1.4 + i) * 3, fl = Math.floor(t * 7 + i) % 2; pPlot(X, Y, ink); pPlot(X - 1, Y - fl, ink); pPlot(X + 1, Y - fl, ink); }
      },
    };
  })());

  // ================= 2  FIRST FIRE =================
  SCENES.push((() => {
    const R = {};
    const CAMP = [58, Math.round(RIV(58) - 14)];
    const BUCK = 7, burnT = b => .38 + b * .055;
    const near = ELF_TREES.map(([x, y, r]) => [x, y, r, Math.hypot(x - CAMP[0], y - CAMP[1])]);
    const bucketOf = d => d < 18 ? 0 : d < 26 ? 1 : d < 34 ? 2 : d < 42 ? 3 : d < 50 ? 4 : d < 58 ? 5 : d < 66 ? 6 : -1;
    const cutters = Array.from({ length: 6 }, (_, i) => ({ ph: i * .7, off: (i - 2.5) * 3 }));
    const archers = Array.from({ length: 9 }, (_, i) => [30 + i * 11 + (i % 2) * 3, 0]).map(([x]) => [x, Math.round(RIV(x) - 22 - h1(x) * 10)]);
    return {
      id: 'fire', title: 'FIRST FIRE', accent: [214, 104, 52], ticks: 12, majorEvery: 3, baseShift: -6,
      label: clock(6, 21),
      caption: caption([[0, 'WOODCUTTERS CROSSED THE RIVER'], [.36, 'THEIR CAMPFIRE GOT AWAY'], [.58, 'THE ELVES ANSWERED WITH ARROWS'], [.86, 'NOW IT WAS WAR']]),
      build() {
        baseRamps(R);
        R.fire = ramp([255, 150, 60], true);
        R.bl = []; R.bb = []; for (let b = 0; b < BUCK; b++) { R.bl.push(ramp([78, 136, 70])); R.bb.push(ramp([92, 70, 56])); }
        valley(R);
        greatTree(R);
        const bark = mat(R.bark, { edge: 2 });
        near.forEach(([x, y, r, d], i) => {
          const b = bucketOf(d);
          if (b < 0) { blobTree(x, y, G, { r, trunk: 5, sets: R.leaf, trunkM: bark, seed: i * 7 }); return; }
          const t0 = burnT(b) + h1(i) * .02;
          blobTree(x, y, G, { r, trunk: 5, sets: [R.bl[b]], trunkM: fm(R.bb[b], 2.6, { edge: 2 }), seed: i * 7, when: () => [0, t0 + .09] });
          // the ground goes to ash under the burnt trees
          when(t0 + .05); for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) if (a * a + c * c < r * r && h3(x + a, y + c, 5) > .3) set(x + a, y + c, G, fm(R.ash, 2.4, { edge: 0 })); when();
        });
        BANK_TREES.forEach(([x, y]) => { set(x, y, G, fm(R.wood, 3.6, { edge: 2 })); set(x + 1, y, G, fm(R.wood, 3.6, { edge: 2 })); });
        HOUSES.forEach(([x, y, w, d, h]) => house(R, x, y, w, d, h));
        FIELDS.forEach(f => field(R, f));
        for (let x = 6; x < 146; x++) { const y = Math.round(RIV(x) + 10); if (Math.abs(x - BRIDGE_X) < 3 || Math.abs(x - CAMP[0]) < 4) continue; set(x, y, G, fm(R.wood, 2.6, { edge: 2 })); if (x % 2) box(x, y, G + 1, x, y, G + 4, fm(R.wood, 2.6, { edge: 2 })); }
        // a log bridge, laid plank by plank, burned at the end
        const y0 = Math.round(RIV(CAMP[0]) + 9), y1 = Math.round(RIV(CAMP[0]) - 9);
        for (let y = y0; y >= y1; y--) { when(.06 + (y0 - y) / (y0 - y1) * .18, .88 + h1(y) * .05); box(CAMP[0] - 2, y, G, CAMP[0] + 2, y, G, fm(R.wood, y % 2 ? 3.2 : 2.5, { edge: 2 })); when(); }
        // the camp: a tent, the woodpile, the fire ring
        when(.28, .6); gableX(CAMP[0] - 6, CAMP[0] + 2, CAMP[1] - 10, CAMP[1] - 4, G, R.thatch, 0, { over: 0, slope: 1 }); when();
        when(.3); for (let a = 0; a < 8; a++) set(CAMP[0] + Math.round(Math.cos(a * .785) * 2), CAMP[1] + Math.round(Math.sin(a * .785) * 2), G, fm(R.stoneD, 2.6, { edge: 2 })); when();
        // the archers' perches in the trees
        archers.forEach(([x, y]) => { when(.55); box(x - 2, y - 2, G + 12, x + 2, y + 2, G + 12, fm(R.wood, 3, { edge: 2 })); box(x, y, G, x, y, G + 11, fm(R.bark, 2, { edge: 2 })); when(); });
      },
      update(q, t) {
        // the burning: each ring of trees goes orange, then red, then black
        for (let b = 0; b < BUCK; b++) {
          const age = q - burnT(b);
          setRamp(R.bl[b], keys([[-1, [78, 136, 70]], [-.02, [78, 136, 70]], [0, [236, 150, 50]], [.05, [208, 70, 40]], [.1, [60, 50, 50]], [1, [60, 50, 50]]], age));
          setRamp(R.bb[b], keys([[-1, [92, 70, 56]], [0, [92, 70, 56]], [.06, [40, 34, 36]], [1, [40, 34, 36]]], age));
        }
        const dusk = sstep(.7, 1, q);
        setGrade([lerp(1, .82, dusk), lerp(1, .66, dusk), lerp(1, .74, dusk)]);
        setSun(-1, .35, lerp(.8, .3, dusk), lerp(1, .6, dusk));
        // flames climbing the burning crowns
        near.forEach(([x, y, r, d], i) => {
          const b = bucketOf(d); if (b < 0) return;
          const age = q - burnT(b) - h1(i) * .02;
          if (age < 0 || age > .13) return;
          const k = age / .13, rr = r * (.6 + Math.sin(k * Math.PI) * .7);
          firePuff(R, x + Math.sin(t * 3 + i) * 1.5, y, G + 9 + k * 6, rr, i);
          if (k > .3) puff(x - k * 6, y + k * 4, G + 22 + k * 30, rr * (1 + k), R.smoke, { seed: i, lift: .3, edge: 3, thin: sstep(.5, 1, k) });
        });
        if (q > .3 && q < .42) firePuff(R, CAMP[0], CAMP[1], G + 2, 2 + Math.sin(t * 9) * .4, 1);
        // woodcutters: out across the bridge, at camp, then running home
        cutters.forEach((c, i) => {
          let X, Y;
          const yb0 = RIV(CAMP[0]) + 14, yb1 = CAMP[1] + 3;
          if (q < .2) { X = lerp(VIL[0], CAMP[0], q / .2) + c.off; Y = lerp(VIL[1], yb0, q / .2); }
          else if (q < .32) { X = CAMP[0] + c.off * .6; Y = lerp(yb0, yb1, (q - .2) / .12); }
          else if (q < .6) { X = CAMP[0] + c.off + Math.sin(t * 2 + c.ph) * 2; Y = yb1 + Math.cos(t * 1.5 + c.ph) * 2; }
          else if (q < .78) { const k = (q - .6) / .18; X = CAMP[0] + c.off * (1 - k); Y = lerp(yb1, yb0 + 16, k); }
          else { X = VIL[0] + c.off; Y = VIL[1] - 6; }
          person(R, X, Y, G, false);
        });
        if (q > .56) archers.forEach(([x, y], i) => person(R, x + (i % 2) - 1, y - 1, G + 13, true, { bow: true }));
      },
      post(q, t) {
        if (q > .58 && q < .8) archers.forEach(([x, y], i) => {
          for (let s = 0; s < 2; s++) { const k = ((t * 1.4 + i * .37 + s * .5) % 1); arrow([x, y, G + 15], [CAMP[0] + (i - 4) * 2, RIV(CAMP[0]) + 4 + i, G + 2], k, col(70, 60, 50)); }
        });
        const glow = q > .38 && q < .9 ? sstep(.38, .5, q) * (1 - sstep(.8, .9, q)) : 0;
        if (glow > 0) { const [sx, sy] = project(CAMP[0] + 10, CAMP[1] - 20, G + 10); pGlow(sx, sy, 80, col(255, 140, 60), .45 * glow, { mix: .35 }); }
        for (let i = 0; i < 80 * glow; i++) { const k = (t * .5 + h1(i)) % 1; pDot(CAMP[0] + 30 * (h1(i + 1) - .3), CAMP[1] - 30 * h1(i + 2), G + 6 + k * 50, k < .5 ? col(255, 200, 90) : col(220, 90, 50)); }
      },
    };
  })());

  // ================= 3  THE SIEGE =================
  SCENES.push((() => {
    const R = {};
    const SHOTS = Array.from({ length: 11 }, (_, i) => ({ t: .12 + i * .052 + h1(i + 60) * .015, x: 18 + h1(i + 61) * 116 | 0 }));
    const TREB = [[30, 112], [118, 124]];
    const SOLD = Array.from({ length: 48 }, (_, i) => ({ x: 14 + (i % 16) * 8 + (h1(i) * 3 | 0), row: (i / 16) | 0, ph: h1(i + 5) }));
    const DEF = Array.from({ length: 16 }, (_, i) => 12 + i * 8.4);
    const GATE_BURN = .72, SHIELD_FAIL = .66;
    return {
      id: 'siege', title: 'THE SIEGE', accent: [180, 70, 60], ticks: 10, majorEvery: 2, baseShift: -6,
      accentAt: q => [lerp(180, 236, sstep(.15, .3, q)), lerp(70, 180, sstep(.15, .3, q)), lerp(60, 110, sstep(.15, .3, q))],
      label: clock(20, 30),
      caption: caption([[0, 'THE KING SENT HIS ARMY'], [.3, 'THE ELVEN WALL HELD ALL NIGHT'], [.7, 'AT DAWN THE GATE BURNED']]),
      build() {
        baseRamps(R);
        R.fire = ramp([255, 150, 60], true); R.torch = ramp([255, 190, 90], true); R.tent = ramp([214, 200, 176]); R.banner = ramp([196, 52, 46]);
        valley(R);
        greatTree(R);
        const bark = mat(R.bark, { edge: 2 });
        ELF_TREES.forEach(([x, y, r], i) => { if (Math.hypot(x - 58, y - RIV(58) + 14) < 50) { set(x, y, G, fm(R.ash, 1.4, { edge: 2 })); box(x, y, G, x, y, G + 4, fm(R.ash, 1.6, { edge: 2 })); return; } blobTree(x, y, G, { r, trunk: 5, sets: R.leaf, trunkM: bark, seed: i * 7 }); });
        HOUSES.forEach(([x, y, w, d, h]) => house(R, x, y, w, d, h, { lit: true }));
        // the elven river wall, towers and the gate
        const stone = fm(R.stone, 3, { edge: 2 }), stoneD = fm(R.stoneD, 2, { edge: 2 });
        for (let x = 6; x <= 144; x++) {
          const y = WALL(x), hit = SHOTS.find(s => Math.abs(s.x - x) < 4);
          const isGate = x >= GATE[0] && x <= GATE[1];
          for (let z = G; z <= G + 10; z++) for (let dy = -2; dy <= 1; dy++) {
            if (isGate && z < G + 8) continue;
            if (hit && z > G + 5) when(0, hit.t + .01);
            set(x, y + dy, z, dy === 1 ? stone : stoneD);
            when();
          }
          if (x % 3 === 0) { if (hit) when(0, hit.t + .01); set(x, y + 1, G + 11, stone); set(x, y - 2, G + 11, stone); when(); }
          if (x % 10 === 0) set(x, y + 2, G + 7, fm(R.elfLamp, 3, { edge: 0, flags: F_EMIT }));
        }
        when(0, GATE_BURN); box(GATE[0], WALL(79) - 1, G, GATE[1], WALL(79) + 1, G + 7, fm(R.wood, 2.6, { edge: 2 })); when();
        for (const x of [18, 44, 104, 132]) { const y = WALL(x); roundCyl(x, y, G, G + 16, 4.5, R.stone); cone(x, y, G + 17, 7, 5.5, R.podRoof); set(x + 4, y + 2, G + 12, fm(R.elfLamp, 3, { edge: 0, flags: F_EMIT })); }
        // the human camp: tents in rows, banners, torches
        for (let i = 0; i < 12; i++) { const x = 12 + (i % 6) * 22, y = 96 + ((i / 6) | 0) * 34; if (HOUSES.some(([hx, hy, w, d]) => x + 9 > hx && x < hx + w + 2 && y + 6 > hy && y < hy + d + 2)) continue; gableX(x, x + 8, y, y + 5, G, R.tent, 0, { over: 0, slope: 1 }); box(x + 9, y + 2, G, x + 9, y + 2, G + 10, fm(R.wood, 2, { edge: 0 })); box(x + 9, y + 3, G + 7, x + 9, y + 5, G + 10, fm(R.banner, 3, { edge: 2 })); set(x - 1, y + 6, G + 3, fm(R.torch, 3, { edge: 0, flags: F_EMIT })); box(x - 1, y + 6, G, x - 1, y + 6, G + 2, fm(R.wood, 2, { edge: 0 })); }
        // trebuchets
        for (const [x, y] of TREB) { box(x - 4, y - 3, G, x + 4, y + 3, G + 1, fm(R.wood, 2.6, { edge: 2 })); box(x - 3, y, G + 2, x - 3, y, G + 14, fm(R.wood, 2.4, { edge: 2 })); box(x + 3, y, G + 2, x + 3, y, G + 14, fm(R.wood, 2.4, { edge: 2 })); box(x - 3, y, G + 14, x + 3, y, G + 14, fm(R.wood, 3, { edge: 2 })); }
      },
      update(q, t) {
        const night = 1 - sstep(.86, 1, q);
        state.bgMix = sstep(0, .08, q) * night;
        setGrade([lerp(1, .5, state.bgMix), lerp(1, .48, state.bgMix), lerp(1, .72, state.bgMix)]);
        setSun(-1, .35, .5, lerp(1, .4, state.bgMix));
        // trebuchet arms swing on every shot
        SHOTS.forEach((s, i) => { const [x, y] = TREB[i % 2]; const k = clamp((q - s.t + .03) / .03), a = lerp(-1.1, 1.3, k); for (let r = -10; r <= 4; r++) dyn(x + Math.round(Math.cos(a) * r * .3), y, G + 14 + Math.round(Math.sin(a) * r), fm(R.wood, 3.2, { edge: 2 })); });
        // the army: three ranks advance to the bank, the front rank wades in near dawn
        const adv = sstep(.05, .5, q);
        SOLD.forEach((s, i) => { const yb = RIV(s.x) + 8 + s.row * 6, Y = lerp(140 - s.row * 4, yb, adv) + (q > .74 && s.row === 0 ? -lerp(0, 12, sstep(.74, .9, q)) : 0); person(R, s.x + Math.sin(t * 3 + s.ph * 6) * .6, Y, Y < RIV(s.x) + 6 ? G - 1 : G, false, { spear: s.row > 0 }); });
        // defenders along the wall walk
        DEF.forEach((x, i) => { if (q > .9 && Math.abs(x - 79) < 12) return; person(R, x + Math.sin(t * 2 + i) * .8, WALL(x) - 3, G + 11, true, { bow: true }); });
        // fire where each stone hit, and the gate burning
        SHOTS.forEach((s, i) => { const age = q - s.t; if (age < 0 || age > .16) return; firePuff(R, s.x, WALL(s.x), G + 9 + age * 30, 3 + Math.sin(age * 20) * .6 + (1 - age / .16) * 2, i); });
        if (q > GATE_BURN - .06) { const k = clamp((q - GATE_BURN + .06) / .2); for (let i = 0; i < 4; i++) firePuff(R, GATE[0] + 2 + i * 2.5, WALL(79), G + 4 + k * 6 + i % 2 * 3, 3 + k * 2, i + 20); smokeFrom(R, 79, WALL(79), G + 14, t, 4); }
      },
      post(q, t) {
        // fireballs on their arcs
        SHOTS.forEach((s, i) => {
          const k = (q - s.t + .035) / .035; if (k < 0 || k > 1) return;
          const [tx, ty] = TREB[i % 2], x = lerp(tx, s.x, k), y = lerp(ty, WALL(s.x), k), z = lerp(G + 18, G + 10, k) + Math.sin(k * Math.PI) * 60;
          const [sx, sy] = project(x, y, z); pGlow(sx, sy, 9, col(255, 190, 90), 1, { onBg: true, flat: 1, mix: .8 }); pDot(x, y, z, col(255, 245, 200), 2);
        });
        // the elven shield: a curtain of green light along the wall, flickering out
        const sh = sstep(.06, .14, q) * (1 - sstep(SHIELD_FAIL - .04, SHIELD_FAIL, q)) * (q > .55 && Math.floor(t * 9) % 3 === 0 ? .4 : 1);
        if (sh > 0) for (let x = 8; x <= 142; x += 1) for (let z = G + 12; z < G + 36; z += 2) { if (BAYER4[((z >> 1) & 3) * 4 + (x & 3)] > sh * .55 * (1 - (z - G - 12) / 26)) continue; pDot(x, WALL(x) - 1, z, col(150, 255, 190)); }
        // arrows both ways
        for (let i = 0; i < 14; i++) { const k = (t * 1.6 + i * .29) % 1, x = 14 + i * 9; if (i % 2) arrow([x, WALL(x), G + 13], [x + 3, RIV(x) + 14, G + 2], k, col(200, 230, 210)); else if (q < .9) arrow([x, RIV(x) + 14, G + 3], [x - 2, WALL(x), G + 12], k, col(240, 190, 150)); }
        const fire = sstep(GATE_BURN - .06, GATE_BURN, q);
        if (fire > 0) { const [sx, sy] = project(79, WALL(79), G + 6); pGlow(sx, sy, 50, col(255, 140, 60), .55 * fire, { mix: .4 }); }
        if (state.bgMix > .4) for (let i = 0; i < 90; i++) { const X = h1(i) * W | 0, Y = h1(i + 900) * 200 | 0; if (gD[Y * W + X] < 0) pix[Y * W + X] = h3(i, Math.floor(t * 4), 2) > .2 ? col(190, 200, 236) : col(90, 100, 140); }
      },
    };
  })());

  // ================= 4  THE GREAT TREE =================
  SCENES.push((() => {
    const R = {};
    const BURN0 = .2, RAIN = .58;
    const CLASH = Array.from({ length: 40 }, (_, i) => ({ x: 70 + h1(i) * 50, y: 40 + h1(i + 1) * 24, elf: i % 2 === 0, ph: h1(i + 2) * 6 }));
    const LINE_A = [100, Math.round(RIV(100) - 8)], LINE_B = [GT[0] - 4, GT[1] + 12];
    const LINE = Array.from({ length: 12 }, (_, i) => { const k = i / 11; return [lerp(LINE_A[0], LINE_B[0], k), lerp(LINE_A[1], LINE_B[1], k), i % 2 === 0]; });
    return {
      id: 'tree', title: 'THE GREAT TREE', accent: [230, 120, 60], ticks: 8, majorEvery: 2, baseShift: -6,
      accentAt: q => (q < RAIN ? [230, 120, 60] : [110, 150, 190]),
      label: clock(6, 15),
      caption: caption([[0, 'THE BATTLE REACHED THE GREAT TREE'], [.2, 'AND THE GREAT TREE CAUGHT FIRE'], [.36, 'ELF AND HUMAN FOUGHT THE FIRE TOGETHER'], [.78, 'THE RAIN CAME FOR EVERYONE']]),
      build() {
        baseRamps(R);
        R.fire = ramp([255, 150, 60], true);
        valley(R);
        // the crown burns from the top down; what is left goes dark
        greatTree(R, { crownWhen: (x, y, z) => [0, BURN0 + .3 * clamp(1 - (z - G - 50) / 40) + h3(x, y, z) * .05] });
        const bark = mat(R.bark, { edge: 2 });
        ELF_TREES.forEach(([x, y, r], i) => { if (Math.hypot(x - 58, y - RIV(58) + 14) < 50) { box(x, y, G, x, y, G + 4, fm(R.ash, 1.6, { edge: 2 })); return; } if (Math.abs(x - 95) < 30 && y > 36 && y < 66) return; blobTree(x, y, G, { r, trunk: 5, sets: R.leaf, trunkM: bark, seed: i * 7 }); });
        HOUSES.forEach(([x, y, w, d, h]) => house(R, x, y, w, d, h));
        // the broken wall
        for (let x = 6; x <= 144; x++) { const y = WALL(x), breach = x > 62 && x < 124, hgt = breach ? (h1(x) * 2.5 | 0) : 4 + (h1(x) * 7 | 0); box(x, y - 2, G, x, y + 1, G + hgt, fm(R.stoneD, h1(x + 3) > .5 ? 2.4 : 1.8, { edge: 2 })); }
      },
      update(q, t) {
        const rain = sstep(RAIN, RAIN + .08, q);
        setRamp(R.gbark, keys([[0, [116, 96, 82]], [BURN0, [116, 96, 82]], [.5, [54, 44, 44]], [1, [54, 44, 44]]], q));
        setGrade([lerp(1, .6, rain), lerp(1, .64, rain), lerp(1, .74, rain)]);
        setSun(-1, .35, .7, lerp(1, .2, rain));
        // the clash, until the tree catches; then everyone stops
        if (q < .36) CLASH.forEach(c => { const still = sstep(.24, .34, q), j = (1 - still) * Math.sin(t * 9 + c.ph) * 1.5; person(R, c.x + j, c.y + (c.elf ? -1 : 1) * Math.abs(j), G, c.elf, { spear: !c.elf, bow: c.elf }); });
        // the bucket chain from the river to the roots, alternating elf and human
        if (q > .34) { const k = sstep(.34, .42, q); LINE.forEach(([x, y, elf], i) => { const X = lerp(80 + i * 4, x, k), Y = lerp(52, y, k); person(R, X + (Math.floor(t * 6 + i) % 2) * .6, Y, G, elf); }); }
        if (q > .82) CLASH.slice(0, 26).forEach((c, i) => { const a = i / 26 * 6.283, X = GT[0] + Math.cos(a) * 20, Y = GT[1] + Math.sin(a) * 20 + 4; person(R, X, Y, G, c.elf); });
        // fire on the crown and the trunk, put out by the rain
        const fire = sstep(BURN0, BURN0 + .05, q) * (1 - sstep(RAIN, .8, q));
        if (fire > 0) for (let i = 0; i < 9; i++) { const a = i * .7 + t * .3, rr = 10 + h1(i) * 10, z = G + 50 + h1(i + 4) * 30 - sstep(.3, .55, q) * 18; firePuff(R, GT[0] + Math.cos(a) * rr, GT[1] + Math.sin(a) * rr, z, (3 + h1(i + 2) * 4) * fire, i); }
        if (q > BURN0) for (let i = 0; i < 6; i++) { const k = (t * .25 + i / 6) % 1; puff(GT[0] - k * 20, GT[1] + k * 12, G + 80 + k * 50, 5 + k * 8, R.smoke, { seed: i, lift: q > RAIN ? .8 : -.4, edge: 3, thin: sstep(.5, 1, k) }); }
      },
      post(q, t) {
        // water passed hand to hand
        if (q > .4 && q < .82) for (let i = 0; i < 12; i++) { const k = (t * .8 + i / 12) % 1, X = lerp(LINE_A[0], LINE_B[0], k), Y = lerp(LINE_A[1], LINE_B[1], k); pDot(X, Y, G + 3, col(120, 190, 240)); }
        const fire = sstep(BURN0, BURN0 + .05, q) * (1 - sstep(RAIN, .8, q));
        if (fire > 0) { const [sx, sy] = project(GT[0], GT[1], G + 66); pGlow(sx, sy, 90, col(255, 150, 70), .5 * fire, { mix: .35, onBg: true }); }
        // the rain
        const rain = sstep(RAIN, RAIN + .06, q) * (1 - sstep(.94, 1, q) * .6);
        if (rain > 0) for (let i = 0; i < 520 * rain; i++) { const X = (h1(i) * W + t * 30) % W, Y0 = (h1(i + 3) * H + t * 260) % H; for (let s = 0; s < 4; s++) { const x = X - s * .5, y = Y0 + s; const p = (y | 0) * W + (x | 0); if (p >= 0 && p < W * H) pix[p] = gD[p] >= 0 ? col(176, 196, 220) : col(150, 166, 196); } }
      },
    };
  })());

  // ================= 5  THE BRIDGE =================
  SCENES.push((() => {
    const R = {};
    const mid = Math.round(RIV(BRIDGE_X)), Y0 = mid - 12, Y1 = mid + 12;
    const WORKERS = Array.from({ length: 10 }, (_, i) => ({ elf: i < 5, ph: h1(i + 40) * 6 }));
    return {
      id: 'bridge', title: 'THE BRIDGE', accent: [120, 150, 200], ticks: 12, majorEvery: 3, baseShift: -6,
      label: q => ['NOV', 'DEC', 'JAN', 'FEB', 'MAR'][Math.min(4, Math.floor(q * 5))],
      caption: caption([[0, 'A WINTER OF TALKS'], [.28, 'THEY BUILT ONE BRIDGE TOGETHER'], [.66, 'AND MET IN THE MIDDLE']]),
      build() {
        baseRamps(R, { grass: [196, 204, 210], grassE: [186, 196, 206] });
        R.banner = ramp([196, 52, 46]); R.banE = ramp([70, 150, 110]);
        valley(R);
        greatTree(R, { crown: false, platforms: false });
        ELF_TREES.forEach(([x, y, r], i) => { if (Math.hypot(x - 58, y - RIV(58) + 14) < 50 || (Math.abs(x - 95) < 30 && y > 36 && y < 66)) { box(x, y, G, x, y, G + 4, fm(R.ash, 1.8, { edge: 2 })); return; } blobTree(x, y, G, { r: r * .8, trunk: 5, sets: [R.snow, R.leaf[2], R.snow], trunkM: mat(R.bark, { edge: 2 }), seed: i * 7 }); });
        HOUSES.forEach(([x, y, w, d, h]) => house(R, x, y, w, d, h, { roof: R.snow, lit: true }));
        for (let x = 6; x <= 144; x++) { const y = WALL(x), breach = x > 62 && x < 124, hgt = breach ? (h1(x) * 2.5 | 0) : 4 + (h1(x) * 7 | 0); box(x, y - 2, G, x, y + 1, G + hgt, fm(R.stoneD, 2.2, { edge: 2 })); set(x, y - 1, G + hgt + 1, fm(R.snow, 4, { edge: 0 })); }
        // the stone bridge, laid from both banks toward the middle
        for (let y = Y0; y <= Y1; y++) {
          const d = Math.abs(y - mid), tt = .14 + (1 - d / 12) * .44;
          when(tt);
          const arch = inRiver(BRIDGE_X, y) ? Math.round(3 - Math.cos((y - mid) / 12 * Math.PI) * 2) : 0;
          for (let x = BRIDGE_X - 6; x <= BRIDGE_X + 6; x++) { set(x, y, G + 2 + arch, fm(R.stone, (x + y) % 3 ? 3.2 : 2.6, { edge: 2 })); if (x === BRIDGE_X - 6 || x === BRIDGE_X + 6) { set(x, y, G + 3 + arch, fm(R.stoneD, 2.4, { edge: 2 })); set(x, y, G + 4 + arch, fm(R.stoneD, 2.4, { edge: 2 })); } }
          if (inRiver(BRIDGE_X, y) && Math.abs(y - mid) % 8 === 4) box(BRIDGE_X - 6, y, G - 2, BRIDGE_X + 6, y, G + 1 + arch, fm(R.stoneD, 2, { edge: 2 }));
          when();
        }
        for (const yy of [mid - 12, mid + 12]) for (const xx of [BRIDGE_X - 6, BRIDGE_X + 6]) { when(.6); box(xx, yy, G + 3, xx, yy, G + 9, fm(R.stoneD, 2, { edge: 2 })); set(xx, yy, G + 10, fm(R.lamp, 3, { edge: 0, flags: F_EMIT })); when(); }
        // a pavilion on each bank, and the two banners at the middle
        when(.05); gableX(BRIDGE_X - 18, BRIDGE_X - 8, Y0 - 12, Y0 - 4, G, R.podRoof, 0, { over: 0, slope: 1 }); box(BRIDGE_X - 7, Y0 - 8, G, BRIDGE_X - 7, Y0 - 8, G + 12, fm(R.wood, 2, { edge: 0 })); box(BRIDGE_X - 7, Y0 - 7, G + 9, BRIDGE_X - 7, Y0 - 5, G + 12, fm(R.banE, 3, { edge: 2 })); when();
        when(.05); gableX(BRIDGE_X + 8, BRIDGE_X + 18, Y1 + 4, Y1 + 12, G, R.banner, 0, { over: 0, slope: 1 }); box(BRIDGE_X + 7, Y1 + 8, G, BRIDGE_X + 7, Y1 + 8, G + 12, fm(R.wood, 2, { edge: 0 })); box(BRIDGE_X + 7, Y1 + 9, G + 9, BRIDGE_X + 7, Y1 + 11, G + 12, fm(R.banner, 3, { edge: 2 })); when();
        when(.84); box(BRIDGE_X + 6, mid, G + 3, BRIDGE_X + 6, mid, G + 18, fm(R.wood, 2, { edge: 0 })); box(BRIDGE_X + 6, mid - 3, G + 15, BRIDGE_X + 6, mid - 1, G + 18, fm(R.banE, 3, { edge: 2 })); box(BRIDGE_X + 6, mid + 1, G + 15, BRIDGE_X + 6, mid + 3, G + 18, fm(R.banner, 3, { edge: 2 })); set(BRIDGE_X - 4, mid, G + 5, fm(R.lamp, 3, { edge: 0, flags: F_EMIT })); when();
      },
      update(q, t) {
        state.coverAmt = .55 * (1 - sstep(.85, 1, q)); state.coverRamp = R.snow; state.windAmt = .15;
        state.sparkle = .9;
        setSun(-1, .35, .55, .75);
        setGrade([.94, .97, 1.04]);
        HOUSES.forEach(([x, y, w, d, h], i) => smokeFrom(R, x + 2.5, y + 2.5, G + h + 9, t + i, 3));
        // stone carriers on both banks while the bridge is built
        if (q < .62) WORKERS.forEach((w, i) => { const k = (t * .25 + w.ph) % 1, from = w.elf ? Y0 - 18 : Y1 + 18, to = w.elf ? lerp(Y0, mid, sstep(.14, .58, q)) : lerp(Y1, mid, sstep(.14, .58, q)); const Y = lerp(from, to, Math.abs(Math.sin(k * Math.PI))); person(R, BRIDGE_X - 2 + (i % 3) * 2, Y, G + (inRiver(BRIDGE_X, Y) ? 3 : 0), w.elf); });
        // the two processions, the two leaders at the centre
        if (q > .62) for (let i = 0; i < 6; i++) {
          const k = sstep(.62 + i * .015, .8, q);
          const yE = lerp(Y0 - 14, mid - 2 - i * 2.2, k), yH = lerp(Y1 + 14, mid + 2 + i * 2.2, k);
          person(R, BRIDGE_X - 1, yE, G + (inRiver(BRIDGE_X, yE) ? 3 : 0), true, { crown: i === 0 });
          person(R, BRIDGE_X + 1, yH, G + (inRiver(BRIDGE_X, yH) ? 3 : 0), false, { crown: i === 0 });
        }
      },
      post(q, t) {
        const white = col(255, 255, 255), blue = col(214, 226, 244);
        for (let i = 0; i < 300; i++) { const X = (h1(i) * W + Math.sin(t * 1.2 + i) * 3) % W, Y = (h1(i + 3) * H + t * (20 + h1(i + 9) * 14)) % H, p = (Y | 0) * W + (X | 0); if (gD[p] >= 0) pix[p] = white; else if (i % 3 === 0) pPlot(X, Y, blue); }
        if (q > .84) { const [sx, sy] = project(BRIDGE_X - 4, mid, G + 5); pGlow(sx, sy, 14, col(255, 220, 140), .8 * sstep(.84, .9, q), { flat: 1, mix: .5 }); }
      },
    };
  })());

  // ================= 6  NEW SPRING =================
  SCENES.push((() => {
    const R = {};
    const mid = Math.round(RIV(BRIDGE_X));
    const LANTERNS = Array.from({ length: 70 }, (_, i) => ({ x: 10 + h1(i) * 130, y: h1(i + 1) < .5 ? RIV(10 + h1(i) * 130) - 10 - h1(i + 2) * 30 : RIV(10 + h1(i) * 130) + 10 + h1(i + 2) * 40, t0: .8 + h1(i + 3) * .12, sp: .6 + h1(i + 4) * .5 }));
    return {
      id: 'spring', title: 'NEW SPRING', accent: [120, 186, 96], ticks: 10, majorEvery: 2, baseShift: -6,
      accentAt: q => (q > .8 ? [246, 200, 120] : [120, 186, 96]),
      label: yearLabel(1, 50),
      caption: caption([[0, 'THE STUMP SENT UP A NEW SHOOT'], [.34, 'TWO PEOPLES ONE VALLEY'], [.76, 'AND EVERY SPRING THEY LIGHT LANTERNS']]),
      build() {
        baseRamps(R, { grass: [124, 170, 80], grassE: [92, 150, 84] });
        R.blossom = ramp([238, 196, 206]); R.banner = ramp([196, 52, 46]); R.banE = ramp([70, 150, 110]);
        valley(R);
        // the old trunk, and a new crown growing out of it from the bottom up
        greatTree(R, { crownWhen: (x, y, z) => [.06 + .62 * clamp((z - G - 50) / 42) + h3(x, y, z) * .04, 1], platWhen: [.72, 1], podWhen: [.5, 1] });
        const bark = mat(R.bark, { edge: 2 });
        ELF_TREES.forEach(([x, y, r], i) => {
          const scar = Math.hypot(x - 58, y - RIV(58) + 14) < 50 || (Math.abs(x - 95) < 30 && y > 36 && y < 66);
          const g0 = scar ? .18 + h1(i) * .4 : 0;
          blobTree(x, y, G, { r, trunk: 5, sets: h1(i + 9) > .8 ? [R.blossom] : R.leaf, trunkM: bark, seed: i * 7, trunkWhen: [g0, 1], when: (X, Y, z) => [g0 + .06 * clamp((z - G - 5) / 12), 1] });
        });
        HOUSES.forEach(([x, y, w, d, h], i) => house(R, x, y, w, d, h, { lit: true }));
        FIELDS.forEach(f => field(R, f));
        // elven pods appear on the human bank, cottages on the elven one
        for (const [x, y, t0] of [[24, 98, .4], [116, 100, .48], [92, 140, .56]]) { when(t0); roundCyl(x, y, G, G + 5, 4.4, R.pod); dome(x, y, G + 6, 5.2, 4, R.podRoof); set(x + 4, y, G + 3, fm(R.elfLamp, 3, { edge: 0, flags: F_EMIT })); when(); }
        for (const [x, y, t0] of [[30, 30, .44], [56, 16, .52]]) { when(t0); house(R, x, y, 10, 8, 7, { lit: true }); when(); }
        // the bridge, with both banners and a lamp
        for (let y = mid - 12; y <= mid + 12; y++) { const arch = inRiver(BRIDGE_X, y) ? Math.round(3 - Math.cos((y - mid) / 12 * Math.PI) * 2) : 0; for (let x = BRIDGE_X - 6; x <= BRIDGE_X + 6; x++) { set(x, y, G + 2 + arch, fm(R.stone, (x + y) % 3 ? 3.2 : 2.6, { edge: 2 })); if (x === BRIDGE_X - 6 || x === BRIDGE_X + 6) { set(x, y, G + 3 + arch, fm(R.stoneD, 2.4, { edge: 2 })); set(x, y, G + 4 + arch, fm(R.stoneD, 2.4, { edge: 2 })); } } if (inRiver(BRIDGE_X, y) && Math.abs(y - mid) % 8 === 4) box(BRIDGE_X - 6, y, G - 2, BRIDGE_X + 6, y, G + 1 + arch, fm(R.stoneD, 2, { edge: 2 })); }
        for (const yy of [mid - 12, mid + 12]) for (const xx of [BRIDGE_X - 6, BRIDGE_X + 6]) { box(xx, yy, G + 3, xx, yy, G + 9, fm(R.stoneD, 2, { edge: 2 })); set(xx, yy, G + 10, fm(R.lamp, 3, { edge: 0, flags: F_EMIT })); }
        box(BRIDGE_X + 6, mid, G + 3, BRIDGE_X + 6, mid, G + 18, fm(R.wood, 2, { edge: 0 })); box(BRIDGE_X + 6, mid - 3, G + 15, BRIDGE_X + 6, mid - 1, G + 18, fm(R.banE, 3, { edge: 2 })); box(BRIDGE_X + 6, mid + 1, G + 15, BRIDGE_X + 6, mid + 3, G + 18, fm(R.banner, 3, { edge: 2 })); set(BRIDGE_X - 4, mid, G + 5, fm(R.lamp, 3, { edge: 0, flags: F_EMIT }));
        // the wall stones went into the houses: only a low line of them remains, mossed over
        for (let x = 6; x <= 144; x += 2) { if (x > 62 && x < 124 && x % 6) continue; set(x, WALL(x), G, fm(R.stoneD, 2.4, { edge: 2 })); set(x, WALL(x), G + 1, fm(R.grassE, 3.6, { edge: 1 })); }
      },
      update(q, t) {
        const night = sstep(.76, .86, q);
        state.bgMix = night;
        setGrade([lerp(1, .42, night), lerp(1, .42, night), lerp(1, .66, night)]);
        setSun(-1, .35, .8, lerp(1, .2, night));
        HOUSES.forEach(([x, y, w, d, h], i) => { if (i % 2) smokeFrom(R, x + 2.5, y + 2.5, G + h + 9, t + i, 3); });
        // children of both peoples play by the river; folk cross the bridge both ways
        for (let i = 0; i < 8; i++) { const k = (t * .12 + i / 8) % 1, Y = lerp(mid - 16, mid + 16, i % 2 ? k : 1 - k), arch = inRiver(BRIDGE_X, Y) ? 3 : 0; person(R, BRIDGE_X - 2 + (i % 3) * 2, Y, G + arch, i % 2 === 0); }
        for (let i = 0; i < 6; i++) { const a = t * .8 + i, X = 100 + Math.cos(a) * 6, Y = RIV(100) + 10 + Math.sin(a) * 3; person(R, X, Y, G, i % 2 === 0, { lvl: 4 }); }
      },
      post(q, t) {
        // lanterns rise from both banks
        LANTERNS.forEach((l, i) => {
          const k = (q - l.t0) / .2; if (k < 0) return;
          const z = G + 6 + k * 140 * l.sp, x = l.x + Math.sin(t + i) * 3 + k * 10, y = l.y - k * 6;
          const [sx, sy] = project(x, y, z);
          if (sy < -10) return;
          pGlow(sx, sy, 6, col(255, 196, 110), .9, { onBg: true, flat: 1, mix: .55 });
          pPlot(sx, sy, col(255, 236, 170)); pPlot(sx, sy + 1, col(255, 170, 90));
        });
        if (state.bgMix > .4) for (let i = 0; i < 120; i++) { const X = h1(i) * W | 0, Y = h1(i + 900) * 220 | 0; if (gD[Y * W + X] < 0) pix[Y * W + X] = h3(i, Math.floor(t * 4), 2) > .25 ? col(200, 208, 236) : col(90, 100, 140); }
        if (q < .7) { const ink = col(52, 50, 62); for (let i = 0; i < 7; i++) { const X = (h1(i + 3) * W + t * (9 + i)) % W, Y = 30 + h1(i + 5) * 50 + Math.sin(t * 1.4 + i) * 3, fl = Math.floor(t * 7 + i) % 2; pPlot(X, Y, ink); pPlot(X - 1, Y - fl, ink); pPlot(X + 1, Y - fl, ink); } }
      },
    };
  })());
})();
