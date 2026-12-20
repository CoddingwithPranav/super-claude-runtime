// Noise baked once on the GPU: a tileable heap field for cloud seas (unions of hemispheres, three octaves —
// cauliflower heaps on heaps) and a tileable 3D value-fbm volume for vapour detail.
import { program, texture, texture3D, target, layerTarget, fullscreen, FS_VERT } from './gl.js';
import { NOISE } from './glsl.js';

const HEAP_FS = NOISE + `
in vec2 v_uv; out vec4 o;
// union of hemispherical heaps on a tiling jittered grid of n cells
float heaps(vec2 p, float n, float seed) {
  vec2 q = p * n; vec2 c = floor(q);
  float h = 0.0;
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
    vec2 cc = c + vec2(i, j);
    vec2 wc = mod(cc, n);
    vec2 r2 = hash22(wc + seed);
    vec2 ctr = cc + 0.15 + 0.7 * r2;
    float rad = 0.5 + 0.55 * hash12(wc * 1.7 + seed + 3.1);
    float d = length(q - ctr);
    h = max(h, sqrt(max(0.0, rad * rad - d * d)) / 1.4);
  }
  return h;
}
void main() {
  vec2 p = v_uv;
  float a = heaps(p, 6.0, 1.0);
  float b = heaps(p, 17.0, 7.0);
  float c = heaps(p, 45.0, 13.0);
  // big heaps carry the medium ones on their shoulders, the small ones fill every surface
  float h = a * 1.0 + b * 0.42 * (0.45 + 0.55 * a) + c * 0.15;
  o = vec4(h, a, b, c);
}`;

const VOL_FS = NOISE + `
in vec2 v_uv; out vec4 o;
uniform float u_z; uniform float u_n;
float tnoise(vec3 p, float per) {
  vec3 i = floor(p), f = fract(p); vec3 u = f * f * (3. - 2. * f);
  #define H(o) hash13(mod(i + o, per))
  return mix(mix(mix(H(vec3(0,0,0)), H(vec3(1,0,0)), u.x), mix(H(vec3(0,1,0)), H(vec3(1,1,0)), u.x), u.y),
             mix(mix(H(vec3(0,0,1)), H(vec3(1,0,1)), u.x), mix(H(vec3(0,1,1)), H(vec3(1,1,1)), u.x), u.y), u.z);
}
// tiling worley (F1), inverted, for billowy vapour
float tworley(vec3 p, float per) {
  vec3 c = floor(p); float d = 9.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
    vec3 cc = c + vec3(i, j, k);
    vec3 f = cc + hash33(mod(cc, per));
    d = min(d, length(p - f));
  }
  return 1.0 - d;
}
void main() {
  vec3 p = vec3(v_uv, (u_z + 0.5) / u_n);
  float s = 0.0, a = 0.5, f = 4.0;
  for (int i = 0; i < 5; i++) { s += a * tnoise(p * f, f); a *= 0.5; f *= 2.0; }
  float w = 0.625 * tworley(p * 4.0, 4.0) + 0.25 * tworley(p * 8.0, 8.0) + 0.125 * tworley(p * 16.0, 16.0);
  o = vec4(s, w, 0, 1);
}`;

export function bakeNoise(gl) {
  const heapP = program(gl, 'heap', FS_VERT, HEAP_FS);
  const heap = texture(gl, 2048, 2048, 'rgba16f', { wrap: 'repeat' });
  target(gl, [heap]).bind();
  heapP.use(); fullscreen(gl);
  gl.bindTexture(gl.TEXTURE_2D, heap.tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  const N = 128;
  const vol = texture3D(gl, N, N, N, 'rg16f');
  const volP = program(gl, 'vol', FS_VERT, VOL_FS);
  volP.use();
  for (let z = 0; z < N; z++) {
    layerTarget(gl, vol, z).bind();
    volP.set({ u_z: z, u_n: N });
    fullscreen(gl);
  }
  // a CPU copy of the heap field, so cameras and staging can stay clear of the cloud tops
  const fb = target(gl, [heap]);
  fb.bind();
  const raw = new Float32Array(2048 * 2048 * 4);
  gl.readPixels(0, 0, 2048, 2048, gl.RGBA, gl.FLOAT, raw);
  return { heap, vol, heapCPU: raw };
}
