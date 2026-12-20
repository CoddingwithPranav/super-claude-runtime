// Z3 · ZERO NIGHT — the film. Twenty shots on a camera ladder (moss-keeper's grammar): an extreme close insert, an
// extreme wide, a push into the eyes, a tracking chase, a top-down, a low angle, a crane, and the last shot rhyming
// with the first wide. One colour script: golden dusk → teal night lit by sodium amber → dawn.
// Static paint is baked once to PNG layers (LAYERS); every frame only moves them (parallax camera) and draws what
// lives — the cast on the 2.5D rig, rain, lights, flashes — so each render is identical and cheap.
import { W, H, pal, mixc, sky, sun, moon, cloud, haze, shafts, skyline, cables, crows, lane, doorHut, rainSvg, smooth, wob, poly, lin, rad, rnd } from './paint.js';
import { figure, portrait, DEV, DEAD, PRIYA } from './rig.js';

export const FPS = 30, END = 92;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const io = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const out = x => 1 - Math.pow(1 - clamp(x), 3);
const f = n => (+n).toFixed(1);
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const S = Math.sin, C = Math.cos, PI = Math.PI;
// camera keyframes: [[time, {x, y, z, r}], ...] eased in-out between keys
export function camAt(keys, lt) {
  if (lt <= keys[0][0]) return { x: 0, y: 0, z: 1, r: 0, ...keys[0][1] };
  for (let i = 0; i < keys.length - 1; i++) { const [t0, a] = keys[i], [t1, b] = keys[i + 1]; if (lt <= t1) { const k = (keys[i + 1][2] || io)((lt - t0) / (t1 - t0)), o = {}; for (const q of ['x', 'y', 'z', 'r']) o[q] = lerp(a[q] ?? (q === 'z' ? 1 : 0), b[q] ?? (q === 'z' ? 1 : 0), k); return o; } }
  return { x: 0, y: 0, z: 1, r: 0, ...keys[keys.length - 1][1] };
}

// —— poses ——
const walk = (ph, a = 1) => { const s = S(ph), c = C(ph); return { lHip: [.38 * a * s, .04], rHip: [-.38 * a * s, -.04], lKnee: .08 + .55 * a * Math.max(0, -c), rKnee: .08 + .55 * a * Math.max(0, c), lSh: [-.32 * a * s, .1], rSh: [.32 * a * s, -.1], lEl: .3, rEl: .3, spine: [.04, 0, .03 * s], drop: -.04 * Math.abs(c) }; };
const run = ph => { const s = S(ph), c = C(ph); return { lHip: [.85 * s + .15, .04], rHip: [-.85 * s + .15, -.04], lKnee: .35 + 1.3 * Math.max(0, -c), rKnee: .35 + 1.3 * Math.max(0, c), lSh: [-.9 * s, .14], rSh: [.9 * s, -.14], lEl: 1.5, rEl: 1.5, spine: [.3, 0, .05 * s], head: [-.15, 0], drop: -.18 - .12 * Math.abs(c) }; };
const shamble = (ph, k = 0) => { const s = S(ph); return { lHip: [.22 * s, .08], rHip: [-.22 * s, -.08], lKnee: .2 + .2 * Math.max(0, -s), rKnee: .2 + .2 * Math.max(0, s), lSh: [1.25 + .12 * s, .16], rSh: [1.1 - .12 * s, -.12], lEl: .25, rEl: .4, spine: [.22, .1 * S(ph * .5 + k), .12 * s], head: [.35, .25 * S(ph * .5 + k)], drop: -.1 }; };
const climb = ph => { const s = S(ph); return { lSh: [2.75 + .3 * s, .2], rSh: [2.75 - .3 * s, -.2], lEl: .5 - .3 * s, rEl: .5 + .3 * s, lHip: [.9 + .55 * s, .12], rHip: [.9 - .55 * s, -.12], lKnee: 1.5 + .4 * s, rKnee: 1.5 - .4 * s, spine: [-.08, 0, 0], head: [-.35, 0] }; };
const leap = k => ({ lHip: [1.3, .05], rHip: [-.7, -.05], lKnee: .6, rKnee: 1.6, lSh: [2.2 - k * .8, .5], rSh: [-.6 + k * .8, -.5], lEl: .5, rEl: .7, spine: [.35, 0, 0], head: [-.25, 0] });

// —— painted layers, baked to PNG by bake.mjs. box = the world rectangle the PNG covers ——
const BOX = [-270, -480, 1620, 2880];
const D = pal('dusk'), N = pal('night'), A = pal('dawn');
function roof(P, seed, dark = 0) {
  let o = `<path d="${poly(wob([[-300, 1560], [W + 300, 1500], [W + 300, H + 600], [-300, H + 600]], seed, 2))}" fill="${mixc(P.ground, '#000', dark)}"/>`;
  o += `<path d="${poly(wob([[-300, 1540], [W + 300, 1480], [W + 300, 1520], [-300, 1585]], seed + 1, 2))}" fill="${mixc(P.near, P.light, .12)}"/>`;
  o += `<rect x="-160" y="1300" width="190" height="180" rx="20" fill="${mixc(P.near, '#000', .25)}"/><rect x="-160" y="1300" width="60" height="180" rx="10" fill="${mixc(P.near, P.light, .18)}"/><ellipse cx="-65" cy="1300" rx="95" ry="18" fill="${P.near}"/>`;
  o += `<path d="M90,1385 Q300,1440 520,1370" fill="none" stroke="${mixc(P.near, '#000', .3)}" stroke-width="3"/>` + [[150, '#c0505a'], [220, '#e8d2b0'], [290, '#5a78a0'], [360, '#e0b050']].map(([x, c]) => `<path d="${smooth(wob([[x, 1400 + (x % 3) * 5], [x + 40, 1402], [x + 38, 1470 + (x % 4) * 8], [x + 2, 1468]], x, 1.5, 12))}" fill="${mixc(c, P.near, .35 + dark * .4)}"/>`).join('');
  for (let k = 0; k < 9; k++) o += `<rect x="${-260 + k * 190}" y="${1515 - k * 6.6}" width="14" height="${70 + k}" fill="${mixc(P.near, '#000', .3)}"/>`;
  return o;
}
function cityLayers(P, tag, litK, extra = {}) {
  return {
    ['sky_' + tag]: () => sky(P) + (extra.sun ? sun(...extra.sun, P.sky[3], P.light) : '') + (extra.moon ? moon(...extra.moon) : '')
      + cloud(230, 360, 560, 150, P, 1) + cloud(860, 240, 480, 130, P, 2) + cloud(560, 640, 700, 160, P, 3) + cloud(80, 800, 420, 110, P, 4) + cloud(980, 820, 380, 100, P, 9)
      + (extra.shafts ? shafts(...extra.shafts) : ''),
    ['far_' + tag]: () => skyline(1120, 11, P.far, litK > .05 ? P.win : null, .8, { lit: litK * .6 }) + haze(950, 1260, P.haze, .55),
    ['mid_' + tag]: () => skyline(1260, 13, P.mid, P.win, 1, { dome: .64, lit: litK }) + haze(1100, 1420, P.haze, .42),
    ['near_' + tag]: () => skyline(1420, 17, P.near, P.win, 1.25, { lit: litK * 1.1 }) + haze(1320, 1520, mixc(P.haze, P.near, .4), .3) + cables(1330, 21, mixc(P.near, '#000', .3), 5, 90),
    ['roof_' + tag]: () => roof(P, 31, tag === 'night' ? .2 : 0),
  };
}
function topdown() {   // the market lane from above: tarps, stalls, a wet road, rooftops at the edges
  const r = rnd(5), P = N; let o = `<rect x="-270" y="-2400" width="1620" height="4800" fill="${mixc(P.ground, '#1a2230', .4)}"/>`;
  o += `<rect x="330" y="-2400" width="420" height="4800" fill="${mixc(P.ground, '#2a3444', .5)}"/>`;
  for (let y = -2400; y < 2400; y += 120) o += `<rect x="532" y="${y}" width="16" height="60" fill="#c8b880" opacity=".35"/>`;
  for (const side of [0, 1]) for (let y = -2400; y < 2400;) { const h = 140 + r() * 220, x0 = side ? 760 : -270, w = 560, col = ['#2c5a78', '#7a3a46', '#8a6a2a', '#3a6a4a', '#5a4a7a'][Math.floor(r() * 5)];
    o += `<path d="${poly(wob([[x0, y], [x0 + w, y], [x0 + w, y + h - 10], [x0, y + h - 10]], Math.round(y) + side, 3, 40))}" fill="${mixc(col, P.ground, .45)}"/>`;
    o += `<path d="M${x0 + (side ? 0 : w)},${y} v${h - 10}" stroke="${mixc(col, '#000', .5)}" stroke-width="10"/>`;
    for (let k = 1; k < 4; k++) o += `<path d="M${x0},${y + k * h / 4} h${w}" stroke="${mixc(col, '#fff', .1)}" stroke-width="3" opacity=".4"/>`;
    if (r() < .5) o += `<rect x="${x0 + (side ? 30 : w - 130)}" y="${y + h * .3}" width="100" height="${h * .35}" fill="${mixc('#d8a050', P.ground, .3)}" opacity=".8"/>`;
    y += h; }
  for (let k = 0; k < 40; k++) o += `<ellipse cx="${330 + r() * 420}" cy="${-2400 + r() * 4800}" rx="${20 + r() * 50}" ry="${8 + r() * 14}" fill="#8aa8c8" opacity=".12"/>`;
  return o + cables(-1600, 3, '#0a0e16', 3, 40) + cables(200, 4, '#0a0e16', 3, 40) + cables(1500, 6, '#0a0e16', 3, 40);
}
function gap() {   // looking straight up between two buildings: walls converge on a moonlit sky
  const P = N; let o = sky(P) + moon(560, 700, 90) + cloud(300, 500, 500, 120, P, 41) + cloud(820, 900, 420, 110, P, 42);
  for (const sd of [-1, 1]) { const xb = sd < 0 ? -270 : 1350, xt = 540 + sd * 260, col = mixc(P.near, '#000', .1);
    o += `<path d="${poly([[xb, 2400], [xt, -480], [xb, -480]])}" fill="${col}"/>`;
    for (let k = 0; k < 16; k++) { const t = k / 16, yy = 2400 - t * 2880, xx = lerp(xb, xt, t * .92);
      o += `<path d="M${xb},${yy} L${f(xx)},${f(yy - 40 * (1 - t))}" stroke="${mixc(col, '#000', .4)}" stroke-width="${3 - t * 2}"/>`;
      if (hash(k * 3 + sd) < .4) o += `<rect x="${f(lerp(xb, xx, .55) - 30 * (1 - t))}" y="${f(yy - 70 * (1 - t))}" width="${f(50 * (1 - t) + 6)}" height="${f(60 * (1 - t) + 6)}" fill="${P.win}" opacity=".85"/>`; }
    o += `<path d="${poly([[xb, 2400], [lerp(xb, xt, .1), 2100], [lerp(xb, xt, .1) + sd * -30, 2100], [xb + sd * -30, 2400]])}" fill="#0a0d16"/>`;
  }
  return o + cables(300, 44, '#0a0d16', 3, 60);
}
function wall() {   // the fire-escape wall Dev climbs, tall: a ladder, landings, windows, a parapet at the top
  const P = N, r = rnd(9); let o = `<rect x="-270" y="-1000" width="1620" height="3400" fill="${mixc(P.mid, '#2a2f44', .4)}"/>`;
  for (let y = -1000; y < 2400; y += 64) o += `<path d="M-270,${y} H1350" stroke="${mixc(P.mid, '#000', .3)}" stroke-width="2" opacity=".6"/>`;
  for (let y = -880; y < 2400; y += 420) for (const x of [-120, 140, 880, 1120]) { const lit = r() < .3;
    o += `<rect x="${x}" y="${y}" width="150" height="210" fill="${lit ? P.win : '#141a28'}" opacity="${lit ? .85 : 1}"/><rect x="${x - 10}" y="${y + 205}" width="170" height="16" fill="#3a4058"/>`;
    if (lit) o += `<rect x="${x}" y="${y}" width="150" height="210" fill="url(#none)"/><path d="M${x + 20},${y + 30} h110" stroke="#c88a40" stroke-width="40" opacity=".35"/>`; }
  o += `<rect x="420" y="-1000" width="16" height="3400" fill="#1a1c26"/><rect x="644" y="-1000" width="16" height="3400" fill="#1a1c26"/>`;
  for (let y = -1000; y < 2400; y += 80) o += `<rect x="420" y="${y}" width="240" height="10" fill="#2a2e3c"/>`;
  for (let y = -400; y < 2400; y += 900) o += `<rect x="300" y="${y}" width="480" height="18" fill="#22252f"/>` + Array.from({ length: 12 }, (_, k) => `<rect x="${300 + k * 40}" y="${y - 90}" width="5" height="90" fill="#22252f"/>`).join('') + `<rect x="300" y="${y - 94}" width="480" height="8" fill="#22252f"/>`;
  o += `<path d="${poly(wob([[-270, -1030], [1350, -1030], [1350, -970], [-270, -970]], 3, 2))}" fill="${mixc(P.near, '#000', .2)}"/>`;
  for (let k = 0; k < 30; k++) { const x = -270 + r() * 1620, y = -950 + r() * 3300; o += `<path d="M${x},${y} q${10 + r() * 20},${40 + r() * 60} ${-5 + r() * 10},${120 + r() * 160}" stroke="#0e1018" stroke-width="${3 + r() * 5}" fill="none" opacity=".35"/>`; }
  return o;
}
function interior() {   // the hut from inside: bare plaster, a shelf, gas cylinder, the steel door behind Dev
  const r = rnd(12); let o = `<rect x="-270" y="-480" width="1620" height="2880" fill="#2a2228"/>`;
  const [gi, gd] = rad([[0, '#ffb060', .5], [1, '#ffb060', 0]]);
  o += `<defs>${gd}</defs><circle cx="540" cy="300" r="1300" fill="url(#${gi})"/>`;
  for (let k = 0; k < 18; k++) o += `<path d="${smooth(wob([[r() * 1620 - 270, r() * 2400 - 300], [0, 0], [0, 0]].map((p, i, a) => i ? [a[0][0] + (r() - .5) * 300, a[0][1] + (r() - .5) * 200] : p), k, 20, 60))}" fill="#3a2e30" opacity=".35"/>`;
  o += `<rect x="190" y="420" width="700" height="1240" fill="#3c4458" stroke="#121218" stroke-width="10"/>`;
  for (const y of [560, 960, 1400]) o += `<rect x="215" y="${y}" width="650" height="22" fill="#343a4c"/>`;
  o += `<rect x="760" y="900" width="70" height="40" rx="8" fill="#9aa0ae" stroke="#121218" stroke-width="5"/>`;   // the bolt, slid shut
  o += `<rect x="-270" y="1640" width="1620" height="1000" fill="#1c1618"/><rect x="-270" y="1640" width="1620" height="14" fill="#3a2e2c"/>`;
  o += `<rect x="-200" y="700" width="300" height="20" fill="#4a3428"/><rect x="-170" y="600" width="80" height="100" fill="#6a5a3a"/><rect x="-60" y="640" width="120" height="60" fill="#3a4a5a"/>`;
  o += `<rect x="1000" y="1300" width="150" height="340" rx="60" fill="#8a2a24"/><rect x="1040" y="1260" width="70" height="50" fill="#5a5a5a"/>`;
  return o;
}
function bokeh() { const r = rnd(21); let o = `<rect x="-270" y="-480" width="1620" height="2880" fill="#0a1220"/>`;
  for (let k = 0; k < 26; k++) o += `<circle cx="${-200 + r() * 1500}" cy="${-300 + r() * 2600}" r="${40 + r() * 120}" fill="${['#ffb050', '#4a8ab0', '#ff7040', '#88c0d0'][k % 4]}" opacity="${.12 + r() * .2}"/>`;
  return `<g filter="url(#softer)">${o}</g>`; }
function marketFar() { return skyline(1240, 51, N.far, N.win, .7, { lit: .03, x0: -270, x1: 1350 }) + haze(1000, 1300, N.haze, .5); }
function stalls(seed, dark) {   // a seamless 1620-wide row of shuttered stalls and awnings (tiles horizontally)
  const r = rnd(seed); let o = '';
  for (let k = 0; k < 6; k++) { const x = -270 + k * 270, col = ['#2c5a78', '#7a3a46', '#8a6a2a', '#3a6a4a', '#5a4a7a', '#2a6a6a'][k];
    o += `<rect x="${x}" y="700" width="270" height="1200" fill="${mixc(N.mid, '#000', .2 + dark)}"/><rect x="${x + 10}" y="1180" width="250" height="440" fill="${mixc(N.near, '#000', .1)}"/>`;
    for (let j = 0; j < 14; j++) o += `<rect x="${x + 10}" y="${1190 + j * 30}" width="250" height="4" fill="#000" opacity=".3"/>`;
    o += `<path d="M${x},1120 L${x + 270},1120 L${x + 290},1190 L${x - 20},1190Z" fill="${mixc(col, N.ground, .35 + dark)}"/>`;
    for (let j = 0; j < 6; j++) o += `<path d="M${x + j * 45},1120 l${-4},70" stroke="#000" stroke-width="10" opacity=".18"/>`;
    o += `<rect x="${x + 40}" y="${820 + r() * 120}" width="180" height="70" fill="${mixc(['#ffd25a', '#5ae0d0', '#ff5a7a'][k % 3], N.near, .78)}"/>`;
    for (let w = 0; w < 2; w++) if (r() < .4) o += `<rect x="${x + 60 + w * 90}" y="760" width="50" height="40" fill="${N.win}" opacity=".7"/>`;
  }
  return o + `<rect x="-270" y="1620" width="1620" height="800" fill="${mixc(N.ground, '#000', .1)}"/><rect x="-270" y="1620" width="1620" height="10" fill="#3a4a5a"/>`;
}
function fgPosts() { let o = ''; for (let k = 0; k < 3; k++) { const x = -270 + k * 540 + 120; o += `<rect x="${x}" y="-480" width="70" height="2880" fill="#06080c"/><path d="M${x - 200},300 Q${x + 35},420 ${x + 270},300 L${x + 270},360 Q${x + 35},480 ${x - 200},360Z" fill="#0a0c12"/>`; } return o; }

export const LAYERS = {
  ...cityLayers(D, 'dusk', .1, { sun: [700, 930, 78], shafts: [700, 930, 7, 1300, '#fff0c8', .32, 5, 1.4] }),
  ...cityLayers(N, 'night', .025, { moon: [760, 520, 54] }),
  ...cityLayers(A, 'dawn', .02, { sun: [300, 1180, 70], shafts: [300, 1180, 6, 1400, '#fff4dc', .28, 8, 1.6] }),
  lane_lit: () => sky(D) + sun(540, 760, 60, D.sky[3]) + lane(D, 900, 61, { signs: true, lit: true, win: true }),
  lane_dark: () => sky(pal('dusk', 'night', .55)) + lane(pal('dusk', 'night', .55), 900, 61, { win: false }),
  lane_night: () => sky(N) + moon(700, 380, 40) + lane(N, 900, 61, { win: true }) + haze(700, 1300, N.haze, .45),
  lane_blur: () => `<g filter="url(#softer)">${sky(N) + lane(N, 900, 61, { win: true, signs: false })}</g>`,
  topdown: { svg: topdown, box: [-270, -2400, 1620, 4800] },
  gap: gap, wall: { svg: wall, box: [-270, -2400, 1620, 4800] },
  interior: interior, bokeh: bokeh, market_far: () => sky(N) + moon(820, 420, 46) + marketFar(),
  stalls: { svg: () => stalls(71, 0), tile: true }, posts: { svg: fgPosts, tile: true },
};

// —— rendering helpers used by shots: a shot returns a list of items, either a baked layer or live SVG ——
const L = (name, d = 1, o = {}) => ({ L: name, d, ...o });
const live = (svg, d = 1) => ({ svg, d });
const cast = (o) => figure({ light: -1, ...o });
const shadow = (x, y, w, a = .45) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w)}" ry="${f(w * .22)}" fill="#05060a" opacity="${a}"/>`;
const tint = (col, a, mode = 'multiply') => `<rect x="-400" y="-600" width="${W + 800}" height="${H + 1200}" fill="${col}" opacity="${f(a * 100) / 100}" style="mix-blend-mode:${mode}"/>`;
// a soft key light washing in from one side of the frame (screen blend), for the close-ups
function sideLight(col, side, a) { const [i, d] = lin(side > 0 ? [[0, col, 0], [.45, col, 0], [1, col, a]] : [[0, col, a], [.55, col, 0], [1, col, 0]], 1, 0);
  return `<defs>${d}</defs><rect x="-400" y="-600" width="1900" height="3200" fill="url(#${i})" style="mix-blend-mode:screen"/>`; }

// —— the twenty shots ——
export const SHOTS = [
  // 1 · ECU: the door handle. Three knocks. A shadow of feet under the door.
  { s: 0, e: 5.5, name: 'door', cam: [[0, { z: 1.12, y: 30 }], [5.5, { z: 1.22, y: 40 }]], draw(lt) {
    const kn = [1.0, 1.35, 1.7, 3.3, 3.6, 3.9].reduce((m, k) => Math.max(m, lt > k && lt < k + .14 ? 1 - (lt - k) / .14 : 0), 0);
    return [live(doorHut(276, 1776, 2.4, N, { knock: kn, bulb: 0, leak: .55 + .2 * S(lt * 2) + (lt > 2.8 ? .2 : 0), feet: lt > 2.6 ? -10 : 0 }) + rainSvg(lt, 40, .12) + tint('#0a1a2a', .45))];
  } },
  // 2 · Extreme wide, golden dusk: Dev small at the roof edge; the city goes on for ever. Crane down onto him; title.
  { s: 5.5, e: 13, name: 'title', cam: [[0, { y: -320, z: 1.06 }], [7.5, { y: 0, z: 1 }]], draw(lt) {
    return [L('sky_dusk', .05), live(crows(380, 520, 9, 6, '#3a2a3a', lt), .1), L('far_dusk', .2), L('mid_dusk', .4), L('near_dusk', .7), L('roof_dusk', 1),
      live(cast({ x: 330, y: 1562, s: 30, yaw: PI * .92, pal: DEV, pose: { ...walk(0, 0), head: [-.1 + .05 * S(lt), .2], spine: [.02 * S(lt * 1.3), 0, 0] }, light: 1 }), 1)];
  } },
  // 3 · The street at dusk: Dev walks toward us, phone in hand. The blackout sweeps from the far end to us.
  { s: 13, e: 19.5, name: 'street', cam: [[0, { z: 1.0, y: 0 }], [6.5, { z: 1.1, y: 30 }]], draw(lt) {
    const out = seg(lt, 3.6, 5.2), z = lerp(.0, 1, seg(lt, 0, 6.5)), stop = lt > 4.6;
    const ph = (stop ? 4.6 : lt) * 5.2, s = lerp(70, 112, sm(z)), y = lerp(1330, 1660, sm(z));
    const pose = stop ? { lSh: [.6, .1], lEl: 1.7, rSh: [.1, -.1], head: [-.45 * sm(seg(lt, 4.6, 5.4)), .15], spine: [-.05, 0, 0] } : { ...walk(ph), lSh: [.6, .1], lEl: 1.8, head: [.25, 0] };
    return [L('lane_dark', 1), L('lane_lit', 1, { sweep: out }), live(shadow(540, y, s * .7) + cast({ x: 540, y, s, yaw: 0, pal: DEV, pose, light: out > .5 ? 1 : -1 }), 1),
      live(tint('#1a1030', .25 * out) + (out > 0 && out < 1 ? `<rect width="${W}" height="${H}" fill="#fff" opacity="${f((1 - out) * .06 * (hash(Math.floor(lt * 30)) > .5))}"/>` : ''), 1)];
  } },
  // 4 · Insert: the phone in his hand dies.
  { s: 19.5, e: 22.5, name: 'phone', cam: [[0, { z: 1 }], [3, { z: 1.06 }]], draw(lt) {
    const on = lt < 1.6 || (lt > 1.8 && lt < 1.9), x = 540, y = 1000;
    let o = `<rect x="${x - 230}" y="${y - 420}" width="460" height="840" rx="56" fill="#0e0e12" stroke="#2a2a32" stroke-width="10"/>`;
    o += on ? `<rect x="${x - 205}" y="${y - 390}" width="410" height="780" rx="36" fill="#18263a"/><text x="${x}" y="${y - 140}" fill="#e8eef8" font-family="Liberation Sans" font-size="110" text-anchor="middle" font-weight="700">21:47</text>`
      + `<text x="${x}" y="${y - 70}" fill="#a8b8d0" font-family="Liberation Sans" font-size="34" text-anchor="middle">No service</text><rect x="${x - 60}" y="${y + 60}" width="110" height="52" rx="8" fill="none" stroke="#e85a4a" stroke-width="6"/><rect x="${x + 52}" y="${y + 74}" width="10" height="24" fill="#e85a4a"/><rect x="${x - 52}" y="${y + 68}" width="10" height="36" fill="#e85a4a"/><text x="${x}" y="${y + 190}" fill="#e85a4a" font-family="Liberation Sans" font-size="40" text-anchor="middle">1%</text>` : `<rect x="${x - 205}" y="${y - 390}" width="410" height="780" rx="36" fill="#050507"/><path d="M${x - 150},${y - 300} L${x + 60},${y - 360}" stroke="#ffffff" stroke-width="40" opacity=".05"/>`;
    o += `<path d="M${x - 260},${y + 200} q-80,160 -60,520 l340,0 q40,-260 -40,-420 Z" fill="${DEV.skin}" stroke="${DEV.ink}" stroke-width="6"/><path d="M${x + 220},${y - 60} q60,20 50,90 q-10,40 -60,30 Z M${x + 225},${y + 60} q60,20 50,90 q-10,40 -60,30 Z M${x + 220},${y + 180} q55,20 45,80 q-10,40 -55,30 Z" fill="${DEV.skin}" stroke="${DEV.ink}" stroke-width="6"/>`;
    o += `<path d="M${x - 330},${y + 560} l420,0 l40,500 l-500,0 Z" fill="${DEV.top}" stroke="${DEV.ink}" stroke-width="6"/>`;
    return [L('lane_blur', 1), live(tint('#000', .35) + o + (on ? `<circle cx="${x}" cy="${y}" r="520" fill="#4a7ab0" opacity=".08"/>` : ''), 1)];
  } },
  // 5 · The empty street, night. Over Dev's shoulder: shapes standing in the haze, far down the lane.
  { s: 22.5, e: 28, name: 'empty', cam: [[0, { z: 1 }], [5.5, { z: 1.14, y: -20 }]], draw(lt) {
    let z = ''; for (let k = 0; k < 6; k++) { const x = 380 + k * 62 + 20 * S(k * 3), s = 12 + (k % 3) * 2.4; z += cast({ x, y: 1010 + (k % 3) * 22, s, yaw: PI * (k % 2 ? .9 : 1.1), pal: DEAD, pose: shamble(lt * 1.2 + k, k) }); }
    return [L('lane_night', 1), live(z + haze(900, 1150, N.haze, .55), 1), live(rainSvg(lt, 120, .25), 1),
      live(cast({ x: 830, y: 2160, s: 175, yaw: PI * .82, pal: DEV, pose: { head: [.05, -.3 + .1 * sm(seg(lt, 2, 4))], spine: [.05, 0, 0], lSh: [.2, .1], rSh: [.15, -.1], drop: 0 }, light: 1 }), 1.25)];
  } },
  // 6 · Close-up: Dev's eyes. Wide, wet, the street's teal on one cheek.
  { s: 28, e: 31, name: 'eyes', cam: [[0, { z: 1.0 }], [3, { z: 1.12, y: -40 }]], draw(lt) {
    const look = [lerp(-.7, .8, sm(seg(lt, .4, 1.4))), 0], bl = lt > 1.9 && lt < 2.05 ? 1 : 0;
    return [L('bokeh', .3), live(portrait({ x: 540, y: 1470, s: 900, yaw: .12, pal: DEV, expr: 'wide', look, blink: bl, wet: true, id: 6 }) + sideLight('#3a8ab0', 1, .22) + tint('#0c2030', .3), 1)];
  } },
  // 7 · A car alarm. Orange in the haze. One by one, every head turns toward us.
  { s: 31, e: 35, name: 'alarm', cam: [[0, { z: 1.05 }], [.5, { z: 1.0 }, out], [4, { z: 1.02 }]], draw(lt) {
    const fl = (Math.floor(lt * 2.6) % 2 === 0) ? 1 : 0, CAR = 1180;
    let car = `<path d="M180,${CAR} q20,-120 140,-150 l120,-80 q60,-30 200,-30 q160,0 220,50 l90,70 q110,20 130,140 l0,40 l-900,0 Z" fill="#3a4258" stroke="#0a0c12" stroke-width="6"/><path d="M440,${CAR - 200} l70,-55 h180 l70,55 Z" fill="#1a2232"/>`;
    car += `<circle cx="330" cy="${CAR + 40}" r="70" fill="#0a0c12"/><circle cx="830" cy="${CAR + 40}" r="70" fill="#0a0c12"/>`;
    car += [[210, CAR - 40], [960, CAR - 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${fl ? 26 : 12}" fill="${fl ? '#ffb040' : '#6a4a20'}" ${fl ? 'filter="url(#glow)"' : ''}/>`).join('');
    const CROWD = [[150, 1430, 52], [400, 1385, 40], [640, 1470, 64], [880, 1400, 46], [300, 1560, 84], [960, 1600, 92], [560, 1360, 34]].sort((p, q) => p[1] - q[1]);
    let z = ''; CROWD.forEach(([x, y, sc], k) => { const turn = sm(seg(lt, .4 + k * .38, 1.1 + k * .38));
      z += shadow(x, y, sc * .6) + cast({ x, y, s: sc, yaw: lerp(PI * (k % 2 ? .85 : 1.15), (x < 540 ? .35 : -.35), turn), pal: DEAD, pose: shamble(lt * 1.4 + k, k) }); });
    return [L('lane_night', .8), live(car, .9), live(`<circle cx="585" cy="${CAR - 40}" r="900" fill="#ff9a30" opacity="${fl * .12}"/>`, .9), live(z, 1), live(rainSvg(lt, 100, .22), 1)];
  } },
  // 8 · The chase, tracking beside him through the market. Everything moves.
  { s: 35, e: 42.5, name: 'chase', cam: [[0, { z: 1.0 }], [7.5, { z: 1.04 }]], draw(lt) {
    const v = 900, sh = (Math.floor(lt * 30) % 3) * 2;
    let z = ''; for (const [k, x0, d] of [[0, 160, .8], [1, -40, 1.1], [2, -200, 1.4]]) { const x = x0 + 40 * S(lt * .9 + k); z += shadow(x, 1640, 60) + cast({ x, y: 1640 + k * 4, s: 64, yaw: PI / 2 - .15, pal: DEAD, pose: { ...run(lt * 9 * d + k), lSh: [1.4, .2], rSh: [1.2, -.2], lEl: .3, rEl: .3, head: [.3, .2] } }); }
    const dx = 620 + 30 * S(lt * .7);
    return [L('market_far', .15, { scrollX: lt * v * .15 }), L('stalls', .55, { scrollX: lt * v * .55 }), live(z + shadow(dx, 1640, 64) + cast({ x: dx, y: 1636 - sh, s: 68, yaw: PI / 2 + .12, pal: DEV, pose: run(lt * 10.5) }), 1),
      L('posts', 1.6, { scrollX: lt * v * 1.8 }), live(rainSvg(lt, 120, .28, -40), 1)];
  } },
  // 9 · Top-down: the lane from above, Dev a red mark running up the frame with the dark spreading behind him.
  { s: 42.5, e: 46, name: 'top', cam: [[0, { y: 0, z: 1.05 }], [3.5, { y: -900, z: 1.0 }, x => x]], draw(lt, d, t, cam) {
    const yy = 1200 - lt * 260 - 900 * lt / 3.5 + 900 * lt / 3.5;   // he gains on the camera a little
    let z = ''; for (let k = 0; k < 7; k++) { const zy = yy + 360 + k * 90 + 80 * S(k * 2.1) + lt * 30 * (k % 3), zx = 470 + (hash(k) - .5) * 260;
      z += shadow(zx, zy, 34) + cast({ x: zx, y: zy, s: 46, yaw: PI + (hash(k + 4) - .5) * .5, pitch: 1.15, pal: DEAD, pose: run(lt * 9 + k) }); }
    const dvY = yy - lt * 250;
    return [L('topdown', 1), live(z + shadow(540, dvY - lt * 0, 36) + cast({ x: 540, y: dvY, s: 48, yaw: PI, pitch: 1.15, pal: DEV, pose: run(lt * 11) }), 1), live(rainSvg(lt, 80, .2, 0), 1)];
  } },
  // 10 · Low angle, looking up: the jump between buildings, against the moon. Time slows at the top.
  { s: 46, e: 49.5, name: 'jump', cam: [[0, { z: 1.0, r: -3 }], [3.5, { z: 1.08, r: 3 }]], draw(lt) {
    const k = seg(lt, .3, 3.1), kk = k < .5 ? .5 - .5 * Math.pow(1 - 2 * k, 2.2) : .5 + .5 * Math.pow(2 * k - 1, 2.2);   // ease: slow in the middle
    const x = lerp(-150, 1250, kk), y = lerp(1500, 1500, kk) - 650 * S(PI * kk);
    return [L('gap', .6), live(cast({ x, y, s: 92, yaw: PI / 2, pitch: -.45, pal: DEV, pose: leap(kk), light: 1 }), 1), live(rainSvg(lt, 70, .2, 10), 1)];
  } },
  // 11 · Insert: at the ledge, a hand closes on his ankle. He kicks it loose.
  { s: 49.5, e: 52, name: 'grab', cam: [[0, { z: 1.08 }], [.9, { z: 1.12 }], [1.1, { z: 1.0, x: 30 }, out], [2.5, { z: 1.03 }]], draw(lt) {
    // his knee on the ledge lip, the shin hanging down the wall; a dead hand closes on the ankle from below. The kick.
    const kick = sm(seg(lt, .95, 1.15)) * (1 - sm(seg(lt, 1.3, 1.9))), drop = sm(seg(lt, 1.1, 2.0)), held = lt < 1.12;
    const KX = 820, KY = 1150, ang = .35 - kick * .9 + (held ? .04 * Math.sin(lt * 26) : 0), L1 = 520;
    const ax = KX - Math.sin(ang) * L1, ay = KY + Math.cos(ang) * L1;   // ankle
    const cap = (x0, y0, x1, y1, w, col) => `<path d="M${f(x0)},${f(y0)} L${f(x1)},${f(y1)}" stroke="#11131a" stroke-width="${f(w + 12)}" stroke-linecap="round"/><path d="M${f(x0)},${f(y0)} L${f(x1)},${f(y1)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
    let o = `<rect x="-400" y="1150" width="1900" height="1500" fill="#1a1f2c"/>` + Array.from({ length: 16 }, (_, k) => `<path d="M-400,${1220 + k * 70} H1500" stroke="#11141c" stroke-width="4"/>`).join('');
    o += `<rect x="-400" y="1110" width="1900" height="50" fill="#4a5470"/><rect x="-400" y="1160" width="1900" height="26" fill="#000" opacity=".45"/>`;
    // the dead arm from below the frame
    const hx = ax - 10 - drop * 60, hy = ay + 40 + drop * 1000;
    o += cap(hx + 140, hy + 900, hx + 30, hy + 80, 88, DEAD.skin) + `<path d="M${f(hx + 120)},${f(hy + 900)} L${f(hx + 30)},${f(hy + 120)}" stroke="${DEAD.skinS}" stroke-width="30" stroke-linecap="round" opacity=".7"/>`;
    // his leg: thigh over the ledge from the top of frame, the shin down the wall, a white sneaker
    o += cap(1250, -300, KX, KY, 150, DEV.legs) + cap(KX, KY, ax, ay, 112, DEV.legs) + `<path d="M${f(KX - 40)},${f(KY + 20)} L${f(ax + 30)},${f(ay - 30)}" stroke="${DEV.legsS}" stroke-width="40" stroke-linecap="round" opacity=".6"/>`;
    o += `<g transform="rotate(${f(-ang * 57.3)} ${f(ax)} ${f(ay)})"><path d="M${f(ax - 70)},${f(ay - 30)} l0,80 q0,40 40,46 l170,0 q40,-6 30,-50 q-20,-30 -90,-40 l-10,-36 Z" fill="${DEV.shoe}" stroke="#11131a" stroke-width="10"/><path d="M${f(ax - 70)},${f(ay + 70)} l230,0" stroke="${DEV.shoeS}" stroke-width="16"/></g>`;
    // the hand: a palm behind the ankle and four fingers curled over the front of the jeans
    if (held) o += `<path d="M${f(hx - 80)},${f(hy + 20)} q-10,-120 70,-150 q90,-10 120,60 q10,80 -60,110 Z" fill="${DEAD.skin}" stroke="#11131a" stroke-width="10"/>`
      + [0, 1, 2, 3].map(i => cap(hx - 60 + i * 34, hy - 70 - i * 6, hx - 20 + i * 30, hy - 170 - i * 4, 26, DEAD.skin)).join('') + cap(hx + 90, hy - 20, hx + 100, hy - 110, 28, DEAD.skin);
    else o += `<path d="M${f(hx - 60)},${f(hy - 30)} q20,-110 100,-80 q60,40 20,110 q-60,30 -120,-30 Z" fill="${DEAD.skin}" stroke="#11131a" stroke-width="10"/>` + [0, 1, 2].map(i => cap(hx - 30 + i * 36, hy - 100, hx - 50 + i * 40, hy - 180, 24, DEAD.skin)).join('');
    return [L('gap', .4), live(o + rainSvg(lt, 60, .25, -10), 1)];
  } },
  // 12 · Crane: Dev climbs the fire escape; the camera rises faster than he does and the dark city opens behind the roof.
  { s: 52, e: 57, name: 'climb', cam: [[0, { y: 900, z: 1.0 }], [5, { y: -1500, z: 1.0 }, io]], draw(lt) {
    const y = 1900 - lt * 320;
    return [L('sky_night', .02, { oy: -700 }), L('far_night', .12, { oy: -1150 }), L('mid_night', .2, { oy: -1050 }), L('wall', 1), live(cast({ x: 540, y, s: 112, yaw: PI, pal: DEV, pose: climb(lt * 5.5) }) + rainSvg(lt, 80, .2), 1)];
  } },
  // 13 · Wide, night — the title shot again, the city dark. Dev runs for the door hut and is gone inside.
  { s: 57, e: 63, name: 'roof', cam: [[0, { z: 1.0, y: 0 }], [6, { z: 1.06, y: -20 }]], draw(lt) {
    const k = seg(lt, .3, 4.2), x = lerp(120, 830, k), vis = lt < 4.25, bulb = lt > 4.4 && lt < 4.55 ? .2 : (lt > 5.2 && lt < 5.3 ? 0 : 1);
    return [L('sky_night', .05), L('far_night', .2), L('mid_night', .4), L('near_night', .7), L('roof_night', 1),
      live(doorHut(880, 1530, .3, N, { bulb, leak: lt > 4.3 ? .6 : 0 }) + (vis ? shadow(x, 1555, 18) + cast({ x, y: 1552, s: 26, yaw: PI / 2 - .3, pal: DEV, pose: run(lt * 11) }) : '') + rainSvg(lt, 140, .3), 1)];
  } },
  // 14 · Inside the hut, back to the door. The bulb swings. Knocks shake the door against his spine.
  { s: 63, e: 67.5, name: 'inside', cam: [[0, { z: 1.0 }], [4.5, { z: 1.1, y: -60 }]], draw(lt) {
    const knocks = [1.0, 1.3, 1.6, 3.0, 3.25, 3.5], kn = knocks.reduce((m, k) => Math.max(m, lt > k && lt < k + .16 ? 1 - (lt - k) / .16 : 0), 0);
    const sw = .35 * S(lt * 2.1) * Math.exp(-lt * .15) + kn * .1, bx = 540 + 220 * S(sw), by = 120 + 220 * C(sw);
    const [gi, gd] = rad([[0, '#ffc070', .55], [1, '#ffc070', 0]]);
    let o = `<g transform="translate(${f(kn * 8)} 0)">` + cast({ x: 540, y: 1650, s: 150, yaw: 0, pal: DEV, pose: { lSh: [.1, .3 + kn * .2], rSh: [.1, -.3 - kn * .2], lEl: .2, rEl: .2, head: [-.15 + kn * .25, .05], spine: [-.08, 0, 0], drop: -kn * .05 }, expr: kn > .2 ? 'wide' : 'narrow', light: bx > 540 ? -1 : 1 }) + '</g>';
    o = `<defs>${gd}</defs><circle cx="${f(bx)}" cy="${f(by)}" r="900" fill="url(#${gi})" style="mix-blend-mode:screen"/>` + o + `<path d="M540,-480 L${f(bx)},${f(by - 30)}" stroke="#0a0a0a" stroke-width="5"/><circle cx="${f(bx)}" cy="${f(by)}" r="26" fill="#fff4d0" filter="url(#glow)"/>`;
    for (let k = 0; k < 10; k++) if (kn > 0) o += `<circle cx="${f(200 + hash(k + Math.floor(lt * 4)) * 700)}" cy="${f(420 + (lt * 200 + k * 140) % 1200)}" r="3" fill="#d8c8a8" opacity=".6"/>`;
    return [L('interior', .5, { shake: kn * 10 }), live(o, 1)];
  } },
  // 15 · Close-up, Dev. Her voice through the steel: "Dev... please. It's me."
  { s: 67.5, e: 72.5, name: 'please', cam: [[0, { z: 1.0 }], [5, { z: 1.16, y: -30 }]], draw(lt) {
    const bl = (lt > 2.3 && lt < 2.45) ? 1 : 0;
    return [L('interior', .25), live(tint('#000', .35) + portrait({ x: 560, y: 1500, s: 860, yaw: -.25, pal: DEV, expr: 'sad', look: [.35, lt > 2.6 ? .5 : .2], blink: bl, wet: lt > 3, id: 15 }) + sideLight('#ffb060', -1, .2), 1)];
  } },
  // 16 · Pixel memory (drawn on the pixel canvas): kids on the floor, a CRT, a race; she slows down so he wins.
  { s: 72.5, e: 79, name: 'memory', pixel: true, cam: [[0, { z: 1 }]], draw() { return []; } },
  // 17 · Insert: his hand on the bolt. It shakes.
  { s: 79, e: 82, name: 'bolt', cam: [[0, { z: 1.0 }], [3, { z: 1.12 }]], draw(lt) {
    const reach = sm(seg(lt, .2, 1.8)), tr = 4 * S(lt * 31) * (1 - seg(lt, 2.2, 3)), hx = lerp(1200, 690, reach) + tr, hy = 940 + tr * .6;
    let o = `<rect x="-400" y="-600" width="1900" height="3200" fill="#3c4458"/><rect x="-400" y="300" width="1900" height="30" fill="#343a4c"/><rect x="-400" y="1500" width="1900" height="30" fill="#343a4c"/>`;
    o += `<rect x="220" y="860" width="560" height="160" rx="16" fill="#6a7080" stroke="#111" stroke-width="8"/><rect x="250" y="900" width="680" height="80" rx="20" fill="#b8bec8" stroke="#111" stroke-width="8"/><rect x="560" y="820" width="60" height="100" rx="14" fill="#9aa0ae" stroke="#111" stroke-width="8"/>`;
    o += `<path d="M${f(hx + 500)},${f(hy + 300)} L${f(hx + 60)},${f(hy + 40)} q-60,-20 -70,-80 q20,-40 80,-20 L${f(hx + 260)},${f(hy - 40)} L${f(hx + 600)},${f(hy + 100)} Z" fill="${DEV.skin}" stroke="${DEV.ink}" stroke-width="8"/>`;
    o += `<path d="M${f(hx + 20)},${f(hy - 70)} q-20,40 20,60 M${f(hx + 80)},${f(hy - 50)} q-15,40 20,60" stroke="${DEV.skinS}" stroke-width="7" fill="none"/>`;
    o += `<path d="M${f(hx + 480)},${f(hy + 250)} L${f(hx + 900)},${f(hy + 420)} L${f(hx + 900)},${f(hy - 60)} L${f(hx + 560)},${f(hy + 60)} Z" fill="${DEV.top}" stroke="${DEV.ink}" stroke-width="8"/>`;
    const [gi, gd] = rad([[0, '#ffc070', .4], [1, '#ffc070', 0]]);
    return [live(`<defs>${gd}</defs>` + o + `<circle cx="540" cy="200" r="1300" fill="url(#${gi})" style="mix-blend-mode:screen"/>` + tint('#000', .2), 1)];
  } },
  // 18 · Lightning. Through the wired glass for one white instant: Priya, her arm bandaged, her palm on the glass.
  { s: 82, e: 84.5, name: 'reveal', cam: [[0, { z: 1.0 }], [2.5, { z: 1.08 }]], draw(lt) {
    const fl = [[.5, .12], [.75, .5], [1.45, .1]].reduce((m, [a, d]) => Math.max(m, lt > a && lt < a + d ? 1 : 0), 0);
    let o = `<rect x="-400" y="-600" width="1900" height="3200" fill="#1a1e2a"/><rect x="250" y="500" width="580" height="760" fill="#05070c" stroke="#0a0a0e" stroke-width="20"/>`;
    o += `<clipPath id="glass"><rect x="260" y="510" width="560" height="740"/></clipPath><g clip-path="url(#glass)">`;
    o += fl ? `<rect x="260" y="510" width="560" height="740" fill="#dfe8ff"/>` + cast({ x: 540, y: 2300, s: 230, yaw: -.15, pal: { ...PRIYA, skin: '#a8a090', skinS: '#706a5c' }, bandage: 'r', expr: 'sad', pose: { rSh: [2.3, -.1], rEl: 1.3, lSh: [.1, .1], head: [.05, -.1] }, light: 1 }) + tint('#a0b0d0', .35) : `<rect x="260" y="510" width="560" height="740" fill="#080a10"/>`;
    for (let k = 0; k < 9; k++) o += `<path d="M260,${510 + k * 90} L820,${510 + k * 90 + 90}" stroke="#2a2e38" stroke-width="3"/><path d="M820,${510 + k * 90} L260,${510 + k * 90 + 90}" stroke="#2a2e38" stroke-width="3"/>`;
    o += `</g>` + (fl ? tint('#e8f0ff', .35, 'screen') : '');
    return [live(o, 1)];
  } },
  // 19 · ECU, the handle. It turns. Cut to black.
  { s: 84.5, e: 86.5, name: 'handle', cam: [[0, { z: 1.22, y: 40 }], [2, { z: 1.3, y: 50 }]], draw(lt) {
    const hd = sm(seg(lt, .3, 1.6)) * .9;
    return [live(doorHut(276, 1776, 2.4, N, { bulb: 0, leak: .8, handle: hd, feet: -10 }) + tint('#0a1a2a', .45) + (lt > 1.75 ? `<rect x="-400" y="-600" width="1900" height="3200" fill="#000"/>` : ''), 1)];
  } },
  // 20 · Dawn. The same roof, empty. The hut door stands open. The crows come back. End card.
  { s: 86.5, e: 92, name: 'dawn', cam: [[0, { z: 1.08, y: -60 }], [5.5, { z: 1.0, y: -200 }, x => x]], draw(lt) {
    const door = `<rect x="${880 - 51}" y="${1530 - 210}" width="102" height="210" fill="#0a0810"/>`;
    return [L('sky_dawn', .05), live(crows(560, 700, 7, 9, '#4a3a4a', lt), .1), L('far_dawn', .2), L('mid_dawn', .4), L('near_dawn', .7), L('roof_dawn', 1),
      live(doorHut(880, 1530, .3, A, { bulb: 0 }) + door, 1)];
  } },
];

// what is said, and when (the voice files are cut to fit; the edit reads this too)
export const LINES = [
  { t: .5, who: 'dev', text: "Don't open the door." }, { t: 2.4, who: 'dev', text: 'No matter who knocks.' },
  { t: 14.0, who: 'dev', text: 'The night the lights went out, the whole city went quiet.' },
  { t: 58.0, who: 'dev', text: 'I made it to the roof. I bolted the door.' },
  { t: 68.6, who: 'priya', text: "Dev... please. It's me." },
  { t: 74.0, who: 'dev', text: 'She always let me win.' },
  { t: 88.2, who: 'dev', text: 'By morning, the door was open.' },
];
// sound cues for the score (seconds): hits, risers, knocks, the alarm, thunder
export const CUES = {
  knock: [1.0, 1.35, 1.7, 3.3, 3.6, 3.9, 64.0, 64.3, 64.6, 66.0, 66.25, 66.5], blackout: 16.6, phoneDie: 21.1, alarm: 31.0,
  hits: [5.5, 28, 35, 46, 50.45, 57, 82.5], thunder: [61.5, 82.5, 83.2], whoosh: [42.5, 46.2, 52], door: 61.3, bolt: 81.0, cut: 86.25, title: 9,
};
