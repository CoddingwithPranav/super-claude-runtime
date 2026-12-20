// Side-view animal sprites for cartoon-3d-fast (drawn with the ink Pen, cached per quantised pose like creatures.js).
// Each faces RIGHT; main.js mirrors by `face` or travel `dir`. pose.phase (0..1) drives legs / wings.
// Canvas 600x600, feet on y = 560 (fliers are drawn centred and placed with `y`). unit = metres per canvas px.
const INK = '#1d1a1f';
const TAU = Math.PI * 2;
const eye = (p, x, y, r = 9) => { p.dot(x, y, r, INK); p.dot(x - r * 0.35, y - r * 0.35, r * 0.35, '#ffffff'); };
const leg = (p, x, y0, len, ang, col, w = 16) => { const a = ang; p.line([[x, y0], [x + Math.sin(a) * len, y0 + Math.cos(a) * len]], col, w, 4); };

function dog(p, o = {}) {
  const ph = (o.phase || 0) * TAU, c = o.col || '#c8894a', dk = o.dk || '#8a5a2e', sw = o.walk ? 0.45 : 0;
  leg(p, 220, 420, 135, Math.sin(ph) * sw, dk); leg(p, 380, 420, 135, Math.sin(ph + Math.PI) * sw, dk);
  p.line([[170, 380], [110, 300 + Math.sin(ph * 2) * 20]], c, 18, 5); // tail
  p.ell(300, 390, 135, 70, c, 6);
  leg(p, 240, 430, 128, Math.sin(ph + Math.PI) * sw, c); leg(p, 400, 430, 128, Math.sin(ph) * sw, c);
  p.ell(440, 300, 70, 62, c, 6); p.ell(505, 322, 42, 30, '#f0d2a8', 5); p.dot(540, 312, 11, INK);
  p.ell(420, 262, 26, 52, dk, 5, 20); eye(p, 465, 288); p.stroke([[495, 345], [515, 350]], 4, INK);
  if (o.collar) p.line([[395, 345], [415, 375]], o.collar, 14, 3);
}
function cow(p, o = {}) {
  const ph = (o.phase || 0) * TAU, sw = o.walk ? 0.3 : 0, w = '#f4f2ec', bl = '#2c2a2e';
  for (const [x, d] of [[180, 0], [400, Math.PI]]) leg(p, x, 400, 150, Math.sin(ph + d) * sw, '#d8d4cc', 22);
  p.line([[120, 330], [95, 440]], w, 10, 4); p.dot(95, 448, 12, bl);
  p.ell(290, 350, 175, 95, w, 6);
  p.ell(230, 320, 55, 40, bl, 0, 20); p.ell(360, 390, 45, 32, bl, 0, -10); p.ell(160, 380, 30, 26, bl, 0);
  p.ell(290, 350, 175, 95, null, 6);
  for (const [x, d] of [[210, Math.PI], [430, 0]]) leg(p, x, 410, 145, Math.sin(ph + d) * sw, w, 22);
  p.ell(255, 445, 30, 20, '#f2b0b8', 4);
  p.ell(475, 285, 70, 62, w, 6); p.ell(530, 318, 45, 34, '#f2b0b8', 5); p.dot(520, 318, 6, INK); p.dot(545, 318, 6, INK);
  p.poly([[440, 235], [425, 195], [455, 228]], '#e8dcc0', 4); p.poly([[500, 232], [520, 195], [515, 238]], '#e8dcc0', 4);
  p.ell(420, 262, 30, 15, w, 4, -20); eye(p, 490, 272);
}
function chicken(p, o = {}) {
  const ph = (o.phase || 0) * TAU, sw = o.walk ? 0.5 : 0, w = o.col || '#fbf6ea';
  leg(p, 270, 470, 85, Math.sin(ph) * sw, '#e8a030', 9); leg(p, 320, 470, 85, Math.sin(ph + Math.PI) * sw, '#e8a030', 9);
  p.poly([[180, 360], [140, 290], [200, 330]], w, 5); // tail
  p.ell(290, 410, 115, 85, w, 6); p.ell(270, 410, 60, 35, '#ebe0cc', 4, -10);
  p.ell(385, 320, 50, 55, w, 6); p.poly([[425, 315], [470, 330], [425, 345]], '#f0b030', 4);
  p.ell(380, 262, 18, 16, '#d93a3a', 4); p.ell(400, 266, 14, 13, '#d93a3a', 4); p.ell(418, 362, 10, 18, '#d93a3a', 3); eye(p, 400, 312, 7);
}
function bird(p, o = {}) { // a pigeon/songbird; o.fly = wings up/down by phase, else standing
  const ph = (o.phase || 0) * TAU, c = o.col || '#8a96a8', dk = o.dk || '#5a6478';
  if (!o.fly) { leg(p, 290, 450, 90, 0.1, '#d06a6a', 8); leg(p, 320, 450, 90, -0.1, '#d06a6a', 8); }
  const y = o.fly ? 300 : 400;
  p.poly([[180, y - 10], [110, y + 25], [190, y + 30]], dk, 5);
  if (o.fly) { const k = Math.sin(ph); p.poly([[250, y - 10], [200, y - 10 - 150 * k], [340, y - 10 - 120 * k], [330, y - 5]], c, 5); }
  p.ell(290, y, 105, 65, c, 6); p.ell(390, y - 50, 48, 46, c, 6);
  p.poly([[432, y - 54], [478, y - 42], [432, y - 30]], '#e8b040', 4); eye(p, 405, y - 60, 8);
  if (!o.fly) p.ell(275, y - 5, 60, 30, dk, 4, -10);
  if (o.fly) { const k = Math.sin(ph + 0.6); p.poly([[260, y + 5], [230, y - 5 - 120 * k], [350, y - 5 - 100 * k], [330, y + 5]], dk, 5); }
}
function bee(p, o = {}) {
  const ph = (o.phase || 0) * TAU, k = 0.5 + 0.5 * Math.sin(ph * 3);
  p.ell(270, 230 - 30 * k, 60, 90 * (0.5 + k * 0.5), 'rgba(220,240,255,0.85)', 4, -25); p.ell(330, 230 - 30 * k, 50, 80 * (0.5 + k * 0.5), 'rgba(220,240,255,0.85)', 4, 20);
  p.ell(300, 320, 120, 85, '#f5c32a', 6);
  p.clip([[180, 230], [420, 230], [420, 410], [180, 410]], () => { for (const x of [250, 320]) p.ell(x, 320, 22, 90, INK, 0); });
  p.ell(300, 320, 120, 85, null, 6); p.poly([[180, 320], [150, 330], [182, 340]], INK, 3);
  p.ell(430, 300, 52, 50, '#3a3236', 6); eye(p, 448, 290, 10);
  p.stroke([[440, 255], [460, 205]], 4, INK); p.dot(462, 200, 8, INK);
}
function fish(p, o = {}) {
  const ph = (o.phase || 0) * TAU, c = o.col || '#4aa0d0', t = Math.sin(ph * 2) * 25;
  p.poly([[170, 300], [90, 240 + t], [100, 360 + t]], o.dk || '#2a78a8', 5);
  p.ell(310, 300, 160, 85, c, 6); p.ell(320, 330, 110, 35, '#d8f0ff', 0); p.ell(310, 300, 160, 85, null, 6);
  p.poly([[290, 220], [250, 170], [340, 222]], o.dk || '#2a78a8', 4); eye(p, 420, 285, 11); p.stroke([[465, 315], [440, 322]], 4, INK);
}
function beetle(p, o = {}) {
  const ph = (o.phase || 0) * TAU;
  for (let i = 0; i < 3; i++) leg(p, 250 + i * 50, 470, 80, Math.sin(ph + i * 2) * 0.4, INK, 7);
  p.ell(300, 450, 120, 70, o.col || '#3a6a4a', 6); p.stroke([[300, 382], [300, 510]], 4, INK); p.ell(430, 455, 40, 36, INK, 0); eye(p, 445, 445, 6);
}
function worm(p, o = {}) {
  const ph = (o.phase || 0) * TAU, pts = [];
  for (let i = 0; i <= 12; i++) pts.push([150 + i * 25, 520 - 25 * Math.abs(Math.sin(i * 0.5 + ph))]);
  p.line(pts, '#d88a8a', 34, 5); eye(p, 455, 510, 6);
}

export const ANIMALS = {
  dog: { w: 600, h: 600, foot: 560, unit: 0.0021, draw: dog },
  cow: { w: 600, h: 600, foot: 560, unit: 0.0052, draw: cow },
  chicken: { w: 600, h: 600, foot: 560, unit: 0.0015, draw: chicken },
  bird: { w: 600, h: 600, foot: 545, unit: 0.0010, draw: bird },
  bee: { w: 600, h: 600, foot: 560, unit: 0.0005, draw: bee },
  fish: { w: 600, h: 600, foot: 400, unit: 0.0016, draw: fish },
  beetle: { w: 600, h: 600, foot: 545, unit: 0.0006, draw: beetle },
  worm: { w: 600, h: 600, foot: 555, unit: 0.0008, draw: worm },
};
