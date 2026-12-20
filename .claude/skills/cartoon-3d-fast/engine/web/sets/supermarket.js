// Supermarket interior (24 x 30 m, 4.2 m ceiling): tiled floor, four shelf gondolas along z, hanging aisle signs,
// a produce stand near the entrance and freezers on the back wall. Spots: aisle (between the middle gondolas),
// produce (at the fruit crates), wide (high, from the entrance corner). Light: "store".
// State: {stock: "full" | "grain" | "empty"} - full shelves, only bread/rice/corn left, or bare; {produce: 0|1}.
import { surface, label } from '../paint.js';

const srand = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const PACKS = ['#d94a3a', '#3a7ad9', '#e8c84a', '#5aa86a', '#e88a3a', '#9a5ad8', '#f4f4f0'];

export default {
  amb: 'room', light: 'store',
  build(ctx, g) {
    const { THREE, toon } = ctx, P = { parent: g }, r = srand(91);
    const tiles = surface({ base: '#e8e6e0', seams: 'bricks', seamCol: '#c8c4bc', blotchA: 0.06, seed: 61 });
    ctx.plane(24, 30, toon('#ffffff', tiles), { ...P, rotX: -Math.PI / 2, ts: 2 });
    ctx.plane(24, 30, toon('#f4f4f2'), { ...P, rotX: Math.PI / 2, at: [0, 4.2, 0] });
    const wall = toon('#e8e0d0');
    ctx.plane(24, 4.2, wall, { ...P, at: [0, 2.1, -15] }); ctx.plane(24, 4.2, wall, { ...P, at: [0, 2.1, 15], rotY: Math.PI });
    ctx.plane(30, 4.2, wall, { ...P, at: [-12, 2.1, 0], rotY: Math.PI / 2 }); ctx.plane(30, 4.2, wall, { ...P, at: [12, 2.1, 0], rotY: -Math.PI / 2 });
    ctx.box(24, 0.5, 0.05, toon('#2f7a5a'), { ...P, at: [0, 3.2, -14.95] });
    // ceiling light panels
    ctx.inst(new THREE.BoxGeometry(0.6, 0.05, 3), new THREE.MeshBasicMaterial({ color: '#fffbea' }), [...Array(24)].map((_, i) => ({ at: [-9 + (i % 6) * 3.6, 4.17, -10 + Math.floor(i / 6) * 6.5] })), { cast: false, recv: false, parent: g });
    // gondolas at x = -4.8, -1.6, 1.6, 4.8 running z -12..0 ; shelf levels; product packs
    const full = PACKS.map(() => []), grain = [[], [], []];
    for (const gx of [-4.8, -1.6, 1.6, 4.8]) {
      ctx.box(0.9, 0.15, 12, toon('#6a6a72'), { ...P, at: [gx, 0.075, -6] });
      ctx.box(0.08, 2.0, 12, toon('#d8d8dc'), { ...P, at: [gx, 1.0, -6] });
      for (const y of [0.15, 0.6, 1.05, 1.5, 1.95]) ctx.box(0.9, 0.04, 12, toon('#c8c8cc'), { ...P, at: [gx, y, -6] });
      for (const side of [-1, 1]) for (const y of [0.17, 0.62, 1.07, 1.52]) for (let z = -11.8; z < -0.2; z += 0.32) {
        const h = 0.22 + r() * 0.16;
        full[Math.floor(r() * PACKS.length)].push({ at: [gx + side * 0.25, y + h / 2, z], s: [0.36, h, 0.26] });
        if (r() < 0.16 && y < 1.4) grain[Math.floor(r() * 3)].push({ at: [gx + side * 0.25, y + 0.12, z], s: [0.36, 0.24, 0.28] });
      }
    }
    const box1 = new THREE.BoxGeometry(1, 1, 1);
    const fullM = full.map((list, k) => ctx.inst(box1, toon(PACKS[k]), list, { parent: g }));
    const grainM = grain.map((list, k) => ctx.inst(new THREE.SphereGeometry(0.55, 10, 8), toon(['#c8904a', '#f4f0e0', '#e8c040'][k]), list, { parent: g })); // bread, rice, corn
    // aisle signs
    [['FRUIT', 0], ['MEAT', -3.2], ['DAIRY', 3.2]].forEach(([t, x]) => {
      const m = ctx.textPlane(label(t, { w: 512, h: 160, size: 96, bg: '#2f7a5a', ink: '#ffffff', border: 0 }), 1.6, 0.5, { parent: g, at: [x, 3.3, -1.0] }); m.castShadow = false;
    });
    // produce stand: crates of fruit near the entrance
    const produce = ctx.group(g); produce.position.set(8, 0, 9.5);
    const fruitCols = ['#d93a2a', '#8ac43a', '#f2c43a', '#6a3a24', '#e88a3a', '#5a3a2a'];
    for (let i = 0; i < 6; i++) {
      const cx = -2.2 + (i % 3) * 1.5, cz = -1.2 - Math.floor(i / 3) * 1.1, y = 0.75 + Math.floor(i / 3) * 0.3;
      ctx.box(1.3, 0.3, 0.9, toon('#b8864a'), { parent: produce, at: [cx, y - 0.15, cz] });
      ctx.box(1.3, y - 0.3, 0.9, toon('#8a6a4a'), { parent: produce, at: [cx, (y - 0.3) / 2, cz] });
      const list = []; for (let k = 0; k < 14; k++) list.push({ at: [cx - 0.5 + (k % 5) * 0.25, y + 0.07 + Math.floor(k / 5) * 0.06, cz - 0.3 + Math.floor(k / 5) * 0.28] });
      ctx.inst(new THREE.SphereGeometry(0.11, 10, 8), toon(fruitCols[i]), list, { parent: produce });
    }
    const pl = ['APPLES', 'ALMONDS', 'LEMONS', 'COCOA', 'ORANGES', 'CHERRIES'];
    pl.forEach((t, i) => { const m = ctx.textPlane(label(t, { w: 384, h: 128, size: 60, bg: '#f4ead2', ink: '#3a2a20' }), 0.9, 0.3, { parent: produce, at: [-2.2 + (i % 3) * 1.5, 1.05 + Math.floor(i / 3) * 0.3, -0.72 - Math.floor(i / 3) * 1.1] }); m.castShadow = false; });
    // freezers on the back wall
    for (let i = 0; i < 6; i++) { ctx.box(3.4, 2.2, 0.9, toon('#dfe8ee'), { ...P, at: [-9 + i * 3.6, 1.1, -14.4] }); ctx.box(3.0, 1.6, 0.05, toon('#9ab8cc'), { ...P, at: [-9 + i * 3.6, 1.2, -13.94] }); }
    return {
      spots: {
        aisle: { at: [0, 0, -3.2], cam: [0.15, 1.55, 2.4], look: [0, 1.25, -3.2], fov: 40 },
        produce: { at: [8, 0, 10.4], cam: [8.2, 1.55, 14.4], look: [8, 1.15, 9.6], fov: 40 },
        wide: { at: [0, 0, -1.2], cam: [0.3, 3.0, 5.4], look: [0, 0.9, -4.5], fov: 44 },
      },
      apply(st) {
        const s = st.stock || 'full';
        fullM.forEach((m) => (m.visible = s === 'full')); grainM.forEach((m) => (m.visible = s !== 'empty'));
        produce.visible = st.produce !== 0;
      },
    };
  },
};
