// Compositing and finish: world (sky + clouds) → paint filter → whale between the world and the cloud in front of it,
// light wrap from the background, eye glow, haze over the whale by its depth, light-side diffusion, grade, grain on twos.
import { program, texture, target, fullscreen, FS_VERT } from './gl.js';
import { COMMON } from './glsl.js';

const WORLD_FS = `
in vec2 v_uv; uniform sampler2D u_bg; uniform sampler2D u_cw; out vec4 o;
void main() { vec4 c = texture(u_cw, v_uv); o = vec4(c.rgb + (1.0 - c.a) * texture(u_bg, v_uv).rgb, c.a); }`;
// painted where there is cloud, the smooth sky left alone
const MIXP_FS = `
in vec2 v_uv; uniform sampler2D u_a; uniform sampler2D u_b; out vec4 o;
void main() { vec4 a = texture(u_a, v_uv), b = texture(u_b, v_uv); o = vec4(mix(a.rgb, b.rgb, smoothstep(0.0, 0.6, a.a)), 1.0); }`;

// structure tensor → smoothed → flow direction + anisotropy (for the paint filter)
const ST_FS = COMMON + `
in vec2 v_uv; uniform sampler2D u_src; out vec4 o;
void main() {
  vec2 ts = 1.0 / vec2(textureSize(u_src, 0));
  vec3 gx = (-1.0 * texture(u_src, v_uv + ts * vec2(-1, -1)).rgb - 2.0 * texture(u_src, v_uv + ts * vec2(-1, 0)).rgb - texture(u_src, v_uv + ts * vec2(-1, 1)).rgb
             + texture(u_src, v_uv + ts * vec2(1, -1)).rgb + 2.0 * texture(u_src, v_uv + ts * vec2(1, 0)).rgb + texture(u_src, v_uv + ts * vec2(1, 1)).rgb) / 4.0;
  vec3 gy = (-1.0 * texture(u_src, v_uv + ts * vec2(-1, -1)).rgb - 2.0 * texture(u_src, v_uv + ts * vec2(0, -1)).rgb - texture(u_src, v_uv + ts * vec2(1, -1)).rgb
             + texture(u_src, v_uv + ts * vec2(-1, 1)).rgb + 2.0 * texture(u_src, v_uv + ts * vec2(0, 1)).rgb + texture(u_src, v_uv + ts * vec2(1, 1)).rgb) / 4.0;
  o = vec4(dot(gx, gx), dot(gy, gy), dot(gx, gy), 1.0);
}`;
const BLUR_FS = `
in vec2 v_uv; uniform sampler2D u_src; uniform vec2 u_dir; out vec4 o;
void main() {
  vec2 ts = u_dir / vec2(textureSize(u_src, 0));
  vec4 s = texture(u_src, v_uv) * 0.2270270270;
  s += (texture(u_src, v_uv + ts * 1.3846153846) + texture(u_src, v_uv - ts * 1.3846153846)) * 0.3162162162;
  s += (texture(u_src, v_uv + ts * 3.2307692308) + texture(u_src, v_uv - ts * 3.2307692308)) * 0.0702702703;
  o = s;
}`;
const TFM_FS = `
in vec2 v_uv; uniform sampler2D u_st; out vec4 o;
void main() {
  vec3 g = texture(u_st, v_uv).xyz;
  float lambda1 = 0.5 * (g.y + g.x + sqrt(g.y * g.y - 2.0 * g.x * g.y + g.x * g.x + 4.0 * g.z * g.z));
  float lambda2 = 0.5 * (g.y + g.x - sqrt(g.y * g.y - 2.0 * g.x * g.y + g.x * g.x + 4.0 * g.z * g.z));
  vec2 v = vec2(lambda1 - g.x, -g.z);
  vec2 t = length(v) > 0.0 ? normalize(v) : vec2(0.0, 1.0);
  float phi = atan(t.y, t.x);
  float A = (lambda1 + lambda2 > 0.0) ? (lambda1 - lambda2) / (lambda1 + lambda2) : 0.0;
  o = vec4(t, phi, A);
}`;
// anisotropic Kuwahara with polynomial weights (Kyprianidis et al.): flat, brushy, structure-following
const AKF_FS = `
in vec2 v_uv; uniform sampler2D u_src; uniform sampler2D u_tfm; uniform float u_radius; uniform float u_q; uniform float u_alpha; out vec4 o;
const float PI = 3.14159265;
void main() {
  vec2 src_size = vec2(textureSize(u_src, 0));
  vec4 t = texture(u_tfm, v_uv);
  float a = u_radius * clamp((u_alpha + t.w) / u_alpha, 0.1, 2.0);
  float b = u_radius * clamp(u_alpha / (u_alpha + t.w), 0.1, 2.0);
  float cos_phi = cos(t.z), sin_phi = sin(t.z);
  mat2 R = mat2(cos_phi, -sin_phi, sin_phi, cos_phi);
  mat2 S = mat2(0.5 / a, 0.0, 0.0, 0.5 / b);
  mat2 SR = S * R;
  int max_x = int(sqrt(a * a * cos_phi * cos_phi + b * b * sin_phi * sin_phi));
  int max_y = int(sqrt(a * a * sin_phi * sin_phi + b * b * cos_phi * cos_phi));
  float zeta = 2.0 / u_radius;
  float zeta2 = 0.33;
  float eta = (zeta2 + cos(PI / 8.0)) / pow(sin(PI / 8.0), 2.0);
  vec4 m[8]; vec3 s[8];
  for (int k = 0; k < 8; ++k) { m[k] = vec4(0.0); s[k] = vec3(0.0); }
  for (int j = -12; j <= 12; ++j) {
    if (j < -max_y || j > max_y) continue;
    for (int i = -12; i <= 12; ++i) {
      if (i < -max_x || i > max_x) continue;
      vec2 v = SR * vec2(i, j);
      if (dot(v, v) <= 0.25) {
        vec3 c = texture(u_src, v_uv + vec2(i, j) / src_size).rgb;
        vec3 cc = c * c;
        float sum = 0.0; float w[8]; float z, vxx, vyy;
        vxx = zeta2 - eta * v.x * v.x; vyy = zeta2 - eta * v.y * v.y;
        z = max(0.0, v.y + vxx); w[0] = z * z; sum += w[0];
        z = max(0.0, -v.x + vyy); w[2] = z * z; sum += w[2];
        z = max(0.0, -v.y + vxx); w[4] = z * z; sum += w[4];
        z = max(0.0, v.x + vyy); w[6] = z * z; sum += w[6];
        v = sqrt(2.0) / 2.0 * vec2(v.x - v.y, v.x + v.y);
        vxx = zeta2 - eta * v.x * v.x; vyy = zeta2 - eta * v.y * v.y;
        z = max(0.0, v.y + vxx); w[1] = z * z; sum += w[1];
        z = max(0.0, -v.x + vyy); w[3] = z * z; sum += w[3];
        z = max(0.0, -v.y + vxx); w[5] = z * z; sum += w[5];
        z = max(0.0, v.x + vyy); w[7] = z * z; sum += w[7];
        float g = exp(-3.125 * dot(v, v)) / sum;
        for (int k = 0; k < 8; ++k) { float wk = w[k] * g; m[k] += vec4(c * wk, wk); s[k] += cc * wk; }
      }
    }
  }
  vec4 outc = vec4(0.0);
  for (int k = 0; k < 8; ++k) {
    m[k].rgb /= m[k].w;
    s[k] = abs(s[k] / m[k].w - m[k].rgb * m[k].rgb);
    float sigma2 = s[k].r + s[k].g + s[k].b;
    float w = 1.0 / (1.0 + pow(255.0 * sigma2, 0.5 * u_q));
    outc += vec4(m[k].rgb * w, w);
  }
  o = vec4(outc.rgb / outc.w, 1.0);
}`;

const FINAL_FS = COMMON + `
in vec2 v_uv;
uniform sampler2D u_world; uniform sampler2D u_worldBlur; uniform sampler2D u_front; uniform sampler2D u_whale; uniform sampler2D u_wx;
uniform sampler2D u_glow;
uniform vec3 u_haze; uniform float u_hazeDist; uniform float u_wrap; uniform vec3 u_eyeCol; uniform float u_frame;
uniform vec3 u_lift; uniform vec3 u_gain; uniform float u_sat; uniform float u_density; uniform float u_diffuse; uniform float u_grain; uniform float u_vig;
uniform float u_fade; uniform vec3 u_fadeCol; uniform vec4 u_flash;
uniform float u_rain; uniform float u_time; uniform vec3 u_rainCol; uniform vec2 u_rainDir;
uniform vec4 u_lights[8]; uniform int u_nlights; uniform vec3 u_lightCol;
uniform vec4 u_bolt[96]; uniform int u_nbolt; uniform float u_boltI; uniform vec3 u_boltCol;
out vec4 o;
// rain: three depths of slanted streaks, each on its own continuous track
float rainLayer(vec2 px, float scale, float len, float speed, float seed, float width) {
  vec2 d = normalize(u_rainDir);
  vec2 q = vec2(dot(px, vec2(d.y, -d.x)), dot(px, d)) / scale;
  float col = floor(q.x);
  float h = hash11(col * 1.37 + seed);
  float y = q.y - u_time * speed / scale - h * 100.0;
  float cell = 3.0 + 4.0 * hash11(col + seed * 3.0);
  float fy = mod(y, cell);
  float xo = abs(fract(q.x) - 0.5 - (hash11(col + 7.0 + seed) - 0.5) * 0.6) * scale;
  float along = smoothstep(0.0, 0.15, fy) * (1.0 - smoothstep(len / scale * 0.6, len / scale, fy));
  return along * (1.0 - smoothstep(width * 0.5, width * 0.5 + 0.8, xo)) * step(0.62, hash11(col * 3.1 + floor(y / cell) * 7.7 + seed));
}
float segD(vec2 p, vec2 a, vec2 b) { vec2 ab = b - a; float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0); return length(p - a - ab * h); }
void main() {
  vec3 world = texture(u_world, v_uv).rgb;
  vec4 wh = texture(u_whale, v_uv);
  vec4 wx = texture(u_wx, v_uv);
  vec4 fr = texture(u_front, v_uv);
  float cov = clamp(wh.a, 0.0, 1.0);
  vec3 wc = wh.rgb;
  // atmospheric depth over the whale
  if (cov > 0.0) {
    float h = 1.0 - exp(-wx.x / u_hazeDist);
    wc = wc * (1.0 - h) + u_haze * h * cov;
    // light wrap: the bright background spills over the silhouette
    vec3 bl = textureLod(u_worldBlur, v_uv, 0.0).rgb;
    float wr = (1.0 - smoothstep(0.0, 7.0, wx.z)) * wx.w * u_wrap;
    wc += bl * wr * 0.45;
  }
  vec3 c = cov * fr.rgb + (1.0 - fr.a) * wc + (1.0 - cov) * world;
  // eye glow and other emissive light, diffused
  vec3 gl = texture(u_glow, v_uv).rgb;
  c += gl;
  // light-side diffusion: highlights bloom a little, warm
  vec3 bb = textureLod(u_worldBlur, v_uv, 0.0).rgb;
  c += max(bb - 0.75, 0.0) * u_diffuse;
  if (u_flash.w > 0.0) c = mix(c, c * 1.0 + u_flash.rgb * 0.25, u_flash.w);
  // lightning: a jagged bolt, white core in a violet glow
  if (u_nbolt > 0 && u_boltI > 0.0) {
    float dmin = 1e9, wmin = 1.0;
    for (int i = 0; i < 96; i++) {
      if (i >= u_nbolt) break; vec4 sg = u_bolt[i];
      float w = i < 32 ? 3.2 - float(i) * 0.05 : 1.3;     // the main channel is thick, branches thin
      float d = segD(gl_FragCoord.xy, sg.xy, sg.zw) / w;
      if (d < dmin) { dmin = d; wmin = w; }
    }
    c += u_boltCol * u_boltI * (exp(-dmin / 9.0) * 0.45 + exp(-dmin / 2.0) * 0.7);
    c = mix(c, vec3(1.0, 0.98, 1.0) * 1.8, u_boltI * (1.0 - smoothstep(0.55, 1.1, dmin)));
  }
  for (int i = 0; i < 8; i++) {
    if (i >= u_nlights) break;
    vec4 L = u_lights[i]; float d = length(gl_FragCoord.xy - L.xy);
    c += u_lightCol * L.z * (exp(-d / (L.w * 6.0)) * 0.25 + exp(-d / L.w) * 0.9);
  }
  if (u_rain > 0.0) {
    vec2 px = gl_FragCoord.xy;
    float r = rainLayer(px, 9.0, 90.0, 2600.0, 1.0, 1.1) * 0.55 + rainLayer(px, 6.0, 55.0, 1700.0, 2.0, 0.9) * 0.4 + rainLayer(px, 4.0, 30.0, 1100.0, 3.0, 0.8) * 0.3;
    c = mix(c, u_rainCol, r * u_rain);
  }
  // grade: lift/gain, density (rich colour without brightening), saturation
  c = c * u_gain + u_lift;
  float l = luma(c);
  c = mix(vec3(l), c, u_sat);
  vec3 dens = pow(max(c, 0.0), vec3(1.0 + u_density * (1.0 - l)));
  c = mix(c, dens, 0.6);
  c = c / (1.0 + max(c - 0.85, 0.0) * 0.9);
  vec2 cv = v_uv - 0.5;
  c *= 1.0 - u_vig * dot(cv, cv) * 1.2;
  c = mix(c, u_fadeCol, u_fade);
  c = lin2srgb(c);
  // film grain that changes on a 24 Hz cycle
  float f24 = floor(u_frame * 0.5);
  float g = (hash12(gl_FragCoord.xy * 0.73 + f24 * 13.1) + hash12(gl_FragCoord.xy * 1.31 + f24 * 7.7) - 1.0);
  c += g * u_grain * (0.6 + 0.4 * (1.0 - abs(luma(c) - 0.5) * 2.0));
  o = vec4(c, 1.0);
}`;

// eye glow: emissive from the whale aux, blurred wide
const EMIS_FS = `in vec2 v_uv; uniform sampler2D u_wx; uniform vec3 u_col; out vec4 o; void main() { o = vec4(u_col * texture(u_wx, v_uv).y, 1.0); }`;

function boltArr(b, n = 96) { const a = new Float32Array(n * 4); (b || []).slice(0, n).forEach((s, i) => a.set(s, i * 4)); return a; }

export function makePost(gl, W, H) {
  const P = {
    world: program(gl, 'world', FS_VERT, WORLD_FS),
    st: program(gl, 'st', FS_VERT, ST_FS), blur: program(gl, 'blur', FS_VERT, BLUR_FS), tfm: program(gl, 'tfm', FS_VERT, TFM_FS),
    akf: program(gl, 'akf', FS_VERT, AKF_FS), mixp: program(gl, 'mixp', FS_VERT, MIXP_FS), final: program(gl, 'final', FS_VERT, FINAL_FS), emis: program(gl, 'emis', FS_VERT, EMIS_FS),
  };
  const T = (w, h, f = 'rgba16f') => { const t = texture(gl, w, h, f); return { t, rt: target(gl, [t]) }; };
  const world = T(W, H), painted = T(W, H), st = T(W, H), st2 = T(W, H), tfm = T(W, H);
  const q4 = [W >> 2, H >> 2];
  const b1 = T(...q4), b2 = T(...q4);
  const e1 = T(...q4), e2 = T(...q4);
  const pass = (prog, dst, u) => { dst.rt.bind(); prog.use().set(u); fullscreen(gl); };

  function run({ bg, cloud, whale, look, frame }) {
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    pass(P.world, world, { u_bg: bg.col, u_cw: cloud.world });
    let src = world;
    if (look.paint > 0) {
      pass(P.st, st, { u_src: world.t });
      pass(P.blur, st2, { u_src: st.t, u_dir: [1.6, 0] }); pass(P.blur, st, { u_src: st2.t, u_dir: [0, 1.6] });
      pass(P.tfm, tfm, { u_st: st.t });
      pass(P.akf, st2, { u_src: world.t, u_tfm: tfm.t, u_radius: look.paint, u_q: 8, u_alpha: 1 });
      pass(P.mixp, painted, { u_a: world.t, u_b: st2.t });
      src = painted;
    }
    // blurred world for light wrap and diffusion
    pass(P.blur, b1, { u_src: src.t, u_dir: [1, 0] }); pass(P.blur, b2, { u_src: b1.t, u_dir: [0, 1] });
    pass(P.blur, b1, { u_src: b2.t, u_dir: [2, 0] }); pass(P.blur, b2, { u_src: b1.t, u_dir: [0, 2] });
    // eye glow
    pass(P.emis, e1, { u_wx: whale.aux, u_col: look.eyeCol });
    for (const r of [1.5, 3, 5]) { pass(P.blur, e2, { u_src: e1.t, u_dir: [r, 0] }); pass(P.blur, e1, { u_src: e2.t, u_dir: [0, r] }); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    P.final.use().set({
      u_world: src.t, u_worldBlur: b2.t, u_front: cloud.front, u_whale: whale.color, u_wx: whale.aux, u_glow: e1.t,
      u_haze: look.haze, u_hazeDist: look.hazeDist, u_wrap: look.wrap ?? 1, u_frame: frame,
      u_lift: look.lift || [0, 0, 0], u_gain: look.gain || [1, 1, 1], u_sat: look.sat ?? 1, u_density: look.density ?? 0.25, u_diffuse: look.diffuse ?? 0.35,
      u_grain: look.grain ?? 0.018, u_vig: look.vig ?? 0.25, u_fade: look.fade ?? 0, u_fadeCol: look.fadeCol || [0, 0, 0], u_flash: look.flash || [0, 0, 0, 0],
      u_rain: look.rain ?? 0, u_time: look.time ?? 0, u_rainCol: look.rainCol || [0.7, 0.75, 0.85], u_rainDir: look.rainDir || [0.22, -1],
      u_lights: boltArr(look.lightsPx, 8), u_nlights: Math.min(8, look.lightsPx?.length || 0), u_lightCol: look.eyeCol,
      u_bolt: boltArr(look.bolt), u_nbolt: Math.min(96, look.bolt?.length || 0), u_boltI: look.boltI ?? 0, u_boltCol: look.boltCol || [0.75, 0.7, 1.0],
    });
    fullscreen(gl);
  }
  return { run };
}
