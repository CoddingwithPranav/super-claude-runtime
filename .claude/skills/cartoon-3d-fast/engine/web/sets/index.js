// The set library. Each set module exports { amb, light, build(ctx, O) -> { spots, apply? } }:
//   spots: { name: { at: [x,y,z] where the cast stands, cam: [x,y,z], look: [x,y,z], fov, light? } } in set-local metres
//   apply(state, f): optional per-shot state (shots.json "state": {...}) - shelf stock, leaf piles, wilted flowers...
// Only the sets a film's shots.json names are built. Each sits on its own 3 km grid cell (far plane 1.5 km), so no set
// ever sees another. Add a set = add a file here + one line in SETS + one row in the skill's set table.
import street from './street.js';
import forest from './forest.js';
import supermarket from './supermarket.js';

export const SETS = { street, forest, supermarket };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export function buildSets(ctx, names) {
  const out = {};
  [...new Set(names)].forEach((name, k) => {
    const mod = SETS[name];
    if (!mod) throw new Error(`sets: unknown set "${name}" (have: ${Object.keys(SETS).join(', ')})`);
    const O = [((k % 3) - 1) * 3000, 0, (Math.floor(k / 3) - 1) * 3000];
    const g = ctx.group(); g.position.set(...O);
    const built = mod.build({ ...ctx, root: g }, g);
    const spots = {};
    for (const [n, s] of Object.entries(built.spots)) spots[n] = { ...s, at: add(O, s.at), cam: add(O, s.cam), look: add(O, s.look) };
    out[name] = { name, O, spots, apply: built.apply || (() => {}), amb: mod.amb, light: mod.light };
  });
  return out;
}
