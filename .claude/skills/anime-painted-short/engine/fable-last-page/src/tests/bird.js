import { birdDrawing } from '../greatbird.js';
export async function create(c) {
  const g = c.getContext('2d'); const ps = ['up', 'glide', 'down'].map(p => birdDrawing(p));
  return { seek() { g.fillStyle = '#8fb0dc'; g.fillRect(0, 0, 1920, 816); ps.forEach((p, i) => g.drawImage(p.c, i * 640, 100, 640, 384)); } };
}
