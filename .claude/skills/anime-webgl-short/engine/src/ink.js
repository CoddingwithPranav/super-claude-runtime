// Whale drawing, pass 2: ink. Edge seeds from the G-buffer → jump flood → variable-weight lines,
// then the cel rim of light inside the line on light-facing silhouettes. Finally a 2× → 1× resolve.
import { program, texture, target, fullscreen, FS_VERT } from './gl.js';
import { COMMON } from './glsl.js';

const CAM = `
uniform vec3 u_cam; uniform vec3 u_cf; uniform vec3 u_cr; uniform vec3 u_cu; uniform vec2 u_tan; uniform vec2 u_res;
vec3 rayDir(vec2 px) { vec2 ndc = px / u_res * 2.0 - 1.0; return normalize(u_cf + u_cr * ndc.x * u_tan.x + u_cu * ndc.y * u_tan.y); }
`;

const SEED_FS = COMMON + CAM + `
in vec2 v_uv;
uniform sampler2D u_g; uniform sampler2D u_n; uniform float u_silBoost; uniform float u_inkBase;
layout(location = 0) out vec4 o_all; layout(location = 1) out vec4 o_sil;
float edgeW(ivec2 a, ivec2 b, out float sil, out vec2 seedOff) {
  vec4 A = texelFetch(u_g, a, 0), B = texelFetch(u_g, b, 0);
  sil = 0.0;
  bool bgA = A.y < 0.5, bgB = B.y < 0.5;
  if (bgA && bgB) return 0.0;
  vec4 nA = texelFetch(u_n, a, 0), nB = texelFetch(u_n, b, 0);
  if (bgA != bgB) {
    vec4 O = bgA ? B : A; vec4 On = bgA ? nB : nA;
    sil = 1.0;
    return O.z * u_silBoost * mix(1.22, 0.85, On.w);
  }
  if (abs(A.y - B.y) > 0.5) {
    bool aNear = A.x < B.x;
    vec4 Nr = aNear ? A : B; vec4 Nn = aNear ? nA : nB;
    float w = Nr.z;
    if (floor(A.y / 32.0) != floor(B.y / 32.0)) { w = max(w, 0.6) * u_silBoost; }
    // a part sitting on the hull (e.g. a fin root) gets a lighter line where it merely touches
    float gap = abs(A.x - B.x) / max(min(A.x, B.x), 1.0);
    return w * mix(1.18, 0.85, Nn.w) * mix(0.75, 1.0, smoothstep(0.0, 0.004, gap));
  }
  // same part: an occlusion contour where B leaves A's tangent plane
  vec3 PA = u_cam + rayDir(vec2(a) + 0.5) * A.x, PB = u_cam + rayDir(vec2(b) + 0.5) * B.x;
  float pd = abs(dot(PB - PA, nA.xyz));
  float foot = A.x * 2.0 * u_tan.y / u_res.y; // metres per pixel at A
  float thr = 3.5 * foot + 0.0015 * A.x;
  float st = smoothstep(thr, thr * 2.5, pd);
  bool aNear = A.x < B.x;
  return (aNear ? A.z : B.z) * st * 0.8 * mix(1.2, 0.85, aNear ? nA.w : nB.w);
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 sz = ivec2(u_res);
  float best = 0.0, bestSil = 0.0; vec2 seed = vec2(-1e5), seedS = vec2(-1e5);
  float s; vec2 o;
  for (int k = 0; k < 2; k++) {
    ivec2 q = p + (k == 0 ? ivec2(1, 0) : ivec2(0, 1));
    if (q.x >= sz.x || q.y >= sz.y) continue;
    float w = edgeW(p, q, s, o);
    vec2 at = vec2(p) + 0.5 + (k == 0 ? vec2(0.5, 0.0) : vec2(0.0, 0.5));
    if (w > best) { best = w; seed = at; }
    if (s > 0.5 && w > bestSil) { bestSil = w; seedS = at; }
  }
  float hw = best * u_inkBase * 0.5;
  o_all = best > 0.02 ? vec4(seed, hw, 1.0) : vec4(-1e5, -1e5, 0.0, 0.0);
  o_sil = bestSil > 0.02 ? vec4(seedS, bestSil * u_inkBase * 0.5, 1.0) : vec4(-1e5, -1e5, 0.0, 0.0);
}`;

const JFA_FS = `
in vec2 v_uv;
uniform sampler2D u_in; uniform float u_step;
out vec4 o;
void main() {
  vec2 p = gl_FragCoord.xy;
  ivec2 sz = textureSize(u_in, 0);
  vec4 best = vec4(-1e5, -1e5, 0, 0); float bs = 1e9;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
    ivec2 q = ivec2(p) + ivec2(i, j) * int(u_step);
    if (q.x < 0 || q.y < 0 || q.x >= sz.x || q.y >= sz.y) continue;
    vec4 s = texelFetch(u_in, q, 0);
    if (s.w < 0.5) continue;
    float sc = length(p - s.xy) - s.z;
    if (sc < bs) { bs = sc; best = s; }
  }
  o = best;
}`;

const COMP_FS = COMMON + `
in vec2 v_uv;
uniform sampler2D u_col; uniform sampler2D u_g; uniform sampler2D u_n; uniform sampler2D u_all; uniform sampler2D u_sil;
uniform vec3 u_ink; uniform vec3 u_rim; uniform float u_rimW; uniform vec3 u_sun; uniform float u_rimOn;
layout(location = 0) out vec4 o_c; layout(location = 1) out vec4 o_x;
void main() {
  ivec2 ip = ivec2(gl_FragCoord.xy); vec2 p = gl_FragCoord.xy;
  vec4 c = texelFetch(u_col, ip, 0), g = texelFetch(u_g, ip, 0), n = texelFetch(u_n, ip, 0);
  float mask = g.y > 0.5 ? 1.0 : 0.0;
  vec4 a = texelFetch(u_all, ip, 0), s = texelFetch(u_sil, ip, 0);
  float cov = a.w > 0.5 ? clamp(a.z - length(p - a.xy) + 0.5, 0.0, 1.0) : 0.0;
  float ds = s.w > 0.5 ? length(p - s.xy) : 1e4;
  // rim: a crisp band just inside the silhouette ink, only where the surface turns toward the light
  float rimB = mask * (1.0 - smoothstep(s.z + u_rimW - 0.6, s.z + u_rimW + 0.6, ds)) * smoothstep(s.z - 0.4, s.z + 0.6, ds);
  float face = smoothstep(0.02, 0.2, dot(n.xyz, u_sun));
  vec3 col = c.rgb;
  col = mix(col, col * 1.5 + u_rim * 0.1, rimB * face * u_rimOn);
  vec3 outc = col * mask * (1.0 - cov) + u_ink * cov;
  float alpha = mask + (1.0 - mask) * cov;
  o_c = vec4(outc, alpha);
  o_x = vec4(mask > 0.5 ? g.x : 0.0, g.w * mask, mask > 0.5 ? ds : 0.0, mask);
}`;

// 2× → 1×: premultiplied box filter; nearest whale depth (dilated under ink outside the body)
const RESOLVE_FS = `
in vec2 v_uv;
uniform sampler2D u_c; uniform sampler2D u_x; uniform float u_ss;
layout(location = 0) out vec4 o_c; layout(location = 1) out vec4 o_x;
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * int(u_ss);
  int S = int(u_ss);
  vec4 acc = vec4(0); float dmin = 1e9, emis = 0.0, sil = 0.0, cov = 0.0, n = 0.0;
  for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) {
    if (i >= S || j >= S) continue;
    vec4 c = texelFetch(u_c, b + ivec2(i, j), 0), x = texelFetch(u_x, b + ivec2(i, j), 0);
    acc += c; n += 1.0;
    if (x.w > 0.5) { dmin = min(dmin, x.x); emis += x.y; sil += x.z; cov += 1.0; }
  }
  acc /= n;
  if (cov < 0.5 && acc.a > 0.0) {
    for (int i = -3; i <= 4; i++) for (int j = -3; j <= 4; j++) {
      vec4 x = texelFetch(u_x, b + ivec2(i, j), 0);
      if (x.w > 0.5) dmin = min(dmin, x.x);
    }
  }
  o_c = acc;
  o_x = vec4(dmin, emis / n, cov > 0.0 ? sil / cov / u_ss : 0.0, cov / n);
}`;

export function makeInk(gl, W, H, SS) {
  const w = W * SS, h = H * SS;
  const P = {
    seed: program(gl, 'seed', FS_VERT, SEED_FS),
    jfa: program(gl, 'jfa', FS_VERT, JFA_FS),
    comp: program(gl, 'comp', FS_VERT, COMP_FS),
    resolve: program(gl, 'resolve', FS_VERT, RESOLVE_FS),
  };
  const mk = () => texture(gl, w, h, 'rgba32f', { filter: 'nearest' });
  const seedAll = mk(), seedSil = mk(), ja = mk(), jb = mk(), sa = mk(), sb = mk();
  const seedRT = target(gl, [seedAll, seedSil]);
  const rts = new Map([[seedAll, target(gl, [seedAll])], [seedSil, target(gl, [seedSil])], [ja, target(gl, [ja])], [jb, target(gl, [jb])], [sa, target(gl, [sa])], [sb, target(gl, [sb])]]);
  const compC = texture(gl, w, h, 'rgba16f', { filter: 'nearest' }), compX = texture(gl, w, h, 'rgba32f', { filter: 'nearest' });
  const compRT = target(gl, [compC, compX]);
  const outC = texture(gl, W, H, 'rgba16f'), outX = texture(gl, W, H, 'rgba32f', { filter: 'nearest' });
  const outRT = target(gl, [outC, outX]);

  function flood(src, a, b, maxR) {
    let cur = src, steps = [];
    for (let s = 1; s < maxR; s *= 2) steps.unshift(s);
    steps.push(1);
    let dst = a;
    for (const st of steps) {
      rts.get(dst).bind();
      P.jfa.use().set({ u_in: cur, u_step: st });
      fullscreen(gl);
      cur = dst; dst = dst === a ? b : a;
    }
    return cur;
  }

  // gb: { col, g, n } textures at SS; cam basis; look: ink, rim, sun
  function run(gb, cam, look) {
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const camU = { u_cam: cam.pos, u_cf: cam.f, u_cr: cam.r, u_cu: cam.u, u_tan: [Math.tan(cam.fov / 2) * cam.aspect, Math.tan(cam.fov / 2)], u_res: [w, h] };
    seedRT.bind();
    P.seed.use().set(camU).set({ u_g: gb.g, u_n: gb.n, u_silBoost: look.silBoost ?? 1.25, u_inkBase: look.inkBase * SS });
    fullscreen(gl);
    const maxR = Math.ceil((look.inkBase * SS * 2.2) + look.rimW * SS + 4);
    const all = flood(seedAll, ja, jb, maxR);
    const sil = flood(seedSil, sa, sb, maxR);
    compRT.bind();
    P.comp.use().set({ u_col: gb.col, u_g: gb.g, u_n: gb.n, u_all: all, u_sil: sil, u_ink: look.ink, u_rim: look.rim, u_rimW: look.rimW * SS, u_sun: look.sun, u_rimOn: look.rimOn ?? 1 });
    fullscreen(gl);
    outRT.bind();
    P.resolve.use().set({ u_c: compC, u_x: compX, u_ss: SS });
    fullscreen(gl);
    return { color: outC, aux: outX };
  }
  return { run, outC, outX };
}
