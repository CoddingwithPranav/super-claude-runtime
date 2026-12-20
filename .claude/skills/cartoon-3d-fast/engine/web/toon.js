// Bean characters, drawn on a canvas card. Design space 600 x 1000 (drawn at 2x onto 1200 x 2000), soles at y = 975,
// 1 unit = 2.25 mm. Proportions, faces, poses and ink follow reference/spec.json "characters".
// drawBean(g, outfit, pose) is pure: the same outfit + pose always draws the same card, which is what lets
// main.js cache a card by its key and redraw only when a rounded pose value changes.
import { Pen, INK, rad, mul, mix, curve, ellPts, thickAngle, blob, LIGHT, rgba } from './pen.js';

export const SKIN = { light: '#ffe2c2', warm: '#f5c9a0', pale: '#ecd0b6', brown: '#c99067' };
const CX = 300, SOLE = 975;
const HW = 236, U = HW / 100, HH = 212;          // head width, unit, head height
const LEG = 1.38 * HH, HIP = SOLE - LEG;          // ~682
const TORSO = 1.08 * HH;                          // ~229
const NECK = HIP - TORSO + 12;                    // where the head sits on the body
const SIT_HIP = SOLE - 200;                       // seated: hips at seat height (0.45 m)
const HEAD = { x: CX, y: NECK - HH * 0.47, rx: HW / 2, ry: HH / 2 };
const EYE_Y = 333, EYE_DX = 13 * U, MOUTH_Y = 402;
const OW = 5 * U * 0.5;                           // outline (5u at full card scale; the card is drawn at 2x)

const shade = (c) => mul(c, [0.72, 0.7, 0.78]);
const TH = thickAngle(LIGHT);

// ---------- arms ----------
// Offsets from the right shoulder (screen right), x outward. Left arms mirror x.
const ARMS = {
  hang: { e: [16, 86], h: [24, 172] },
  point: { e: [78, 14], h: [152, -6], hand: 'point' },
  up: { e: [42, -72], h: [58, -168], hand: 'open' },
  wave: { e: [64, -42], h: [80, -132], hand: 'open' },
  hip: { e: [80, 72], h: [16, 138] },
  belly: { e: [40, 96], h: [-54, 128], over: 1 },
  cheek: { e: [62, 30], h: [14, -96], over: 2, hand: 'open' },
  salute: { e: [92, -38], h: [-34, -212], over: 2, hand: 'flat' },
  thumb: { e: [46, 82], h: [88, 52], hand: 'thumb' },
  shrug: { e: [64, 64], h: [118, 8], hand: 'open' },
  reach: { e: [72, 42], h: [146, 34], hand: 'open' },
  lift: { e: [52, -84], h: [10, -206], hand: 'open' },
  cross: { e: [34, 92], h: [-96, 82], over: 1 },
  hold: { e: [36, 86], h: [58, 128] },
  holdUp: { e: [64, 8], h: [84, -64] },
  front: { e: [30, 92], h: [-30, 150], over: 1 },  // both hands in front at the waist (holding a knife, a cake)
};

function armGeo(side, name, wave = 0) {
  const a = ARMS[name] || ARMS.hang, s = side === 'R' ? 1 : -1;
  const sh = [CX + s * 72, NECK + 26];
  let e = a.e, h = a.h;
  if (name === 'wave') h = [h[0] + 22 * Math.sin(wave * Math.PI * 2), h[1]];
  return { sh, e: [sh[0] + s * e[0], sh[1] + e[1]], h: [sh[0] + s * h[0], sh[1] + h[1]], over: a.over || 0, hand: a.hand || 'dot', s };
}

function drawHand(p, A, skin) {
  const [x, y] = A.h;
  if (A.hand === 'point') { p.line([[x, y], [x + A.s * 34, y - 4]], skin, 8, 3); }
  if (A.hand === 'thumb') { p.line([[x, y - 4], [x + A.s * 4, y - 34]], skin, 9, 3); }
  if (A.hand === 'flat') { p.ell(x, y, 22, 11, skin, 3.5, A.s * -12); return; }
  p.ell(x, y, A.hand === 'open' ? 15 : 13.5, A.hand === 'open' ? 15 : 13.5, skin, 3.5);
}

function drawArm(p, A, sleeve, skin) {
  p.line(curve(A.sh, A.e, A.h, 12), sleeve, 5.2 * U, 3.2);
  drawHand(p, A, skin);
}

// ---------- props ----------
function drawProp(p, prop, A) {
  if (!prop) return;
  const [x, y] = A.h, s = A.s;
  const k = prop.kind;
  if (k === 'sign') {
    const w = prop.w || 220, hgt = prop.h || 120, by = y - 70 - hgt;
    p.line([[x, y + 30], [x, by + hgt]], '#8a5a34', 12, 3);
    p.poly([[x - w / 2, by], [x + w / 2, by + 6], [x + w / 2 - 4, by + hgt], [x - w / 2 + 3, by + hgt - 5]], prop.col || '#e8d3a2', 5);
    p.text(prop.text || '', x, by + hgt / 2 + 2, { size: prop.size || 64, col: prop.ink || '#5a1e1e' });
    p.dot(x, y, 14, '#ffe2c2');
  } else if (k === 'rifle') {
    const ang = rad(prop.angle ?? (s > 0 ? -12 : 192)), L = 300, dx = Math.cos(ang), dy = Math.sin(ang);
    const a = [x - dx * 70, y - dy * 70], b = [x + dx * (L - 70), y + dy * (L - 70)];
    p.line([a, [a[0] + dx * 110, a[1] + dy * 110]], '#7a4a26', 22, 4);
    p.line([[a[0] + dx * 100, a[1] + dy * 100], b], '#59606a', 9, 3.5);
    if (prop.smoke) p.dot(b[0] + dx * 18, b[1] + dy * 18, 10 * prop.smoke, '#fff3c0');
  } else if (k === 'telescope') {
    p.line([[x - 10, y + 6], [x + s * 120, y - 60]], '#c9a14a', 18, 4);
    p.line([[x + s * 120, y - 60], [x + s * 150, y - 78]], '#e0bc62', 24, 4);
  } else if (k === 'knife') {
    p.line([[x, y + 4], [x, y - 28]], '#5a3a22', 12, 3);
    p.poly([[x - 9, y - 28], [x + 9, y - 28], [x + 3, y - 120], [x - 4, y - 112]], '#d8dde6', 4);
  } else if (k === 'stamp') {
    p.line([[x, y + 10], [x, y - 40]], '#6a3f22', 18, 4);
    p.ell(x, y - 48, 20, 16, '#6a3f22', 4);
    p.poly([[x - 44, y + 10], [x + 44, y + 10], [x + 44, y + 32], [x - 44, y + 32]], '#8b2a2a', 4);
  } else if (k === 'potato') {
    p.ell(x, y - 4, 26, 19, '#b88a52', 4, 20);
    p.dot(x - 8, y - 8, 3, '#7a5530'); p.dot(x + 9, y - 1, 3, '#7a5530');
  } else if (k === 'stick') {
    p.line([[x - s * 30, y - 150], [x + s * 70, y + 330]], '#7a5a34', 13, 3.5);
  } else if (k === 'bag') {
    p.poly([[x - 30, y - 6], [x + 30, y - 6], [x + 38, y + 60], [x - 38, y + 60]], '#e8d9b8', 4);
    p.stroke([[x - 30, y + 4], [x + 30, y + 4]], 3, '#b8a37a'); p.dot(x - 8, y + 30, 6, '#d94a5a'); p.dot(x + 12, y + 40, 6, '#4aa0d9');
  } else if (k === 'can') {
    p.poly([[x - 46, y + 10], [x + 46, y + 10], [x + 46, y + 130], [x - 46, y + 130]], '#b8312f', 4.5);
    p.line([[x - 20, y + 10], [x - 20, y - 14], [x + 20, y - 14], [x + 20, y + 10]], '#8a2422', 8, 3); p.poly([[x + 30, y + 10], [x + 44, y - 20], [x + 54, y - 16], [x + 44, y + 12]], '#8a2422', 3);
    p.stroke([[x - 30, y + 40], [x + 30, y + 100]], 4, '#8a2422'); p.stroke([[x + 30, y + 40], [x - 30, y + 100]], 4, '#8a2422');
  } else if (k === 'suitcase') {
    p.line([[x - 18, y], [x - 18, y + 20], [x + 18, y + 20], [x + 18, y]], '#3a2a20', 7, 2.5);
    p.poly([[x - 70, y + 20], [x + 70, y + 20], [x + 70, y + 130], [x - 70, y + 130]], prop.col || '#8a5a3a', 4.5); p.stroke([[x - 70, y + 50], [x + 70, y + 50]], 4, '#5a3a24');
  } else if (k === 'notebook') {
    p.poly([[x - 44, y - 70], [x + 44, y - 64], [x + 44, y + 40], [x - 44, y + 34]], '#e8e2d0', 4); p.line([[x - 44, y - 70], [x - 44, y + 34]], '#5a6a3a', 10, 2);
    for (let i = 0; i < 4; i++) p.stroke([[x - 30, y - 46 + i * 20], [x + 30, y - 42 + i * 20]], 2.5, '#8a8270');
  } else if (k === 'binoculars') {
    for (const d of [-16, 16]) p.poly([[x + d - 13, y - 52], [x + d + 13, y - 52], [x + d + 13, y], [x + d - 13, y]], '#2c2c33', 3.5);
  } else if (k === 'scroll') {
    p.poly([[x - 70, y - 120], [x + 70, y - 120], [x + 70, y + 10], [x - 70, y + 10]], '#efe2bf', 4);
    for (let i = 0; i < 4; i++) p.stroke([[x - 50, y - 90 + i * 24], [x + 40 - (i % 2) * 30, y - 90 + i * 24]], 4, '#9a8460');
  }
}

// ---------- hats & hair ----------
function drawHat(p, hat, hx, hy) {
  if (!hat) return;
  const top = hy - HEAD.ry, c = hat.col || '#3a3a46', dk = shade(c);
  const k = hat.kind;
  if (k === 'slouch' || k === 'straw') {
    p.ell(hx, top + 34, 168, 30, c, OW);
    const crown = blob(hx, top - 4, 92, 58, { n: 2.2, egg: -0.05, jit: 0.01 });
    p.shadedFill(crown, c, dk, LIGHT, 90, 0.35); p.inkRing(crown, OW, TH);
    p.poly([[hx - 90, top + 18], [hx + 90, top + 18], [hx + 88, top + 38], [hx - 88, top + 38]], hat.band || mul(c, 0.55), 0);
    if (k === 'straw') for (let i = -3; i <= 3; i++) p.stroke([[hx + i * 34, top + 38], [hx + i * 46, top + 54]], 2.5, mul(c, 0.7));
  } else if (k === 'kepi') { // 1850s forage cap: a soft top that tips forward, a leather visor
    p.poly([[hx - 88, top + 42], [hx + 88, top + 42], [hx + 104, top - 52], [hx - 70, top - 30]], c, OW);
    p.poly([[hx - 88, top + 30], [hx + 88, top + 30], [hx + 88, top + 46], [hx - 88, top + 46]], mul(c, 0.7), 3);
    p.poly([[hx - 82, top + 44], [hx + 82, top + 44], [hx + 64, top + 66], [hx - 64, top + 66]], '#1d1a1f', 4);
    p.dot(hx, top + 6, 10, '#d9b24c');
  } else if (k === 'shako') { // tall cylinder, brass plate, pompom
    p.poly([[hx - 84, top + 46], [hx + 84, top + 46], [hx + 74, top - 112], [hx - 74, top - 112]], c, OW);
    p.ell(hx, top - 112, 74, 16, mul(c, 1.25), OW);
    p.poly([[hx - 30, top - 50], [hx + 30, top - 50], [hx + 24, top + 10], [hx - 24, top + 10]], '#d9b24c', 4);
    p.dot(hx, top - 132, 18, hat.pom || '#f4f0e6'); p.poly([[hx - 84, top + 40], [hx + 84, top + 40], [hx + 64, top + 64], [hx - 64, top + 64]], '#1d1a1f', 4);
  } else if (k === 'bicorne') {
    const pts = [[hx - 190, top + 30], [hx - 90, top - 70], [hx, top - 92], [hx + 90, top - 70], [hx + 190, top + 30], [hx, top + 4]];
    p.shadedFill(pts, c, dk, LIGHT, 160, 0.3); p.inkRing(pts, OW, TH);
    p.stroke([[hx - 170, top + 24], [hx - 86, top - 58], [hx, top - 80], [hx + 86, top - 58], [hx + 170, top + 24]], 7, '#d9b24c');
    p.ell(hx, top - 34, 22, 26, '#d9b24c', 3);
  } else if (k === 'bowler') {
    p.ell(hx, top + 30, 140, 22, c, OW);
    const d = ellPts(hx, top + 26, 92, 92, 180, 360, 0, 24); p.shadedFill(d, c, dk, LIGHT, 90, 0.35); p.inkRing(d, OW, TH);
  } else if (k === 'pickelhaube') {
    const d = ellPts(hx, top + 34, 116, 104, 180, 360, 0, 28); p.shadedFill(d, c, dk, LIGHT, 100, 0.35); p.inkRing(d, OW, TH);
    p.poly([[hx - 14, top - 64], [hx + 14, top - 64], [hx + 4, top - 156], [hx - 4, top - 156]], '#d9b24c', 4);
    p.ell(hx, top - 64, 26, 10, '#d9b24c', 4);
    p.poly([[hx - 40, top - 18], [hx, top - 46], [hx + 40, top - 18], [hx + 30, top + 26], [hx, top + 36], [hx - 30, top + 26]], '#d9b24c', 4);
    p.poly([[hx - 120, top + 30], [hx + 120, top + 30], [hx + 96, top + 52], [hx - 96, top + 52]], '#1d1a1f', 4);
  } else if (k === 'tophat') {
    p.ell(hx, top + 30, 132, 20, c, OW);
    p.poly([[hx - 82, top + 26], [hx + 82, top + 26], [hx + 78, top - 150], [hx - 78, top - 150]], c, OW);
    p.ell(hx, top - 150, 78, 14, mul(c, 1.2), OW);
  } else if (k === 'crown') {
    p.poly([[hx - 90, top + 20], [hx - 100, top - 70], [hx - 50, top - 20], [hx, top - 90], [hx + 50, top - 20], [hx + 100, top - 70], [hx + 90, top + 20]], '#e3b341', OW);
  } else if (k === 'bonnet') {
    const d = ellPts(hx, hy - 10, 150, 150, 160, 380, 0, 30); p.poly(d, c, OW);
  }
}

function drawHairBack(p, hair, hx, hy) {
  if (!hair || (hair.kind !== 'long' && hair.kind !== 'bob')) return;
  const len = hair.kind === 'long' ? 200 : 90;
  const back = [...ellPts(hx, hy - 6, HEAD.rx + 12, HEAD.ry + 8, 180, 360, 0, 24), [hx + HEAD.rx + 14, hy + len * 0.55], [hx + HEAD.rx * 0.7, hy + len], [hx - HEAD.rx * 0.7, hy + len], [hx - HEAD.rx - 14, hy + len * 0.55]];
  p.shadedFill(back, hair.col, shade(hair.col), LIGHT, 140, 0.35); p.inkRing(back, OW, TH);
}

function drawHair(p, hair, hx, hy) {
  if (!hair) return;
  if (hair.kind === 'long' || hair.kind === 'bob') {
    const top = hy - HEAD.ry, cap = ellPts(hx, hy - 8, HEAD.rx + 8, HEAD.ry + 6, 180, 360, 0, 30);
    cap.push([hx + HEAD.rx + 8, hy + 40], [hx + HEAD.rx - 18, hy + 30], [hx + HEAD.rx * 0.5, top + 52], [hx - 20, top + 60], [hx - HEAD.rx * 0.7, top + 50], [hx - HEAD.rx + 18, hy + 30], [hx - HEAD.rx - 8, hy + 40]);
    p.poly(cap, hair.col, OW); if (hair.band) p.stroke(ellPts(hx, hy - 8, HEAD.rx + 4, HEAD.ry + 2, 200, 340, 0, 16), 9, hair.band);
    return;
  }
  const top = hy - HEAD.ry;
  if (hair.kind === 'bald') { for (const s of [-1, 1]) { const tuft = blob(hx + s * 104, hy - 30, 26, 46, { n: 2, jit: 0.08, seed: s + 3 }); p.poly(tuft, hair.col, OW * 0.8); } return; }
  const cap = ellPts(hx, hy - 8, HEAD.rx + 6, HEAD.ry + 4, 182, 358, 0, 30);
  cap.push([hx + HEAD.rx * 0.55, top + 22], [hx + 10, top + 34], [hx - HEAD.rx * 0.6, top + 26]);
  p.poly(cap, hair.col, OW);
}

// ---------- faces ----------
const EXPR = {
  neutral: { eyes: 'dot', mouth: 'dash', brow: 0 },
  stern: { eyes: 'dot', mouth: 'frown', brow: -20 },
  grin: { eyes: 'dot', mouth: 'grin', brow: 8 },
  laugh: { eyes: 'happy', mouth: 'laugh', brow: 14 },
  nervous: { eyes: 'dot', mouth: 'wave', brow: 22, sweat: 1, small: 1 },
  shock: { eyes: 'shock', mouth: 'O', brow: 30 },
  smile: { eyes: 'dot', mouth: 'smile', brow: 4 },
  pained: { eyes: 'squeeze', mouth: 'teeth', brow: 22 },
  squint: { eyes: 'slit', mouth: 'smirk', brow: -10 },
  smug: { eyes: 'lid', mouth: 'smirk', brow: -4, browUp: 1, side: 1 },
  side: { eyes: 'lid', mouth: 'dash', brow: -6, side: 1 },
  angry: { eyes: 'slit', mouth: 'teeth', brow: -26 },
  o: { eyes: 'dot', mouth: 'o', brow: 14 },
  // serious-story faces (Night Channel, 2026-11-09)
  sad: { eyes: 'dot', mouth: 'frown', brow: 24, small: 1 },
  worried: { eyes: 'dot', mouth: 'wave', brow: 24 },
  calm: { eyes: 'dot', mouth: 'dash', brow: 6 },
  determined: { eyes: 'dot', mouth: 'dash', brow: -14 },
  asleep: { eyes: 'closed', mouth: 'dash', brow: 8 },
  scared: { eyes: 'shock', mouth: 'wave', brow: 30 },
};

function drawEye(p, kind, x, y, look, blink, small, skin) {
  const lx = look[0] * 6, ly = look[1] * 5;
  if (blink > 0.75 && kind !== 'happy' && kind !== 'squeeze') { p.stroke([[x - 12, y + 2], [x + 12, y + 2]], 5); return; }
  if (kind === 'dot' || kind === 'lid') {
    const r = small ? 0.75 : 1;
    p.ell(x + lx, y + ly, 9.5 * r, 12.5 * r, INK, 0);
    p.dot(x + lx - 3, y + ly - 4, 3 * r, '#ffffff');
    const lid = Math.max(kind === 'lid' ? 0.52 : 0, blink);
    if (lid > 0.05) {
      const t = y - 16, b = t + 32 * lid;
      p.poly([[x - 16, t - 6], [x + 16, t - 6], [x + 16, b], [x - 16, b]], skin, 0);
      p.stroke([[x - 14, b], [x + 14, b + (kind === 'lid' ? 1 : 0)]], 5);
    }
  } else if (kind === 'happy') p.arc(x, y + 6, 13, 11, 200, 340, 5);
  else if (kind === 'squeeze') { p.stroke([[x - 12, y - 8], [x + 8, y], [x - 12, y + 8]], 5); }
  else if (kind === 'shock') { p.ell(x, y - 2, 19, 24, '#ffffff', 4); p.dot(x + lx * 0.8, y + ly * 0.8, 5.5); }
  else if (kind === 'closed') p.arc(x, y - 2, 13, 9, 20, 160, 5);
  else if (kind === 'slit') p.stroke([[x - 13, y + 1], [x + 13, y - 1]], 5);
  else if (kind === 'dash') p.stroke([[x - 9, y], [x + 9, y]], 5);
}

function drawMouth(p, kind, x, y, talk) {
  if (talk > 0.15 && (kind === 'dash' || kind === 'smile' || kind === 'frown' || kind === 'smirk')) kind = talk > 0.6 ? 'O' : 'o';
  if (kind === 'dash') p.stroke([[x - 16, y], [x + 16, y]], 5);
  else if (kind === 'frown') p.arc(x, y + 14, 20, 12, 205, 335, 5);
  else if (kind === 'smile') p.arc(x, y - 10, 22, 14, 25, 155, 5);
  else if (kind === 'smirk') p.stroke(curve([x - 18, y + 2], [x + 4, y + 6], [x + 22, y - 9], 8), 5);
  else if (kind === 'grin' || kind === 'laugh') {
    const w = kind === 'laugh' ? 34 : 30, h = kind === 'laugh' ? 34 : 22;
    const pts = [[x - w, y - 6], [x + w, y - 6], ...ellPts(x, y - 6, w, h, 0, 180, 0, 16).slice(1)];
    p.poly(pts, '#5a1f2b', 4.5);
    p.clip(pts, () => { p.poly([[x - w, y - 8], [x + w, y - 8], [x + w, y + 3], [x - w, y + 3]], '#ffffff', 0); if (kind === 'laugh') p.ell(x, y + h - 6, 16, 9, '#e0707a', 0); });
  } else if (kind === 'o') p.ell(x, y, 8, 9, '#5a1f2b', 4.5);
  else if (kind === 'O') p.ell(x, y + 4, 15, 20, '#5a1f2b', 4.5);
  else if (kind === 'wave') p.stroke([[x - 20, y + 2], [x - 10, y - 4], [x, y + 3], [x + 10, y - 4], [x + 20, y + 2]], 4.5);
  else if (kind === 'teeth') {
    p.poly([[x - 24, y - 9], [x + 24, y - 9], [x + 22, y + 9], [x - 22, y + 9]], '#ffffff', 4.5);
    for (let i = -1; i <= 1; i++) p.stroke([[x + i * 12, y - 9], [x + i * 12, y + 9]], 2.5);
  }
}

function drawFace(p, o, pose, hx, hy) {
  const E = EXPR[pose.expr] || EXPR.neutral;
  const look = pose.look || (E.side ? [0.9, 0.1] : [0, 0]);
  const eyes = pose.eyes || E.eyes, skin = o.skin || SKIN.light;
  const ey = hy + (EYE_Y - HEAD.y), my = hy + (MOUTH_Y - HEAD.y);
  for (const s of [-1, 1]) drawEye(p, eyes, hx + s * EYE_DX, ey, look, pose.blink || 0, E.small, skin);
  // brows: tapered strokes, the angle is the mood; inner end is toward the centre
  for (const s of [-1, 1]) {
    const up = E.brow > 20 ? 14 : 0, bx = hx + s * EYE_DX, by = ey - 30 - up - (E.browUp && s > 0 ? 10 : 0);
    if (eyes === 'shock') { p.arc(bx, by + 2, 18, 9, 200, 340, 5); continue; }
    const a = rad(-E.brow) * s, dx = Math.cos(a) * 15, dy = Math.sin(a) * 15;
    p.taper([[bx + s * dx, by + dy], [bx - s * dx, by - dy]], 7, 3.5, o.browCol || INK);
  }
  if (o.cheeks !== false) for (const s of [-1, 1]) p.ell(hx + s * 64, my - 16, 17, 10, rgba('#e8806a', 0.28), 0);
  // beard / moustache sit under the mouth line
  if (o.beard) drawBeard(p, o.beard, hx, hy, my);
  drawMouth(p, pose.mouth || E.mouth, hx, my, pose.talk || 0);
  if (o.moustache) drawMoustache(p, o.moustache, hx, my);
  if (o.glasses && !pose.noGlasses) { const ey2 = ey + 2; for (const s of [-1, 1]) p.ell(hx + s * EYE_DX, ey2, 26, 22, null, 4.5); p.stroke([[hx - EYE_DX + 26, ey2 - 4], [hx + EYE_DX - 26, ey2 - 4]], 4.5); }
  if (pose.tear) p.poly([[hx + EYE_DX + 4, ey + 22], [hx + EYE_DX + 11, ey + 44], [hx + EYE_DX + 4, ey + 52], [hx + EYE_DX - 3, ey + 44]], '#bfe3ff', 3);
  if (E.sweat || pose.sweat) p.poly([[hx + 98, hy - 58], [hx + 106, hy - 34], [hx + 98, hy - 26], [hx + 90, hy - 34]], '#bfe3ff', 3);
}

function drawBeard(p, b, hx, hy, my) {
  const c = b.col || '#6b4a2e';
  if (b.kind === 'full' || b.kind === 'long') {
    const len = b.kind === 'long' ? 240 : 70;
    const pts = [[hx - 112, hy - 6], [hx - 104, my + 10], [hx - 60, my + len * 0.7], [hx, my + len], [hx + 60, my + len * 0.7], [hx + 104, my + 10], [hx + 112, hy - 6], [hx + 70, my - 4], [hx - 70, my - 4]];
    p.shadedFill(pts, c, shade(c), LIGHT, 100, 0.3); p.inkRing(pts, OW, TH);
    for (let i = 0; i < 5; i++) p.stroke([[hx - 40 + i * 20, my + 20], [hx - 44 + i * 22, my + len * 0.6]], 2.5, shade(c));
  } else if (b.kind === 'chops') { // mutton chops joining a moustache: the Kaiser
    for (const s of [-1, 1]) { const pts = [[hx + s * 112, hy - 20], [hx + s * 128, my + 26], [hx + s * 70, my + 52], [hx + s * 34, my + 6], [hx + s * 88, hy + 6]]; p.shadedFill(pts, c, shade(c), LIGHT, 60, 0.25); p.inkRing(pts, OW, TH); }
  } else if (b.kind === 'goatee') p.poly([[hx - 20, my + 14], [hx + 20, my + 14], [hx, my + 60]], c, OW);
}

function drawMoustache(p, m, hx, my) {
  const c = m.col || '#6b4a2e';
  for (const s of [-1, 1]) {
    const pts = m.kind === 'handlebar'
      ? [[hx, my - 18], [hx + s * 40, my - 22], [hx + s * 78, my - 36], [hx + s * 70, my - 16], [hx + s * 36, my - 6], [hx, my - 10]]
      : [[hx, my - 20], [hx + s * 46, my - 18], [hx + s * 58, my + 4], [hx + s * 30, my - 2], [hx, my - 8]];
    p.poly(pts, c, OW * 0.85);
  }
}

// ---------- body ----------
function drawLegs(p, o, pose) {
  const col = o.legs || shade(o.tunic || '#777'), boot = o.boots || '#2c2228';
  if (pose.sit) { // seated, seen from the front: thighs come at the camera (two short ovals), shins hang to the floor
    for (const s of [-1, 1]) {
      const knee = [CX + s * 44, SIT_HIP + 26], foot = [CX + s * 46, SOLE - 14];
      p.line([[CX + s * 34, SIT_HIP - 4], knee], col, 6.2 * U, 3.4);
      p.line([knee, foot], col, 5.6 * U, 3.4);
      p.ell(foot[0] + s * 8, foot[1] + 4, 28, 15, s > 0 && o.bareR ? o.skin : boot, 4);
    }
    return;
  }
  const w = pose.walk || 0, ph = (pose.phase || 0) * Math.PI * 2;
  for (const s of [-1, 1]) {
    const k = s < 0 ? 0 : Math.PI, lift = Math.max(0, Math.sin(ph + k)) * w * 46, swing = Math.cos(ph + k) * w * 14;
    const hip = [CX + s * 30, HIP], foot = [CX + s * 38 + swing, SOLE - 14 - lift];
    p.line(curve(hip, [CX + s * 44, (HIP + SOLE) / 2], foot, 10), col, 5.8 * U, 3.4);
    p.ell(foot[0] + s * 10, foot[1] + 4, 28, 15, s > 0 && o.bareR ? (o.skin || SKIN.light) : boot, 4);
  }
}

function drawTorso(p, o, stout) {
  const c = o.tunic || '#7a8fb0', dk = shade(c), rx = stout ? 92 : 82, top = NECK, bot = HIP + 30;
  if (o.dress) { const hem = o.mini ? HIP + 90 : SOLE - 30; const sk = [[CX - 70, HIP - 50], [CX + 70, HIP - 50], [CX + 120, hem]];
    if (o.torn) for (let i = 1; i < 8; i++) sk.push([CX + 120 - i * 30, hem + (i % 2 ? 22 : -4) + (i === 3 ? 26 : 0)]);
    sk.push([CX - 120, hem]); p.shadedFill(sk, o.dress, shade(o.dress), LIGHT, 140, 0.3); p.inkRing(sk, OW, TH); }
  const skirt = [[CX - rx + 4, HIP - 50], [CX + rx - 4, HIP - 50], [CX + rx + 18, bot], [CX + 40, bot + 6], [CX, bot - 2], [CX - 40, bot + 6], [CX - rx - 18, bot]];
  p.shadedFill(skirt, c, dk, LIGHT, 110, 0.35); p.inkRing(skirt, OW, TH);
  const body = blob(CX, (top + HIP) / 2 + 6, rx, (HIP - top) / 2 + 10, { n: 2.1, egg: 0.14, jit: 0.012, seed: 2 });
  p.shadedFill(body, c, dk, LIGHT, 120, 0.4);
  p.clip(body, () => {
    if (o.coatFront) p.poly([[CX - 22, top], [CX + 22, top], [CX + 30, HIP + 40], [CX - 30, HIP + 40]], o.coatFront, 0);
    if (o.cross) { p.line([[CX - 90, top + 10], [CX + 90, HIP - 10]], o.cross, 18, 0); p.line([[CX + 90, top + 10], [CX - 90, HIP - 10]], o.cross, 18, 0); }
    if (o.sash) p.line([[CX - 100, top], [CX + 100, HIP - 20]], o.sash, 30, 0);
    if (o.apron) p.poly([[CX - 60, top + 80], [CX + 60, top + 80], [CX + 70, HIP + 60], [CX - 70, HIP + 60]], o.apron, 3);
    if (o.belt) { p.poly([[CX - 120, HIP - 46], [CX + 120, HIP - 46], [CX + 120, HIP - 24], [CX - 120, HIP - 24]], o.belt, 0); p.poly([[CX - 14, HIP - 48], [CX + 14, HIP - 48], [CX + 14, HIP - 22], [CX - 14, HIP - 22]], o.buckle || '#d9b24c', 3); }
    if (o.overalls) { p.poly([[CX - 60, top + 70], [CX + 60, top + 70], [CX + 90, HIP + 40], [CX - 90, HIP + 40]], o.overalls, 3); for (const s of [-1, 1]) p.line([[CX + s * 50, top + 70], [CX + s * 66, top]], o.overalls, 12, 0); }
  });
  p.inkRing(body, OW, TH);
  for (let i = 0; i < (o.buttons || 0); i++) p.dot(CX + (o.coatFront ? 0 : 0), top + 50 + i * 34, 6, o.buttonCol || '#d9b24c');
  if (o.pockets) for (const s of [-1, 1]) p.poly([[CX + s * 30, HIP - 20], [CX + s * 66, HIP - 22], [CX + s * 64, HIP + 12], [CX + s * 32, HIP + 12]], null, 3);
  for (let i = 0; i < (o.medals || 0); i++) { const mx = CX - 46 + i * 22, my = top + 70; p.poly([[mx - 6, my - 16], [mx + 6, my - 16], [mx + 6, my]], ['#c0392b', '#2d6bc0', '#e3b341'][i % 3], 2); p.dot(mx, my + 8, 8, '#e3b341'); }
  if (o.collar) p.poly([[CX - 50, top + 2], [CX, top + 34], [CX + 50, top + 2], [CX, top + 12]], o.collar, 3);
  if (o.epaulettes) for (const s of [-1, 1]) { p.ell(CX + s * 70, top + 22, 34, 14, o.epaulettes, 3.5); for (let i = -2; i <= 2; i++) p.stroke([[CX + s * 70 + i * 11, top + 34], [CX + s * 70 + i * 12, top + 50]], 4, o.epaulettes); }
}

function drawHead(p, o, pose, hx, hy) {
  const skin = o.skin || SKIN.light;
  for (const s of [-1, 1]) p.ell(hx + s * (HEAD.rx - 6), hy + 8, 18, 24, skin, OW * 0.9);
  const head = blob(hx, hy, HEAD.rx, HEAD.ry, { n: 2.45, egg: 0.08, seed: o.seed || 1, jit: 0.022 });
  p.shadedFill(head, skin, mix(skin, '#b86a6a', 0.35), LIGHT, 120, 0.32);
  p.inkRing(head, OW, TH);
  drawHair(p, o.hair, hx, hy);
  drawFace(p, o, pose, hx, hy);
}

/** Draw one bean onto g (a 1200 x 2000 canvas). outfit: what they wear; pose: how they stand this frame. */
export function drawBean(g, o, pose = {}) {
  g.save(); g.clearRect(0, 0, 1200, 2000); g.scale(2, 2);
  const p = new Pen(g);
  const stout = !!o.stout;
  // soft dark blob is drawn in 3D under the feet, not here
  drawLegs(p, o, pose);
  const sleeve = o.sleeve || shade(o.tunic || '#777'), skin = o.skin || SKIN.light;
  const L = armGeo('L', pose.armL || 'hang', pose.wave || 0), R = armGeo('R', pose.armR || 'hang', pose.wave || 0);
  // whole upper body tilts about the hip
  p.with(() => {
    // long hair hangs BEHIND the shoulders: drawn before the torso, tilted with the head
    p.with(() => drawHairBack(p, o.hair, HEAD.x, HEAD.y), { x: CX, y: NECK, rot: pose.headTilt || 0 });
    for (const A of [L, R]) if (!A.over) drawArm(p, A, sleeve, skin);
    drawTorso(p, o, stout);
    for (const A of [L, R]) if (A.over === 1) drawArm(p, A, sleeve, skin);
    // head tilts separately about the neck
    p.with(() => {
      const hx = HEAD.x, hy = HEAD.y;
      drawHead(p, o, pose, hx, hy);
      drawHat(p, o.hat, hx, hy);
    }, { x: CX, y: NECK, rot: pose.headTilt || 0 });
    for (const A of [L, R]) if (A.over === 2) drawArm(p, A, sleeve, skin);
    if (pose.prop) drawProp(p, pose.prop, pose.prop.hand === 'L' ? L : R);
  }, { x: CX, y: HIP, rot: pose.tilt || 0, dy: pose.sit ? SIT_HIP - HIP : 0 });
  g.restore();
}
