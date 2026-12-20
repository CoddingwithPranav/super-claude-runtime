// Whale drawing, pass 1: a G-buffer where every fragment is already cel-painted.
// Outputs: colour (cel fill), (ray distance, part id, ink weight, emissive), (normal, lit mask).
import { program, mesh, texture, target } from './gl.js';
import { COMMON, NOISE } from './glsl.js';
import { computeNormals } from './whale.js';
import { lin } from './math.js';

const LIGHT = `
uniform vec3 u_cam; uniform vec3 u_sun; uniform vec3 u_key; uniform vec3 u_fill; uniform vec3 u_sky; uniform vec3 u_bounce;
uniform mat4 u_shadowVP; uniform sampler2D u_shadow; uniform float u_shadowOn; uniform vec4 u_flash; uniform vec3 u_flashCol;
uniform float u_px; uniform float u_seed; uniform float u_time24; uniform float u_flashRim;
float shadowAt(vec3 p, vec3 n) {
  if (u_shadowOn < 0.5) return 0.0;
  vec4 c = u_shadowVP * vec4(p + n * 0.35, 1.0); c.xyz /= c.w;
  vec2 uv = c.xy * 0.5 + 0.5; float z = c.z * 0.5 + 0.5;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 0.0;
  vec2 ts = 1.0 / vec2(textureSize(u_shadow, 0));
  float s = 0.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += step(texture(u_shadow, uv + vec2(i, j) * ts * 1.2).r, z - 0.0009);
  return s / 9.0;
}
// cel light: one hard terminator, wobbled like a hand-drawn shadow line, plus cast shadows
float celLit(vec3 N, vec3 p, float wob) {
  float ndl = dot(N, u_sun) + wob;
  float lit = aastep(0.0, ndl);
  float sh = shadowAt(p, N);
  lit *= 1.0 - aastep(0.5, sh);
  return lit;
}
vec3 shade(vec3 albedo, vec3 N, float lit, vec3 V, vec3 P) {
  // shadows lean toward the sky's fill light; downward faces take a little warm bounce
  vec3 fill = u_fill * mix(vec3(1.0), u_sky, clamp(N.y, 0.0, 1.0) * 0.25) + u_bounce * clamp(-N.y, 0.0, 1.0) * 0.18;
  vec3 c = albedo * mix(fill, u_key, lit);
  if (u_flash.w > 0.0) {
    vec3 Lf = normalize(u_flash.xyz - P);
    float fr = 1.0 - max(dot(N, V), 0.0);
    float side = aastep(0.0, dot(N, Lf) + 0.15);
    c = mix(c, c + albedo * u_flashCol * 0.5, u_flash.w * side);
    c += u_flashCol * u_flash.w * aastep(0.62, fr) * side * 1.6 * u_flashRim;
  }
  return c;
}
`;

const PART_VS = `
layout(location = 0) in vec3 a_p; layout(location = 1) in vec3 a_n; layout(location = 2) in vec4 a_s; layout(location = 3) in vec4 a_i;
uniform mat4 u_vp;
out vec3 v_p; out vec3 v_n; out vec4 v_s; flat out vec4 v_i;
void main() { v_p = a_p; v_n = a_n; v_s = a_s; v_i = a_i; gl_Position = u_vp * vec4(a_p, 1.0); }`;

const PART_FS = COMMON + LIGHT + `
in vec3 v_p; in vec3 v_n; in vec4 v_s; flat in vec4 v_i;
uniform vec3 u_hull[5]; uniform vec3 u_keel; uniform float u_rust; uniform float u_patches; uniform vec3 u_patchCol[3];
uniform float u_L; uniform float u_k; uniform vec3 u_eye; uniform float u_eyeGlow; uniform float u_lid; uniform float u_lidTilt;
uniform vec3 u_pen[3]; uniform vec3 u_penBand[3]; uniform vec3 u_ink;
layout(location = 0) out vec4 o_col; layout(location = 1) out vec4 o_g; layout(location = 2) out vec4 o_n;

float lineCov(float pxd, float wpx) { return 1.0 - smoothstep(wpx * 0.5 - 0.6, wpx * 0.5 + 0.6, pxd); }
vec3 hullPal(float h) { int i = int(floor(h * 4.999)); return i == 0 ? u_hull[0] : i == 1 ? u_hull[1] : i == 2 ? u_hull[2] : i == 3 ? u_hull[3] : u_hull[4]; }

// ---- the hull: riveted lapped plates, rust blooms and drips, chips, patches, the cream keel, moss, eye, vents, mouth
vec3 hull(vec4 s, vec3 N, out float emis, out float metal, out float wobAmt) {
  float u = s.x, v = s.y, sm = s.z, C = max(s.w, 0.05);
  float side = v <= 0.5 ? 1.0 : -1.0;
  float vv = v <= 0.5 ? v : 1.0 - v;           // 0 dorsal → 0.5 keel, both flanks
  float cm = vv * C;                            // metres down from the dorsal line
  float px = u_px, k = max(u_k, 0.5);
  emis = 0.0; metal = 0.0; wobAmt = 1.0;
  float fs = max(fwidth(sm), 1e-4), fcm = max(fwidth(cm), 1e-4);
  // -- plates: strakes run the length like a hull's planking, butts staggered
  float NSTR = 18.0;
  float q = vv * NSTR;
  float strake = floor(q);
  float Hs = C / NSTR;
  float plen = (7.0 + 3.0 * hash11(strake * 3.1 + side * 7.0 + u_seed)) * k;
  float off = hash11(strake * 1.7 + side * 3.0 + u_seed) * plen;
  float pc = (sm + off) / plen;
  float plate = floor(pc);
  vec2 pid = vec2(strake + side * 40.0, plate);
  float h = hash12(pid + u_seed);
  vec3 col = mix(u_hull[0], hullPal(h), 0.55) * (0.95 + 0.08 * hash12(pid * 1.7 + 3.0));
  col = mix(col, col * 1.1 + 0.02, 0.6 * (1.0 - smoothstep(0.03, 0.17, vv)));   // sun-bleached back
  // nose cap: one round riveted plate over the snout
  float nose = 3.2 * k;
  float inNose = 1.0 - aastep(nose, sm);
  col = mix(col, u_hull[3] * 1.02, inNose);
  float dqm = (0.5 - abs(fract(q) - 0.5)) * Hs;  // metres to a strake seam
  float dpm = (0.5 - abs(fract(pc) - 0.5)) * plen; // metres to a plate butt
  float lodS = smoothstep(4.0, 10.0, Hs / fcm), lodP = smoothstep(5.0, 14.0, plen / fs);
  // patch: a smaller plate riveted over this one
  float isPatch = step(hash12(pid * 2.3 + 9.0), u_patches) * (1.0 - inNose);
  {
    vec2 lp = vec2(fract(pc) * plen, fract(q) * Hs);
    vec4 rr = vec4(0.15 + 0.3 * hash12(pid + 1.0), 0.5 + 0.35 * hash12(pid + 2.0), 0.12 + 0.2 * hash12(pid + 3.0), 0.62 + 0.28 * hash12(pid + 4.0));
    vec2 a = vec2(rr.x * plen, rr.z * Hs), b = vec2(rr.y * plen, rr.w * Hs);
    float inside = isPatch * step(a.x, lp.x) * step(lp.x, b.x) * step(a.y, lp.y) * step(lp.y, b.y);
    float hp = hash12(pid + 5.0);
    vec3 pcCol = hp < 0.34 ? u_patchCol[0] : hp < 0.67 ? u_patchCol[1] : u_patchCol[2];
    vec3 pcc = pcCol * (0.94 + 0.1 * hash12(pid + 6.0));
    float dx = min(lp.x - a.x, b.x - lp.x), dy = min(lp.y - a.y, b.y - lp.y);
    float e = min(dx / fs, dy / fcm);
    pcc = mix(pcc, pcc * 0.55, lineCov(e, 1.0 * px) * min(lodS, lodP));
    float rx = abs(fract(lp.x / 0.7) - 0.5) * 0.7, ry = abs(fract(lp.y / 0.7) - 0.5) * 0.7;
    float dRiv = min(length(vec2(dx - 0.22, ry)), length(vec2(dy - 0.22, rx)));
    pcc = mix(pcc, pcc * 0.6, (1.0 - smoothstep(0.07, 0.11, dRiv)) * smoothstep(0.7, 1.6, 0.1 / fs));
    col = mix(col, pcc, inside);
  }
  // rust: blooms that start at seams and rivet lines, two-tone and hard edged
  vec2 rp = vec2(sm, cm * side);
  float rn = fbm2(rp * 0.11 + u_seed * 3.1);
  float rn2 = vnoise(rp * 0.7 + 5.0);
  float seamD = min(dqm, dpm);
  float nearSeam = exp(-seamD / (0.35 + 0.9 * rn2));
  float low = smoothstep(0.1, 0.42, vv);
  float rv = 0.6 * rn + 0.16 * nearSeam * smoothstep(0.45, 0.7, rn) + 0.06 * low - 0.69 + 0.2 * u_rust;
  vec3 rustA = vec3(0.6, 0.25, 0.1), rustB = vec3(0.42, 0.13, 0.07);
  float ra = aastep(0.0, rv), rb = aastep(0.05, rv + 0.025 * rn2);
  // drips: thin streaks running down from the seams
  float cellS = floor(sm / 1.1);
  float dh = hash12(vec2(cellS, strake + side * 50.0) + u_seed);
  {
    float dripOn = step(dh, 0.11 * u_rust + 0.02);
    float xc = (cellS + 0.2 + 0.6 * hash11(dh * 91.0)) * 1.1;
    float down = fract(q) * Hs;
    float dl = (0.3 + 0.8 * hash11(dh * 37.0)) * Hs;
    float t = down / dl;
    float w = (0.09 + 0.06 * hash11(dh * 13.0)) * (1.0 - t * t) * k;
    float drip = (1.0 - smoothstep(w - fs, w + fs, abs(sm - xc))) * step(t, 1.0) * dripOn;
    ra = max(ra, drip * 0.8);
    rb = max(rb, drip * aastep(0.6, 1.0 - t) * 0.6);
  }
  ra *= 1.0 - inNose * 0.6;
  col = mix(col, rustA, ra * 0.9);
  col = mix(col, rustB, rb * 0.8);
  // a few chips through to the pale undercoat
  float ch = vnoise(rp * 1.9 + 9.0) * vnoise(rp * 0.37 + 3.0);
  col = mix(col, vec3(0.6, 0.72, 0.65), aastep(0.62, ch) * 0.8 * (1.0 - ra));
  // seams (colour trace) with the lap's lit edge, double rivet rows
  float sq = dqm / fcm, sp = dpm / fs;
  float noseD = abs(sm - nose) / fs;
  float upperEdge = (1.0 - fract(q)) * Hs / fcm;
  col = mix(col, col * 1.22 + 0.015, (1.0 - smoothstep(0.9 * px, 1.8 * px, upperEdge)) * step(0.6 * px, upperEdge) * lodS * 0.7 * (1.0 - inNose));
  col = mix(col, col * 0.55, lineCov(sq, 1.0 * px) * lodS * (1.0 - inNose));
  col = mix(col, col * 0.58, lineCov(sp, 0.9 * px) * lodP * (1.0 - inNose));
  col = mix(col, col * 0.5, lineCov(noseD, 1.15 * px));
  float rs = 0.82 * k;
  float rpx = 0.11 * k / fs;
  float rivA = length(vec2((fract(sm / rs) - 0.5) * rs, dqm - 0.3 * k));
  float rivB = length(vec2((fract(cm / rs) - 0.5) * rs, dpm - 0.3 * k));
  float rivN = length(vec2((fract(cm / rs) - 0.5) * rs, abs(sm - nose) - 0.32 * k));
  float riv = min(min(rivA, rivB) + inNose * 9.0, rivN);
  float rr0 = 0.1 * k;
  float rivCov = (1.0 - smoothstep(rr0 - fs * 0.8, rr0 + fs * 0.8, riv)) * smoothstep(0.55, 1.4, rpx);
  col = mix(col, col * 0.55, rivCov);
  // -- the throat and keel: cream ventral pleats like old planking, from the chin back past the fins
  float uEnd = 0.128;
  float tm = clamp(u / uEnd, 0.0, 1.0);
  float vm = 0.29 - 0.012 * sin(PI * tm) + 0.045 * smoothstep(0.72, 1.0, tm);
  float kh = mix(0.5 - vm - 0.004, 0.15, smoothstep(0.11, 0.22, u)) * (1.0 - smoothstep(0.5, 0.64, u)) * smoothstep(0.0, 0.004, u);
  float kd = 0.5 - vv;
  float inKeel = aastep(0.0, kh - kd);
  {
    float pk = (kd / max(kh, 0.02)) * 11.0;
    vec3 kc = u_keel * (0.95 + 0.06 * hash11(floor(pk) + side * 20.0));
    float dpk = (0.5 - abs(fract(pk) - 0.5)) / max(fwidth(pk), 1e-5);
    kc = mix(kc, kc * vec3(0.7, 0.62, 0.54), lineCov(dpk, 0.9 * px) * smoothstep(3.0, 7.0, 1.0 / max(fwidth(pk), 1e-5)));
    float rib = (0.5 - abs(fract(sm / (2.8 * k)) - 0.5)) * 2.8 * k / fs;
    kc = mix(kc, kc * vec3(0.84, 0.78, 0.72), lineCov(rib, 0.7 * px) * smoothstep(2.0, 6.0, 2.8 * k / fs) * 0.7);
    kc = mix(kc, kc * vec3(0.86, 0.8, 0.74), aastep(0.64, fbm2(rp * vec2(0.07, 0.45) + 4.0)) * 0.55);
    col = mix(col, kc, inKeel);
    float edge = abs(kh - kd) * C / fcm;
    col = mix(col, u_ink * 1.3, lineCov(edge, 1.25 * px) * step(0.002, kh));
  }
  // -- moss beds along the back, ragged, with tongues hanging over the plates
  float mossOn = smoothstep(0.155, 0.2, u) * (1.0 - smoothstep(0.62, 0.72, u));
  float mh = C * 0.075 * mossOn + (fbm2(vec2(sm * 0.22, side * 5.0)) - 0.5) * 2.6 * k * mossOn;
  float tongue = pow(vnoise(vec2(sm * 0.42, side * 9.0 + 2.0)), 4.0) * 7.5 * k * mossOn;
  float md = (mh + tongue) - cm;
  {
    float mv = fbm2(rp * 0.3 + 11.0);
    vec3 mc = mix(vec3(0.33, 0.47, 0.17), vec3(0.47, 0.6, 0.22), aastep(0.52, mv));
    mc = mix(mc, vec3(0.56, 0.66, 0.26), aastep(0.66, mv + 0.15 * vnoise(rp * 2.0)) * 0.8);
    mc = mix(mc, vec3(0.24, 0.36, 0.16), aastep(0.7, vnoise(rp * vec2(1.6, 3.5) + 2.0)) * 0.7);
    float mIn = aastep(0.0, md);
    col = mix(col, mc, mIn);
    col = mix(col, vec3(0.16, 0.24, 0.12), lineCov(abs(md) / fcm, 1.05 * px) * step(0.001, mossOn));
    wobAmt = mix(wobAmt, 1.6, mIn);
  }
  // -- mouth line and the shadow under the upper lip
  {
    float dvm = (vv - vm) * C / fcm;
    float w = 1.8 * px * (1.0 - 0.7 * smoothstep(0.82, 1.0, tm)) * smoothstep(0.0, 0.05, tm);
    col = mix(col, col * 0.75, (1.0 - smoothstep(0.0, 1.0, -dvm / (4.0 * px))) * step(dvm, 0.0) * step(tm, 0.99) * 0.7);
    col = mix(col, u_ink, lineCov(abs(dvm), w) * step(u, uEnd));
  }
  // -- blowhole vents: two brass-rimmed slits behind the brow
  {
    float sb = 0.17 * u_L;
    for (int i = 0; i < 2; i++) {
      float cx = (i == 0 ? 1.0 : -1.0) * 0.95 * k;
      vec2 d = vec2((sm - sb) / (1.35 * k), (cm * side - cx) / (0.55 * k));
      float r = length(d);
      float pxr = 0.55 * k / fcm;
      vec3 brass = vec3(0.79, 0.62, 0.28);
      col = mix(col, brass, aastep(-1.32, -r));
      col = mix(col, vec3(0.12, 0.09, 0.08), aastep(-0.86, -r));
      col = mix(col, u_ink, lineCov(abs(r - 1.32) * pxr, 1.0 * px));
      metal = max(metal, aastep(-1.32, -r) * (1.0 - aastep(-0.86, -r)));
    }
  }
  // -- the eye: a round brass porthole, amber glass, and a riveted brass lid that carries the expression
  {
    float ve = u_eye.y * 0.5;
    vec2 d = vec2(sm - u_eye.x * u_L, (vv - ve) * C) / (u_eye.z);   // x toward the tail, y downward
    float r = length(d);
    float pxr = u_eye.z / max(fs, fcm);
    vec3 brass = mix(vec3(0.84, 0.65, 0.29), vec3(0.95, 0.8, 0.45), aastep(0.15, -d.y * 0.6 + d.x * 0.2));
    float ring = aastep(-1.0, -r);
    col = mix(col, brass, ring);
    metal = max(metal, ring * (1.0 - aastep(-0.68, -r)));
    col = mix(col, vec3(0.5, 0.36, 0.15), aastep(-0.76, -r) * ring);
    float a = atan(d.y, d.x);
    float ra2 = (fract(a / (2.0 * PI) * 10.0) - 0.5) * 2.0 * PI / 10.0 * 0.87;
    float dr = length(vec2(ra2, r - 0.87));
    col = mix(col, vec3(0.45, 0.32, 0.12), (1.0 - smoothstep(0.045, 0.075, dr)) * smoothstep(1.0, 2.0, pxr * 0.06) * ring);
    float g = aastep(-0.68, -r);
    vec3 glass = mix(vec3(1.0, 0.86, 0.52), vec3(0.88, 0.42, 0.1), smoothstep(0.05, 0.68, r));
    glass = mix(glass, vec3(0.62, 0.24, 0.06), aastep(0.58, r) * 0.7);
    col = mix(col, glass, g);
    float h1 = length(d - vec2(-0.2, -0.24)), h2 = length(d - vec2(0.2, 0.18));
    col = mix(col, vec3(1.0, 0.98, 0.9), (aastep(-0.15, -h1) + aastep(-0.065, -h2) * 0.9) * g);
    // lid: a curved brass hood over the top of the glass; u_lid lowers it (0 open … 1 shut), tilt gives the brow
    float lidY = 0.74 - 1.5 * u_lid + u_lidTilt * d.x + 0.12 * d.x * d.x;
    float inLid = aastep(lidY, -d.y) * aastep(-0.96, -r);
    vec3 lidC = mix(u_hull[3] * 0.92, u_hull[3] * 1.15, aastep(0.0, -d.y - lidY - 0.18));
    col = mix(col, lidC, inLid);
    float glassVis = g * (1.0 - inLid);
    emis = max(emis, glassVis * u_eyeGlow * (1.1 - 0.6 * r));
    col = mix(col, u_ink, lineCov(abs(-d.y - lidY) * pxr, 1.4 * px) * aastep(-0.98, -r) * step(-0.99, lidY));
    col = mix(col, u_ink, (lineCov(abs(r - 1.0) * pxr, 1.6 * px) + lineCov(abs(r - 0.68) * pxr, 1.0 * px) * 0.8 * (1.0 - inLid)));
    wobAmt = mix(wobAmt, 0.0, step(r, 1.3));
  }
  return col;
}

// the fluke: plated above, cream below
vec3 fluke(vec4 s, out float metal) {
  metal = 0.0;
  float chord = s.z - u_L, span = s.w, below = step(0.25, s.y);
  float fc = max(fwidth(chord), 1e-4), fsp = max(fwidth(span), 1e-4);
  float q = span / (2.2 * u_k), pc = chord / (3.8 * u_k) + hash11(floor(q) + u_seed) * 0.7;
  vec2 pid = vec2(floor(q), floor(pc));
  vec3 col = mix(hullPal(hash12(pid + u_seed)) * (0.92 + 0.14 * hash12(pid + 2.0)), u_keel * 0.96, below);
  float dq = (0.5 - abs(fract(q) - 0.5)) * 2.2 * u_k / fsp, dp = (0.5 - abs(fract(pc) - 0.5)) * 3.8 * u_k / fc;
  float lod = smoothstep(2.0, 6.0, 2.2 * u_k / fsp);
  col = mix(col, col * mix(0.45, 0.7, below), lineCov(dq, 1.0 * u_px) * lod);
  col = mix(col, col * mix(0.5, 0.75, below), lineCov(dp, 0.9 * u_px) * lod * (1.0 - below));
  float rn = fbm2(vec2(chord, span) * 0.2 + u_seed);
  col = mix(col, vec3(0.6, 0.24, 0.09), aastep(0.0, rn - 0.99 + 0.3 * u_rust) * 0.9 * (1.0 - below));
  return col;
}

// sailcloth fan: cream cloth, two red bands, panel seams; glows when the sun is behind it
vec3 sail(vec4 s) {
  float r = s.x, beta = s.y, ul = s.z, rr = s.w;
  vec3 col = vec3(0.92, 0.87, 0.75);
  col *= 0.95 + 0.07 * vnoise(vec2(r * 0.3, beta * 30.0));
  col = mix(col, col * vec3(0.86, 0.8, 0.7), aastep(0.64, fbm2(vec2(r * 0.12, beta * 9.0) + 3.0)) * 0.5); // weather stains
  vec3 red = vec3(0.7, 0.2, 0.13);
  float b1 = aastep(0.58, rr) * (1.0 - aastep(0.68, rr));
  float b2 = aastep(0.78, rr) * (1.0 - aastep(0.84, rr));
  col = mix(col, red, max(b1, b2));
  float fr = max(fwidth(ul), 1e-5);
  float seam = abs(ul - 0.5) / fr;
  col = mix(col, col * 0.72, lineCov(seam, 0.8 * u_px) * smoothstep(2.0, 8.0, 0.5 / fr));
  // a sewn patch on one panel
  if (beta > 0.48 && beta < 0.62 && rr > 0.28 && rr < 0.44) col = mix(col, vec3(0.86, 0.78, 0.62), 0.9);
  return col;
}

void main() {
  vec3 N = normalize(v_n);
  float mat = v_i.z, flag = v_i.w;
  if (mat > 0.5 && !gl_FrontFacing) N = -N;
  vec3 V = normalize(u_cam - v_p);
  if (mat > 0.5 && dot(N, V) < 0.0) N = -N;
  float emis = 0.0, metal = 0.0, wob = 1.0;
  vec3 alb;
  if (mat < 0.5) alb = flag > 0.5 ? fluke(v_s, metal) : hull(v_s, N, emis, metal, wob);
  else if (mat < 1.5) alb = sail(v_s);
  else if (mat < 2.5) {
    // weathered wood: grain along the length
    float g = vnoise(vec2(v_s.x * 0.6, v_s.y * 9.0));
    alb = mix(vec3(0.45, 0.3, 0.19), vec3(0.56, 0.4, 0.26), aastep(0.55, g));
  } else {
    int pi = int(v_s.z + 0.5);
    vec3 pc = pi == 0 ? u_pen[0] : pi == 1 ? u_pen[1] : u_pen[2];
    vec3 pb = pi == 0 ? u_penBand[0] : pi == 1 ? u_penBand[1] : u_penBand[2];
    float band = aastep(0.36, v_s.y) * (1.0 - aastep(0.62, v_s.y)) * step(0.08, v_s.x);
    alb = mix(pc, pb, band);
    alb = mix(alb, mix(alb, vec3(0.9, 0.86, 0.78), 0.45), smoothstep(0.4, 1.0, v_s.x)); // faded toward the tip
    // a frayed tip
    if (v_s.x > 0.9 && vnoise(vec2(v_s.y * 14.0, v_s.x * 30.0)) < (v_s.x - 0.9) * 7.0) discard;
  }
  vec2 sc = mat < 0.5 ? vec2(v_s.z, v_s.y * max(v_s.w, 1.0)) : v_s.xy * vec2(1.0, 20.0);
  float wb = (fbm2(sc * 0.09 + u_seed) - 0.5) * 0.34 * wob;
  float lit = celLit(N, v_p, wb);
  // sailcloth and pennants are thin: lit through from behind
  if (mat > 0.5 && mat != 2.0 && mat < 3.5) {
    float back = aastep(0.0, -dot(N, u_sun)) * aastep(0.0, -dot(V, u_sun) + 0.2);
    lit = max(lit, back * 0.72);
  }
  vec3 c = shade(alb, N, lit, V, v_p);
  // cel highlight on lit metal and the very top of the back
  float ndh = dot(N, normalize(u_sun + V));
  c = mix(c, alb * u_key * 1.35 + 0.04, aastep(0.86, ndh) * lit * metal);
  if (mat < 0.5) c = mix(c, alb * u_key * 1.1, aastep(0.82, dot(N, u_sun) + wb * 0.6) * lit * 0.55);
  float dist = length(v_p - u_cam);
  o_col = vec4(c, 1.0);
  o_g = vec4(dist, v_i.x, v_i.y, emis);
  o_n = vec4(N, lit);
}`;

// ---- blobs: lumpy cel-shaded clumps for foliage, sod and flowers (instanced)
const BLOB_VS = NOISE + `
layout(location = 0) in vec3 a_dir;
layout(location = 1) in vec4 i_c; layout(location = 2) in vec4 i_r; layout(location = 3) in vec4 i_up; layout(location = 4) in vec4 i_fw; layout(location = 5) in vec4 i_x;
uniform mat4 u_vp; uniform vec3 u_cam; uniform float u_pxScale;
out vec3 v_p; out vec3 v_n; out vec3 v_d; flat out vec4 v_info; out float v_up;
vec3 disp(vec3 d) {
  float n = vnoise3(d * 1.9 + i_c.w) - 0.5, n2 = vnoise3(d * 4.4 + i_c.w * 1.7) - 0.5;
  return d * (1.0 + i_r.w * (2.0 * n + 0.9 * n2));
}
void main() {
  vec3 U = normalize(i_up.xyz), F = normalize(i_fw.xyz - U * dot(i_fw.xyz, U)), R = cross(F, U);
  mat3 B = mat3(F, U, R);
  vec3 d = a_dir;
  vec3 t1 = normalize(cross(d, abs(d.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0))), t2 = cross(d, t1);
  vec3 sc = i_r.xyz;
  // fade sub-pixel clumps out smoothly rather than letting them sparkle
  float dist = length(i_c.xyz - u_cam);
  float rpx = max(sc.x, max(sc.y, sc.z)) / dist * u_pxScale;
  float lod = smoothstep(0.35, 1.1, rpx);
  vec3 q0 = B * (disp(d) * sc), q1 = B * (disp(normalize(d + t1 * 0.04)) * sc), q2 = B * (disp(normalize(d + t2 * 0.04)) * sc);
  vec3 n = normalize(cross(q1 - q0, q2 - q0)); if (dot(n, B * (d * sc)) < 0.0) n = -n;
  v_p = i_c.xyz + q0 * lod; v_n = n; v_d = d; v_up = dot(n, U);
  v_info = vec4(i_fw.w, i_x.x, i_up.w, i_c.w);
  gl_Position = u_vp * vec4(v_p, 1.0);
}`;

const BLOB_FS = COMMON + LIGHT + `
in vec3 v_p; in vec3 v_n; in vec3 v_d; flat in vec4 v_info; in float v_up;
layout(location = 0) out vec4 o_col; layout(location = 1) out vec4 o_g; layout(location = 2) out vec4 o_n;
void main() {
  vec3 N = normalize(v_n), V = normalize(u_cam - v_p);
  int c = int(v_info.z + 0.5);
  vec3 litC, shC;
  if (c == 0) { litC = vec3(0.33, 0.47, 0.25); shC = vec3(0.17, 0.29, 0.24); }
  else if (c == 1) { litC = vec3(0.45, 0.56, 0.24); shC = vec3(0.24, 0.36, 0.22); }
  else if (c == 2) { litC = vec3(0.32, 0.5, 0.34); shC = vec3(0.18, 0.31, 0.27); }
  else if (c == 3) { litC = mix(vec3(0.38, 0.27, 0.17), vec3(0.47, 0.56, 0.24), aastep(0.25, v_up)); shC = litC * 0.6; }
  else if (c == 4) { litC = vec3(0.95, 0.93, 0.88); shC = vec3(0.74, 0.72, 0.8); }
  else if (c == 5) { litC = vec3(0.95, 0.8, 0.32); shC = vec3(0.75, 0.55, 0.3); }
  else if (c == 6) { litC = vec3(0.9, 0.56, 0.6); shC = vec3(0.66, 0.42, 0.52); }
  else { litC = vec3(0.7, 0.6, 0.86); shC = vec3(0.5, 0.44, 0.68); }
  float wob = (vnoise3(v_d * 3.0 + v_info.w) - 0.5) * 0.5;
  float lit = celLit(N, v_p, wob);
  // painted leaf-clusters: a few darker scallops inside the lit mass, a lighter crown on top
  vec3 alb = litC;
  if (c <= 2) {
    float m = vnoise3(v_d * 5.5 + v_info.w * 2.0);
    alb = mix(alb, mix(litC, shC, 0.55), aastep(0.66, m) * lit);
    alb = mix(alb, litC * 1.22 + vec3(0.03, 0.04, 0.0), aastep(0.62, dot(N, u_sun) + wob * 0.6) * lit * 0.8);
  }
  vec4 fsave = u_flash;
  vec3 col = shade(mix(shC * 1.6, alb, lit), N, lit, V, v_p);
  if (fsave.w > 0.0) col = mix(col, shade(mix(shC * 1.6, alb, lit), N, lit, V, v_p), 0.0);
  o_col = vec4(col, 1.0);
  o_g = vec4(length(v_p - u_cam), v_info.x, v_info.y, 0.0);
  o_n = vec4(N, lit);
}`;

// ---- rigging: thin dark lines expanded in screen space, never thinner than a pixel
const LINE_VS = `
layout(location = 0) in vec3 a_p0; layout(location = 1) in vec3 a_p1; layout(location = 2) in vec2 a_sd;
uniform mat4 u_vp; uniform vec2 u_res; uniform float u_w;
out vec3 v_p;
void main() {
  vec4 c0 = u_vp * vec4(a_p0, 1.0), c1 = u_vp * vec4(a_p1, 1.0);
  vec2 s0 = c0.xy / c0.w * u_res, s1 = c1.xy / c1.w * u_res;
  vec2 dir = normalize(s1 - s0 + 1e-6), perp = vec2(-dir.y, dir.x);
  vec4 c = a_sd.y < 0.5 ? c0 : c1;
  c.xy += perp * a_sd.x * u_w / u_res * c.w;
  v_p = a_sd.y < 0.5 ? a_p0 : a_p1;
  gl_Position = c;
}`;
const LINE_FS = `
in vec3 v_p; uniform vec3 u_cam; uniform float u_id; uniform vec3 u_ropeCol;
layout(location = 0) out vec4 o_col; layout(location = 1) out vec4 o_g; layout(location = 2) out vec4 o_n;
void main() { o_col = vec4(u_ropeCol, 1.0); o_g = vec4(length(v_p - u_cam), u_id, 0.0, 0.0); o_n = vec4(0, 1, 0, 1); }`;

// ---- shadow map passes (light-space depth into a float target)
const SHADOW_FS = `out vec4 o; void main() { o = vec4(gl_FragCoord.z, 0, 0, 1); }`;
const PART_SHADOW_VS = `layout(location = 0) in vec3 a_p; uniform mat4 u_vp; void main() { gl_Position = u_vp * vec4(a_p, 1.0); }`;

export function makeWhaleRenderer(gl, W, H) {
  const progs = {
    part: program(gl, 'part', PART_VS, PART_FS),
    blob: program(gl, 'blob', BLOB_VS, BLOB_FS),
    line: program(gl, 'line', LINE_VS, LINE_FS),
    partShadow: program(gl, 'partShadow', PART_SHADOW_VS, SHADOW_FS),
    blobShadow: program(gl, 'blobShadow', BLOB_VS, SHADOW_FS.replace('out vec4 o;', 'in vec3 v_p; in vec3 v_n; in vec3 v_d; flat in vec4 v_info; in float v_up; out vec4 o;')),
  };
  // the unit sphere for blobs
  const sph = [], sphI = [];
  const RU = 40, RV = 26;
  for (let j = 0; j <= RV; j++) for (let i = 0; i <= RU; i++) {
    const th = j / RV * Math.PI, ph = i / RU * Math.PI * 2;
    sph.push(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
  }
  for (let j = 0; j < RV; j++) for (let i = 0; i < RU; i++) { const a = j * (RU + 1) + i, b = a + 1, c = a + RU + 1, d = c + 1; sphI.push(a, c, b, b, c, d); }
  const blobMesh = mesh(gl, { dir: 3, c: 4, r: 4, up: 4, fw: 4, x: 4 }, { instanced: { c: 1, r: 1, up: 1, fw: 1, x: 1 } });
  blobMesh.upload('dir', new Float32Array(sph)).indices(new Uint16Array(sphI));
  const partMesh = mesh(gl, { p: 3, n: 3, s: 4, i: 4 });
  const lineMesh = mesh(gl, { p0: 3, p1: 3, sd: 2 });
  const shadowTex = texture(gl, 2048, 2048, 'r32f', { filter: 'nearest' });
  const shadowDepth = texture(gl, 2048, 2048, 'depth32f', { filter: 'nearest' });
  const shadowRT = target(gl, [shadowTex], shadowDepth);

  // pack one whale's parts into single buffers
  function packParts(g) {
    let nv = 0, ni = 0;
    for (const p of g.parts) { nv += p.P.length / 3; ni += p.I.length; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), S = new Float32Array(nv * 4), I4 = new Float32Array(nv * 4), I = new Uint32Array(ni);
    let ov = 0, oi = 0;
    for (const p of g.parts) {
      const n = p.P.length / 3;
      P.set(p.P, ov * 3); N.set(computeNormals(p), ov * 3); S.set(p.S, ov * 4);
      for (let i = 0; i < n; i++) I4.set([p.id, p.weight, p.mat, p.flag || 0], (ov + i) * 4);
      for (let i = 0; i < p.I.length; i++) I[oi + i] = p.I[i] + ov;
      ov += n; oi += p.I.length;
    }
    return { P, N, S, I4, I };
  }
  function packBlobs(g) {
    const n = g.blobs.length, A = { c: new Float32Array(n * 4), r: new Float32Array(n * 4), up: new Float32Array(n * 4), fw: new Float32Array(n * 4), x: new Float32Array(n * 4) };
    g.blobs.forEach((b, i) => {
      A.c.set([...b.c, b.seed], i * 4); A.r.set([...b.r, b.lump], i * 4);
      A.up.set([...b.up, b.col], i * 4); A.fw.set([...b.fwd, b.id], i * 4); A.x.set([b.w, b.flower || 0, 0, 0], i * 4);
    });
    return { n, A };
  }
  function packLines(g) {
    const p0 = [], p1 = [], sd = [], idx = [];
    let v = 0;
    for (const l of g.lines) for (let i = 0; i < l.pts.length - 1; i++) {
      const a = l.pts[i], b = l.pts[i + 1];
      for (const [t, s] of [[0, -1], [0, 1], [1, -1], [1, 1]]) { p0.push(...a); p1.push(...b); sd.push(s, t); }
      idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); v += 4;
    }
    return { p0: new Float32Array(p0), p1: new Float32Array(p1), sd: new Float32Array(sd), I: new Uint32Array(idx) };
  }
  const lookUniforms = (w) => {
    const d = w.rig.d;
    return {
      u_hull: new Float32Array(d.hull.flatMap(lin)), u_keel: lin(d.keel), u_rust: d.rust, u_patches: d.patches,
      u_patchCol: new Float32Array(w.rig.patchCols.slice(0, 3).flatMap(lin)), u_L: d.L, u_k: w.rig.k, u_eye: [d.eye.s, d.eye.th, d.eye.r * w.rig.k],
      u_eyeGlow: w.eye ?? 1, u_lid: w.lid ?? 0.12, u_lidTilt: w.lidTilt ?? 0.08, u_seed: d.seed * 1.37,
      u_pen: new Float32Array([0, 1, 2].flatMap(i => lin((d.pennants[i] || d.pennants[0]).col))), u_penBand: new Float32Array([0, 1, 2].flatMap(i => lin((d.pennants[i] || d.pennants[0]).band))),
    };
  };

  // render the shadow map for all whales from the light direction
  function shadows(whales, light, M) {
    shadowRT.bind();
    gl.clearColor(1, 1, 1, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    for (const w of whales) {
      const pk = w._pk;
      partMesh.upload('p', pk.P).upload('n', pk.N).upload('s', pk.S).upload('i', pk.I4).indices(pk.I);
      progs.partShadow.use().set({ u_vp: M });
      partMesh.draw();
      const bl = w._bl;
      if (bl.n) {
        for (const k in bl.A) blobMesh.upload(k, bl.A[k]);
        blobMesh.instances = bl.n;
        progs.blobShadow.use().set({ u_vp: M, u_cam: light.camPos || [0, 0, 0], u_pxScale: 1e6 });
        blobMesh.draw();
      }
    }
  }

  // draw all whales into the G-buffer (already bound by the caller)
  function draw(whales, cam, light, gb) {
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    const common = {
      u_vp: cam.vp, u_cam: cam.pos, u_sun: light.dir, u_key: light.key, u_fill: light.fill, u_sky: light.sky || [1, 1, 1], u_bounce: light.bounce || [0.4, 0.35, 0.3],
      u_shadowVP: light.shadowVP, u_shadow: shadowTex, u_shadowOn: light.shadowOn ?? 1, u_flash: light.flash || [0, 0, 0, 0], u_flashCol: light.flashCol || [1, 1, 1],
      u_px: gb.ss, u_time24: 0, u_ink: lin('#2b1f1c'),
    };
    for (const w of whales) {
      const pk = w._pk;
      partMesh.upload('p', pk.P).upload('n', pk.N).upload('s', pk.S).upload('i', pk.I4).indices(pk.I);
      progs.part.use().set(common).set(lookUniforms(w)).set({ u_flashRim: 1 });
      partMesh.draw();
      const bl = w._bl;
      if (bl.n) {
        for (const k in bl.A) blobMesh.upload(k, bl.A[k]);
        blobMesh.instances = bl.n;
        progs.blob.use().set(common).set({ u_seed: w.rig.d.seed, u_pxScale: gb.h / (2 * Math.tan(cam.fov / 2)) / gb.ss, u_flashRim: 0.15 });
        blobMesh.draw();
      }
      const ln = w._ln;
      if (ln.I.length) {
        lineMesh.upload('p0', ln.p0).upload('p1', ln.p1).upload('sd', ln.sd).indices(ln.I);
        progs.line.use().set({ u_vp: cam.vp, u_res: [gb.w, gb.h], u_w: Math.max(1.0, 1.05 * gb.ss * Math.min(1.4, (w.inkScale ?? 1))), u_cam: cam.pos, u_id: w.rig.idBase + 21, u_ropeCol: lin('#3a2c24') });
        lineMesh.draw();
      }
    }
  }

  function prepare(w) { w._pk = packParts(w.geom); w._bl = packBlobs(w.geom); w._ln = packLines(w.geom); }

  return { prepare, shadows, draw, shadowTex };
}
