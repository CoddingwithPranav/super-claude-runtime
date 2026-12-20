// Shadow-puppet cast, carved from dyed translucent hide with lemo-opuscar's carving kit (carve.js).
// Arjun: sympathetic → open-cut face (features as thin strips around holes). The woman in white:
// antagonist → solid face hidden by hair strips, backward feet. Every piece is a separate jointed
// plate with a rivet; poses are plain numbers so the timeline can key them.
import { piece, fill, cut, cutLine, ink, within, scales, lattice, beadLine, rivet, cloud, strata, waves, smooth, DYE } from './carve.js';

export const DYES = {
  jacket: 'rgba(38,120,92,.92)', jacketDark: 'rgba(20,80,60,.95)', pack: 'rgba(170,52,30,.9)', skin: 'rgba(196,128,72,.85)',
  hair: 'rgba(24,16,12,.97)', trouser: 'rgba(66,48,32,.96)', boot: 'rgba(40,28,20,.96)',
  ghost: 'rgba(112,146,166,.93)', ghostEdge: 'rgba(22,34,44,.96)', ghostHair: 'rgba(10,10,14,.96)', ink: 'rgba(30,20,14,.95)',
};

// ---------------- Arjun (faces right; ~600 units tall) ----------------
const A = {};
export const AJ = { shoulder: [-6, -228], hipF: [10, -4], hipB: [-12, -4], neck: [0, -262] };
export function buildArjun() {
  A.head = piece([-80, -150, 90, 30], g => {
    // hood
    fill(g, DYES.jacket, q => smooth(q, [[-60, -40], [-55, -105], [-10, -140], [45, -128], [70, -80], [62, -20], [30, 10], [-40, 12]]));
    // face (open-cut): cut the face window, leave strips for brow, nose, mouth line
    cut(g, q => smooth(q, [[14, -96], [42, -98], [56, -80], [60, -62], [68, -52], [58, -46], [54, -34], [42, -24], [20, -24], [10, -50]]));
    ink(g, 5, q => { q.moveTo(28, -84); q.quadraticCurveTo(44, -88, 54, -80); });           // brow
    fill(g, DYES.hair, q => { q.moveTo(40, -74); q.quadraticCurveTo(48, -78, 54, -72); q.quadraticCurveTo(48, -68, 40, -74); });   // eye
    ink(g, 4, q => { q.moveTo(60, -60); q.lineTo(70, -50); q.lineTo(58, -46); });           // nose
    fill(g, DYES.hair, q => smooth(q, [[14, -40], [34, -33], [54, -34], [50, -20], [34, -14], [16, -18]]));   // beard
    for (let k = 0; k < 5; k++) cutLine(g, 1.4, q => { q.moveTo(20 + k * 7, -34); q.lineTo(18 + k * 7, -20); });
    cut(g, q => { q.ellipse(40, -30, 9, 2.2, -.1, 0, 6.3); });                               // mouth slit in the beard
    ink(g, 3.5, q => smooth(q, [[-60, -40], [-55, -105], [-10, -140], [45, -128], [70, -80]], false), DYES.jacketDark);
    lattice(g, -52, -110, -12, -30, 11, 2);                                                   // hood quilting
    rivet(g, -10, 0);
  }, { seed: 3 });
  A.torso = piece([-90, -270, 80, 20], g => {
    fill(g, DYES.pack, q => smooth(q, [[-86, -240], [-40, -252], [-36, -60], [-84, -70]]));   // backpack behind
    cut(g, q => { q.rect(-74, -200, 26, 8); q.rect(-74, -150, 26, 8); });
    fill(g, DYES.jacket, q => smooth(q, [[-40, -262], [36, -262], [56, -200], [52, -40], [46, 10], [-42, 10], [-50, -60], [-52, -200]]));
    lattice(g, -38, -230, 40, -60, 16, 2.4);                                                  // quilted rain jacket
    cutLine(g, 2.4, q => { q.moveTo(30, -250); q.lineTo(34, 0); });                            // zip
    ink(g, 3.5, q => smooth(q, [[-40, -262], [36, -262], [56, -200], [52, -40], [46, 10]], false), DYES.jacketDark);
    beadLine(g, -36, -6, 40, -6, 3, 12);
    rivet(g, AJ.shoulder[0], AJ.shoulder[1]); rivet(g, 0, -4);
  }, { seed: 5 });
  A.upper = piece([-22, -12, 22, 130], g => { fill(g, DYES.jacket, q => smooth(q, [[-18, 0], [18, 0], [16, 120], [-14, 120]])); lattice(g, -14, 10, 14, 112, 12, 2); rivet(g, 0, 0); rivet(g, 0, 118); }, { seed: 7 });
  A.fore = piece([-20, -10, 30, 140], g => {
    fill(g, DYES.jacket, q => smooth(q, [[-15, 0], [15, 0], [13, 92], [-12, 92]]));
    fill(g, DYES.skin, q => smooth(q, [[-13, 92], [14, 92], [22, 118], [8, 134], [-10, 128]]));
    cutLine(g, 2, q => { q.moveTo(-6, 108); q.lineTo(12, 104); }); rivet(g, 0, 0);
  }, { seed: 8 });
  A.thigh = piece([-28, -10, 28, 170], g => { fill(g, DYES.trouser, q => smooth(q, [[-24, 0], [24, 0], [18, 160], [-18, 160]])); strata(g, -18, 18, x => 40 + Math.sin(x * .2) * 3, 4, 28, 1.6); rivet(g, 0, 0); rivet(g, 0, 158); }, { seed: 9 });
  A.shin = piece([-26, -10, 66, 190], g => {
    fill(g, DYES.trouser, q => smooth(q, [[-18, 0], [18, 0], [16, 130], [-16, 130]]));
    fill(g, DYES.boot, q => smooth(q, [[-18, 128], [18, 128], [22, 160], [60, 168], [62, 182], [-20, 182]]));
    cutLine(g, 2, q => { q.moveTo(-10, 150); q.lineTo(16, 150); }); rivet(g, 0, 0);
  }, { seed: 10 });
  A.torch = piece([-8, -60, 8, 10], g => { fill(g, 'rgba(30,30,32,.95)', q => q.rect(-6, -56, 12, 60)); fill(g, 'rgba(240,220,160,.5)', q => q.rect(-7, -60, 14, 6)); }, { seed: 11 });
  A.phone = piece([-14, -26, 14, 26], g => { fill(g, 'rgba(20,20,24,.95)', q => q.rect(-12, -24, 24, 48)); cut(g, q => q.rect(-9, -19, 18, 34)); }, { seed: 12 });
  A.key = piece([-14, -50, 14, 18], g => { fill(g, 'rgba(40,34,30,.97)', q => { q.arc(0, -36, 12, 0, 6.3); q.rect(-3, -26, 6, 40); q.rect(0, 4, 12, 5); q.rect(0, 12, 9, 5); }); cut(g, q => q.arc(0, -36, 6, 0, 6.3)); }, { seed: 13 });
}
export const AREST = { x: 0, y: 0, rot: 0, s: 1, flip: 1, head: 0, sF: .25, eF: -.2, sB: -.2, eB: -.3, hF: .1, kF: .05, hB: -.1, kB: .05, prop: 'torch', alpha: 1, blur: 0 };

const M = (g, f) => { g.save(); f(); g.restore(); };
function limb2(g, upper, lower, base, a1, a2, len) {
  M(g, () => { g.translate(base[0], base[1]); g.rotate(a1); g.drawImage(upper.c, upper.x0, upper.y0, upper.w, upper.h);
    g.translate(0, len); g.rotate(a2); g.drawImage(lower.c, lower.x0, lower.y0, lower.w, lower.h); });
}
// world point of the front hand (for the torch / key lamps)
export function arjunHand(p) {
  const P = { ...AREST, ...p }, sx = P.s * P.flip, sy = P.s;
  let x = AJ.shoulder[0], y = AJ.shoulder[1];
  x += -Math.sin(P.sF) * 118; y += Math.cos(P.sF) * 118;
  const a = P.sF + P.eF; x += -Math.sin(a) * 130; y += Math.cos(a) * 130;
  const c = Math.cos(P.rot), s = Math.sin(P.rot);
  return [P.x + (x * c - y * s) * sx, P.y + (x * s + y * c) * sy];
}
export function drawArjun(g, p) {
  const P = { ...AREST, ...p };
  M(g, () => {
    g.globalAlpha = P.alpha; if (P.blur) g.filter = `blur(${P.blur}px)`;
    g.translate(P.x, P.y); g.scale(P.s * P.flip, P.s); g.rotate(P.rot);
    limb2(g, A.upper, A.fore, AJ.shoulder, P.sB, P.eB, 118);                     // back arm
    limb2(g, A.thigh, A.shin, AJ.hipB, P.hB, P.kB, 158);                          // back leg
    g.drawImage(A.torso.c, A.torso.x0, A.torso.y0, A.torso.w, A.torso.h);
    M(g, () => { g.translate(AJ.neck[0], AJ.neck[1]); g.rotate(P.head); g.drawImage(A.head.c, A.head.x0, A.head.y0, A.head.w, A.head.h); });
    limb2(g, A.thigh, A.shin, AJ.hipF, P.hF, P.kF, 158);                          // front leg
    M(g, () => {                                                                  // front arm + prop
      g.translate(AJ.shoulder[0], AJ.shoulder[1]); g.rotate(P.sF); g.drawImage(A.upper.c, A.upper.x0, A.upper.y0, A.upper.w, A.upper.h);
      g.translate(0, 118); g.rotate(P.eF); g.drawImage(A.fore.c, A.fore.x0, A.fore.y0, A.fore.w, A.fore.h);
      const pr = A[P.prop]; if (pr) { g.translate(4, 126); g.rotate(P.prop === 'torch' ? -Math.PI / 2 - P.sF - P.eF + (P.aim ?? 0) : 0); g.drawImage(pr.c, pr.x0, pr.y0, pr.w, pr.h); }
    });
  });
}
// walk / run cycles keyed by distance so feet don't skate
export function cycle(kind, d) {
  const k = kind === 'run' ? 1.6 : 1, ph = d / (kind === 'run' ? 95 : 70) * Math.PI, s = Math.sin(ph), c = Math.cos(ph);
  return { hF: .55 * s * k, hB: -.55 * s * k, kF: .1 + .5 * Math.max(0, -c) * k, kB: .1 + .5 * Math.max(0, c) * k,
    sF: kind === 'run' ? .9 - .5 * s : .3 - .3 * s, eF: kind === 'run' ? -1.2 : -.25, sB: -.5 * s * k, eB: kind === 'run' ? -1.1 : -.3,
    rot: kind === 'run' ? .14 : .03, y: -Math.abs(c) * (kind === 'run' ? 12 : 5), head: kind === 'run' ? -.08 : 0 };
}

// ---------------- the woman in white (faces left; ~700 units tall) ----------------
const G = {};
export function buildGhost() {
  G.body = piece([-110, -560, 110, 30], g => {
    const hem = []; for (let k = 0; k <= 12; k++) { const x = 112 - k * 224 / 12; hem.push([x, (k % 2 ? -14 : 6) + Math.sin(k * 2.1) * 6]); }
    const SIL = [[-38, -548], [38, -548], [52, -470], [36, -360], [56, -250], [82, -120], ...hem, [-82, -120], [-56, -250], [-36, -360], [-52, -470]];
    fill(g, DYES.ghost, q => smooth(q, SIL));
    fill(g, 'rgba(70,98,118,.55)', q => smooth(q, [[30, -548], [52, -470], [70, -300], [96, -40], [60, -20], [40, -300], [20, -480]]));   // the pallu drape down her back
    for (let k = 0; k < 6; k++) cloud(g, -50 + (k % 3) * 50, -380 + Math.floor(k / 3) * 150, 18, k * .9, 1.6, k % 2 ? 1 : -1);
    waves(g, -96, -60, 96, -10, 10, 1.6);                                          // sari border
    ink(g, 6, q => smooth(q, SIL), DYES.ghostEdge);
    ink(g, 2.4, q => { q.moveTo(-60, -470); q.quadraticCurveTo(10, -330, 70, -120); }, DYES.ghostEdge);   // pallu fold
  }, { seed: 21 });
  G.head = piece([-60, -90, 60, 40], g => {
    fill(g, DYES.ghost, q => q.ellipse(0, -30, 44, 54, 0, 0, 6.3));
    fill(g, DYES.ghostHair, q => smooth(q, [[-50, -40], [-44, -84], [0, -96], [44, -84], [52, -40], [40, 30], [-40, 30]]));   // hair over the face
    for (let k = -3; k <= 3; k++) cutLine(g, 1.6, q => { q.moveTo(k * 12, -80); q.lineTo(k * 14, 24); });                         // strands
  }, { seed: 22 });
  G.strand = piece([-9, 0, 9, 330], g => { fill(g, DYES.ghostHair, q => smooth(q, [[-7, 0], [7, 0], [5, 200], [2, 320], [-3, 320], [-6, 200]])); }, { seed: 23 });
  G.arm = piece([-14, -6, 14, 260], g => { fill(g, DYES.ghost, q => smooth(q, [[-10, 0], [10, 0], [8, 220], [14, 256], [-4, 258], [-8, 220]])); for (let k = 0; k < 4; k++) cutLine(g, 1.3, q => { q.moveTo(-4, 236 + k * 4); q.lineTo(6, 254); }); rivet(g, 0, 0); }, { seed: 24 });
  G.foot = piece([-60, -14, 30, 14], g => {                                         // toes point backwards (+x while she faces -x)
    fill(g, DYES.ghost, q => smooth(q, [[-56, -8], [0, -12], [22, -6], [26, 6], [0, 10], [-56, 8]]));
    for (let k = 0; k < 4; k++) cut(g, q => q.arc(14 + k * 3, -6 + k * 4, 2.2, 0, 6.3));
  }, { seed: 25 });
}
export const GREST = { x: 0, y: 0, s: 1, flip: 1, rot: 0, lean: 0, arms: 0, rise: 1, alpha: 1, blur: 0, sway: 0, lift: 0, scatter: 0 };
export function drawGhost(g, p, t) {
  const P = { ...GREST, ...p };
  if (P.alpha <= 0.002) return;
  M(g, () => {
    g.globalAlpha = P.alpha; if (P.blur) g.filter = `blur(${P.blur}px)`;
    g.translate(P.x, P.y + (1 - P.rise) * 700 * P.s); g.scale(P.s * P.flip, P.s); g.rotate(P.rot);
    const hover = Math.sin(t * 1.4) * 8 - 18;
    g.translate(0, hover);
    const sc = P.scatter, off = k => [Math.sin(k * 12.9) * sc * 420, -Math.abs(Math.cos(k * 7.1)) * sc * 380];
    // backward feet peeking under the hem
    for (const [k, fx] of [[1, -36], [2, 34]]) M(g, () => { const [ox, oy] = off(k); g.translate(fx + ox, 8 + oy); g.rotate(sc * k); g.drawImage(G.foot.c, G.foot.x0, G.foot.y0, G.foot.w, G.foot.h); });
    M(g, () => { const [ox, oy] = off(3); g.translate(ox, oy); g.rotate(P.lean + sc * .8); g.drawImage(G.body.c, G.body.x0, G.body.y0, G.body.w, G.body.h); });
    for (const [k, ax, dir] of [[4, -44, -1], [5, 44, 1]]) M(g, () => { const [ox, oy] = off(k); g.translate(ax + ox, -500 + oy); g.rotate(dir * (.08 + P.arms * .2) - P.arms * 1.7 + sc * 2 + Math.sin(t * 1.1 + k) * .03); g.drawImage(G.arm.c, G.arm.x0, G.arm.y0, G.arm.w, G.arm.h); });
    M(g, () => {
      const [ox, oy] = off(6); g.translate(ox, -560 + oy); g.rotate(P.lean * .6 + sc);
      g.drawImage(G.head.c, G.head.x0, G.head.y0, G.head.w, G.head.h);
      for (let k = 0; k < 9; k++) M(g, () => {                                       // hair strands swing on their rivets
        const a = (k - 4) * .05 + Math.sin(t * 1.3 + k * .7) * .05 * (1 + P.sway) - P.lift * (k - 4) * .12 - P.lift * .4;
        g.translate((k - 4) * 9, -60); g.rotate(a); g.drawImage(G.strand.c, G.strand.x0, G.strand.y0, G.strand.w, G.strand.h * (1 - P.lift * .3));
      });
    });
  });
}
