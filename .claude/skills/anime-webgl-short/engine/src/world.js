// CPU-side knowledge of the world the shaders paint: the cloud sea's heap heights (same formula as the GLSL,
// without the small vapour detail), so cameras keep clear of cloud tops and whales can be staged against them.
export const world = { heap: null, N: 2048 };

function sample(raw, N, u, v) {
  const x = u * N - 0.5, y = v * N - 0.5;
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const at = (i, j) => { const ii = ((i % N) + N) % N, jj = ((j % N) + N) % N; return (jj * N + ii) * 4; };
  const out = [0, 0, 0, 0];
  const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
  for (let k = 0; k < 4; k++) out[k] = (raw[a + k] * (1 - fx) + raw[b + k] * fx) * (1 - fy) + (raw[c + k] * (1 - fx) + raw[d + k] * fx) * fy;
  return out;
}

// sea: { top, amp, scale }, drift: [dx, dy, dz]
export function seaHeight(x, z, sea, drift = [0, 0, 0]) {
  if (!world.heap) return sea.top;
  const qx = x + drift[0], qz = z + drift[2];
  const u = qx / sea.scale, v = qz / sea.scale;
  const A = sample(world.heap, world.N, u, v), B = sample(world.heap, world.N, u * 0.43 + 0.31, v * 0.43 + 0.77);
  const ha = A[1] + A[2] * 0.42 * (0.45 + 0.55 * A[1]) + A[3] * 0.13;
  const M = Math.min(1, Math.max(0, (B[1] - 0.25) / 0.5));
  let Ms = M * M * (3 - 2 * M);
  if (sea.plain) { const d = Math.hypot(qx - sea.plain[0], qz - sea.plain[1]); const k = Math.min(1, Math.max(0, (d - sea.plain[2] * 0.6) / (sea.plain[2] * 0.8))); Ms *= k * k * (3 - 2 * k); }
  const h = ha * (0.42 + 0.53 * Ms) + B[1] * 0.35;
  let y = sea.top + sea.amp * (h - 0.62);
  if (sea.plain) {
    const [px, pz, r, top] = sea.plain;
    const d = Math.hypot(qx - px, qz - pz), w = 1 - Math.min(1, Math.max(0, (d - r * 0.55) / (r * 0.45)));
    const ws = w * w * (3 - 2 * w);
    y = y * (1 - ws) + (top + sea.amp * 0.1 * (A[3] - 0.35) + 8 * (B[2] - 0.4)) * ws;
  }
  return y;
}

// the highest heap top within radius r of (x, z)
export function seaMax(x, z, r, sea, drift) {
  let m = -1e9;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) m = Math.max(m, seaHeight(x + i * r / 3, z + j * r / 3, sea, drift));
  return m;
}

// distribution of the normalised heap value h, for picking a sea level
export function heapStats() {
  const raw = world.heap, N = world.N, vals = [];
  for (let i = 0; i < 20000; i++) {
    const u = Math.random(), v = Math.random();
    const A = sample(raw, N, u, v), B = sample(raw, N, u * 0.43 + 0.31, v * 0.43 + 0.77);
    const ha = A[1] + A[2] * 0.42 * (0.45 + 0.55 * A[1]) + A[3] * 0.13;
    const M = Math.min(1, Math.max(0, (B[1] - 0.25) / 0.5)), Ms = M * M * (3 - 2 * M);
    vals.push(ha * (0.42 + 0.53 * Ms) + B[1] * 0.35);
  }
  vals.sort((a, b) => a - b);
  return [0.05, 0.25, 0.5, 0.75, 0.95, 0.99].map(p => vals[Math.floor(p * vals.length)].toFixed(3));
}
