// The engine: renderer, materials, world helpers, character cards, creature + fx sprites, the four passes.
// story.js owns everything that changes per story; this file should not need editing between stories.
// Contract: window.ready, window.renderFrame(f) -> JPEG data URL, window.info, window.cues().
import * as THREE from './lib/three.module.js';
import * as S from './shaders.js';
import { drawBean } from './toon.js';
import { CREATURES, FX } from './creatures.js';
import { Pen } from './pen.js';
import * as paint from './paint.js';
import { q } from './motion.js';
import * as STORY from './story.js';

const qs = new URLSearchParams(location.search);
const W = +(qs.get('w') || 1080), H = +(qs.get('h') || 1920);
// 16:9 long form (2026-11-09): every pixel-sized constant (ink width, DOF radius) scales with the SHORT side, so a
// 1920x1080 frame inks like a 1080x1920 one; the camera keeps a vertical fov, so a 16:9 frame just sees wider.
const UNIT = Math.min(W, H) / 1080;
const canvasEl = document.getElementById('c'); canvasEl.width = W; canvasEl.height = H;

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const sun = new THREE.DirectionalLight(0xffffff, 2.45);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 400;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xd2e2f6, 0xa8905e, 1.1); scene.add(hemi);
const lamp = new THREE.PointLight(0xffb070, 0, 14, 1.6); scene.add(lamp);
scene.fog = new THREE.Fog(0xcfe3f5, 120, 1300);

// ---------------------------------------------------------------- lights (reference/spec.json "lights")
const C = (h) => new THREE.Color(h);
export const LIGHTS = {
  day: { az: 64, el: 50, sun: '#fff3df', si: 2.45, hs: '#d2e2f6', hg: '#a8905e', hi: 1.1, top: '#2d74d4', hor: '#cfe3f5', fog: [120, 1300], sat: 1.12, vig: 0.2, gain: '#ffffff', lift: '#000000', tint: '#ffffff', disc: 0, lamp: 0 },
  golden: { az: 30, el: 11, sun: '#ffb46a', si: 2.9, hs: '#a99bcc', hg: '#7a5040', hi: 0.98, top: '#6474c0', hor: '#ffc485', fog: [120, 1300], sat: 1.15, vig: 0.26, gain: '#fff0e0', lift: '#000000', tint: '#ffe2c4', disc: 1, lamp: 0 },
  storm: { az: 200, el: 30, sun: '#9aa8c4', si: 1.0, hs: '#56668a', hg: '#22262e', hi: 1.0, top: '#141b2a', hor: '#444e60', fog: [25, 380], sat: 0.8, vig: 0.42, gain: '#cbd6ee', lift: '#04060b', tint: '#bcc6dc', disc: 0, lamp: 1.2 },
  cabin: { az: 120, el: 60, sun: '#fff1dc', si: 1.4, hs: '#e6e0d4', hg: '#7a6a58', hi: 1.25, top: '#5a6478', hor: '#9aa2b0', fog: [60, 600], sat: 1.0, vig: 0.3, gain: '#fff8ee', lift: '#000000', tint: '#fff4e6', disc: 0, lamp: 1.4 },
  jungle: { az: 40, el: 66, sun: '#fff0c8', si: 1.7, hs: '#a8d4a0', hg: '#3a4a28', hi: 1.05, top: '#6a9a74', hor: '#93b89c', fog: [10, 120], sat: 1.06, vig: 0.32, gain: '#f4fff0', lift: '#020502', tint: '#eef6e6', disc: 0, lamp: 0.8 },
  rain: { az: 40, el: 70, sun: '#c8d8d0', si: 0.95, hs: '#7c9c8c', hg: '#28322a', hi: 1.0, top: '#4a5f5a', hor: '#7a8e88', fog: [8, 90], sat: 0.85, vig: 0.38, gain: '#dce8e4', lift: '#020403', tint: '#d0dcd6', disc: 0, lamp: 1.0 },
  // cartoon-3d-fast additions (2026-11-10): an indoor shop, a bleak/empty future, night
  store: { az: 150, el: 70, sun: '#fffaf0', si: 1.3, hs: '#f4f2ea', hg: '#9a9488', hi: 1.45, top: '#c8ccd4', hor: '#e4e6ea', fog: [40, 400], sat: 1.08, vig: 0.22, gain: '#ffffff', lift: '#000000', tint: '#ffffff', disc: 0, lamp: 1.2 },
  bleak: { az: 60, el: 35, sun: '#e8e0d0', si: 1.5, hs: '#b8bcc4', hg: '#6a6458', hi: 1.0, top: '#7a8494', hor: '#c4c4bc', fog: [60, 700], sat: 0.72, vig: 0.34, gain: '#f4f0ea', lift: '#030303', tint: '#eeeae4', disc: 0, lamp: 0 },
  night: { az: 220, el: 40, sun: '#9ab0e0', si: 0.8, hs: '#3a4a7a', hg: '#14161e', hi: 0.9, top: '#070b1c', hor: '#26304e', fog: [30, 500], sat: 0.9, vig: 0.42, gain: '#c8d4ff', lift: '#020308', tint: '#c4ccec', disc: 0, lamp: 2.4 },
  dusk: { az: 40, el: 5, sun: '#ff9a72', si: 0.9, hs: '#5d6cab', hg: '#3a3048', hi: 0.8, top: '#18234f', hor: '#d18a7c', fog: [90, 1000], sat: 1.1, vig: 0.34, gain: '#e2e8ff', lift: '#04050b', tint: '#c9cff2', disc: 0.4, lamp: 2.2 },
};
function lightOf(spec) {
  if (typeof spec === 'string') return LIGHTS[spec];
  const a = LIGHTS[spec.a], b = LIGHTS[spec.b], t = spec.t, out = {};
  for (const k of Object.keys(a)) {
    const x = a[k], y = b[k];
    out[k] = typeof x === 'number' ? x + (y - x) * t : Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * t) : '#' + C(x).lerp(C(y), t).getHexString();
  }
  return out;
}

// ---------------------------------------------------------------- materials & geometry helpers
const gradientMap = new THREE.DataTexture(new Uint8Array([90, 255]), 2, 1, THREE.RedFormat);
gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter; gradientMap.needsUpdate = true;
/** Hard two-step toon shading. tex is a painted CanvasTexture (tiles every texture-size metres by world-scaled UVs). */
const toon = (col = '#ffffff', tex = null, opts = {}) => new THREE.MeshToonMaterial({ color: C(col), map: tex, gradientMap, ...opts });

/** Box with world-scaled UVs: the texture repeats every ts metres on every face. */
function boxGeo(w, h, d, ts = 2) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / ts, uv.getY(k) * dims[f][1] / ts); }
  return g;
}
function scaleUV(g, su, sv) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return g; }
function shadowed(m, cast = true, recv = true) { m.castShadow = cast; m.receiveShadow = recv; return m; }

const ctx = {
  THREE, scene, paint, toon, C, W, H,
  group(parent = scene) { const g = new THREE.Group(); parent.add(g); return g; },
  box(w, h, d, mat, { ts = 2, parent = scene, at = [0, 0, 0] } = {}) { const m = shadowed(new THREE.Mesh(boxGeo(w, h, d, ts), mat)); m.position.set(...at); parent.add(m); return m; },
  cyl(rt, rb, h, mat, { seg = 16, ts = 2, parent = scene, at = [0, 0, 0] } = {}) { const g = scaleUV(new THREE.CylinderGeometry(rt, rb, h, seg), (Math.PI * 2 * Math.max(rt, rb)) / ts, h / ts); const m = shadowed(new THREE.Mesh(g, mat)); m.position.set(...at); parent.add(m); return m; },
  cone(r, h, mat, { seg = 12, parent = scene, at = [0, 0, 0] } = {}) { const m = shadowed(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat)); m.position.set(...at); parent.add(m); return m; },
  sphere(r, mat, { sx = 1, sy = 1, sz = 1, seg = 20, parent = scene, at = [0, 0, 0], ts = 0 } = {}) { const g = new THREE.SphereGeometry(r, seg, Math.max(8, seg / 2)); if (ts) scaleUV(g, (Math.PI * 2 * r * sx) / ts, (Math.PI * r * sy) / ts); const m = shadowed(new THREE.Mesh(g, mat)); m.scale.set(sx, sy, sz); m.position.set(...at); parent.add(m); return m; },
  plane(w, h, mat, { parent = scene, at = [0, 0, 0], rotX = 0, rotY = 0, ts = 0, segX = 1, segY = 1 } = {}) { const g = new THREE.PlaneGeometry(w, h, segX, segY); if (ts) scaleUV(g, w / ts, h / ts); const m = shadowed(new THREE.Mesh(g, mat), false, true); m.rotation.set(rotX, rotY, 0); m.position.set(...at); parent.add(m); return m; },
  extrude(shape2d, depth, mat, { parent = scene, at = [0, 0, 0], bevel = 0 } = {}) { const s = new THREE.Shape(shape2d.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }); g.translate(0, 0, -depth / 2); const m = shadowed(new THREE.Mesh(g, mat)); m.position.set(...at); parent.add(m); return m; },
  /** One draw call for many copies: list of {at:[x,y,z], s:[sx,sy,sz]|number, ry}. */
  inst(geo, mat, list, { cast = true, recv = true, parent = scene } = {}) {
    const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
    list.forEach((it, i) => { o.position.set(...it.at); const s = it.s ?? 1; Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m;
  },
  /** Pines: trunk + three stacked cones, instanced. */
  pines(list, { trunk = '#6b4a2e', leaf = '#2f6b45' } = {}) {
    const tm = toon(trunk), lm = toon(leaf), lm2 = toon(new THREE.Color(leaf).multiplyScalar(1.15).getStyle());
    ctx.inst(new THREE.CylinderGeometry(0.18, 0.26, 2, 6).translate(0, 1, 0), tm, list.map((t) => ({ at: t.at, s: t.s || 1 })));
    [[0, 1.6, 2.2, 3.4], [1, 1.25, 1.8, 4.9], [2, 0.85, 1.4, 6.2]].forEach(([i, r, h, y]) => ctx.inst(new THREE.ConeGeometry(r * 1.4, h * 1.3, 7).translate(0, y, 0), i % 2 ? lm2 : lm, list.map((t) => ({ at: t.at, s: t.s || 1, ry: (t.at[0] * 7 + i) % 6 }))));
  },
  /** Round trees: trunk + 4-6 squashed sphere canopies. */
  tree(x, z, s = 1, { trunk = '#6b4a2e', leaf = '#5a8f3e', seed = 1 } = {}) {
    const g = ctx.group(); g.position.set(x, 0, z); g.scale.setScalar(s);
    ctx.cyl(0.18, 0.28, 2.4, toon(trunk), { parent: g, at: [0, 1.2, 0], seg: 7 });
    const lm = toon(leaf); for (let i = 0; i < 5; i++) { const a = i * 2.4 + seed, r = i ? 0.9 : 0; ctx.sphere(1.0 + (i % 2) * 0.25, lm, { parent: g, at: [Math.cos(a) * r, 2.9 + (i % 3) * 0.35, Math.sin(a) * r], sy: 0.8, seg: 12 }); }
    return g;
  },
  hill(x, z, r, h, mat) { return ctx.sphere(r, mat, { at: [x, -r * (h / r) * 0.0 - (r - h) * (h / r) * 0, z], sy: h / r, seg: 28 }); },
  mountain(x, z, r, h, { rock = '#7d7f8f', snow = '#f4f6fb', seg = 7 } = {}) {
    const g = ctx.group(); g.position.set(x, 0, z);
    const m = ctx.cone(r, h, toon(rock), { seg, parent: g, at: [0, h / 2, 0] }); m.castShadow = false;
    const cap = ctx.cone(r * 0.36, h * 0.36, toon(snow), { seg, parent: g, at: [0, h * 0.82 + 0.5, 0] }); cap.castShadow = false;
    return g;
  },
  /** Far painted cloud billboards (fog off, facing the camera, never inked). */
  cloud(x, y, z, w = 160, seed = 1) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: paint.cloud(seed), transparent: true, depthWrite: false, fog: false }));
    m.position.set(x, y, z); m.userData.nd = false; m.userData.face = true; m.renderOrder = -1; scene.add(m); clouds.push(m); return m;
  },
  /** A flag on a pole; returns the cloth so story.js can wave it: flags waved in update() by vertex sine. */
  flag(x, z, kind, { h = 6, w = 2.4, parent = scene, y = 0 } = {}) {
    const g = ctx.group(parent); g.position.set(x, y, z);
    ctx.cyl(0.06, 0.08, h, toon('#d9d2c4'), { parent: g, at: [0, h / 2, 0], seg: 6 });
    const geo = new THREE.PlaneGeometry(w, w * 0.62, 12, 6); geo.translate(w / 2, 0, 0);
    const cloth = shadowed(new THREE.Mesh(geo, new THREE.MeshToonMaterial({ map: paint.flag(kind), gradientMap, side: THREE.DoubleSide })));
    cloth.position.set(0.06, h - w * 0.31 - 0.1, 0); cloth.userData.base = geo.attributes.position.array.slice(); g.add(cloth); flags.push(cloth);
    return g;
  },
  /** A text plane facing +z (never mirrored): signs, crates, stones. */
  textPlane(tex, w, h, { parent = scene, at = [0, 0, 0], ry = 0 } = {}) { const m = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: tex, gradientMap })), true, true); m.position.set(...at); m.rotation.y = ry; parent.add(m); return m; },
};
const clouds = [], flags = [];

// ---------------------------------------------------------------- sky
const skyMat = new THREE.ShaderMaterial({ vertexShader: S.SKY_VERT, fragmentShader: S.SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: C('#2d74d4') }, horizon: { value: C('#cfe3f5') }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: C('#ffffff') }, sunDisc: { value: 0 } } });
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), skyMat); sky.userData.nd = false; sky.renderOrder = -2; scene.add(sky);

// ---------------------------------------------------------------- cards (bean characters)
const CARD_W = 1.35, CARD_H = 2.25, SOLE_Y = 975 / 1000;
// origin at the soles: design y = 975 of 1000 sits at local y = 0
const cardGeo = new THREE.PlaneGeometry(CARD_W, CARD_H).translate(0, CARD_H * (SOLE_Y - 0.5), 0);
const blobTex = paint.blobShadow();
const texCache = new Map(); // key -> {tex}; LRU by re-insertion
function cached(key, w, h, draw) {
  let e = texCache.get(key);
  if (e) { texCache.delete(key); texCache.set(key, e); return e.tex; }
  const c = paint.canvas(w, h); draw(c.getContext('2d'));
  const tex = paint.toTex(c, { repeat: false }); e = { tex }; texCache.set(key, e);
  while (texCache.size > 44) { const [k, v] = texCache.entries().next().value; v.tex.dispose(); texCache.delete(k); }
  return tex;
}
function ndCardMat() { return new THREE.ShaderMaterial({ vertexShader: S.ND_VERT, fragmentShader: S.ND_CARD_FRAG, side: THREE.DoubleSide, uniforms: { map: { value: null } } }); }
const pool = new Map();
function spriteMesh(id, geo) {
  let m = pool.get(id);
  if (m) return m;
  const mat = new THREE.MeshBasicMaterial({ alphaTest: 0.02, side: THREE.DoubleSide });
  m = new THREE.Mesh(geo, mat); m.castShadow = true;
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5, side: THREE.DoubleSide });
  m.userData.card = true; m.userData.nd = ndCardMat();
  const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.5 }));
  b.rotation.x = -Math.PI / 2; b.userData.nd = false; b.renderOrder = 1; m.userData.blob = b;
  scene.add(m, b); pool.set(id, m); return m;
}
const creatureGeo = {};
function geoFor(kind) {
  if (creatureGeo[kind]) return creatureGeo[kind];
  const K = CREATURES[kind], w = K.w * K.unit, h = K.h * K.unit;
  return (creatureGeo[kind] = new THREE.PlaneGeometry(w, h).translate(0, h / 2 - (K.h - K.foot) * K.unit, 0));
}
const roundPose = (o) => { const r = {}; for (const [k, v] of Object.entries(o || {})) r[k] = typeof v === 'number' ? q(v, 2) : Array.isArray(v) ? v.map((x) => (typeof x === 'number' ? q(x, 2) : x)) : v; return r; };

// ---------------------------------------------------------------- fx sprites
const fxPool = [];
function fxSprite(i) { if (!fxPool[i]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); s.userData.nd = false; s.renderOrder = 2; scene.add(s); fxPool[i] = s; } return fxPool[i]; }

// ---------------------------------------------------------------- rain: two camera-locked streak planes scrolled by f
// (a continuous scroll, never re-randomised per frame: random streaks each frame read as flicker - measured 2026-11-08)
scene.add(camera);
const rainLayers = [[2.2, 0.55, 3], [5.0, 0.8, 5]].map(([dist, a, seed]) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: paint.rainTex(seed), transparent: true, depthWrite: false, depthTest: false, fog: false, opacity: 0 }));
  m.userData.nd = false; m.renderOrder = 5; m.position.set(0, 0, -dist); m.userData.dist = dist; m.userData.a = a; m.visible = false; camera.add(m); return m;
});
function applyRain(f, r) {
  for (const [i, m] of rainLayers.entries()) {
    m.visible = !!r && r.a > 0; if (!m.visible) continue;
    const h = 2 * m.userData.dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); m.scale.set(h * W / H * 1.1, h * 1.1, 1);
    m.material.opacity = r.a * m.userData.a; m.material.map.repeat.set(W / H * (2 + i), 2 + i);
    m.material.map.offset.set((f * 0.004 * (i + 1)) % 1, (f * (r.speed ?? 0.045) * (1 + i * 0.4)) % 1);
  }
}

// ---------------------------------------------------------------- passes
const rtCol = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const rtND = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const ndMat = new THREE.ShaderMaterial({ vertexShader: S.ND_VERT, fragmentShader: S.ND_FRAG, side: THREE.DoubleSide });
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const inkMat = new THREE.ShaderMaterial({ vertexShader: S.VERT, fragmentShader: S.INK_FRAG, depthTest: false, depthWrite: false,
  uniforms: { col: { value: rtCol.texture }, nd: { value: rtND.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 2.5 * UNIT }, sat: { value: 1.12 }, vig: { value: 0.2 }, flash: { value: 0 }, fogCol: { value: C('#cfe3f5') }, lift: { value: new THREE.Vector3(0, 0, 0) }, gain: { value: new THREE.Vector3(1, 1, 1) } } });
const dofMat = new THREE.ShaderMaterial({ vertexShader: S.VERT, fragmentShader: S.DOF_FRAG, depthTest: false, depthWrite: false,
  uniforms: { src: { value: rtInk.texture }, nd: { value: rtND.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 0.6 } } });
const inkScene = new THREE.Scene(), dofScene = new THREE.Scene();
inkScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), inkMat)); dofScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dofMat));
const v3 = (c) => { const x = C(c); return new THREE.Vector3(x.r, x.g, x.b); };

function renderPasses() {
  // 1 colour
  renderer.shadowMap.autoUpdate = true;
  renderer.setRenderTarget(rtCol); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // 2 normal + depth: swap materials, hide sky/clouds/blobs/fx, no fog, no shadow update
  const swapped = [], hidden = [], fog = scene.fog; scene.fog = null; renderer.shadowMap.autoUpdate = false;
  scene.traverse((o) => {
    if (!o.visible) return;
    if (o.userData.nd === false || o.isSprite || o.isPoints || o.isLine) { hidden.push(o); return; }
    if (o.isMesh) {
      swapped.push([o, o.material]);
      if (o.userData.card) { o.userData.nd.uniforms.map.value = o.material.map; o.material = o.userData.nd; } else o.material = ndMat;
    }
  });
  hidden.forEach((o) => (o.visible = false));
  renderer.setRenderTarget(rtND); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
  swapped.forEach(([o, m]) => (o.material = m)); hidden.forEach((o) => (o.visible = true)); scene.fog = fog;
  // 3 ink + grade
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, quadCam);
  // 4 lens, to the canvas
  renderer.setRenderTarget(null); renderer.render(dofScene, quadCam);
}

// ---------------------------------------------------------------- apply a frame's state
const camRight = new THREE.Vector3();
function apply(f, st) {
  const L = lightOf(st.light || 'day');
  // camera
  const c = st.cam; camera.position.set(...c.pos); camera.up.set(0, 1, 0); camera.lookAt(...c.look);
  if (c.roll) camera.rotateZ(THREE.MathUtils.degToRad(c.roll));
  camera.fov = c.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  camRight.setFromMatrixColumn(camera.matrixWorld, 0);
  // light rig
  const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
  const dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
  const sh = st.shadow || { center: c.look, ext: 20 };
  sun.target.position.set(...sh.center); sun.position.copy(sun.target.position).addScaledVector(dir, 150);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -sh.ext; sc.right = sc.top = sh.ext; sc.updateProjectionMatrix();
  sun.color.set(L.sun); sun.intensity = L.si;
  hemi.color.set(L.hs); hemi.groundColor.set(L.hg); hemi.intensity = L.hi;
  scene.fog.color.set(L.hor); scene.fog.near = L.fog[0]; scene.fog.far = L.fog[1];
  skyMat.uniforms.top.value.set(L.top); skyMat.uniforms.horizon.value.set(L.hor); skyMat.uniforms.sunDir.value.copy(dir); skyMat.uniforms.sunCol.value.set(L.sun); skyMat.uniforms.sunDisc.value = L.disc;
  sky.position.copy(camera.position);
  inkMat.uniforms.sat.value = L.sat; inkMat.uniforms.vig.value = L.vig; inkMat.uniforms.gain.value.copy(v3(L.gain)).multiplyScalar(1 - (st.fade || 0)); inkMat.uniforms.lift.value.copy(v3(L.lift)).multiplyScalar(1 - (st.fade || 0)); inkMat.uniforms.fogCol.value.set(L.hor);
  inkMat.uniforms.flash.value = st.flash || 0;
  if (st.lamp) { lamp.position.set(...st.lamp.pos); lamp.intensity = (st.lamp.i ?? 1) * L.lamp * 6; lamp.color.set(st.lamp.col || '#ffb070'); } else lamp.intensity = 0;
  const d = st.dof || { focus: 10, cinf: 0 }; dofMat.uniforms.focus.value = d.focus; dofMat.uniforms.cinf.value = d.cinf * UNIT;
  for (const m of clouds) m.lookAt(camera.position);
  for (const fl of flags) { const p = fl.geometry.attributes.position, b = fl.userData.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, Math.sin(x * 2.2 - f * 0.22) * 0.18 * x + Math.sin(x * 4.1 - f * 0.31) * 0.05 * x); } p.needsUpdate = true; fl.geometry.computeVertexNormals(); }
  // cards & creatures
  const used = new Set();
  for (const a of st.actors || []) {
    const m = spriteMesh('a:' + a.id, cardGeo); used.add(m);
    const pose = roundPose(a.pose); const key = 'b:' + a.outfit.id + JSON.stringify(pose);
    const tex = cached(key, 1200, 2000, (g) => drawBean(g, a.outfit, pose));
    placeSprite(m, tex, a, L, CARD_W);
  }
  for (const a of st.creatures || []) {
    const K = CREATURES[a.kind], m = spriteMesh('c:' + a.id, geoFor(a.kind)); used.add(m);
    const pose = roundPose({ ...a.pose, phase: a.pose?.phase != null ? Math.round(((a.pose.phase % 1) + 1) % 1 * 16) / 16 : 0 });
    const key = 'c:' + a.kind + JSON.stringify(pose), S2 = 1.5;
    const tex = cached(key, K.w * S2, K.h * S2, (g) => { g.scale(S2, S2); K.draw(new Pen(g), pose); });
    placeSprite(m, tex, a, L, K.w * K.unit * 0.7);
    if (a.dir) { const travel = new THREE.Vector3(a.dir[0], 0, a.dir[1]); m.scale.x *= travel.dot(camRight) < 0 ? -1 : 1; }
    else if (a.face) m.scale.x *= a.face;
  }
  for (const [id, m] of pool) if (!used.has(m)) { m.visible = false; m.userData.blob.visible = false; }
  // fx
  let n = 0;
  for (const e of st.fx || []) {
    if (e.t < 0 || e.t > 1) continue;
    const s = fxSprite(n++), steps = 24, tq = Math.round(e.t * steps) / steps;
    const tex = cached(`fx:${e.kind}:${e.seed || 1}:${tq}`, 256, 256, (g) => FX[e.kind](new Pen(g), tq, e.seed || 1));
    if (s.material.map !== tex) { const first = !s.material.map; s.material.map = tex; if (first) s.material.needsUpdate = true; } s.visible = true;
    s.position.set(...e.at); s.scale.set(e.size || 1, e.size || 1, 1); s.material.opacity = e.opacity ?? 1;
  }
  for (let i = n; i < fxPool.length; i++) fxPool[i].visible = false;
  applyRain(f, st.rain);
  STORY.update?.(f, st, ctx);
}

function placeSprite(m, tex, a, L, blobW) {
  m.material.map = tex; m.material.color.set(a.tint || L.tint); m.material.needsUpdate = m.material.version === 0;
  if (m.customDepthMaterial.map !== tex) { const first = !m.customDepthMaterial.map; m.customDepthMaterial.map = tex; if (first) m.customDepthMaterial.needsUpdate = true; }
  const s = (a.s ?? 1) * (a.pop ?? 1);
  m.visible = s > 0.001 && !a.hide; m.position.set(a.x, (a.y || 0) + (a.lift || 0), a.z); m.scale.set(s, s, s);
  m.rotation.order = 'YXZ'; m.rotation.set(a.rx || 0, a.yaw ?? Math.atan2(camera.position.x - a.x, camera.position.z - a.z), a.rz || 0);
  m.castShadow = a.shadow !== false;
  const b = m.userData.blob; b.visible = m.visible && a.blob !== false && !a.lift; b.position.set(a.x, (a.y || 0) + 0.025, a.z); b.scale.set(blobW * s, blobW * 0.55 * s, 1);
}

// ---------------------------------------------------------------- boot
// cartoon-3d-fast: ?dir=shorts/<slug> holds shots.json and work/phrases.json (one folder per film)
const DIR = qs.get('dir') ? '../' + qs.get('dir') + '/' : '../';
const timing = await (await fetch(qs.get('timing') || DIR + 'work/phrases.json')).json();
const shotsDoc = await (await fetch(DIR + 'shots.json')).json();
const world = STORY.build(ctx, timing, shotsDoc);
window.info = { frames: STORY.FRAMES ?? timing.frames, fps: 30, w: W, h: H };
window.cues = () => STORY.cues ? STORY.cues(timing) : [];
window.plan = () => (STORY.plan ? STORY.plan() : []);
window.renderFrame = (f) => {
  apply(f, STORY.frame(f, world, ctx));
  renderPasses();
  return canvasEl.toDataURL('image/jpeg', 0.95);
};
window.gpu = (() => { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); })();
window.ready = true;
