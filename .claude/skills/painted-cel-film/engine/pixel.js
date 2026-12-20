// Z3 · the memory, in pixel art (135×240, shown at 8× with nearest-neighbour). Two kids on the floor in front of a CRT,
// a race on the screen, her car ahead — she glances at him, eases off, and his car wins. He throws his arms up; she
// smiles at him, not at the screen. Warm lamp light, dust in the air, a slow drift of the whole picture.
const PW = 135, PH = 240;
const FONT = { P: ['111', '101', '111', '100', '100'], 1: ['010', '110', '010', '010', '111'], W: ['101', '101', '101', '111', '101'], I: ['111', '010', '010', '010', '111'], N: ['101', '111', '111', '111', '101'], S: ['111', '100', '111', '001', '111'], '!': ['010', '010', '010', '000', '010'], ' ': ['000', '000', '000', '000', '000'], 2: ['111', '001', '111', '100', '111'] };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => clamp((t - a) / (b - a));
export function drawMemory(ctx, lt, dur) {
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const text = (s, x, y, c) => { for (const ch of s) { const g = FONT[ch] || FONT[' ']; g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') r(x + i, y + j, 1, 1, c); })); x += 4; } };
  ctx.imageSmoothingEnabled = false;
  // the room: warm wall, a window with the old city at night, a lamp, a rug
  r(0, 0, PW, PH, '#4a2a26'); r(0, 0, PW, 60, '#3a2022');
  for (let y = 0; y < 150; y += 6) r(0, y, PW, 1, '#52302a');
  r(12, 26, 34, 40, '#1c2440'); r(12, 26, 34, 2, '#7a5038'); r(12, 64, 34, 2, '#7a5038'); r(28, 26, 2, 40, '#7a5038');
  for (const [x, y] of [[14, 50], [18, 46], [22, 52], [31, 44], [36, 48], [41, 52]]) r(x, y, 3, 66 - y, '#2a3050');
  r(16, 30, 2, 2, '#ffe8a0'); r(38, 32, 1, 1, '#ffe8a0'); r(20, 54, 1, 1, '#ffd070'); r(33, 50, 1, 1, '#ffd070');
  r(104, 40, 14, 10, '#e8b060'); r(110, 50, 2, 90, '#6a4a30'); r(104, 138, 14, 3, '#6a4a30');   // lamp
  const glow = ctx.createRadialGradient(111, 46, 2, 111, 46, 90); glow.addColorStop(0, 'rgba(255,200,120,.45)'); glow.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, PW, PH);
  r(0, 150, PW, 90, '#5a3426'); for (let y = 150; y < 240; y += 5) r(0, y, PW, 1, '#4e2c22');
  r(10, 176, 115, 50, '#8a3a34'); r(14, 180, 107, 42, '#a04a3a'); for (let x = 18; x < 118; x += 8) r(x, 184, 4, 34, '#b8603e');
  // the TV on its table
  r(36, 128, 64, 24, '#5a3a28'); r(36, 128, 64, 3, '#7a5236');
  r(38, 74, 60, 54, '#2a2a2e'); r(40, 76, 56, 44, '#101418');
  const race = seg(lt, .2, 4.2), ease = 1 - seg(lt, 2.6, 3.0) * .5, p2 = clamp(race * 1.2 * (lt < 2.6 ? 1 : 1) - seg(lt, 2.6, 4.2) * .38, 0, 1), p1 = clamp(race * 1.05 + seg(lt, 3, 4.2) * .02, 0, 1);
  r(42, 82, 52, 30, '#1e5a3a'); r(42, 90, 52, 6, '#4a4a52'); r(42, 100, 52, 6, '#4a4a52');
  for (let x = 42; x < 94; x += 6) { r(x + ((lt * 30) % 6), 92, 3, 1, '#c8c8c8'); r(x + ((lt * 30) % 6), 102, 3, 1, '#c8c8c8'); }
  r(90, 88, 2, 20, '#f0f0f0'); r(91, 88, 1, 2, '#101010'); r(90, 92, 1, 2, '#101010');
  r(44 + p1 * 40, 92, 6, 3, '#e04a3a'); r(44 + p2 * 40, 102, 6, 3, '#f0c040');
  if (lt > 4.1) { const on = Math.floor(lt * 4) % 2; if (on) { r(50, 80, 37, 9, '#101418'); text('P1 WINS', 52, 82, '#ffe070'); } }
  r(40, 76, 56, 1, 'rgba(255,255,255,.15)'); for (let y = 76; y < 120; y += 2) r(40, y, 56, 1, 'rgba(0,0,0,.18)');
  const tvglow = ctx.createRadialGradient(68, 100, 2, 68, 120, 70); tvglow.addColorStop(0, 'rgba(120,200,160,.25)'); tvglow.addColorStop(1, 'rgba(120,200,160,0)'); ctx.fillStyle = tvglow; ctx.fillRect(0, 60, PW, 140);
  // the kids from behind, on the rug: Dev (red tee, black hair) and Priya (yellow kurta, long hair, a pink bow)
  const win = lt > 4.1, jump = win ? Math.abs(Math.sin((lt - 4.1) * 7)) * 3 * (lt < 5.6 ? 1 : 0) : 0, look = seg(lt, 2.3, 2.6) * (1 - seg(lt, 3.4, 3.6)) + seg(lt, 4.3, 4.6);
  const dx = 44, dy = 168 - jump;
  r(dx - 7, dy + 6, 18, 20, '#c6402c'); r(dx - 7, dy + 6, 4, 20, '#8c2a20');   // body
  if (win) { r(dx - 11, dy - 6, 4, 14, '#c6402c'); r(dx + 11, dy - 6, 4, 14, '#c6402c'); r(dx - 11, dy - 9, 4, 4, '#9a6446'); r(dx + 11, dy - 9, 4, 4, '#9a6446'); }
  else { r(dx - 9, dy + 12, 4, 10, '#c6402c'); r(dx + 9, dy + 12, 4, 10, '#c6402c'); r(dx - 3, dy + 20, 10, 4, '#2a2a2e'); }
  r(dx - 4, dy - 6, 12, 12, '#16110f'); r(dx - 5, dy - 2, 2, 4, '#9a6446'); r(dx + 9, dy - 2, 2, 4, '#9a6446');   // head, ears
  r(dx - 9, dy + 24, 26, 6, '#2b3350');
  const px = 88, py = 168;
  r(px - 7, py + 6, 18, 22, '#d9a441'); r(px + 7, py + 6, 4, 22, '#a87a2c');
  r(px - 9, py + 12, 4, 10, '#d9a441'); r(px + 9, py + 12, 4, 10, '#d9a441'); r(px - 3, py + 20, 10, 4, '#2a2a2e');
  r(px - 4, py - 6, 12, 12, '#120d0c'); r(px - 5, py + 2, 14, 12, '#120d0c'); r(px - 6, py - 7, 4, 3, '#e8698c'); r(px - 3, py - 8, 2, 2, '#e8698c');
  if (look > .5) { r(px - 5, py - 3, 3, 6, '#a06a4c'); r(px - 6, py - 1, 1, 1, '#1a1210'); if (lt > 4.3) r(px - 5, py + 2, 2, 1, '#5a2a20'); }   // she turns to him
  r(px - 9, py + 26, 26, 6, '#3c2f4a');
  r(dx + 2, dy + 24, 1, 1, '#000'); ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1;   // controller cords to the TV
  ctx.beginPath(); ctx.moveTo(dx + 3, dy + 22); ctx.quadraticCurveTo(52, 150, 60, 150); ctx.moveTo(px + 1, py + 22); ctx.quadraticCurveTo(84, 150, 76, 150); ctx.stroke();
  // dust in the lamp light
  for (let k = 0; k < 14; k++) { const x = (k * 37 + lt * (4 + k % 3)) % PW, y = (k * 53 + lt * 2 * (k % 2 ? 1 : -1) + 240) % 150; r(x, y, 1, 1, 'rgba(255,230,180,.6)'); }
  // memory edges: a warm fade at the top and bottom
  const top = ctx.createLinearGradient(0, 0, 0, PH); top.addColorStop(0, 'rgba(40,20,16,.6)'); top.addColorStop(.18, 'rgba(40,20,16,0)'); top.addColorStop(.85, 'rgba(40,20,16,0)'); top.addColorStop(1, 'rgba(40,20,16,.7)'); ctx.fillStyle = top; ctx.fillRect(0, 0, PW, PH);
}
