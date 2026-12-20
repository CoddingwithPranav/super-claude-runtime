// Painted backgrounds: sky dome (gradient, sun or moon, painted high cloud, stars), a valley seen from the air,
// and the evening sea. One full-screen pass writes colour + ray distance (for the clouds and haze).
import { program, texture, target, fullscreen, FS_VERT } from './gl.js';
import { COMMON } from './glsl.js';

const BG_FS = COMMON + `
in vec2 v_uv;
uniform vec3 u_cam; uniform vec3 u_cf; uniform vec3 u_cr; uniform vec3 u_cu; uniform vec2 u_tan; uniform vec2 u_res;
uniform vec3 u_sun; uniform vec3 u_zen; uniform vec3 u_mid; uniform vec3 u_hor; uniform vec3 u_band; uniform vec3 u_glow; uniform vec3 u_sunCol;
uniform float u_sunSize; uniform float u_glowAmt; uniform float u_moon; uniform float u_stars; uniform float u_time;
uniform vec3 u_hiLit; uniform vec3 u_hiShade; uniform float u_hiAmt; uniform float u_hiAlt; uniform vec2 u_hiWind;
uniform float u_ground; uniform float u_sea; uniform vec3 u_haze; uniform float u_hazeDist;
uniform sampler2D u_heap; uniform sampler2D u_refl; uniform float u_reflOn; uniform float u_rainbow;
uniform vec3 u_sh; // valley: shadow tint
uniform sampler3D u_sdf; uniform vec3 u_sdfMin; uniform vec3 u_sdfMax; uniform float u_sdfOn; uniform float u_sdfFlat;
uniform mat4 u_shadowVP; uniform sampler2D u_shadow; uniform float u_shadowOn;
float massSDF(vec3 q) {
  vec3 uvw = (q - u_sdfMin) / (u_sdfMax - u_sdfMin);
  vec3 cl = clamp(uvw, 0.0, 1.0);
  return max(texture(u_sdf, cl).r + length((uvw - cl) * (u_sdfMax - u_sdfMin)), u_sdfFlat - q.y);
}
// how much of the sun reaches a ground point: cumulus overhead and the whale both cast soft shadows
float groundLight(vec3 p) {
  float l = 1.0;
  if (u_sdfOn > 0.5) {
    float t = 0.0, occ = 0.0;
    for (int i = 0; i < 24; i++) {
      vec3 q = p + u_sun * t;
      if (q.y > u_sdfMax.y) break;
      float d = massSDF(q);
      occ = max(occ, 1.0 - smoothstep(-25.0, 25.0, d));
      t += max(abs(d) * 0.8, 20.0);
    }
    l *= 1.0 - 0.62 * occ;
  }
  if (u_shadowOn > 0.5) {
    vec4 c = u_shadowVP * vec4(p, 1.0); c.xyz /= c.w;
    vec2 uv = c.xy * 0.5 + 0.5; float z = c.z * 0.5 + 0.5;
    if (uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0 && z < 1.0) {
      vec2 ts = 1.0 / vec2(textureSize(u_shadow, 0));
      float s = 0.0;
      for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) s += step(texture(u_shadow, uv + vec2(i, j) * ts * 4.0).r, z - 0.003);
      l *= 1.0 - 0.5 * smoothstep(0.2, 0.8, s / 25.0);
    }
  }
  return l;
}
layout(location = 0) out vec4 o_c; layout(location = 1) out vec4 o_d;
vec3 rayDir(vec2 px) { vec2 ndc = px / u_res * 2.0 - 1.0; return normalize(u_cf + u_cr * ndc.x * u_tan.x + u_cu * ndc.y * u_tan.y); }

vec3 skyCol(vec3 rd) {
  float y = rd.y;
  float sd = dot(rd, u_sun);
  vec3 c = mix(u_hor, u_mid, smoothstep(0.0, 0.16, y));
  c = mix(c, u_zen, smoothstep(0.12, 0.75, y));
  // gouache unevenness, fixed to the dome
  vec2 dp = rd.xz / (abs(rd.y) + 0.35);
  c *= 1.0 + 0.035 * (fbm2(dp * 2.2 + 5.0) - 0.5) + 0.02 * (vnoise(dp * 9.0) - 0.5);
  // warm band hugging the horizon, swelling toward the sun
  c = mix(c, u_band, exp(-abs(y - 0.01) * 26.0) * (0.35 + 0.65 * smoothstep(-0.2, 1.0, sd)));
  // glow
  c += u_glow * u_glowAmt * (0.22 * pow(max(sd, 0.0), 10.0) + 0.7 * pow(max(sd, 0.0), 120.0) + 1.2 * pow(max(sd, 0.0), 1400.0));
  return c;
}

vec4 highCloud(vec3 rd) {
  if (rd.y <= 0.003 || u_hiAmt <= 0.0) return vec4(0);
  float t = (u_hiAlt - u_cam.y) / rd.y;
  vec2 q = (u_cam.xz + rd.xz * t) / 2600.0 + u_hiWind * u_time;
  // long brushed streaks: stretched along the wind
  vec2 s = vec2(q.x * 0.35 + q.y * 0.15, q.y * 1.6 - q.x * 0.2);
  float n = fbm2(s * 0.6) * 0.85 + fbm2(s * 1.5 + 4.0) * 0.2;
  float m = smoothstep(0.6, 0.78, n) * u_hiAmt * (1.0 - smoothstep(0.05, 0.4, rd.y) * 0.75) * 0.8;
  float fade = smoothstep(0.003, 0.08, rd.y) * (1.0 - smoothstep(0.5, 0.95, rd.y) * 0.5);
  float lit = smoothstep(0.5, 0.75, fbm2(s * 1.3 + vec2(0.0, -0.18)));
  vec3 c = mix(u_hiLit, u_hiShade, lit * 0.8);
  c += u_glow * u_glowAmt * 0.6 * pow(max(dot(rd, u_sun), 0.0), 5.0);
  return vec4(c, m * fade);
}

// a patchwork valley a kilometre down: fields, hedgerows, soft woods, a winding river, hills
float hillsAt(vec2 q) { return fbm2(q / 2600.0) * 300.0 + fbm2(q / 800.0 + 3.0) * 70.0; }
vec3 valley(vec3 p, out float h) {
  vec2 q = p.xz;
  float hills = hillsAt(q);
  h = hills;
  // river: a lazy meander with a soft bank
  float rx = q.x - 600.0 * sin(q.y / 1300.0) - 260.0 * sin(q.y / 470.0 + 1.0) - 90.0 * fbm2(q / 500.0);
  float ry = q.y + 400.0 * sin(q.x / 1700.0);
  float river = abs(rx - 300.0 + 0.0 * ry);
  // fields: irregular, warped cells of different crops
  vec2 g = q / vec2(150.0, 115.0) + vec2(fbm2(q / 700.0), fbm2(q / 700.0 + 7.0)) * 1.4;
  vec2 cell = floor(g); vec2 f = fract(g);
  float hc = hash12(cell);
  vec3 fieldC = hc < 0.2 ? vec3(0.5, 0.6, 0.24) : hc < 0.38 ? vec3(0.74, 0.68, 0.34) : hc < 0.55 ? vec3(0.4, 0.54, 0.22) : hc < 0.7 ? vec3(0.63, 0.56, 0.3) : hc < 0.85 ? vec3(0.55, 0.64, 0.3) : vec3(0.78, 0.74, 0.46);
  fieldC *= 0.95 + 0.08 * vnoise(q / 40.0);
  float fur = sin((q.x * cos(hc * 6.0) + q.y * sin(hc * 6.0)) / 5.0);
  fieldC *= 1.0 - 0.05 * step(0.45, hash12(cell + 3.0)) * smoothstep(0.2, 1.0, fur);
  float edge = min(min(f.x, 1.0 - f.x) * 150.0, min(f.y, 1.0 - f.y) * 115.0);
  vec3 c = mix(vec3(0.24, 0.36, 0.2), fieldC, smoothstep(2.5, 6.0, edge + 3.0 * vnoise(q / 7.0)));
  // woods: soft masses of crowns, lighter where the sun catches their tops
  float wood = fbm2(q / 1300.0 + 11.0) + hills / 1100.0 + 0.12 * fbm2(q / 260.0);
  float wm = smoothstep(0.6, 0.63, wood);
  float crowns = vnoise(q / 16.0) * 0.6 + vnoise(q / 45.0) * 0.4;
  vec3 woodC = mix(vec3(0.17, 0.29, 0.18), vec3(0.3, 0.44, 0.24), smoothstep(0.35, 0.75, crowns));
  c = mix(c, woodC, wm);
  // the river: sky in it, a pale bank
  c = mix(c, vec3(0.62, 0.62, 0.48), 1.0 - smoothstep(30.0, 38.0, river));
  c = mix(c, mix(vec3(0.5, 0.66, 0.8), vec3(0.86, 0.92, 0.95), smoothstep(0.55, 0.85, vnoise(q / 30.0))), 1.0 - smoothstep(20.0, 26.0, river));
  // hill light, a painted three-step falloff
  float e = 8.0;
  vec3 n = normalize(vec3(h - hillsAt(q + vec2(e, 0)), e, h - hillsAt(q + vec2(0, e))));
  float l = dot(n, u_sun);
  c *= mix(mix(u_sh, vec3(1.0), 0.55), vec3(1.0), smoothstep(0.5, 0.7, l + 0.05 * (vnoise(q / 60.0) - 0.5)));
  return c;
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec3 rd = rayDir(px), ro = u_cam;
  vec3 c = skyCol(rd);
  float dist = 1e7;
  // the sun or moon disc
  float sd = dot(rd, u_sun);
  float disc = smoothstep(cos(u_sunSize * 1.08), cos(u_sunSize * 0.92), sd);
  if (u_moon > 0.5) {
    vec3 mc = u_sunCol;
    vec3 rr = normalize(rd - u_sun * sd);
    mc *= 0.92 + 0.1 * vnoise(rr.xy * 40.0 + rr.z * 13.0);
    c = mix(c, mc, disc);
    c += u_glow * 0.35 * exp(-acos(clamp(sd, -1.0, 1.0)) / (u_sunSize * 3.0));
  } else c = mix(c, u_sunCol, disc);
  // stars
  if (u_stars > 0.0 && rd.y > 0.0) {
    vec3 sp = rd * 420.0; vec3 cell = floor(sp); vec3 fr = fract(sp) - 0.5;
    float hs = hash13(cell);
    float st = step(0.982, hs) * smoothstep(0.2, 0.0, length(fr - (hash33(cell) - 0.5) * 0.6)) * 1.6;
    c += vec3(0.9, 0.92, 1.0) * st * u_stars * smoothstep(0.02, 0.25, rd.y) * (0.5 + 0.5 * hash13(cell + 2.0));
  }
  if (u_rainbow > 0.0) {
    // a soft painted bow: red outside, violet inside, a pale band within
    float ang = degrees(acos(clamp(dot(rd, -u_sun), -1.0, 1.0)));
    float x = (ang - 40.4) / 2.2;                  // 0 inner (violet) … 1 outer (red)
    vec3 rb = vec3(0.0);
    rb += vec3(0.55, 0.35, 0.75) * exp(-pow((x - 0.05) / 0.16, 2.0));
    rb += vec3(0.3, 0.45, 0.85) * exp(-pow((x - 0.25) / 0.16, 2.0));
    rb += vec3(0.35, 0.75, 0.45) * exp(-pow((x - 0.47) / 0.16, 2.0));
    rb += vec3(0.95, 0.85, 0.35) * exp(-pow((x - 0.68) / 0.15, 2.0));
    rb += vec3(0.95, 0.45, 0.35) * exp(-pow((x - 0.9) / 0.16, 2.0));
    float inner = smoothstep(0.0, -3.0, ang - 40.4) * smoothstep(-12.0, -3.0, ang - 40.4);
    float m = u_rainbow * smoothstep(-0.02, 0.1, rd.y) * (0.75 + 0.25 * fbm2(rd.xz * 6.0));
    c = mix(c, c + rb * 0.32, m);
    c = mix(c, c * 1.06 + 0.02, inner * m * 0.6);
  }
  vec4 hc = highCloud(rd);
  c = mix(c, hc.rgb, hc.a);
  // the ground, a kilometre down
  if (u_ground > 0.5 && rd.y < 0.0) {
    float t = (-1000.0 + 0.0 - ro.y) / rd.y;
    for (int i = 0; i < 3; i++) { vec3 p = ro + rd * t; t = (-1000.0 + hillsAt(p.xz) - ro.y) / rd.y; }
    vec3 p = ro + rd * t; float h;
    vec3 gc = valley(p, h);
    gc *= mix(u_sh * 0.9, vec3(1.0), groundLight(p));
    float hz = 1.0 - exp(-t / u_hazeDist);
    gc = mix(gc, u_haze, hz);
    c = gc; dist = t;
  }
  // the sea
  if (u_sea > 0.5 && rd.y < 0.0) {
    float t = -ro.y / rd.y;
    vec3 p = ro + rd * t;
    // the sky's colour in the water, broken into horizontal brushed bands of swell
    vec2 q = p.xz;
    float sw = fbm2(vec2(q.x / 90.0, q.y / 900.0) + u_time * vec2(0.0, 0.02)) - 0.5;
    vec3 rr = reflect(rd, normalize(vec3(sw * 0.08, 1.0, sw * 0.04)));
    vec3 sc = skyCol(rr) * 0.8;
    // the sun's road: horizontal dabs of light gathered toward the sun's azimuth
    vec2 sdir = normalize(u_sun.xz);
    float along = dot(q - ro.xz, sdir), across = dot(q - ro.xz, vec2(-sdir.y, sdir.x));
    float road = exp(-pow(across / (40.0 + along * 0.06), 2.0)) * smoothstep(0.0, 200.0, along);
    float dab = smoothstep(0.55, 0.75, vnoise(vec2(across / 7.0, along / 1.6) + vec2(0.0, u_time * 0.6)));
    sc += u_glow * road * (0.35 + 1.4 * dab) * u_glowAmt;
    // the whale's reflection, darkened and broken by the swell
    if (u_reflOn > 0.5) {
      vec2 ruv = vec2(1.0 - v_uv.x + sw * 0.012 + 0.003 * sin(v_uv.y * 900.0 + u_time * 2.0), v_uv.y);
      vec4 r = texture(u_refl, ruv);
      float brk = 0.7 + 0.3 * smoothstep(0.35, 0.65, vnoise(vec2(ruv.x * 18.0, ruv.y * 420.0) + vec2(u_time * 0.4, u_time * 0.3)));
      float strokes = smoothstep(0.3, 0.6, vnoise(vec2(ruv.x * 6.0, ruv.y * 260.0) + u_time * 0.2));
      sc = mix(sc, r.rgb / max(r.a, 1e-3) * 0.55, r.a * 0.62 * brk * (0.55 + 0.45 * strokes));
    }
    float hz = 1.0 - exp(-t / u_hazeDist);
    c = mix(sc, u_haze, hz * 0.7);
    dist = t;
  }
  o_c = vec4(c, 1.0);
  o_d = vec4(dist, 0, 0, 1);
}`;

export function makeSky(gl, W, H, noise) {
  const P = program(gl, 'bg', FS_VERT, BG_FS);
  const col = texture(gl, W, H, 'rgba16f'), dep = texture(gl, W, H, 'r32f', { filter: 'nearest' });
  const rt = target(gl, [col, dep]);
  function render(env, cam, t, refl, extra = {}) {
    const s = env.sky;
    rt.bind();
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    P.use().set({
      u_cam: cam.pos, u_cf: cam.f, u_cr: cam.r, u_cu: cam.u, u_tan: [Math.tan(cam.fov / 2) * cam.aspect, Math.tan(cam.fov / 2)], u_res: [W, H],
      u_sun: env.sun, u_zen: s.zen, u_mid: s.mid, u_hor: s.hor, u_band: s.band, u_glow: s.glow, u_sunCol: s.sunCol, u_sunSize: s.sunSize ?? 0.012,
      u_glowAmt: s.glowAmt ?? 1, u_moon: s.moon ? 1 : 0, u_stars: s.stars ?? 0, u_time: t,
      u_hiLit: s.hiLit || [1, 1, 1], u_hiShade: s.hiShade || [0.8, 0.8, 0.9], u_hiAmt: s.hiAmt ?? 0, u_hiAlt: s.hiAlt ?? 8000, u_hiWind: s.hiWind || [0.002, 0],
      u_ground: s.ground ? 1 : 0, u_sea: s.sea ? 1 : 0, u_haze: env.haze.col, u_hazeDist: env.haze.dist, u_heap: noise.heap,
      u_refl: refl || noise.heap, u_reflOn: refl ? 1 : 0, u_rainbow: s.rainbow ?? 0, u_sh: s.groundShade || [0.6, 0.62, 0.8],
      u_sdf: extra.sdf || { tex: null }, u_sdfOn: extra.sdf && env.cloud?.masses ? 1 : 0, u_sdfMin: extra.sdfBox?.min || [0, 0, 0], u_sdfMax: extra.sdfBox?.max || [1, 1, 1], u_sdfFlat: env.cloud?.massBase ?? -1e5,
      u_shadowVP: extra.shadow?.vp || new Float32Array(16), u_shadow: extra.shadow?.tex || noise.heap, u_shadowOn: extra.shadow && s.ground ? 1 : 0,
    });
    fullscreen(gl);
    return { col, dep };
  }
  return { render };
}
