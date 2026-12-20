// Clouds: a vapour field (cloud sea heaps ∪ baked cumulus masses) displaced by the whales moving through it,
// raymarched to a sculpted surface and painted in tone bands (warm tops, cool bellies, silver linings).
// Outputs, premultiplied: the world's cloud (to the background) and the cloud in front of the whale.
import { program, texture, texture3D, target, layerTarget, fullscreen, FS_VERT } from './gl.js';
import { COMMON, NOISE } from './glsl.js';

export const MAXW = 6, NP = 40;

// ---- per-frame warp grid: displacement (xyz) + clearing (w) from every whale's swept path
const WARP_FS = NOISE + `
in vec2 v_uv; out vec4 o;
uniform float u_z; uniform vec3 u_min; uniform vec3 u_max; uniform vec3 u_n;
uniform vec4 u_pts[${MAXW * NP}]; uniform vec4 u_wk[${MAXW}]; uniform vec4 u_wk2[${MAXW}]; uniform int u_nw; uniform float u_time;
// body radius profile along the body (0 = snout, 1 = tail), relative to the max radius
float bodyR(float b) { return b < 0.0 ? 0.0 : b > 1.0 ? 0.0 : clamp(1.15 * pow(sin(3.14159 * pow(b, 0.72)), 0.9) * (1.0 - 0.55 * smoothstep(0.6, 1.0, b)), 0.0, 1.0); }
void main() {
  vec3 x = mix(u_min, u_max, vec3(v_uv, (u_z + 0.5) / u_n.z));
  vec3 disp = vec3(0.0); float clear = 0.0;
  for (int w = 0; w < ${MAXW}; w++) {
    if (w >= u_nw) break;
    vec4 k = u_wk[w], k2 = u_wk2[w];          // k: sigmaHead, L, Rmax, speed;  k2: heal time, bow, roll, torn
    float best = 1e9, sg = 0.0; vec3 ax = vec3(0), tg = vec3(1, 0, 0);
    for (int i = 0; i < ${NP - 1}; i++) {
      vec4 a = u_pts[w * ${NP} + i], b = u_pts[w * ${NP} + i + 1];
      vec3 ab = b.xyz - a.xyz; float l2 = max(dot(ab, ab), 1e-6);
      float h = clamp(dot(x - a.xyz, ab) / l2, 0.0, 1.0);
      vec3 c = a.xyz + ab * h; float d = length(x - c);
      if (d < best) { best = d; sg = mix(a.w, b.w, h); ax = c; tg = normalize(ab); }
    }
    vec3 r = x + disp - ax; float rho = length(r); vec3 rh = r / max(rho, 1e-4);
    float sH = k.x, L = k.y, Rm = k.z, spd = max(k.w, 0.1);
    float ahead = sg - sH;
    // torn, irregular lip
    vec3 up = abs(tg.y) > 0.95 ? vec3(1, 0, 0) : vec3(0, 1, 0);
    vec3 e1 = normalize(cross(tg, up)), e2 = cross(e1, tg);
    float phi = atan(dot(rh, e2), dot(rh, e1));
    float torn = 1.0 + k2.w * (vnoise(vec2(phi * 2.2 + 3.0, sg * 0.06)) - 0.5) + 0.5 * k2.w * (vnoise(vec2(phi * 6.0, sg * 0.21 + 9.0)) - 0.5);
    float R;
    if (k2.x < 0.0) {
      R = Rm * torn;
    } else if (ahead > 0.0) {
      // bow swell: vapour ahead of the snout is pushed on before it parts
      float bw = k2.y * exp(-ahead / (0.45 * L)) * exp(-rho * rho / (Rm * Rm * 7.0));
      disp -= tg * bw;
      R = 0.0;
    } else if (ahead > -L) {
      R = Rm * bodyR(-ahead / L) * 1.12 * torn;
    } else {
      float age = (-ahead - L) / spd;
      R = Rm * 0.92 * exp(-age / k2.x) * torn;
    }
    if (R > 0.0) {
      // area-preserving push out of the swept tube: the walls pile up into a collar
      float rho0 = sqrt(max(rho * rho - R * R, 0.0));
      disp += rh * (rho0 - rho);
      clear = max(clear, 1.0 - smoothstep(R * 0.92, R * 1.0, rho));
      // rolling vortex at the lip: vapour curls up and over, outward
      float core = R * 1.25 + 4.0;
      float rollAmt = k2.z * exp(-pow((rho - core) / (0.55 * R + 6.0), 2.0));
      float age2 = max(0.0, -ahead) / spd;
      float th = rollAmt * min(age2, 8.0);
      vec3 c0 = ax + rh * core;
      vec3 v = (x + disp) - c0;
      float vr = dot(v, rh), vt = dot(v, tg);
      float cs = cos(th), sn = sin(th);
      vec3 v2 = rh * (vr * cs - vt * sn) + tg * (vr * sn + vt * cs) + (v - rh * vr - tg * vt);
      disp += (c0 + v2) - (x + disp);
    }
  }
  o = vec4(disp, clear);
}`;

// ---- baked SDF of cumulus masses (spheres), positive outside, in metres
const SDF_FS = `
in vec2 v_uv; out vec4 o;
uniform float u_z; uniform vec3 u_min; uniform vec3 u_max; uniform vec3 u_n;
uniform vec4 u_sph[256]; uniform int u_ns; uniform float u_k;
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
void main() {
  vec3 x = mix(u_min, u_max, vec3(v_uv, (u_z + 0.5) / u_n.z));
  float d = 1e5;
  for (int i = 0; i < 256; i++) { if (i >= u_ns) break; vec4 s = u_sph[i]; d = smin(d, length(x - s.xyz) - s.w, u_k * s.w); }
  o = vec4(d, 0, 0, 1);
}`;

const CAM = `
uniform vec3 u_cam; uniform vec3 u_cf; uniform vec3 u_cr; uniform vec3 u_cu; uniform vec2 u_tan; uniform vec2 u_res;
vec3 rayDir(vec2 px) { vec2 ndc = px / u_res * 2.0 - 1.0; return normalize(u_cf + u_cr * ndc.x * u_tan.x + u_cu * ndc.y * u_tan.y); }
`;

export const FIELD = `
uniform sampler2D u_heap; uniform sampler3D u_vol;
uniform sampler3D u_warp; uniform vec3 u_warpMin; uniform vec3 u_warpMax; uniform float u_warpOn;
uniform sampler3D u_sdf; uniform vec3 u_sdfMin; uniform vec3 u_sdfMax; uniform float u_sdfOn;
uniform float u_seaOn; uniform float u_seaTop; uniform float u_seaAmp; uniform float u_seaScale; uniform vec3 u_drift;
uniform float u_detail; uniform float u_boil; uniform float u_yMin; uniform float u_yMax; uniform float u_sdfFlat;
uniform vec4 u_plain; uniform float u_plainOn;   // a broad gentle plain in the sea: (x, z, radius, top height)
// vapour carried up on the hull: spine stations (xyz, radius), seconds since each emerged, per-whale bounds
uniform vec4 u_sp[72]; uniform float u_spE[72]; uniform vec4 u_spB[6]; uniform int u_nsw; uniform float u_spL[6];
float sheetField(vec3 p) {
  float best = -1e4;
  for (int w = 0; w < 6; w++) {
    if (w >= u_nsw) break;
    vec4 bs = u_spB[w];
    if (length(p - bs.xyz) > bs.w) continue;
    float dmin = 1e9, hm = 0.0; int im = 0;
    for (int i = 0; i < 11; i++) {
      vec3 a = u_sp[w * 12 + i].xyz, b = u_sp[w * 12 + i + 1].xyz, ab = b - a;
      float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
      float d = length(p - a - ab * h) - mix(u_sp[w * 12 + i].w, u_sp[w * 12 + i + 1].w, h);
      if (d < dmin) { dmin = d; im = i; hm = h; }
    }
    vec4 A = u_sp[w * 12 + im], B = u_sp[w * 12 + im + 1];
    float tau = mix(u_spE[w * 12 + im], u_spE[w * 12 + im + 1], hm);
    if (tau <= 0.0 || tau > 5.5 || dmin > 9.0) continue;
    vec3 ax = normalize(B.xyz - A.xyz);
    vec3 c = mix(A.xyz, B.xyz, hm), r = p - c;
    vec3 up = normalize(vec3(0, 1, 0) - ax * ax.y);
    vec3 rp = normalize(r - ax * dot(r, ax));
    float phi = acos(clamp(dot(rp, up), -1.0, 1.0));       // 0 on the back, pi under the keel
    float slid = 0.3 * tau + 0.11 * tau * tau;               // how far the sheet has slid down the flank
    float band = smoothstep(slid - 1.1, slid - 0.25, phi) * (1.0 - smoothstep(slid + 0.1, slid + 0.55, phi));
    float sN = (float(im) + hm) / 11.0;
    float th = (3.4 + 4.0 * exp(-tau / 1.5)) * band * (1.0 - smoothstep(3.2, 5.5, tau)) * smoothstep(0.15, 0.26, sN) * (1.0 - smoothstep(0.8, 0.95, sN));
    float sAlong = sN * u_spL[w];
    // strands: long down the flank, narrow along the body
    float n = texture(u_vol, vec3(sAlong / 9.0, (phi - slid) * 0.28, tau * 0.05 + float(w) * 0.37)).g;
    float n2 = texture(u_vol, vec3(sAlong / 3.5, (phi - slid) * 0.6, tau * 0.08 + 0.5)).g;
    float fray = smoothstep(0.32 + 0.05 * tau, 0.62, n * 0.7 + n2 * 0.4);
    float d = th * fray - abs(dmin - th * 0.5 - 0.6) - 0.3;
    best = max(best, d);
  }
  return best;
}
float seaBase(vec3 q, float pix) {
  vec2 u = q.xz / u_seaScale;
  vec4 A = texture(u_heap, u), B = texture(u_heap, u * 0.43 + vec2(0.31, 0.77));
  float fs = 1.0 - smoothstep(4.0, 16.0, pix), fm = 1.0 - smoothstep(14.0, 60.0, pix);
  float ha = A.y + A.z * 0.42 * (0.45 + 0.55 * A.y) * fm + A.w * 0.13 * fs;
  float M = smoothstep(0.25, 0.75, B.y);               // where the big clusters stand
  if (u_plainOn > 0.5) M *= smoothstep(u_plain.z * 0.6, u_plain.z * 1.4, length(q.xz - u_plain.xy));
  float h = ha * mix(0.42, 0.95, M) + B.y * 0.35;
  float y = u_seaTop + u_seaAmp * (h - 0.62);
  if (u_plainOn > 0.5) {
    float d = length(q.xz - u_plain.xy);
    float w = 1.0 - smoothstep(u_plain.z * 0.55, u_plain.z, d);
    float yp = u_plain.w + u_seaAmp * 0.1 * (A.w - 0.35) * fs + 8.0 * (B.z - 0.4);
    y = mix(y, yp, w);
  }
  return y - q.y;
}
float massBase(vec3 q) {
  vec3 uvw = (q - u_sdfMin) / (u_sdfMax - u_sdfMin);
  vec3 cl = clamp(uvw, 0.0, 1.0);
  float out_ = length((uvw - cl) * (u_sdfMax - u_sdfMin));
  float d = texture(u_sdf, cl).r + out_;
  // a flat underside where the masses sit on their condensation level
  d = max(d, u_sdfFlat - q.y);
  return -d;
}
float baseField(vec3 q, float pix) {
  float f = -1e4;
  if (u_seaOn > 0.5) f = seaBase(q, pix);
  if (u_sdfOn > 0.5) f = max(f, massBase(q));
  return f;
}
vec4 warpAt(vec3 p) {
  if (u_warpOn < 0.5) return vec4(0);
  vec3 uvw = (p - u_warpMin) / (u_warpMax - u_warpMin);
  if (any(lessThan(uvw, vec3(0.0))) || any(greaterThan(uvw, vec3(1.0)))) return vec4(0);
  vec3 e = smoothstep(0.0, 0.08, uvw) * smoothstep(1.0, 0.92, uvw);
  return texture(u_warp, uvw) * (e.x * e.y * e.z);
}
// the full field: positive inside, roughly metres; detail rides the warped (advected) coordinates
float field(vec3 p, float pix) {
  vec4 w = warpAt(p);
  vec3 q = p + w.xyz + u_drift;
  float f = baseField(q, pix);
  if (f < -60.0) return f;
  vec3 qb = q + vec3(0.0, u_boil, 0.0);
  vec2 n1 = texture(u_vol, qb / 210.0).rg, n2 = texture(u_vol, qb / 74.0 + 0.3).rg;
  float det = (n1.g - 0.55) * (1.0 - smoothstep(20.0, 80.0, pix)) + (n2.g - 0.55) * 0.55 * (1.0 - smoothstep(3.0, 14.0, pix));
  f += det * u_detail;
  // vapour churned by a passing body: turbulence grows with how far it was pushed
  float churn = min(length(w.xyz), 40.0);
  if (churn > 0.5) f += (texture(u_vol, qb / 23.0 + 0.7).g - 0.55) * churn * 0.35 * (1.0 - smoothstep(2.0, 10.0, pix));
  f = mix(f, min(f, -40.0), w.w);
  if (u_nsw > 0) f = max(f, sheetField(p));
  return f;
}
`;

const MARCH_FS = COMMON + CAM + FIELD + `
in vec2 v_uv;
uniform sampler2D u_bgD; uniform sampler2D u_whaleX;
uniform vec3 u_sun; uniform vec3 u_cLit; uniform vec3 u_cHi; uniform vec3 u_cHalf; uniform vec3 u_cShade; uniform vec3 u_cDeep; uniform vec3 u_cRim; uniform vec3 u_cBelly;
uniform vec3 u_haze; uniform float u_hazeDist; uniform vec3 u_hazeHi; uniform float u_tMax;
uniform mat4 u_shadowVP; uniform sampler2D u_shadow; uniform float u_shadowOn;
uniform vec4 u_flash; uniform vec3 u_flashCol; uniform float u_bands; uniform float u_rimAmt; uniform float u_wisp;
uniform vec4 u_puff[24]; uniform float u_puffA[24]; uniform int u_npuff; uniform vec3 u_puffLit; uniform vec3 u_puffShade;
float puffDensity(vec3 p, out float near, out vec3 grad) {
  float d = 0.0; near = 1e9; grad = vec3(0);
  for (int i = 0; i < 24; i++) {
    if (i >= u_npuff) break;
    vec4 c = u_puff[i]; vec3 v = p - c.xyz; float r2 = c.w * c.w;
    float q = dot(v, v) / r2;
    near = min(near, sqrt(dot(v, v)) - c.w * 1.6);
    float g = exp(-q * 1.6) * u_puffA[i];
    d += g; grad += -v * g / r2;
  }
  return d;
}
layout(location = 0) out vec4 o_world; layout(location = 1) out vec4 o_front;

float whaleShadow(vec3 p) {
  if (u_shadowOn < 0.5) return 0.0;
  vec4 c = u_shadowVP * vec4(p, 1.0); c.xyz /= c.w;
  vec2 uv = c.xy * 0.5 + 0.5; float z = c.z * 0.5 + 0.5;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0 || z > 1.0) return 0.0;
  vec2 ts = 1.0 / vec2(textureSize(u_shadow, 0));
  float s = 0.0;
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) s += step(texture(u_shadow, uv + vec2(i, j) * ts * 3.0).r, z - 0.002);
  return smoothstep(0.25, 0.75, s / 25.0);
}

vec3 shadeAt(vec3 p, vec3 rd, float t, float pix) {
  float e = max(7.0, pix * 4.0);
  float pl = max(pix, 4.0);   // shading reads broad forms: small vapour detail shapes the edge, not the light
  vec3 N = normalize(vec3(field(p + vec3(e, 0, 0), pl) - field(p - vec3(e, 0, 0), pl),
                          field(p + vec3(0, e, 0), pl) - field(p - vec3(0, e, 0), pl),
                          field(p + vec3(0, 0, e), pl) - field(p - vec3(0, 0, e), pl)));
  N = -N;
  // sun visibility through the vapour toward the light: soft cast shadows between heaps
  float occ = 0.0, ts = 6.0;
  for (int i = 0; i < 6; i++) { float f = field(p + u_sun * ts, max(pix, 30.0)); occ += smoothstep(-4.0, 10.0, f); ts *= 1.9; }
  float vis = 1.0 - smoothstep(0.4, 2.2, occ);
  vis *= 1.0 - 0.6 * whaleShadow(p);
  float ndl = dot(N, u_sun);
  float a = (ndl * 0.5 + 0.5) * mix(0.4, 1.0, vis);
  // brush jitter that moves with the vapour (warped coordinates)
  vec4 w = warpAt(p);
  vec3 q = p + w.xyz + u_drift;
  float j = (texture(u_vol, q / 41.0).r - 0.5) * 0.05 * (1.0 - smoothstep(4.0, 20.0, pix)) + (texture(u_vol, q / 130.0).r - 0.5) * 0.06;
  // horizontal brush streaks laid along the forms
  j += (texture(u_vol, q * vec3(1.0 / 70.0, 1.0 / 5.0, 1.0 / 70.0)).r - 0.5) * 0.09 * (1.0 - smoothstep(1.5, 6.0, pix));
  float b = a + j;
  float soft = 0.024 * u_bands;
  vec3 c = u_cDeep;
  c = mix(c, u_cShade, smoothstep(0.2 - soft, 0.2 + soft, b));
  c = mix(c, u_cHalf, smoothstep(0.44 - soft, 0.44 + soft, b));
  c = mix(c, u_cLit, smoothstep(0.6 - soft, 0.6 + soft, b));
  c = mix(c, u_cHi, smoothstep(0.82 - soft, 0.82 + soft, b));
  // cool bellies, and a hollow darker where the vapour folds in on itself
  c = mix(c, c * u_cBelly, clamp(-N.y, 0.0, 1.0) * 0.55);
  float ao = smoothstep(-8.0, 10.0, field(p + N * 9.0, pl));
  c *= 1.0 - 0.14 * ao;
  // silver lining where the sun sits behind the edge
  // silver lining: only right at a silhouette, only with the sun behind it
  float graze = 1.0 - abs(dot(N, rd));
  float rim = smoothstep(0.82, 0.97, graze) * smoothstep(0.55, 0.97, dot(rd, u_sun)) * mix(0.35, 1.0, vis);
  c = mix(c, u_cRim, clamp(rim * u_rimAmt, 0.0, 1.0));
  if (u_flash.w > 0.0) {
    float fl = exp(-length(p - u_flash.xyz) / 220.0);
    c += u_flashCol * u_flash.w * fl * (0.4 + 0.6 * smoothstep(-0.2, 0.6, dot(N, normalize(u_flash.xyz - p))));
  }
  return c;
}

vec3 hazeOf(vec3 c, vec3 rd, float t) {
  float h = 1.0 - exp(-t / u_hazeDist);
  vec3 hz = mix(u_haze, u_hazeHi, smoothstep(0.0, 0.25, rd.y));
  return mix(c, hz, h);
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec3 rd = rayDir(px), ro = u_cam;
  float pixA = 2.0 * u_tan.y / u_res.y;
  float tBg = texture(u_bgD, v_uv).r;
  vec4 wx = texture(u_whaleX, v_uv);
  float tW = wx.x < 1e8 ? wx.x : 1e9;
  float tEnd = min(min(tBg, u_tMax), 1e6);
  // the slab that can hold vapour
  float t0 = 0.0, t1 = tEnd;
  if (abs(rd.y) > 1e-5) {
    float ta = (u_yMin - ro.y) / rd.y, tb = (u_yMax - ro.y) / rd.y;
    t0 = max(0.0, min(ta, tb)); t1 = min(t1, max(ta, tb));
  } else if (ro.y < u_yMin || ro.y > u_yMax) { t1 = -1.0; }
  vec4 acc = vec4(0), front = vec4(0);
  bool frontDone = tW >= 1e8;
  float t = t0, best = -1e9, tBest = t0;
  bool hit = false;
  for (int i = 0; i < 220; i++) {
    if (t > t1) break;
    if (!frontDone && t >= tW) { front = acc; frontDone = true; }
    vec3 p = ro + rd * t;
    float pix = max(t * pixA, 0.05);
    float f = field(p, pix);
    if (f / pix > best) { best = f / pix; tBest = t; }
    if (f > -0.5 * pix) {
      // refine the crossing so the edge does not crawl
      float lo = max(t0, t - max(-f, pix) * 2.0), hi = t;
      for (int k = 0; k < 5; k++) { float m = 0.5 * (lo + hi); if (field(ro + rd * m, m * pixA) > -0.5 * m * pixA) hi = m; else lo = m; }
      t = hi; p = ro + rd * t; pix = max(t * pixA, 0.05);
      if (!frontDone && t >= tW) { front = acc; frontDone = true; }
      vec3 c = hazeOf(shadeAt(p, rd, t, pix), rd, t);
      float a = 1.0;
      // thin translucently where the vapour presses against the whale

      acc += (1.0 - acc.a) * vec4(c * a, a);
      hit = true;
      break;
    }
    // breath: soft, translucent vapour, lit on its sun side
    if (u_npuff > 0) {
      float nearP; vec3 gr;
      float pd = puffDensity(p, nearP, gr);
      if (pd > 0.002) {
        float n = texture(u_vol, p / 9.0 + vec3(0.0, -u_boil * 0.08, 0.0)).g * 0.6 + texture(u_vol, p / 23.0).r * 0.4;
        float dens = pd * pow(smoothstep(0.3, 0.85, n), 1.6);
        float stepL = max(pix * 0.9, 0.6);
        float da = 1.0 - exp(-dens * stepL * 0.05);
        vec3 nrm = normalize(-gr + 1e-5);
        vec3 pc = mix(u_puffShade, u_puffLit, smoothstep(-0.35, 0.35, dot(nrm, u_sun)) * 0.85 + 0.15);
        if (!frontDone && t >= tW) { front = acc; frontDone = true; }
        acc += (1.0 - acc.a) * vec4(pc * da, da);
      }
      if (nearP < 0.0) { t += max(pix * 0.9, 0.6); if (acc.a > 0.995) break; continue; }
      else if (nearP < max(-f * 0.62, pix * 0.9)) { t += max(nearP, 0.6); continue; }
    }
    // wisps: low, torn vapour just outside the surface
    if (u_wisp > 0.0 && f > -10.0) {
      vec3 q = p + warpAt(p).xyz + u_drift;
      float wm = smoothstep(0.52, 0.8, texture(u_vol, q / 19.0).g) * smoothstep(-10.0, -1.0, f);
      float da = 1.0 - exp(-wm * u_wisp * max(pix, 1.0) * 0.08);
      if (da > 0.001) {
        vec3 c = hazeOf(mix(u_cHalf, u_cLit, 0.6) + u_cRim * u_rimAmt * 0.4 * smoothstep(0.3, 1.0, dot(rd, u_sun)), rd, t);
        acc += (1.0 - acc.a) * vec4(c * da, da);
      }
    }
    t += max(max(-f * 0.62, pix * 0.9), 0.35);
    if (acc.a > 0.995) break;
  }
  // a ray that grazed a heap without touching: partial coverage, so silhouettes are smooth
  if (!hit && best > -1.2) {
    float cv = clamp(best + 1.2, 0.0, 1.0) / 1.2;
    vec3 p = ro + rd * tBest;
    vec3 c = hazeOf(shadeAt(p, rd, tBest, tBest * pixA), rd, tBest);
    if (!frontDone && tBest >= tW) { front = acc; frontDone = true; }
    acc += (1.0 - acc.a) * vec4(c * cv, cv);
  }
  if (!frontDone) front = acc;
  o_world = acc;
  o_front = tW < 1e8 ? front : vec4(0);
}`;

// sheets: [{ stations: [[x,y,z,r] × 12], emerged: [sec × 12], L }]
function puffUniforms(puffs, col) {
  const a = new Float32Array(24 * 4), b = new Float32Array(24);
  puffs.slice(0, 24).forEach((p, i) => { a.set([p[0], p[1], p[2], p[3]], i * 4); b[i] = p[4]; });
  return { u_puff: a, u_puffA: b, u_npuff: Math.min(24, puffs.length), u_puffLit: col?.lit || [1, 0.9, 0.8], u_puffShade: col?.shade || [0.6, 0.55, 0.7] };
}
function sheetUniforms(sheets) {
  const sp = new Float32Array(72 * 4), se = new Float32Array(72).fill(-1), sb = new Float32Array(6 * 4), sl = new Float32Array(6);
  sheets.slice(0, 6).forEach((w, i) => {
    let c = [0, 0, 0];
    w.stations.forEach((v, j) => { sp.set(v, (i * 12 + j) * 4); se[i * 12 + j] = w.emerged[j]; c = [c[0] + v[0] / 12, c[1] + v[1] / 12, c[2] + v[2] / 12]; });
    sb.set([...c, w.L * 0.75 + 20], i * 4); sl[i] = w.L;
  });
  return { u_sp: sp, u_spE: se, u_spB: sb, u_nsw: Math.min(6, sheets.length), u_spL: sl };
}

export function makeClouds(gl, W, H, noise) {
  const warpN = [128, 64, 112];
  const warp = texture3D(gl, ...warpN, 'rgba16f', { wrap: 'clamp' });
  const warpRT = Array.from({ length: warpN[2] }, (_, z) => layerTarget(gl, warp, z));
  const sdfN = [192, 80, 192];
  const sdf = texture3D(gl, ...sdfN, 'r16f', { wrap: 'clamp' });
  const sdfRT = Array.from({ length: sdfN[2] }, (_, z) => layerTarget(gl, sdf, z));
  const P = {
    warp: program(gl, 'warp', FS_VERT, WARP_FS),
    sdf: program(gl, 'sdf', FS_VERT, SDF_FS),
    march: program(gl, 'march', FS_VERT, MARCH_FS),
  };
  const world = texture(gl, W, H, 'rgba16f'), front = texture(gl, W, H, 'rgba16f');
  const rt = target(gl, [world, front]);
  let sdfKey = null, sdfBox = null;

  // wakes: [{ pts: [[x,y,z,sigma]...] (NP), sigmaHead, L, R, speed, heal, bow, roll, torn }]
  function bakeWarp(wakes, box) {
    const pts = new Float32Array(MAXW * NP * 4), k1 = new Float32Array(MAXW * 4), k2 = new Float32Array(MAXW * 4);
    wakes.slice(0, MAXW).forEach((w, i) => {
      w.pts.forEach((p, j) => pts.set(p, (i * NP + j) * 4));
      k1.set([w.sigmaHead, w.L, w.R, w.speed], i * 4);
      k2.set([w.heal ?? 6, w.bow ?? 12, w.roll ?? 0.25, w.torn ?? 0.35], i * 4);
    });
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    P.warp.use().set({ u_min: box.min, u_max: box.max, u_n: warpN, u_pts: pts, u_wk: k1, u_wk2: k2, u_nw: Math.min(MAXW, wakes.length) });
    for (let z = 0; z < warpN[2]; z++) { warpRT[z].bind(); P.warp.set({ u_z: z }); fullscreen(gl); }
  }
  // spheres: [[x,y,z,r]...], box {min,max}; re-baked only when the key changes
  function bakeSDF(spheres, box, k, key) {
    if (key && key === sdfKey) return;
    sdfKey = key; sdfBox = box;
    const s = new Float32Array(256 * 4); if (spheres.length > 256) console.warn("too many spheres", spheres.length); spheres.slice(0, 256).forEach((v, i) => s.set(v, i * 4));
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    P.sdf.use().set({ u_min: box.min, u_max: box.max, u_n: sdfN, u_sph: s, u_ns: Math.min(256, spheres.length), u_k: k ?? 0.35 });
    for (let z = 0; z < sdfN[2]; z++) { sdfRT[z].bind(); P.sdf.set({ u_z: z }); fullscreen(gl); }
  }

  const fieldUniforms = (env) => {
    const c = env.cloud;
    return {
      u_heap: noise.heap, u_vol: noise.vol, u_warp: { tex: warp.tex }, u_sdf: { tex: sdf.tex },
      u_warpOn: c.warpBox ? 1 : 0, u_warpMin: c.warpBox?.min || [0, 0, 0], u_warpMax: c.warpBox?.max || [1, 1, 1],
      u_sdfOn: c.masses ? 1 : 0, u_sdfMin: sdfBox?.min || [0, 0, 0], u_sdfMax: sdfBox?.max || [1, 1, 1], u_sdfFlat: c.massBase ?? -1e5,
      u_seaOn: c.sea ? 1 : 0, u_seaTop: c.sea?.top ?? 0, u_seaAmp: c.sea?.amp ?? 60, u_seaScale: c.sea?.scale ?? 2400,
      u_plainOn: c.plain ? 1 : 0, u_plain: c.plain || [0, 0, 1, 0],
      ...sheetUniforms(c.sheets || []),
      u_drift: c.drift || [0, 0, 0], u_detail: c.detail ?? 16, u_boil: c.boil ?? 0, u_yMin: c.yMin ?? -400, u_yMax: c.yMax ?? 200,
    };
  };

  function render(env, cam, bgDepth, whaleAux, shadow) {
    const c = env.cloud;
    rt.bind();
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    const pal = c.palette;
    P.march.use().set({
      u_cam: cam.pos, u_cf: cam.f, u_cr: cam.r, u_cu: cam.u, u_tan: [Math.tan(cam.fov / 2) * cam.aspect, Math.tan(cam.fov / 2)], u_res: [W, H],
      u_bgD: bgDepth, u_whaleX: whaleAux, u_sun: env.sun,
      u_cLit: pal.lit, u_cHi: pal.hi, u_cHalf: pal.half, u_cShade: pal.shade, u_cDeep: pal.deep, u_cRim: pal.rim, u_cBelly: pal.belly,
      u_haze: env.haze.col, u_hazeHi: env.haze.hi || env.haze.col, u_hazeDist: env.haze.dist, u_tMax: c.tMax ?? 60000,
      u_shadowVP: shadow?.vp || new Float32Array(16), u_shadow: shadow?.tex || noise.heap, u_shadowOn: shadow ? 1 : 0,
      ...puffUniforms(c.puffs || [], c.puffCol),
      u_flash: env.flash || [0, 0, 0, 0], u_flashCol: env.flashCol || [1, 1, 1], u_bands: c.bands ?? 1, u_rimAmt: c.rimAmt ?? 1, u_wisp: c.wisp ?? 0.6,
      ...fieldUniforms(env),
    });
    fullscreen(gl);
    return { world, front };
  }
  function bake(env) {
    const c = env.cloud;
    if (c.wakes?.length && c.warpBox) bakeWarp(c.wakes, c.warpBox);
    if (c.masses) bakeSDF(c.masses.spheres, c.masses.box, c.masses.k, c.masses.key);
    return { sdf: { tex: sdf.tex }, sdfBox };
  }
  return { render, bake, fieldUniforms };
}
