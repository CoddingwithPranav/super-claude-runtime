import { drawFoxSide, drawFoxHead, drawFoxFront, drawLantern, walkPose, standPose } from '../fox.js';
export async function create(c) {
  const g = c.getContext('2d');
  return { seek(t) {
    g.fillStyle = '#d9cdb5'; g.fillRect(0, 0, 1920, 816);
    for (let i = 0; i < 4; i++) drawFoxSide(g, 120 + i * 230, 300, 1.4, walkPose(i / 8));
    const sit = standPose({ sit: 1, C: [30, -70], H: [-26, -24], neck: [20, -44], ha: -0.6, mouth: 0.5, legs: { fn: [34, 0], ff: [26, 0], hn: [0, 0], hf: [0, 0] }, tail: { a: -0.1, curl: 0.6 } });
    drawFoxSide(g, 1050, 300, 1.4, sit);
    drawFoxHead(g, 1450, 220, 1.4, { turn: 0.35, ears: [0, 0.3], blink: [0, 0], look: [0.2, -0.3], eyeLight: '#ffcf6a' });
    drawFoxHead(g, 1760, 220, 1.0, { turn: -0.2, flat: 1, blink: [0.9, 0.9], mouth: 0.6, sniff: 1 });
    drawFoxFront(g, 300, 760, 1.3, { head: { turn: 0.1, ears: [0, 0] }, pawLift: 0.6 });
    drawFoxFront(g, 650, 760, 1.3, { head: { turn: -0.4, ears: [0.2, 0.0], blink: [1, 1] }, flick: 1 });
    drawLantern(g, 900, 600, 3, 0.2, 1);
    drawFoxSide(g, 1200, 760, 3.2, walkPose(0.3));
  } };
}
