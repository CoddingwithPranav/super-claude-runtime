// City street: a two-lane road along x, sidewalks, a row of shop-fronted buildings on both sides, lamps, trees,
// parked cars, a bench. Spots: sidewalk (MCU/two-shot on the near pavement), wide (establishing from above),
// crossing (on the zebra crossing, buildings behind).
import { surface, label } from '../paint.js';

const srand = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const FACADES = ['#e8b48a', '#d9d2c4', '#a8c4d8', '#e6d08a', '#c8a8b8', '#b8d0a8', '#e8c8b0', '#9ab0c8'];
const SHOPS = ['CAFE', 'BAKERY', 'BOOKS', 'MARKET', 'PHARMACY', 'PETS', 'SHOES', 'DELI'];

export default {
  amb: 'city', light: 'day',
  build(ctx, g) {
    const { THREE, toon } = ctx, P = { parent: g }, r = srand(41);
    const T = { tar: surface({ base: '#7a7a7e', blotchA: 0.12, seed: 31 }), pave: surface({ base: '#cfc8bc', seams: 'bricks', seamCol: '#a8a090', seed: 32 }),
      brick: surface({ base: '#c87a5a', seams: 'bricks', seed: 33 }), plaster: surface({ base: '#eadfca', blotchA: 0.1, seed: 34 }) };
    ctx.plane(400, 6, toon('#ffffff', T.tar), { ...P, rotX: -Math.PI / 2, at: [0, 0, 0], ts: 4 });
    ctx.plane(400, 400, toon('#9aa890'), { ...P, rotX: -Math.PI / 2, at: [0, -0.02, 0] });
    for (const s of [-1, 1]) ctx.box(400, 0.15, 3.6, toon('#ffffff', T.pave), { ...P, at: [0, 0.075, s * 4.8], ts: 1.5 });
    ctx.inst(new THREE.BoxGeometry(2, 0.02, 0.14), toon('#f4f4ee'), [...Array(60)].map((_, i) => ({ at: [-120 + i * 4, 0.012, 0] })), { cast: false, parent: g });
    ctx.inst(new THREE.BoxGeometry(0.5, 0.02, 4.4), toon('#f4f4ee'), [...Array(7)].map((_, i) => ({ at: [2.6 + i * 0.9, 0.013, 0] })), { cast: false, parent: g }); // zebra
    // buildings both sides: front face at |z| = 6.6
    const wins = [];
    for (const s of [-1, 1]) {
      let x = -70;
      while (x < 70) {
        const w = 6 + Math.floor(r() * 4), h = 7 + Math.floor(r() * 4) * 3, col = FACADES[Math.floor(r() * 8)], k = Math.floor(r() * 8);
        const zc = s * (6.6 + 4), mat = toon(col, r() < 0.4 ? T.brick : T.plaster);
        ctx.box(w - 0.15, h, 8, mat, { ...P, at: [x + w / 2, h / 2, zc], ts: 3 });
        ctx.box(w - 0.15, 0.4, 8.4, toon('#6a6a72'), { ...P, at: [x + w / 2, h + 0.2, zc] }); // parapet
        const fz = s * 6.58;
        for (let fl = 1; fl < h / 3 - 0.5; fl++) for (let wx = 1.2; wx < w - 0.8; wx += 1.8)
          wins.push({ at: [x + wx, fl * 3 + 1.4, fz] });
        ctx.box(w - 1.2, 2.2, 0.1, toon('#a8c8d8'), { ...P, at: [x + w / 2, 1.4, fz] }); // shop window
        const aw = ctx.box(w - 0.8, 0.12, 1.4, toon(['#c0392b', '#2f7a5a', '#2a5aa0', '#e0a030'][k % 4]), { ...P, at: [x + w / 2, 2.9, fz - s * 0.7] }); aw.rotation.x = s * 0.25;
        const sign = ctx.textPlane(label(SHOPS[k], { w: 512, h: 128, size: 76, bg: '#f4ead2', ink: '#3a2a20' }), Math.min(4, w - 2), 1.0, { parent: g, at: [x + w / 2, 3.7, fz - s * 0.06], ry: s < 0 ? 0 : Math.PI });
        sign.castShadow = false;
        x += w;
      }
    }
    ctx.inst(new THREE.BoxGeometry(0.9, 1.3, 0.1), toon('#7a9ab8'), wins, { parent: g });
    // lamps, trees, cars, bench
    for (let i = -6; i <= 6; i++) for (const s of [-1, 1]) {
      const x = i * 12 + (s > 0 ? 6 : 0);
      ctx.cyl(0.07, 0.09, 4.4, toon('#3a3f48'), { ...P, at: [x, 2.2, s * 3.4], seg: 8 });
      ctx.sphere(0.24, toon('#fff4c8'), { ...P, at: [x, 4.5, s * 3.4], seg: 10 });
      const t = ctx.tree(x + 6, s * 4.2 + (s > 0 ? 0 : 0), 0.75, { leaf: ['#5a8f3e', '#6a9a48', '#4f7f3a'][(i + 9) % 3], seed: i + s }); g.add(t);
    }
    const car = (x, z, col, ry = 0) => {
      const c = ctx.group(g); c.position.set(x, 0, z); c.rotation.y = ry;
      ctx.box(4.0, 0.8, 1.8, toon(col), { parent: c, at: [0, 0.7, 0] });
      ctx.box(2.2, 0.7, 1.6, toon(col), { parent: c, at: [-0.2, 1.4, 0] });
      ctx.box(2.25, 0.5, 1.62, toon('#33405a'), { parent: c, at: [-0.2, 1.42, 0] });
      for (const [wx, wz] of [[-1.3, 0.85], [1.3, 0.85], [-1.3, -0.85], [1.3, -0.85]]) { const w = ctx.cyl(0.36, 0.36, 0.3, toon('#222228'), { parent: c, at: [wx, 0.36, wz], seg: 14 }); w.rotation.x = Math.PI / 2; }
      return c;
    };
    car(-9, -2.0, '#d94a3a'); car(9, -2.0, '#3a7ad9'); car(-3, 2.0, '#e8c84a', Math.PI); car(16, 2.0, '#5aa86a', Math.PI);
    ctx.box(1.8, 0.08, 0.5, toon('#8a5a34'), { ...P, at: [-4.5, 0.6, -5.8] }); ctx.box(1.8, 0.5, 0.08, toon('#8a5a34'), { ...P, at: [-4.5, 0.9, -6.05] });
    for (const bx of [-5.2, -3.8]) ctx.box(0.08, 0.6, 0.45, toon('#3a3f48'), { ...P, at: [bx, 0.3, -5.8] });
    for (let i = 0; i < 6; i++) ctx.cloud(g.position.x - 300 + i * 120, 140 + (i % 3) * 30, g.position.z - 600 - (i % 2) * 200, 200, i + 1);
    return {
      spots: {
        sidewalk: { at: [3, 0.15, -4.4], cam: [5.4, 1.65, 1.0], look: [2.7, 1.3, -4.5], fov: 38 },
        wide: { at: [0, 0.15, -4.6], cam: [-9, 7.5, 10], look: [0, 2, -5], fov: 42 },
        crossing: { at: [4.5, 0, -0.5], cam: [4.8, 1.6, 5.8], look: [4.5, 1.3, -0.5], fov: 38 },
        bench: { at: [-4.5, 0.15, -5.4], cam: [-4.1, 1.5, -0.8], look: [-4.5, 1.0, -5.4], fov: 38 },
      },
    };
  },
};
