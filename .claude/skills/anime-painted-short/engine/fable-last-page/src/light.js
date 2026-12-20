// Putting characters into the light of a scene: the character is painted
// flat, then multiplied by the scene's ambient colour and touched by its lights,
// so the cel colours sit inside the background instead of on top of it.
import { canvas, rgrad, alpha } from './lib.js';

const pool = new Map();
function scratch(key, w, h) { let c = pool.get(key); if (!c || c.width < w || c.height < h) { c = canvas(w, h); pool.set(key, c); } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); return c; }

// draw(gg) paints the character into a box of size w×h whose origin maps to (x,y) on g.
// o: { tint, lights: [{x,y,r,color,a}] in box coords, rim: {color, dx, dy, a} }
export function lit(g, x, y, w, h, draw, o = {}) {
  const A = scratch('A', w, h), a = A.getContext('2d'); draw(a);
  const B = scratch('B', w, h), b = B.getContext('2d');
  b.drawImage(A, 0, 0);
  if (o.tint) { b.globalCompositeOperation = 'multiply'; b.fillStyle = o.tint; b.fillRect(0, 0, w, h); }
  b.globalCompositeOperation = 'source-over';
  for (const L of o.lights ?? []) { b.globalCompositeOperation = L.op ?? 'screen'; b.fillStyle = rgrad(b, L.x, L.y, 0, L.r, [[0, alpha(L.color, L.a)], [1, alpha(L.color, 0)]]); b.fillRect(0, 0, w, h); }
  if (o.rim) { // a hard rim on the light side: the sprite minus itself shifted toward the light
    const C = scratch('C', w, h), c = C.getContext('2d');
    c.drawImage(A, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = alpha(o.rim.color, o.rim.a ?? 0.8); c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-out'; c.drawImage(A, -o.rim.dx, -o.rim.dy);
    b.globalCompositeOperation = 'source-over'; b.drawImage(C, 0, 0);
  }
  b.globalCompositeOperation = 'destination-in'; b.drawImage(A, 0, 0);
  b.globalCompositeOperation = 'source-over';
  g.drawImage(B, 0, 0, w, h, x, y, w, h);
}
