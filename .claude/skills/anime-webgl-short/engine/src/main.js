// Frame driver: builds the GL pipeline once, then renders any time t deterministically.
import { createGL, texture, target, program, fullscreen, FS_VERT } from './gl.js';
import { lookAt, perspective, ortho, mat4mul, norm, sub, add, mul, len, cross, lin, project } from './math.js';
import { DESIGNS, makeRig, poseWhale } from './whale.js';
import { makeWhaleRenderer } from './whale_gl.js';
import { makeInk } from './ink.js';
import { COMMON } from './glsl.js';
import { bakeNoise } from './noisetex.js';
import { makeSky } from './sky.js';
import { makeClouds } from './clouds.js';
import { makePost } from './post.js';
import { SHOTS, DURATION, shotAt } from './shots.js';
import { world, heapStats } from './world.js';

export const W = 1920, H = 1080, SS = 2;

export function makeCam(pos, at, fovDeg = 35, near = 1, far = 30000, roll = 0) {
  const fov = fovDeg * Math.PI / 180, aspect = W / H;
  let up = [0, 1, 0];
  const f0 = norm(sub(at, pos));
  if (roll) { const r0 = norm(cross(f0, up)); up = norm(add(mul(up, Math.cos(roll)), mul(r0, Math.sin(roll)))); }
  const v = lookAt(pos, at, up);
  const proj = perspective(fov, aspect, near, far);
  return { pos, at, fov, aspect, near, far, view: v.m, proj, vp: mat4mul(proj, v.m), f: v.f, r: v.r, u: v.u };
}

const FINAL_FS = COMMON + `
in vec2 v_uv;
uniform sampler2D u_whale; uniform sampler2D u_aux; uniform vec3 u_top; uniform vec3 u_bot; uniform float u_frame;
out vec4 o;
void main() {
  vec3 bg = mix(u_bot, u_top, smoothstep(0.0, 1.0, v_uv.y));
  vec4 w = texture(u_whale, v_uv);
  vec3 c = bg * (1.0 - w.a) + w.rgb;
  c = lin2srgb(c);
  float g = hash12(gl_FragCoord.xy + floor(u_frame * 0.5) * 17.0) - 0.5;
  c += g * 0.012;
  o = vec4(c, 1.0);
}`;

export function makeFilm(canvas) {
  const gl = createGL(canvas);
  canvas.width = W; canvas.height = H;
  const gw = W * SS, gh = H * SS;
  const gb = {
    col: texture(gl, gw, gh, 'rgba16f', { filter: 'nearest' }),
    g: texture(gl, gw, gh, 'rgba32f', { filter: 'nearest' }),
    n: texture(gl, gw, gh, 'rgba16f', { filter: 'nearest' }),
    depth: texture(gl, gw, gh, 'depth32f', { filter: 'nearest' }),
    w: gw, h: gh, ss: SS,
  };
  gb.rt = target(gl, [gb.col, gb.g, gb.n], gb.depth);
  const whaleR = makeWhaleRenderer(gl, W, H);
  const ink = makeInk(gl, W, H, SS);
  const finalP = program(gl, 'final', FS_VERT, FINAL_FS);
  const noise = bakeNoise(gl);
  world.heap = noise.heapCPU;
  const sky = makeSky(gl, W, H, noise);
  const clouds = makeClouds(gl, W, H, noise);
  const post = makePost(gl, W, H);
  let lastShadow = null;
  const reflTex = texture(gl, W, H, 'rgba16f');
  const reflRT = target(gl, [reflTex]);
  const copyP = program(gl, 'copy', FS_VERT, `in vec2 v_uv; uniform sampler2D u_src; out vec4 o; void main() { o = texture(u_src, v_uv); }`);
  const rigs = {};
  const rigOf = (key, index) => (rigs[key + index] ||= makeRig(DESIGNS[key], index));

  // whales: [{ key, index, state, eye, inkScale }]
  function drawWhales(whales, cam, light) {
    const ws = whales.map(w => {
      const rig = rigOf(w.key, w.index ?? 0);
      const geom = poseWhale(rig, w.state);
      const o = { rig, geom, eye: w.eye ?? 1, lid: w.lid, lidTilt: w.lidTilt, inkScale: w.inkScale ?? 1 };
      // ink weight is part weight × this whale's screen-size scale
      for (const p of geom.parts) p.weight *= o.inkScale;
      for (const b of geom.blobs) b.w *= o.inkScale;
      whaleR.prepare(o);
      return o;
    });
    // shadow map fitted to the whales
    let c = [0, 0, 0]; ws.forEach(w => { c = add(c, w.geom.center); }); c = mul(c, 1 / ws.length);
    let R = 10; ws.forEach(w => { R = Math.max(R, len(sub(w.geom.center, c)) + w.rig.d.L * 0.75); });
    const lv = lookAt(add(c, mul(light.dir, R * 2)), c, Math.abs(light.dir[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]);
    const lvp = mat4mul(ortho(-R, R, -R, R, R * 0.2, R * 4 + (light.shadowReach ?? 2500)), lv.m);
    light.shadowVP = lvp;
    whaleR.shadows(ws, light, lvp);
    lastShadow = { vp: lvp, tex: whaleR.shadowTex };
    gb.rt.bind();
    gl.clearColor(0, 0, 0, 0); gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    whaleR.draw(ws, cam, light, gb);
    return ink.run(gb, cam, { inkBase: light.inkBase ?? 2.1, ink: lin('#2b1f1c'), rim: light.rim, rimW: light.rimW ?? 2.2, sun: light.dir, silBoost: 1.6, rimOn: light.rimOn ?? 1 });
  }

  function present(layer, sky, frame) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    finalP.use().set({ u_whale: layer.color, u_aux: layer.aux, u_top: sky.top, u_bot: sky.bot, u_frame: frame });
    fullscreen(gl);
  }

  // a model-sheet view: one whale, a neutral daylight key
  function renderSheet(view) {
    const light = { dir: norm(view.sun || [-0.55, 0.62, -0.5]), key: [1.0, 0.96, 0.88], fill: [0.5, 0.55, 0.78], sky: [0.9, 0.95, 1.1], bounce: [0.5, 0.42, 0.34], rim: [1.0, 0.97, 0.88], rimW: 1.7, inkBase: 2.0 };
    const st = { pos: [0, 0, 0], fwd: [1, 0, 0], phase: view.phase ?? 0.6, t: view.t ?? 2, finSpread: view.spread ?? 1, wind: [-14, 0.5, 1], sway: { x: 0.05, z: 0.02 }, headLift: view.lift || 0, ...(view.state || {}) };
    const whales = view.whales || [{ key: view.key || 'old', state: st, inkScale: view.ink ?? 1 }];
    const cam = makeCam(view.cam, view.at || [0, 0, 0], view.fov || 30, 2, 5000);
    const layer = drawWhales(whales, cam, light);
    present(layer, { top: lin('#9cc1dd'), bot: lin('#e9e2cf') }, 0);
  }

  // the film: everything at time t
  function render(t) {
    const shot = shotAt(t);
    const lt = t - shot.start;
    let env = shot.build(lt, t);
    if (window.DEBUG_ENV) env = window.DEBUG_ENV(env) || env;
    const c = env.cam;
    const cam = makeCam(c.pos, c.at, c.fov ?? 38, c.near ?? 2, c.far ?? 60000, c.roll ?? 0);
    const frame = Math.round(t * 48);
    let layer, refl = null;
    if (env.reflect && env.whales?.length) {
      // the mirror camera under the sea plane (y = 0); the sea samples it flipped left-right
      const mc = makeCam([c.pos[0], -c.pos[1], c.pos[2]], [c.at[0], -c.at[1], c.at[2]], c.fov ?? 38, c.near ?? 2, c.far ?? 60000, Math.PI);
      const l2 = drawWhales(env.whales.map(w => ({ ...w, inkScale: w.inkScale ?? inkScaleFor(w, mc) })), mc, { ...env.light });
      reflRT.bind(); gl.disable(gl.BLEND); copyP.use().set({ u_src: l2.color }); fullscreen(gl);
      refl = reflTex;
    }
    if (env.whales?.length) {
      env.light.flash = env.flash; env.light.flashCol = env.flashCol;
      layer = drawWhales(env.whales.map(w => ({ ...w, inkScale: w.inkScale ?? inkScaleFor(w, cam) })), cam, { ...env.light });
    } else layer = clearWhale();
    const baked = clouds.bake(env);
    const bg = sky.render(env, cam, t, refl, { ...baked, shadow: env.whales?.length ? lastShadow : null });
    const cl = clouds.render(env, cam, bg.dep, layer.aux, env.whales?.length ? lastShadow : null);
    if (env.look.lights) env.look.lightsPx = env.look.lights.map(l => { const p = project(cam.vp, l, W, H); return [p[0], H - p[1], l[3], l[4]]; }).filter(l => l[2] > 0.001);
    post.run({ bg, cloud: cl, whale: layer, look: env.look, frame });
    return env;
  }
  // ink gets thinner as a whale gets smaller on screen
  function inkScaleFor(w, cam) {
    const d = len(sub(w.state.pos, cam.pos));
    const px = (w.size ?? 120) / (2 * d * Math.tan(cam.fov / 2)) * H;
    return Math.max(0.3, Math.min(1.15, Math.pow(px / 700, 0.35)));
  }
  function clearWhale() {
    gb.rt.bind(); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    return ink.run(gb, makeCam([0, 0, 0], [0, 0, -1]), { inkBase: 2, ink: [0, 0, 0], rim: [0, 0, 0], rimW: 1, sun: [0, 1, 0] });
  }

  return { gl, heapStats, renderSheet, drawWhales, present, makeCam, rigOf, render, duration: DURATION, shots: SHOTS, W, H };
}
