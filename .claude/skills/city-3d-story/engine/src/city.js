// ZERO NIGHT — city kit for the zach-d-films engine: buildings with lit windows, a wet street that
// reflects the lamps, sodium streetlamps, cars with an alarm flasher, a market lane, a fire escape,
// the rooftop door, rain; Dev and the zombies built on the engine's poseable human.
import * as THREE from 'three';
import { makeHuman } from './human.js';
import { glowSprite } from './props.js';

const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

// ---------- textures (canvas, deterministic) ----------
function windowsTex(seed, lit = 0.35, warm = true) {
  const r = rnd(seed), c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 512);
  for (let y = 8; y < 512; y += 24) for (let x = 8; x < 256; x += 20) {
    if (r() < lit) { const k = r(); g.fillStyle = warm ? (k < .7 ? `rgb(255,${190 + (k * 40) | 0},${110 + (k * 60) | 0})` : 'rgb(170,210,255)') : 'rgb(120,150,200)'; g.globalAlpha = .5 + r() * .5; g.fillRect(x, y, 12, 14); }
  }
  g.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function facadeTex(seed, base) {
  const r = rnd(seed), c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 512);
  for (let y = 8; y < 512; y += 24) for (let x = 8; x < 256; x += 20) { g.fillStyle = '#0b0d12'; g.fillRect(x, y, 12, 14); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x - 2, y + 15, 16, 2); }
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(0,0,0,${.08 + r() * .12})`; g.fillRect(r() * 256, r() * 512, 2 + r() * 6, 30 + r() * 120); }   // rain stains under ledges
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function signTex(text, col) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#05060a'; g.fillRect(0, 0, 512, 128); g.font = '700 82px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = col; g.shadowBlur = 24; g.fillStyle = col; g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- buildings ----------
const FACADES = ['#4a4038', '#3b4250', '#5a4a3e', '#3a3a3e', '#4e5446', '#57463f'];
export function building(w, d, h, seed, { lit = .35, dark = 0 } = {}) {
  const g = new THREE.Group(), r = rnd(seed);
  const col = facadeTex(seed, FACADES[seed % FACADES.length]), win = windowsTex(seed + 7, lit);
  const rep = [w / 4, h / 8];
  for (const t of [col, win]) t.repeat.set(...rep);
  const mat = new THREE.MeshStandardMaterial({ map: col, roughness: .9, emissiveMap: win, emissive: 0xffffff, emissiveIntensity: 1 - dark });
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); box.position.y = h / 2; box.castShadow = box.receiveShadow = true; g.add(box);
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + .3, .25, d + .3), new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: .8 })); ledge.position.y = h; g.add(ledge);
  for (let k = 0; k < 2; k++) { const tank = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 1.1, 16), new THREE.MeshStandardMaterial({ color: 0x1e3f5c, roughness: .6 })); tank.position.set((r() - .5) * w * .6, h + .7, (r() - .5) * d * .5); g.add(tank); }
  g.userData.mat = mat; return g;
}
export function skyline(seed = 3, n = 40, R = 60) {   // far city: many lit towers
  const g = new THREE.Group(), r = rnd(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = R * (.6 + r() * .5), h = 8 + r() * 34, w = 3 + r() * 6;
    const b = building(w, w, h, 50 + i, { lit: .25 + r() * .3 }); b.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); g.add(b);
  }
  return g;
}

// ---------- street ----------
export function street(len = 80, width = 9) {
  const g = new THREE.Group();
  const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(width, len), new THREE.MeshPhysicalMaterial({ color: 0x0c0d10, roughness: .22, metalness: .1, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .3 }));
  asphalt.rotation.x = -Math.PI / 2; asphalt.receiveShadow = true; g.add(asphalt);
  for (let z = -len / 2; z < len / 2; z += 4) { const d = new THREE.Mesh(new THREE.PlaneGeometry(.15, 2), new THREE.MeshStandardMaterial({ color: 0xb8a060, roughness: .5 })); d.rotation.x = -Math.PI / 2; d.position.set(0, .005, z); g.add(d); }
  for (const s of [-1, 1]) { const walk = new THREE.Mesh(new THREE.BoxGeometry(3, .18, len), new THREE.MeshStandardMaterial({ color: 0x3a3836, roughness: .85 })); walk.position.set(s * (width / 2 + 1.5), .09, 0); walk.receiveShadow = true; g.add(walk); }
  return g;
}
export function streetlamp(warm = 0xffa64d) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x222428, roughness: .5, metalness: .6 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, 5.5, 10), m); pole.position.y = 2.75; g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, .08, .08), m); arm.position.set(.6, 5.45, 0); g.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(.5, .12, .25), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: warm, emissiveIntensity: 3 })); head.position.set(1.15, 5.38, 0); g.add(head);
  const light = new THREE.SpotLight(warm, 60, 16, .9, .6, 1.6); light.position.set(1.15, 5.3, 0); light.target.position.set(1.15, 0, 0); light.castShadow = true; light.shadow.mapSize.set(512, 512); g.add(light, light.target);
  const glow = glowSprite(warm, 1.2); glow.position.set(1.15, 5.3, 0); g.add(glow);
  g.userData.light = light; return g;
}
export function car(color = 0x8a1e1e) {
  const g = new THREE.Group(), body = new THREE.MeshPhysicalMaterial({ color, roughness: .25, metalness: .6, clearcoat: 1 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, .6, 4.2), body); b.position.y = .55; b.castShadow = true; g.add(b);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, .55, 2.2), new THREE.MeshPhysicalMaterial({ color: 0x0b0e14, roughness: .05, metalness: .2, clearcoat: 1 })); top.position.set(0, 1.12, -.2); g.add(top);
  const wm = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: .7 });
  for (const [x, z] of [[-.85, 1.35], [.85, 1.35], [-.85, -1.35], [.85, -1.35]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .25, 20), wm); w.rotation.z = Math.PI / 2; w.position.set(x, .34, z); g.add(w); }
  const lamps = [];
  for (const [x, z, c] of [[-.6, 2.11, 0xfff2cc], [.6, 2.11, 0xfff2cc], [-.6, -2.11, 0xff2a1a], [.6, -2.11, 0xff2a1a]]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(.35, .14, .04), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: 0 })); l.position.set(x, .7, z); g.add(l); lamps.push(l);
  }
  const flash = new THREE.PointLight(0xff9a2a, 0, 14, 1.6); flash.position.set(0, 1.4, 0); g.add(flash);
  g.userData = { lamps, flash, body };
  g.alarm = (t, on) => { const k = on ? (Math.floor(t * 4) % 2) : 0; lamps.forEach((l, i) => (l.material.emissiveIntensity = on ? k * (i < 2 ? 4 : 6) : 0)); flash.intensity = on ? k * 40 : 0; };
  return g;
}
export function stall(seed, sign, col) {
  const g = new THREE.Group(), r = rnd(seed);
  const awn = new THREE.Mesh(new THREE.BoxGeometry(2.6, .08, 1.6), new THREE.MeshStandardMaterial({ color: [0x9a2f2f, 0x2f6a9a, 0xb07a24][seed % 3], roughness: .8 }));
  awn.position.set(0, 2.4, .2); awn.rotation.x = .18; g.add(awn);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1, 1), new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: .9 })); counter.position.y = .5; g.add(counter);
  for (let k = 0; k < 6; k++) { const crate = new THREE.Mesh(new THREE.BoxGeometry(.4, .3, .4), new THREE.MeshStandardMaterial({ color: [0xc7642a, 0xd8b23c, 0x6a9a3a][k % 3], roughness: .9 })); crate.position.set(-1 + k * .4, 1.15, (r() - .5) * .3); g.add(crate); }
  if (sign) { const s = new THREE.Mesh(new THREE.PlaneGeometry(2, .5), new THREE.MeshStandardMaterial({ map: signTex(sign, col), emissive: 0xffffff, emissiveMap: signTex(sign, col), emissiveIntensity: 2.2 })); s.position.set(0, 2.9, .95); g.add(s); const L = new THREE.PointLight(col, 6, 6, 1.6); L.position.set(0, 2.2, 1.2); g.add(L); }
  return g;
}
export function fireEscape(levels = 4) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: .45, metalness: .8 });
  for (let i = 0; i < levels; i++) {
    const y = 3.2 + i * 3.1, p = new THREE.Mesh(new THREE.BoxGeometry(3, .06, 1.1), m); p.position.set(0, y, .6); g.add(p);
    for (let x = -1.5; x <= 1.5; x += .25) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .9), m); bar.position.set(x, y + .45, 1.13); g.add(bar); }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3, .05, .05), m); rail.position.set(0, y + .9, 1.13); g.add(rail);
    const lad = new THREE.Group(); lad.position.set(i % 2 ? -1.1 : 1.1, y, .9); lad.rotation.x = -.25;
    for (const s of [-.22, .22]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(.04, 3.2, .04), m); rl.position.set(s, -1.6, 0); lad.add(rl); }
    for (let k = 0; k < 10; k++) { const rung = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .44), m); rung.rotation.z = Math.PI / 2; rung.position.y = -k * .32; lad.add(rung); }
    g.add(lad);
  }
  return g;
}
export function rooftopDoor() {
  const g = new THREE.Group();
  const hut = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 2.2), new THREE.MeshStandardMaterial({ map: facadeTex(77, '#4a4844'), roughness: .9 })); hut.position.y = 1.4; hut.castShadow = hut.receiveShadow = true; g.add(hut);
  const hinge = new THREE.Group(); hinge.position.set(-.5, 0, 1.11); g.add(hinge);
  const doorMat = new THREE.MeshPhysicalMaterial({ color: 0x4f5a5e, roughness: .35, metalness: .85, clearcoat: .6 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1, 2.1, .06), doorMat); door.position.set(.5, 1.05, 0); hinge.add(door);
  for (let k = 0; k < 3; k++) { const rib = new THREE.Mesh(new THREE.BoxGeometry(.9, .04, .02), doorMat); rib.position.set(.5, .4 + k * .65, .04); hinge.add(rib); }
  const handle = new THREE.Group(); handle.position.set(.88, 1.05, .07); hinge.add(handle);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(.18, .035, .035), new THREE.MeshStandardMaterial({ color: 0xbfc3c8, metalness: 1, roughness: .25 })); lever.position.x = -.08; handle.add(lever);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffc070, emissiveIntensity: 4 })); bulb.position.set(0, 2.55, 1.2); g.add(bulb);
  const light = new THREE.PointLight(0xffb060, 18, 8, 1.7); light.position.set(0, 2.45, 1.4); light.castShadow = true; g.add(light);
  g.userData = { hinge, door, handle, light, bulb }; return g;
}

// ---------- rain: instanced streaks, positions a pure function of t ----------
export function rain(count = 2500, box = [24, 14, 24], center = [0, 0, 0]) {
  const geo = new THREE.CylinderGeometry(.004, .004, .45, 3), mat = new THREE.MeshBasicMaterial({ color: 0xaac4e8, transparent: true, opacity: .45 });
  const mesh = new THREE.InstancedMesh(geo, mat, count), r = rnd(11), seeds = [];
  for (let i = 0; i < count; i++) seeds.push([r(), r(), r(), .7 + r() * .6]);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.08, 0, .05));
  mesh.update = (t) => {
    for (let i = 0; i < count; i++) {
      const [a, b, c, v] = seeds[i]; const y = box[1] - ((b * box[1] + t * 14 * v) % box[1]);
      m.compose(new THREE.Vector3(center[0] + (a - .5) * box[0], center[1] + y, center[2] + (c - .5) * box[2]), q, new THREE.Vector3(1, 1, 1)); mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  mesh.frustumCulled = false; mesh.update(0); return mesh;
}

// ---------- characters ----------
const recolor = (root, fn) => root.traverse(o => { if (o.isMesh && o.material) { o.material = o.material.clone(); fn(o.material, o); } });
function old_makeDev() {
  const h = makeHuman('archer');                  // hooded outfit
  recolor(h.root, (m) => {
    const hex = m.color ? m.color.getHex() : 0;
    if (hex === 0x1d1d20) { m.color.set(0xe0a81a); m.roughness = .35; }      // yellow raincoat
    else if (hex === 0x3e4044) { m.color.set(0xc8920f); m.roughness = .35; }                   // coat sleeves, a shade darker      // yellow raincoat: reads against the blue night and the grey dead
    else if (hex === 0x3a2618 && !m.bumpMap) m.color.set(0x2c3442);                               // straps -> dark
    else if (m.sheen !== undefined && hex === 0xd99b7a) m.color.set(0x8a5a40);                    // skin
  });
  const pack = new THREE.Mesh(new THREE.BoxGeometry(.34, .44, .18), new THREE.MeshStandardMaterial({ color: 0x24303a, roughness: .8 }));
  pack.position.set(0, .05, -.2); h.j.chest.add(pack); pack.castShadow = true;
  return h;
}
function old_makeZombie(seed = 1) {
  const r = rnd(seed + 3);
  const h = makeHuman(r() < .35 ? 'archer' : 'none');            // plain clothes or a hood
  const shirt = [0x6f7a80, 0x8a8668, 0xb8b2a2, 0x3d4a5a, 0x5a6650, 0x4a4a4e][seed % 6];
  recolor(h.root, (m) => {
    const hex = m.color ? m.color.getHex() : 0;
    if (m.sheen !== undefined || hex === 0xd99b7a) { m.color.set(r() < .5 ? 0xa3b09a : 0x98a890); m.sheenColor && m.sheenColor.set(0x6a7a5a); }   // grey-green skin
    else if (hex === 0x1d1d20 || hex === 0x3e4044) m.color.set(shirt);
    else if (hex === 0x4a3322) { m.color.set(0xdde8c8); m.emissive = new THREE.Color(0xc8ffb0); m.emissiveIntensity = .6; }               // glowing pale iris
    else if (hex === 0xf2eee8) m.color.set(0xc9c49a);                                                 // yellowed eye whites
  });
  return h;
}
// a shamble: arms forward, head lolling, dragging steps; phase in cycles
function old_shamble(ph, k = 1) {
  const s = Math.sin(ph * Math.PI * 2), c = Math.cos(ph * Math.PI * 2);
  return {
    lSh: [-1.35 + .1 * s, 0, .12], rSh: [-1.25 - .1 * s, 0, -.12], lEl: [-.25, 0, 0], rEl: [-.3, 0, 0],
    lHip: [.35 * s * k, 0, .05], rHip: [-.35 * s * k, 0, -.05], lKn: [Math.max(0, -.5 * c) * k, 0, 0], rKn: [Math.max(0, .5 * c) * k, 0, 0],
    head: [.25, .2 * s, .25], chest: [.2, .1 * s, .05], spine: [.1, 0, .06 * s], drop: -Math.abs(c) * .03,
  };
}
function old_run(ph) {
  const s = Math.sin(ph * Math.PI * 2), c = Math.cos(ph * Math.PI * 2);
  return {
    lSh: [-1.0 * s, 0, .1], rSh: [1.0 * s, 0, -.1], lEl: [-1.5, 0, 0], rEl: [-1.5, 0, 0],
    lHip: [-.9 * s, 0, 0], rHip: [.9 * s, 0, 0], lKn: [Math.max(0, 1.4 * c) + .2, 0, 0], rKn: [Math.max(0, -1.4 * c) + .2, 0, 0],
    spine: [.25, 0, 0], chest: [.1, .15 * s, 0], head: [-.15, 0, 0], drop: -Math.abs(s) * .06,
  };
}

// the cast now comes from cast.js: a simple figure moved by real motion capture
export { makeDev, makeZombie, run, shamble, idle } from './cast.js';
