// SURVIVE TILL DAWN — pixel art (pxl). Every asset here is code; the compositor (film.py) stages them.
// Canvas of the film: 270×480 px, shown at 4× (1080×1920). Light comes from the upper left (the moon).
pal({ k: "#07070d", K: "#0a0a12", n: "#0c1226", N: "#16203e", b: "#24345a", Y: "#f6eecb", y: "#ffd27a", o: "#ff9a3c",
      W: "#e8f4ff", O: "#f7c27c", P: "#e4865c", Q: "#6c5a8c", R: "#3a2f5c", h: "#121016", r: "#d23a2e" })
shades("GHIJ", "#3f7f50")      // leaves (dark -> light)
shades("BCDE", "#6e4c33")      // bark
shades("efgh", "#4d3826")      // earth
shades("wxzv", "#3274ad")      // water
shades("stu", "#c88c5c")       // skin
shades("ijlm", "#2f8c6c")      // rain jacket
shades("pqT", "#a8432f")       // backpack
shades("cdaU", "#9ab8cc")      // the ghost's pale sari
ramps("hk", "kK")

// ---------------- Arjun, side view facing right, 28×46 ----------------
const LEG = (c, x, y, a, knee, col, shoe) => {   // thigh + shin from the hip, angles in radians
  const kx = x + Math.sin(a) * 9, ky = y + Math.cos(a) * 9, b = a - knee, fx = kx + Math.sin(b) * 9, fy = ky + Math.cos(b) * 9;
  c.line(x, y, kx, ky, col, 3); c.line(kx, ky, fx, fy, col, 3); c.rect(Math.round(fx) - 1, Math.round(fy), 5, 2, shoe);
};
const ARM = (c, x, y, a, el, col, hand) => {
  const ex = x + Math.sin(a) * 7, ey = y + Math.cos(a) * 7, b = a + el, hx = ex + Math.sin(b) * 7, hy = ey + Math.cos(b) * 7;
  c.line(x, y, ex, ey, col, 3); c.line(ex, ey, hx, hy, col, 2); c.px(Math.round(hx), Math.round(hy), hand);
  return [hx, hy];
};
function arjun(c, p) {   // p: {hF,hB,kF,kB,sF,eF,sB,eB,lean,bob,prop,mouth}
  const X = 13, hipY = 28 + (p.bob || 0), lean = p.lean || 0, sx = X + lean * 6, sy = 17 + (p.bob || 0);
  ARM(c, sx - 1, sy, p.sB ?? -.3, p.eB ?? .4, "i", "s");                       // back arm (darker)
  LEG(c, X - 1, hipY, p.hB ?? -.1, p.kB ?? .2, "e", "k");                         // back leg
  c.poly([X - 5, hipY + 1, X + 4, hipY + 1, sx + 5, sy - 2, sx - 5, sy - 2], "j");  // torso
  c.rect(Math.round(sx) - 8, sy, 4, 9, "p"); c.rect(Math.round(sx) - 8, sy, 1, 9, "q");   // backpack
  const hx = Math.round(sx + 1), hy = sy - 8;
  c.circ(hx, hy, 5, "j"); c.rect(hx - 1, hy - 2, 5, 6, "t"); c.px(hx + 4, hy, "t");        // hood + face
  c.px(hx + 2, hy - 1, "k"); c.rect(hx - 1, hy + 2, 4, 2, "h");                           // eye + beard
  if (p.mouth) c.px(hx + 3, hy + 2, "k");
  LEG(c, X + 1, hipY, p.hF ?? .1, p.kF ?? .2, "f", "k");                         // front leg
  const [ax, ay] = ARM(c, sx + 1, sy, p.sF ?? .3, p.eF ?? -.4, "l", "t");       // front arm
  if (p.prop === "torch") { c.line(ax, ay, ax + 3, ay - 1, "k", 1); c.px(Math.round(ax) + 4, Math.round(ay) - 1, "y"); }
  if (p.prop === "phone") { c.rect(Math.round(ax), Math.round(ay) - 3, 2, 3, "b"); }
  if (p.prop === "key") { c.rect(Math.round(ax) - 1, Math.round(ay) - 6, 3, 3, "o"); c.px(Math.round(ax), Math.round(ay) - 5, "k"); c.vline(Math.round(ax), Math.round(ay) - 3, 3, "o"); }
  c.light([0, 0, 14, 46], 1, .5);                                               // moon from the upper left
}
const WALK = ph => { const s = Math.sin(ph * 6.283), co = Math.cos(ph * 6.283);
  return { hF: .55 * s, hB: -.55 * s, kF: .15 + .6 * Math.max(0, -co), kB: .15 + .6 * Math.max(0, co), sF: -.5 * s + .2, eF: -.4, sB: .5 * s, eB: .3, bob: -Math.abs(co) * 1 }; };
const RUN = ph => { const s = Math.sin(ph * 6.283), co = Math.cos(ph * 6.283);
  return { hF: .9 * s, hB: -.9 * s, kF: .3 + 1.1 * Math.max(0, -co), kB: .3 + 1.1 * Math.max(0, co), sF: -1.0 * s + .6, eF: -1.4, sB: 1.0 * s, eB: 1.2, lean: .35, bob: -Math.abs(co) * 2, mouth: true }; };
anim("arjun_walk", { w: 28, h: 48, frames: 8, fps: 10, selout: "k" }, c => arjun(c, { ...WALK(c.phase), prop: "torch" }));
anim("arjun_walk_phone", { w: 28, h: 48, frames: 8, fps: 10, selout: "k" }, c => arjun(c, { ...WALK(c.phase), sF: 1.4, eF: -2.2, prop: "phone" }));
anim("arjun_run", { w: 28, h: 48, frames: 8, fps: 14, selout: "k" }, c => arjun(c, { ...RUN(c.phase), prop: "torch" }));
anim("arjun_wade", { w: 28, h: 48, frames: 6, fps: 6, selout: "k" }, c => arjun(c, { hF: .3 * Math.sin(c.phase * 6.283), hB: -.3 * Math.sin(c.phase * 6.283), sF: 2.3, eF: -.6, sB: 2.0, eB: -.4, prop: "torch", bob: Math.sin(c.phase * 6.283), mouth: true }));
sprite("arjun_torch", { w: 28, h: 48, selout: "k" }, c => arjun(c, { sF: 1.5, eF: -.2, prop: "torch" }));
anim("arjun_cower", { w: 28, h: 48, frames: 4, fps: 8, selout: "k" }, c => arjun(c, { lean: -.25, sF: 2.6, eF: -2.2, sB: 2.4, eB: -2, hF: .2, hB: -.1, kF: .4, kB: .3, bob: 2 + (c.frame % 2), mouth: true }));
sprite("arjun_key", { w: 28, h: 48, selout: "k" }, c => arjun(c, { lean: -.15, sF: 3.0, eF: .1, sB: 1.0, eB: -1.4, hF: .25, kF: .3, prop: "key", mouth: true }));

// ---------------- the woman in white, 30×60, hovering, facing left ----------------
function ghost(c, ph, reach = 0) {
  const b = Math.sin(ph * 6.283) * 1.2;
  c.poly([11, 16 + b, 19, 16 + b, 22, 30 + b, 26, 52 + b, 4, 52 + b, 8, 30 + b], "a");     // sari
  c.poly([16, 16 + b, 21, 18 + b, 25, 50 + b, 20, 51 + b], "d");                                   // pallu (shadow side)
  for (let x = 4; x < 26; x += 3) c.px(x + (Math.floor(ph * 6) % 2), 52 + b, "c");                 // ragged hem
  c.circ(15, 11 + b, 5, "U");                                                                      // head
  for (let i = 0; i < 9; i++) {                                                                    // long black hair over the face
    const x = 10 + i * 1.3, sw = Math.sin(ph * 6.283 + i * .7) * 1.2;
    c.line(x, 6 + b, x - 1 + sw, 22 + b + (i % 3) * 3, "K", 1);
  }
  c.rect(11, 6 + b, 9, 4, "K");
  const ay = 22 + b - reach * 8;
  c.line(10, 19 + b, 3 - reach * 3, ay, "U", 2); c.line(20, 19 + b, 26 + reach * 2, ay + 2, "U", 2);  // long pale arms
  c.line(8, 54 + b, 13, 54 + b, "U", 1); c.line(17, 54 + b, 22, 54 + b, "U", 1);                  // feet, heels forward: toes point back (+x)
  c.px(13, 53 + b, "U"); c.px(22, 53 + b, "U");
}
anim("ghost_float", { w: 30, h: 60, frames: 8, fps: 8, selout: "c" }, c => ghost(c, c.phase), glow("aU", { r: 5, strength: .35 }));
anim("ghost_reach", { w: 34, h: 60, frames: 8, fps: 8, selout: "c" }, c => ghost(c, c.phase, 1), glow("aU", { r: 5, strength: .45 }));

// ---------------- close-ups (portraits) ----------------
sprite("arjun_face", { w: 72, h: 72, selout: "k" },
  circ(36, 38, 26, "j"), circ(30, 36, 22, "i"),                              // hood
  ellipse(42, 40, 16, 19, "t"), ellipse(46, 36, 10, 12, "u"),                 // face lit from the torch below-right
  rect(30, 48, 26, 12, "h"), rect(33, 46, 18, 4, "h"),                        // beard
  ellipse(48, 52, 4, 3, "k"),                                                 // open mouth: terrified
  rect(40, 31, 8, 4, "W"), rect(44, 31, 3, 4, "k"), px(45, 32, "W"),          // wide eye
  line(38, 27, 49, 25, "h", 2),                                               // raised brow
  rect(55, 38, 4, 6, "t"), light([30, 50, 20], 1, .6))
sprite("ghost_face", { w: 72, h: 96 },
  ellipse(36, 34, 20, 26, "U"), (c) => { for (let i = 0; i < 22; i++) { const x = 14 + i * 2; c.line(x, 10, x + ((i * 7) % 5) - 2, 70 + (i % 4) * 6, "K", 2); } },
  rect(16, 8, 40, 10, "K"), px(40, 36, "W"), px(41, 36, "W"),                 // one eye glinting through the hair
  poly([10, 74, 62, 74, 70, 96, 2, 96], "a"), glow("aUW", { r: 8, strength: .5 }))

// ---------------- props ----------------
sprite("prints", { w: 60, h: 10 }, (c) => { c.ellipse(30, 5, 29, 4, "h"); c.ellipse(30, 5, 26, 3, "g"); for (let k = 0; k < 4; k++) { const x = 5 + k * 14, y = 4 + (k % 2); c.rect(x, y, 6, 2, "k"); for (let j = 0; j < 3; j++) c.px(x + 7, y - 1 + j, "k"); } })
anim("bird", { w: 9, h: 5, frames: 2, fps: 6 }, (c) => c.frame ? c.poly([0, 1, 4, 3, 8, 1, 4, 4], "k") : c.poly([0, 4, 4, 2, 8, 4, 4, 3], "k"))
sprite("truck", { w: 64, h: 34, selout: "k" },
  rect(40, 4, 22, 22, "r"), rect(2, 10, 40, 16, "O"), rect(44, 7, 14, 8, "b"), rect(4, 12, 36, 2, "P"),
  circ(14, 28, 5, "k"), circ(50, 28, 5, "k"), circ(14, 28, 2, "h"), circ(50, 28, 2, "h"), rect(60, 18, 3, 3, "Y"), glow("Y", { r: 6, strength: .6 }))
sprite("key_glow", { w: 11, h: 17 }, ring(5, 4, 3, "o"), vline(5, 7, 9, "o"), hline(6, 14, 3, "o"), hline(6, 11, 2, "o"), glow("o", { r: 6, strength: .8 }))
sprite("camera", { w: 120, h: 84, selout: "k" }, rect(0, 0, 120, 84, "h"), rect(4, 4, 112, 76, "k"), rect(8, 8, 84, 68, "N"), circ(104, 16, 6, "b"), circ(104, 16, 3, "k"))

// ---------------- the jungle, parallax layers (540 wide, tile horizontally) ----------------
sprite("_trunk", { w: 14, h: 220 }, (c) => { c.rect(4, 0, 7, 220, "C"); c.rect(4, 0, 2, 220, "D"); c.rect(9, 0, 2, 220, "B"); for (let y = 10; y < 220; y += 23) c.hline(5, y, 4, "B"); })
sprite("_leafball", { w: 70, h: 44 }, ellipse(35, 22, 34, 20, "H"), ellipse(28, 18, 22, 13, "I"), ellipse(24, 15, 10, 6, "J"), (c) => { for (let k = 0; k < 40; k++) { const r = c.rng(k), x = Math.floor(r() * 66) + 2, y = Math.floor(r() * 38) + 3; if (c.is(x, y, "HI")) c.px(x, y, "G"); } })
sprite("_fern", { w: 30, h: 16 }, (c) => { for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * .45; c.line(15, 15, 15 + Math.cos(a) * 15, 15 + Math.sin(a) * 13, k % 2 ? "H" : "I", 2); } })
sprite("_vine", { w: 4, h: 120 }, (c) => { for (let y = 0; y < 120; y++) c.px(1 + Math.round(Math.sin(y / 9)), y, "G"); })
scene("far", { w: 540, h: 480 }, (c) => { for (let x = -10; x < 560; x += 34) { const r = c.rng(x), top = 120 + r() * 120; c.rect(x, top, 10, 480 - top, "N"); c.ellipse(x + 5, top, 28, 22, "b"); c.ellipse(x - 6, top + 14, 18, 12, "b"); } })
scene("mid", { w: 540, h: 480 }, (c) => {
  for (let x = 6; x < 540; x += 90) { const r = c.rng(x + 3), top = 40 + Math.floor(r() * 60);
    c.stamp("_trunk", x, top + 40); c.stamp("_leafball", x - 28, top); c.stamp("_leafball", x - 10, top + 26, { flip: "x" });
    if (r() > .4) c.stamp("_vine", x + 20, top + 30); }
})
scene("ground", { w: 540, h: 480 }, (c) => {
  c.rect(0, 300, 540, 180, "e"); c.rect(0, 300, 540, 3, "g"); c.rect(0, 303, 540, 2, "f");
  for (let k = 0; k < 40; k++) { const r = c.rng(k), x = Math.floor(r() * 540), y = 310 + Math.floor(r() * 160); c.line(x, y, x + 8 + Math.floor(r() * 14), y + Math.floor(r() * 6) - 3, "f", 1); }   // roots in the earth
  for (let x = 0; x < 540; x += 22) c.stamp("_fern", x + (x * 7) % 11, 288);
})
scene("front", { w: 540, h: 480 }, (c) => { for (let x = 0; x < 540; x += 140) { c.stamp("_fern", x, 452, { flip: "x" }); c.stamp("_fern", x + 40, 446); c.stamp("_fern", x + 70, 455); } })
scene("sky_night", { w: 270, h: 480, bg: "n" }, grad(0, 0, 270, 300, "nNb"), (c) => { for (let k = 0; k < 70; k++) { const r = c.rng(k + 9); c.px(Math.floor(r() * 270), Math.floor(r() * 220), k % 5 ? "N" : "W"); } },
  circ(196, 70, 16, "Y"), circ(201, 66, 14, "W"), glow("YW", { r: 14, strength: .5 }))
scene("sky_dawn", { w: 270, h: 480, bg: "Q" }, grad(0, 0, 270, 300, "RQPO"), circ(135, 250, 26, "Y"), glow("Y", { r: 30, strength: .7 }))
anim("river", { w: 540, h: 70, frames: 6, fps: 6 }, (c) => {
  c.rect(0, 0, 540, 70, "w"); c.rect(0, 0, 540, 6, "x");
  for (let k = 0; k < 120; k++) { const r = c.rng(k), x = Math.floor((r() * 540 + c.frame * 9) % 540), y = 8 + Math.floor(r() * 58); c.hline(x, y, 3 + Math.floor(r() * 6), k % 3 ? "x" : "v"); }
})
sprite("banyan", { w: 230, h: 330, selout: "k" }, (c) => {
  for (let k = 0; k < 6; k++) c.ellipse(115 + (k - 2.5) * 30, 40 + (k % 2) * 16, 58, 34, k % 2 ? "H" : "I");
  c.poly([88, 90, 142, 90, 160, 330, 70, 330], "C"); c.poly([88, 90, 102, 90, 90, 330, 70, 330], "D");
  for (let x = 8; x < 224; x += 7) { if (x > 66 && x < 164) continue; const r = c.rng(x); c.line(x, 50 + r() * 30, x + Math.round((r() - .5) * 6), 330, r() > .5 ? "B" : "C", 1); }   // aerial roots
  for (let x = 70; x < 160; x += 9) c.line(x, 120, x + 3, 330, "B", 1);
})
scene("road", { w: 270, h: 60 }, rect(0, 20, 270, 40, "h"), (c) => { for (let x = 4; x < 270; x += 26) c.hline(x, 40, 12, "O"); })
