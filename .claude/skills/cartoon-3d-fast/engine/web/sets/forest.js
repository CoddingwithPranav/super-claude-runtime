// Countryside: a flower meadow (centre), a farm with fence, barn and hay (west), a wheat field (far west) and a
// forest with a leaf-litter floor (east). Spots: meadow, flowers (low close on the blooms), farm, field, trees,
// floor (low on the leaf litter), wide. State: {wilt: 0..1} dulls and droops the flowers; {leaves: 0..1} grows the
// leaf piles on the forest floor; {empty: 1} hides the farm animals' trough hay (an abandoned farm).
import { surface } from '../paint.js';

const srand = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const BLOOMS = ['#f2c43a', '#e85a8a', '#f4f4f0', '#9a6ad8', '#f08a3a'];

export default {
  amb: 'forest', light: 'day',
  build(ctx, g) {
    const { THREE, toon, C } = ctx, P = { parent: g }, r = srand(77);
    const T = { grass: surface({ base: '#7aa858', seams: 'grass', seed: 2 }), litter: surface({ base: '#6a5232', light: '#9a7a42', dark: '#3e301e', seams: 'grass', blotches: 40, blotchA: 0.3, seed: 21 }),
      barn: surface({ base: '#b8423a', seams: 'planks', seed: 51 }), wheat: surface({ base: '#d8b45a', seams: 'rows', seamCol: '#b8943a', seed: 52 }) };
    ctx.plane(600, 600, toon('#ffffff', T.grass), { ...P, rotX: -Math.PI / 2, ts: 3 });
    ctx.plane(30, 26, toon('#ffffff', T.litter), { ...P, rotX: -Math.PI / 2, at: [20, 0.01, -8], ts: 3 });
    // meadow flowers: stems + one instanced head mesh per colour
    const heads = BLOOMS.map(() => []), stems = [];
    for (let i = 0; i < 640; i++) {
      if (i >= 520) { const x = (r() - 0.5) * 2.4, z = 0.4 - r() * 1.8, h = 0.22 + r() * 0.3; stems.push({ at: [x, h / 2, z], s: [1, h, 1] }); heads[i % BLOOMS.length].push({ at: [x, h, z], s: 1.3 + r() * 0.6 }); continue; } // dense patch for the "flowers" spot
      const a = r() * Math.PI * 2, d = 0.6 + Math.sqrt(r()) * 11, x = Math.cos(a) * d, z = Math.sin(a) * d - 1, h = 0.28 + r() * 0.35;
      stems.push({ at: [x, h / 2, z], s: [1, h, 1] }); heads[i % BLOOMS.length].push({ at: [x, h, z], s: 0.8 + r() * 0.6 });
    }
    ctx.inst(new THREE.CylinderGeometry(0.012, 0.016, 1, 4), toon('#3f7a3a'), stems, { cast: false, parent: g });
    const headMeshes = heads.map((list, k) => ctx.inst(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 0.6, 1), toon(BLOOMS[k]), list, { cast: false, parent: g }));
    const flowerGroup = headMeshes;
    // farm: fence, barn, hay, trough
    for (let i = 0; i <= 16; i++) ctx.box(0.12, 1.1, 0.12, toon('#e8e2d4'), { ...P, at: [-22 + i, 0.55, -4] });
    for (const y of [0.45, 0.9]) ctx.box(16.2, 0.1, 0.06, toon('#e8e2d4'), { ...P, at: [-14, y, -4] });
    const barn = ctx.group(g); barn.position.set(-15, 0, -13);
    ctx.box(8, 5, 7, toon('#ffffff', T.barn), { parent: barn, at: [0, 2.5, 0], ts: 2 });
    const roof = ctx.extrude([[-4.4, 0], [4.4, 0], [0, 3]], 7.6, toon('#5a4a44'), { parent: barn, at: [0, 5, 0] });
    ctx.box(2.4, 3.2, 0.1, toon('#f4f0e4'), { parent: barn, at: [0, 1.6, 3.52] }); ctx.box(2.2, 3.0, 0.12, toon('#8a2a24'), { parent: barn, at: [0, 1.55, 3.53] });
    for (const [x, z] of [[-19, -7], [-17.6, -7.4], [-10, -8]]) { const h = ctx.cyl(0.6, 0.6, 1.1, toon('#e0c06a'), { ...P, at: [x, 0.6, z], seg: 14 }); h.rotation.x = Math.PI / 2; }
    ctx.box(2, 0.5, 0.6, toon('#8a6a4a'), { ...P, at: [-11, 0.25, -6] });
    // wheat field
    const wheat = [];
    for (let i = 0; i < 1100; i++) wheat.push({ at: [-46 + r() * 20, 0, -14 + r() * 13], s: [1, 0.8 + r() * 0.4, 1], rz: (r() - 0.5) * 0.2 });
    ctx.inst(new THREE.CylinderGeometry(0.03, 0.04, 1.0, 4).translate(0, 0.5, 0), toon('#d8b45a'), wheat, { cast: false, parent: g });
    ctx.inst(new THREE.SphereGeometry(0.06, 6, 4).scale(1, 2.2, 1).translate(0, 1.05, 0), toon('#e8c86a'), wheat, { cast: false, parent: g });
    // forest: round trees + pines to the east, a ring of trees far around the meadow
    for (let i = 0; i < 28; i++) { let tx, tz; do { tx = 10 + r() * 24; tz = -18 + r() * 16; } while (Math.hypot(tx - 18, tz + 4) < 3.6 || (tz > -5 && Math.abs(tx - 18) < 2.5)); const t = ctx.tree(tx, tz, 1.2 + r() * 0.6, { leaf: ['#4f7f3a', '#5a8f3e', '#3f6f34'][i % 3], seed: i }); g.add(t); }
    const pines = [];
    for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, d = 45 + r() * 50; pines.push({ at: [Math.cos(a) * d, 0, Math.sin(a) * d - 10], s: 1.4 + r() * 1.2 }); }
    ctx.inst(new THREE.CylinderGeometry(0.18, 0.26, 2, 6).translate(0, 1, 0), toon('#6b4a2e'), pines, { parent: g });
    for (const [rr, h, y] of [[1.6, 2.2, 3.4], [1.25, 1.8, 4.9], [0.85, 1.4, 6.2]]) ctx.inst(new THREE.ConeGeometry(rr * 1.4, h * 1.3, 7).translate(0, y, 0), toon('#2f6b45'), pines, { parent: g });
    for (let i = 0; i < 6; i++) ctx.cloud(g.position.x - 300 + i * 120, 120 + (i % 3) * 30, g.position.z - 650 - (i % 2) * 150, 200, i + 3);
    // leaf piles on the forest floor (state.leaves grows them)
    const pile = ctx.group(g); pile.position.set(18, 0, -7.4);
    const leafCols = ['#c8742a', '#a85a24', '#d8a03a', '#8a4a2a'];
    for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = 0.4 + r() * 4.0; ctx.sphere(0.3 + r() * 0.4, toon(leafCols[i % 4]), { parent: pile, at: [Math.cos(a) * d, 0, Math.sin(a) * d], sy: 0.35, seg: 10 }); }
    const live = BLOOMS.map((c) => C(c)), dull = C('#8a7a5a');
    return {
      spots: {
        meadow: { at: [0, 0, 0], cam: [0.2, 1.35, 5.6], look: [0, 1.05, 0], fov: 38 },
        flowers: { at: [0, 0, 0.6], cam: [0.2, 0.42, 2.6], look: [0, 0.32, 0.3], fov: 36 },
        farm: { at: [-14, 0, -2.2], cam: [-13.5, 1.6, 4.4], look: [-14, 1.3, -2.2], fov: 38 },
        field: { at: [-36, 0, 0.3], cam: [-35.7, 1.5, 6.2], look: [-36, 1.25, 0.3], fov: 40 },
        trees: { at: [18, 0, -3], cam: [18.3, 1.6, 3.6], look: [18, 1.7, -3], fov: 40 },
        floor: { at: [18, 0, -4.2], cam: [18.3, 1.0, -1.4], look: [18, 0.2, -4.2], fov: 38 },
        wide: { at: [0, 0, 0], cam: [12, 11, 24], look: [-4, 1, -4], fov: 42 },
      },
      apply(st) {
        const w = st.wilt || 0;
        headMeshes.forEach((m, k) => { m.material.color.copy(live[k]).lerp(dull, w); m.scale.set(1, 1 - 0.35 * w, 1); });
        pile.scale.set(0.6 + 0.6 * (st.leaves ?? 0.3), 0.2 + 1.6 * (st.leaves ?? 0.3), 0.6 + 0.6 * (st.leaves ?? 0.3));
      },
    };
  },
};
