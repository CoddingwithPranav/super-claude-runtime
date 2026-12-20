// Cast presets for cartoon-3d-fast: bean outfits (toon.js drawBean), pose presets and a crowd builder.
// shots.json names them: {"who": "woman", "pose": "shrug", "expr": "shock"}. "who" may also be an inline outfit object,
// or a preset with overrides: {"who": "man", "outfit": {"tunic": "#c33"}}. Add a preset here when a story needs one.
import { SKIN } from './toon.js';

const S = SKIN;
export const OUTFITS = {
  woman: { tunic: '#e0704a', sleeve: '#d0603a', legs: '#3a4a6a', skin: S.warm, hair: { kind: 'long', col: '#4a2e1e' }, boots: '#3a2a20', seed: 3 },
  man: { tunic: '#4f7fb8', sleeve: '#3f6fa8', legs: '#4a4a52', skin: S.light, hair: { col: '#3b2a1e' }, boots: '#3a2a20', seed: 7 },
  man2: { tunic: '#6f9a5a', sleeve: '#5f8a4a', legs: '#5a4a34', skin: S.brown, hair: { col: '#1f1a18' }, boots: '#2a2420', seed: 11 },
  woman2: { tunic: '#8a6aaa', dress: '#8a6aaa', sleeve: '#7a5a9a', legs: S.pale, skin: S.pale, hair: { kind: 'bob', col: '#a0703a' }, boots: '#3a2a20', seed: 5 },
  kid: { tunic: '#f2cf4e', sleeve: '#e2bf3e', legs: '#4a6a9a', skin: S.light, hair: { col: '#6b4a2e' }, boots: '#c0392b', seed: 9, scale: 0.72 },
  farmer: { tunic: '#b8463a', sleeve: '#a8362a', legs: '#4a5a7a', skin: S.warm, hair: { col: '#5a3a24' }, hat: { kind: 'straw', col: '#d4b26a', band: '#5a3a2a' }, moustache: { col: '#5a3a24' }, boots: '#4a3020', seed: 13 },
  scientist: { tunic: '#f4f4f0', sleeve: '#e8e8e4', legs: '#3a3a44', skin: S.pale, hair: { kind: 'bob', col: '#2a2420' }, glasses: 1, pockets: 1, boots: '#2a2420', seed: 15 },
  shopper: { tunic: '#3fa08a', sleeve: '#2f907a', legs: '#5a4a6a', skin: S.brown, hair: { kind: 'long', col: '#1f1a18' }, boots: '#3a2a20', seed: 17 },
  // zombie variant: grey-green skin, torn clothes, arms out (pose "zombie")
  zombie: { tunic: '#6a7a6a', sleeve: '#5a6a5a', legs: '#4a4a4a', skin: '#a8c49a', hair: { col: '#3a3a30' }, torn: 1, boots: '#2a2a2a', seed: 19 },
};
const CROWD_COLS = ['#7a8fb0', '#b8604a', '#5f8f5a', '#8a6a9a', '#c8a050', '#4a5a7a', '#c86a8a', '#6aa0a0'];
const CROWD_SKIN = [S.light, S.warm, S.brown, S.pale];
export const crowdOutfit = (i) => ({ id: 'crowd' + i, tunic: CROWD_COLS[i % 8], sleeve: CROWD_COLS[(i + 3) % 8], legs: '#3a3a44', skin: CROWD_SKIN[i % 4],
  hair: { kind: i % 3 === 0 ? 'bob' : i % 3 === 1 ? 'long' : undefined, col: ['#3b2a1e', '#6b4a2e', '#2a2420', '#a0703a'][i % 4] }, glasses: i % 5 === 2 ? 1 : 0, seed: 30 + i });

/** Resolve a shots.json cast entry to {outfit, scale}. */
export function outfitOf(c, k) {
  const base = typeof c.who === 'object' ? c.who : OUTFITS[c.who];
  if (!base) throw new Error(`cast.js: unknown who "${c.who}" (have: ${Object.keys(OUTFITS).join(', ')})`);
  const o = { ...base, ...(c.outfit || {}) };
  o.id = (typeof c.who === 'string' ? c.who : c.who.id || 'x' + k) + (c.outfit ? JSON.stringify(c.outfit).length : '');
  return { outfit: o, scale: (c.s ?? 1) * (o.scale ?? 1) };
}

// Pose presets -> toon.js pose fields. t = frames since the shot started (for waves and wobbles).
export const POSES = {
  stand: () => ({ armL: 'hang', armR: 'hang' }),
  walk: (t) => ({ armL: 'hang', armR: 'hang', tilt: 2 * Math.sin(t * 0.4) }),
  point: () => ({ armL: 'hang', armR: 'point' }),
  pointL: () => ({ armL: 'point', armR: 'hang' }),
  wave: (t) => ({ armL: 'hang', armR: 'wave', wave: Math.sin(t * 0.5) }),
  shrug: () => ({ armL: 'shrug', armR: 'shrug' }),
  think: () => ({ armL: 'cross', armR: 'cheek' }),
  shock: () => ({ armL: 'cheek', armR: 'cheek' }),
  cheer: () => ({ armL: 'up', armR: 'up' }),
  hip: () => ({ armL: 'hip', armR: 'hip' }),
  cross: () => ({ armL: 'cross', armR: 'cross' }),
  reach: () => ({ armL: 'reach', armR: 'reach' }),
  zombie: (t) => ({ armL: 'reach', armR: 'reach', tilt: 4 + 3 * Math.sin(t * 0.12), headTilt: 8 }),
  hold: () => ({ armL: 'hang', armR: 'hold' }),
  holdUp: () => ({ armL: 'hang', armR: 'holdUp' }),
  front: () => ({ armL: 'front', armR: 'front' }),
  breathe: (t) => ({ armL: 'belly', armR: 'belly', tilt: -2 * Math.sin(t * 0.08) }),
  belly: () => ({ armL: 'belly', armR: 'belly' }),
  sit: () => ({ sit: 1, armL: 'front', armR: 'front' }),
};
export function poseOf(name, t) {
  const fn = POSES[name || 'stand'];
  if (!fn) throw new Error(`cast.js: unknown pose "${name}" (have: ${Object.keys(POSES).join(', ')})`);
  return fn(t);
}
