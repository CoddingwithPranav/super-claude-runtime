// ZERO NIGHT — the edit, 22 shots. Times come from the narration timeline (timeline.js, generated).
// Direction (cinematic-motion + video-director): every chapter opens on a place, every shot has a
// motivated move (push, dolly, crane, track), angles vary wide → close → insert, cuts land on the VO.
import * as THREE from 'three';
import { lerp, smooth, easeOut, easeInOut, range, cam, place, shake } from './anim.js';
import { building, skyline, street, streetlamp, car, stall, fireEscape, rooftopDoor, rain, makeDev, makeZombie, shamble, run } from './city.js';
import TL from './timeline.js';

const CH = Object.fromEntries(TL.chapters.map(c => [c.name, c]));
const cue = (ch, w) => CH[ch].cues.find(q => q.text.includes(w)).start;
export const DURATION = TL.duration;
export const CAPTIONS = [];            // captions come from the shared overlay
export const FADES = [];

// ---------- a night stage: deep blue sky, moon key, fog ----------
function night(makeStage, { fog = 0.035, sky = [0x05080f, 0x0b1424, 0x1a2a40], key = 0.6 } = {}) {
  const s = makeStage({ shadowSize: 8, sunDir: [-4, 9, 3], sun: key });
  const u = s.userData.sky.material.uniforms;
  u.top.value.set(sky[0]); u.mid.value.set(sky[1]); u.horizon.value.set(sky[2]); u.floorC.value.set(0x05070b);
  s.userData.key.color.set(0x8fb0ff);
  s.traverse(o => {
    if (o.isHemisphereLight) { o.color.set(0x3a4a6a); o.groundColor.set(0x0a0b10); o.intensity = .45; }
    if (o.isDirectionalLight && o !== s.userData.key) { o.color.set(0x6f8fff); o.intensity = .9; }
    if (o.isMesh && o.material && o.material.isShadowMaterial) o.material.opacity = .5;
  });
  s.environmentIntensity = .25;
  s.fog = new THREE.FogExp2(0x0b1220, fog);
  return s;
}
function cityStreet(scene, { len = 90, lamps = [-24, -8, 8, 24], seed = 1, dark = 0 } = {}) {
  scene.add(street(len));
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    const h = 10 + ((i * 7 + (s > 0 ? 3 : 0)) % 5) * 4, w = 7;
    const b = building(w, 8, h, seed + i * 2 + (s > 0 ? 1 : 0), { lit: .3, dark }); b.position.set(s * 10.5, 0, -len / 2 + 6 + i * 9.5); scene.add(b);
  }
  for (const z of lamps) for (const s of [-1, 1]) { const l = streetlamp(); l.position.set(s * 5.6, 0, z); l.rotation.y = s > 0 ? Math.PI : 0; scene.add(l); }
  scene.add(skyline(seed + 9, 30, 70));
}
const hash = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
function crowd(scene, n, area, seed = 5, face = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const z = makeZombie(seed + i), r = hash(i, seed);
    z.root.position.set(area[0] + r * area[2], 0, area[1] + ((i * 0.618) % 1) * area[3]);
    z.root.rotation.y = face + (r - .5) * .5; z.phase = r * 3; z.speed = .4 + r * .3;
    scene.add(z.root); out.push(z);
  }
  return out;
}
const animate = (zs, t, k = 1) => zs.forEach(z => { z.setPose(shamble(t * z.speed + z.phase, k)); z.setMouth(.5 + .4 * Math.sin(t * 2 + z.phase)); });
const knocks = (t, at) => at.reduce((a, k) => a + (t > k ? Math.max(0, 1 - (t - k) * 9) : 0), 0);
const R = (start, end, build) => ({ start, end, build });
const shots = [];

// ======================= HOOK — the door, the face
const H0 = CH.hook.start, H1 = CH.city.start;
shots.push(R(H0, H0 + 4.6, ({ makeStage }) => {             // 1 · a steel door in the rain, someone knocking
  const scene = night(makeStage, { fog: .06 }); const d = rooftopDoor(); scene.add(d);
  scene.add(skyline(8, 40, 50));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshPhysicalMaterial({ color: 0x1b1d22, roughness: .2, clearcoat: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const rn = rain(1800, [8, 6, 8], [0, 0, 2]); scene.add(rn);
  const c = cam(40);
  return { scene, camera: c, update(t) {
    rn.update(t); const k = knocks(t, [.4, 1.5, 2.6]);
    d.userData.hinge.rotation.y = -k * .012; d.userData.light.intensity = 18 - k * 6;
    const [sx, sy] = shake(t, .6 + k * 3);
    place(c, [.3 + sx * .02, 1.5 + sy * .02, lerp(4.4, 3.2, easeInOut(t / 4.6))], [0, 1.25, 1.1]);
    return { dof: { focus: 2.6, aperture: .004, maxblur: .012 }, bloom: .8, exposure: 1.15 };
  } };
}));
shots.push(R(H0 + 4.6, H1, ({ makeStage }) => {             // 2 · Dev's face: soaked, staring at it
  const scene = night(makeStage, { fog: .05 }); const dev = makeDev(); scene.add(dev.root);
  const lamp = new THREE.PointLight(0xffb060, 10, 5, 1.6); lamp.position.set(.8, 2.1, 1.4); scene.add(lamp);
  const rim = new THREE.PointLight(0x6f8fff, 8, 6); rim.position.set(-1.2, 1.9, -1); scene.add(rim);
  const rn = rain(1200, [6, 5, 6], [0, 0, 0]); scene.add(rn);
  const c = cam(32);
  return { scene, camera: c, update(t) {
    rn.update(t);
    dev.setPose({ lSh: [.05, 0, .16], rSh: [.05, 0, -.16], lEl: [-.25, 0, 0], rEl: [-.25, 0, 0], chest: [.03 * Math.sin(t * 5), 0, 0], neck: [0, .3, 0], head: [-.05, .1, 0] });
    dev.setMouth(.25 + .15 * Math.abs(Math.sin(t * 2.6)));
    place(c, [lerp(.5, .38, t / 5), 1.62, lerp(1.1, .8, easeInOut(t / 5))], [.04, 1.58, 0]);
    return { dof: { focus: .85, aperture: .01, maxblur: .015 }, bloom: .5, exposure: 1.2 };
  } };
}));

// ======================= CITY — Mumbai goes dark
const C0 = CH.city.start, CN = CH.noise.start, PH = cue('city', 'Phones died'), EMP = cue('city', 'emptied'), GR = cue('city', 'groaning');
shots.push(R(C0, PH - .1, ({ makeStage }) => {              // 3 · aerial: the city going dark block by block
  const scene = night(makeStage, { fog: .003, sky: [0x0a1030, 0x3a2a55, 0xd9744a] }); const sk = skyline(4, 90, 70); scene.add(sk);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const c = cam(45), dur = PH - .1 - C0;
  return { scene, camera: c, update(t) {
    const k = t / dur;
    sk.children.forEach(b => { const d = Math.hypot(b.position.x, b.position.z) / 110; b.userData.mat.emissiveIntensity = 1 - range(k, .25 + d * .5, .35 + d * .5); });
    place(c, [Math.sin(k * .6) * 20, lerp(34, 26, easeInOut(k)), lerp(150, 122, easeInOut(k))], [0, 12, 0]);
    return { bloom: .9, exposure: 1.1 };
  } };
}));
shots.push(R(PH - .1, EMP + 1.6, ({ makeStage }) => {       // 4 · Dev alone on a street, his phone dies in his hand
  const scene = night(makeStage); cityStreet(scene, { seed: 11 }); const dev = makeDev(); dev.root.position.set(.8, 0, 2); dev.root.rotation.y = .3; scene.add(dev.root);
  const phone = new THREE.Mesh(new THREE.BoxGeometry(.075, .15, .01), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x9fc4ff, emissiveIntensity: 2 }));
  dev.j.rWr.add(phone); phone.position.set(0, -.09, .05); phone.rotation.x = -1.2;
  const pl = new THREE.PointLight(0x9fc4ff, 3, 1.6); dev.j.rWr.add(pl); pl.position.set(0, -.05, .25);
  const c = cam(38), died = .9, dur = EMP + 1.6 - PH + .1;
  return { scene, camera: c, update(t) {
    dev.setPose({ rSh: [-.9, 0, -.1], rEl: [-1.2, 0, 0], lSh: [.05, 0, .16], lEl: [-.25, 0, 0], neck: [.35, 0, 0], head: [.15, 0, 0] });
    const on = t < died ? 2 : t < died + .25 ? (Math.sin(t * 80) > 0 ? 1.5 : 0) : 0; phone.material.emissiveIntensity = on; pl.intensity = on * 1.5;
    const k = easeInOut(t / dur);            // starts as a close two-shot, pulls back and up: one man, an empty street
    place(c, [lerp(-.6, -2.6, k), lerp(1.4, 4.5, k), lerp(3.6, 9, k)], [.7, lerp(1.3, .9, k), 1.5]);
    return { dof: { focus: lerp(2, 7, k), aperture: .003, maxblur: .01 }, bloom: .6, exposure: 1.25 };
  } };
}));
shots.push(R(EMP + 1.6, CN, ({ makeStage }) => {            // 5 · low in the street: the dead walk out of the dark
  const scene = night(makeStage); cityStreet(scene, { seed: 21 }); const zs = crowd(scene, 8, [-3, -12, 6, 7], 31, 0);
  const c = cam(36), dur = CN - EMP - 1.6;
  return { scene, camera: c, update(t) {
    zs.forEach((z, i) => { z.root.position.z = -12 + ((i * .618) % 1) * 7 + t * .45; });
    animate(zs, t);
    place(c, [lerp(1.5, .5, t / dur), .35, 3], [0, 1.4, -6]);
    return { dof: { focus: 9, aperture: .002, maxblur: .008 }, bloom: .7, exposure: 1.3 };
  } };
}));

// ======================= NOISE — rule one
const N0 = CH.noise.start, AL = cue('noise', 'car alarm'), HUN = cue('noise', 'Hundreds'), K0 = CH.chase.start;
shots.push(R(N0, HUN - .1, ({ makeStage }) => {             // 6 · a parked car; the alarm goes off
  const scene = night(makeStage); cityStreet(scene, { seed: 31 }); const cr = car(0x8a1e1e); cr.position.set(-1.6, 0, 0); cr.rotation.y = .2; scene.add(cr);
  const c = cam(36), dur = HUN - .1 - N0;
  return { scene, camera: c, update(t, T) {
    cr.alarm(T, T >= AL);
    const [sx, sy] = shake(t, T >= AL ? 1 : .2);
    place(c, [lerp(5.5, 3.8, easeInOut(t / dur)) + sx * .02, lerp(1.6, 1.0, t / dur) + sy * .02, lerp(7.5, 5.2, easeInOut(t / dur))], [-1.6, .8, 0]);
    return { dof: { focus: 4.5, aperture: .003, maxblur: .01 }, bloom: 1.0, exposure: 1.2 };
  } };
}));
shots.push(R(HUN - .1, K0, ({ makeStage }) => {             // 7 · hundreds turn at once, toward the flashing car
  const scene = night(makeStage); cityStreet(scene, { seed: 41 }); const zs = crowd(scene, 34, [-5, -26, 10, 22], 51, Math.PI);
  const fl = new THREE.PointLight(0xff9a2a, 0, 40, 1.2); fl.position.set(0, 2, 11); scene.add(fl);   // the car is behind us; only its flash reaches them
  const c = cam(30), dur = K0 - HUN + .1;
  return { scene, camera: c, update(t, T) {
    fl.intensity = (Math.floor(T * 4) % 2) * 160;
    zs.forEach((z, i) => { const k = smooth(range(t, .3 + i * .025, .8 + i * .025)); z.root.rotation.y = lerp(Math.PI + (i % 5 - 2) * .4, 0, k); });
    animate(zs, t, .6);
    place(c, [0, lerp(.35, 1.4, easeInOut(t / dur)), lerp(10, 8, t / dur)], [0, 1.3, -8]);
    return { dof: { focus: 12, aperture: .0015, maxblur: .008 }, bloom: 1.0, exposure: 1.3 };
  } };
}));

// ======================= CHASE — the market lane
const K1 = CH.climb.start, kd = (K1 - K0) / 4;
const lane = (scene) => {
  cityStreet(scene, { seed: 61, lamps: [-30, -15, 0, 15, 30] });
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) {
    const st = stall(i + (s > 0 ? 3 : 0), (i + (s > 0 ? 1 : 0)) % 2 === 0 ? ['CHAI', 'PHARMACY', 'PAAN', 'MOBILE', 'VADA PAV'][i % 5] : null, ['#ff3a6a', '#3affb0', '#ffb43a', '#3ab0ff'][i % 4]);
    st.position.set(s * 4.4, 0, -40 + i * 9); st.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(st);
  }
};
shots.push(R(K0, K0 + kd, ({ makeStage }) => {              // 8 · he runs at us, the horde behind (camera tracks back)
  const scene = night(makeStage); lane(scene); const dev = makeDev(); scene.add(dev.root); const zs = crowd(scene, 26, [-3, -40, 6, 14], 71, 0);
  const c = cam(38);
  return { scene, camera: c, update(t) {
    const z = -6 + t * 5.2; dev.root.position.set(0, 0, z); dev.setPose(run(t * 1.6)); dev.setMouth(.6);
    zs.forEach((q, i) => { q.root.position.z = -22 + ((i * .618) % 1) * 12 + t * 4.6; });
    animate(zs, t * 1.6, 1.2);
    const [sx, sy] = shake(t, 3);
    place(c, [sx * .03, 1.5 + sy * .03, z + 3.4], [0, 1.4, z - 2]);
    return { dof: { focus: 3.4, aperture: .006, maxblur: .012 }, bloom: .9, exposure: 1.25 };
  } };
}));
shots.push(R(K0 + kd, K0 + 2 * kd, ({ makeStage }) => {     // 9 · side track past the neon stalls
  const scene = night(makeStage); lane(scene); const dev = makeDev(); scene.add(dev.root); const zs = crowd(scene, 12, [-1, -34, 4, 6], 75, 0);
  const c = cam(40);
  return { scene, camera: c, update(t) {
    const z = -20 + t * 5.4; dev.root.position.set(1.5, 0, z); dev.setPose(run(t * 1.6 + .3)); dev.setMouth(.7);
    zs.forEach((q, i) => { q.root.position.z = -34 + ((i * .618) % 1) * 6 + t * 5; }); animate(zs, t * 1.6, 1.2);
    const [sx, sy] = shake(t, 2.5);
    place(c, [-1.8 + sx * .03, 1.2 + sy * .03, z - .6], [1.5, 1.1, z - .4]);
    return { bloom: 1.1, exposure: 1.2 };
  } };
}));
shots.push(R(K0 + 2 * kd, K0 + 3 * kd, ({ makeStage }) => { // 10 · the reaching hands come at the lens
  const scene = night(makeStage); lane(scene); const zs = crowd(scene, 14, [-2.5, -7, 5, 4], 81, 0);
  const c = cam(34);
  return { scene, camera: c, update(t) {
    zs.forEach((z, i) => { z.root.position.z = -7 + ((i * .618) % 1) * 4 + t * 1.2; });
    animate(zs, t * .7, 1);
    place(c, [lerp(.4, -.3, t / kd), 1.6, lerp(1.6, 2.4, t / kd)], [0, 1.5, -2]);
    return { dof: { focus: 2.6, aperture: .008, maxblur: .014 }, bloom: .8, exposure: 1.2 };
  } };
}));
shots.push(R(K0 + 3 * kd, K1, ({ makeStage }) => {          // 11 · over his shoulder: they keep coming
  const scene = night(makeStage); lane(scene); const dev = makeDev(); scene.add(dev.root); const zs = crowd(scene, 30, [-3.5, -16, 7, 10], 91, 0);
  const c = cam(36);
  return { scene, camera: c, update(t) {
    const z = t * 4.8; dev.root.position.set(.3, 0, z); dev.setPose({ ...run(t * 1.6), neck: [0, .9, 0], head: [0, .5, 0] });
    zs.forEach((q, i) => { q.root.position.z = -12 + ((i * .618) % 1) * 9 + t * 4.4; });
    animate(zs, t * 1.6, 1.2);
    const [sx, sy] = shake(t, 2.5);
    place(c, [.9 + sx * .03, 1.75 + sy * .03, z + 1.6], [-.2, 1.2, z - 9]);
    return { dof: { focus: 9, aperture: .002, maxblur: .01 }, bloom: .9, exposure: 1.25 };
  } };
}));

// ======================= CLIMB — rule two
const L0 = CH.climb.start, LEAP = cue('climb', 'leapt'), GRAB = cue('climb', 'hand grabbed'), KICK = cue('climb', 'kicked'), ROOF = cue('climb', 'The roof'), G0 = CH.night.start;
const wall = (scene) => { const b = building(12, 8, 16, 101, { lit: .25 }); b.position.set(0, 0, -4); scene.add(b); scene.add(fireEscape(4)); cityStreet(scene, { seed: 105, lamps: [6, 20] }); };
const HANG = { lSh: [-2.9, 0, .1], rSh: [-2.9, 0, -.1], lEl: [-.2, 0, 0], rEl: [-.2, 0, 0], lHip: [-.4, 0, 0], rHip: [.2, 0, 0], lKn: [.6, 0, 0], rKn: [.3, 0, 0] };
shots.push(R(L0, LEAP + 1.4, ({ makeStage }) => {           // 12 · wide, low: he leaps for the ladder
  const scene = night(makeStage); wall(scene); const dev = makeDev(); scene.add(dev.root); const zs = crowd(scene, 18, [-4, 6, 8, 8], 111, Math.PI);
  const c = cam(40), jt = LEAP - L0, dur = LEAP + 1.4 - L0;
  return { scene, camera: c, update(t) {
    const k = easeOut(range(t, jt, jt + .7));
    dev.root.position.set(lerp(.6, 1.0, k), Math.sin(k * Math.PI) * .6 + k * 1.6, lerp(4 - Math.min(t, jt) * .3, 1.3, k)); dev.root.rotation.y = Math.PI;
    dev.setPose(t < jt ? run(t * 1.6) : HANG);
    zs.forEach((q, i) => { q.root.position.z = 8 + ((i * .618) % 1) * 7 - t * 1.0; });
    animate(zs, t * 1.3);
    place(c, [lerp(-4.2, -3.2, t / dur), lerp(.5, 1.4, t / dur), 7], [.4, 2.2, 2]);
    return { bloom: .8, exposure: 1.25 };
  } };
}));
shots.push(R(LEAP + 1.4, KICK + 1.2, ({ makeStage }) => {   // 13 · insert: a hand grabs his shoe; he kicks free
  const scene = night(makeStage, { fog: .05 }); wall(scene); const dev = makeDev(); scene.add(dev.root); const z = makeZombie(7); scene.add(z.root);
  const c = cam(30), g0 = GRAB - LEAP - 1.4, k0 = KICK - LEAP - 1.4;
  return { scene, camera: c, update(t) {
    dev.root.position.set(1.0, 1.6, 1.3); dev.root.rotation.y = Math.PI;
    const kick = easeOut(range(t, k0, k0 + .4));
    dev.setPose({ ...HANG, lHip: [-.3 - kick * .9, 0, 0], lKn: [.5 - kick * .4, 0, 0], neck: [.4, 0, 0] });
    z.root.position.set(1.0, 0, 1.75 - kick * .3); z.root.rotation.y = Math.PI;
    const reach = easeOut(range(t, g0 - .6, g0));
    z.setPose({ ...shamble(t * .3), lSh: [-2.6 * reach - .6, 0, .1], rSh: [-2.4 * reach - .6, 0, -.1], head: [-.5, 0, 0], drop: -kick * .2 });
    z.setMouth(.9);
    const [sx, sy] = shake(t, kick > 0 && kick < 1 ? 4 : .4);
    place(c, [-.8 + sx * .02, lerp(1.5, 1.7, t / 4) + sy * .02, 1.6], [1.0, 1.85, 1.55]);
    return { dof: { focus: 2.1, aperture: .009, maxblur: .016 }, bloom: .6, exposure: 1.3 };
  } };
}));
shots.push(R(KICK + 1.2, ROOF - .3, ({ makeStage }) => {    // 14 · he climbs; the camera cranes up; hands claw the wall below
  const scene = night(makeStage); wall(scene); const dev = makeDev(); scene.add(dev.root); const zs = crowd(scene, 24, [-4, 1.5, 8, 5], 121, Math.PI);
  const c = cam(42), dur = ROOF - .3 - KICK - 1.2;
  return { scene, camera: c, update(t) {
    const k = t / dur, y = lerp(1.8, 11, easeInOut(k)); dev.root.position.set(1.0 - .5 * Math.sin(k * 9), y, .9); dev.root.rotation.y = Math.PI;
    const ph = t * 2.2;
    dev.setPose({ lSh: [-2.7 + .4 * Math.sin(ph), 0, .1], rSh: [-2.7 - .4 * Math.sin(ph), 0, -.1], lHip: [-.6 * Math.max(0, Math.sin(ph)), 0, 0], rHip: [-.6 * Math.max(0, -Math.sin(ph)), 0, 0], lKn: [.8, 0, 0], rKn: [.8, 0, 0] });
    zs.forEach(q => { q.setPose({ ...shamble(t * .5 + q.phase), lSh: [-2.8, 0, .2], rSh: [-2.8, 0, -.2], head: [-.6, 0, 0] }); q.setMouth(.8); });
    place(c, [-4.5, lerp(2, 10, easeInOut(k)), 7.5], [.8, y - 1.5, 1]);
    return { bloom: .8, exposure: 1.25 };
  } };
}));
shots.push(R(ROOF - .3, G0, ({ makeStage }) => {            // 15 · the roof: he collapses; the camera pulls out over the dark city
  const scene = night(makeStage, { fog: .012 }); scene.add(skyline(8, 70, 50));
  const roof = new THREE.Mesh(new THREE.BoxGeometry(14, .3, 14), new THREE.MeshStandardMaterial({ color: 0x2c2b2a, roughness: .9 })); roof.position.y = -.15; roof.receiveShadow = true; scene.add(roof);
  const d = rooftopDoor(); d.position.set(-3, 0, -3); scene.add(d);
  const dev = makeDev(); scene.add(dev.root); dev.root.position.set(1, 0, 1); dev.root.rotation.y = -.6;
  const c = cam(40), dur = G0 - ROOF + .3;
  return { scene, camera: c, update(t) {
    const k = easeOut(range(t, 0, 1.4)), p = easeInOut(t / dur);
    dev.setPose({ drop: -.5 * k, lHip: [-1.5 * k, 0, .2], rHip: [-1.4 * k, 0, -.2], lKn: [1.6 * k, 0, 0], rKn: [1.7 * k, 0, 0], spine: [.3 * k, 0, 0], chest: [.04 * Math.sin(t * 4) + .2 * k, 0, 0], lSh: [-.3, 0, .4], rSh: [-.3, 0, -.4], head: [.3 * k, 0, 0] });
    dev.setMouth(.4);
    place(c, [lerp(2.6, 7, p), lerp(1.3, 4, p), lerp(3.4, 9, p)], [1, .7, 0]);
    return { bloom: .9, exposure: 1.2 };
  } };
}));

// ======================= NIGHT — three A M
const FULL = cue('night', 'street was full'), KN = cue('night', 'a knock'), V0 = CH.voice.start;
const roofScene = (makeStage) => {
  const scene = night(makeStage, { fog: .03 }); scene.add(skyline(8, 70, 50));
  const roof = new THREE.Mesh(new THREE.BoxGeometry(14, .3, 14), new THREE.MeshPhysicalMaterial({ color: 0x232426, roughness: .25, clearcoat: 1 })); roof.position.y = -.15; roof.receiveShadow = true; scene.add(roof);
  const d = rooftopDoor(); d.position.set(-3, 0, -3); scene.add(d);
  const rn = rain(2200, [16, 10, 16], [0, 0, 0]); scene.add(rn); return { scene, d, rn };
};
const HUDDLE = { drop: -.55, lHip: [-1.9, 0, .25], rHip: [-1.8, 0, -.25], lKn: [2.2, 0, 0], rKn: [2.2, 0, 0], spine: [.35, 0, 0], lSh: [-.9, 0, .15], rSh: [-.9, 0, -.15], lEl: [-2.0, 0, 0], rEl: [-2.0, 0, 0], head: [.35, 0, 0] };
shots.push(R(G0, FULL - .2, ({ makeStage }) => {            // 16 · huddled against the parapet, rain
  const { scene, rn } = roofScene(makeStage); const dev = makeDev(); scene.add(dev.root); dev.root.position.set(2, 0, 2.5); dev.root.rotation.y = -2.4;
  const c = cam(38), dur = FULL - .2 - G0;
  return { scene, camera: c, update(t) {
    rn.update(t); dev.setPose(HUDDLE);
    place(c, [lerp(-.6, .2, t / dur), 1.2, lerp(.0, .5, t / dur)], [2, .6, 2.5]);
    return { dof: { focus: 2.8, aperture: .005, maxblur: .012 }, bloom: .7, exposure: 1.2 };
  } };
}));
shots.push(R(FULL - .2, KN - .1, ({ makeStage }) => {       // 17 · straight down: the street packed with the dead
  const scene = night(makeStage); cityStreet(scene, { seed: 131 }); const zs = crowd(scene, 70, [-4.5, -16, 9, 32], 141, 0); const rn = rain(2600, [16, 26, 30], [0, 0, 0]); scene.add(rn);
  const c = cam(42), dur = KN - .1 - FULL + .2;
  return { scene, camera: c, update(t) {
    rn.update(t); animate(zs, t * .5, .5);
    place(c, [lerp(-1.5, 1.5, t / dur), lerp(15, 13, t / dur), 16], [0, 0, -4]);
    return { bloom: .5, exposure: 1.5 };
  } };
}));
shots.push(R(KN - .1, V0, ({ makeStage }) => {              // 18 · the knock; his head snaps toward the door
  const { scene, d, rn } = roofScene(makeStage); const dev = makeDev(); scene.add(dev.root); dev.root.position.set(.5, 0, 1.8); dev.root.rotation.y = -2.5;
  const c = cam(36), k0 = .5;
  return { scene, camera: c, update(t) {
    rn.update(t); const kk = knocks(t, [k0, k0 + 1.1, k0 + 2.2]); d.userData.hinge.rotation.y = -kk * .015;
    const look = easeOut(range(t, k0 + .1, k0 + .4));
    dev.setPose({ ...HUDDLE, spine: [.35 - .3 * look, 0, 0], neck: [0, -1.0 * look, 0], head: [-.2 * look, -.3 * look, 0] });
    const [sx, sy] = shake(t, .5 + kk * 2);
    place(c, [2.6 + sx * .02, 1.3 + sy * .02, 3.6], [-1.2, 1, -1]);
    return { dof: { focus: 3.4, aperture: .004, maxblur: .012 }, bloom: .8, exposure: 1.2 };
  } };
}));

// ======================= VOICE — his sister
const T0 = CH.twist.start, VS = cue('voice', "sister's") + 1.4;
shots.push(R(V0, VS, ({ makeStage }) => {                   // 19 · push in on the door; the bulb flickers
  const { scene, d, rn } = roofScene(makeStage); const c = cam(36), dur = VS - V0;
  return { scene, camera: c, update(t) {
    rn.update(t); const fl = Math.sin(t * 37) > .85 ? .2 : 1; d.userData.light.intensity = 18 * fl; d.userData.bulb.material.emissiveIntensity = 4 * fl;
    place(c, [-3, 1.45, lerp(3.2, 1.0, easeInOut(t / dur))], [-3, 1.2, -1.9]);
    return { bloom: .9, exposure: 1.2 };
  } };
}));
shots.push(R(VS, T0, ({ makeStage }) => {                   // 20 · his face at the door; his hand rises toward the bolt
  const { scene, rn } = roofScene(makeStage); const dev = makeDev(); scene.add(dev.root); dev.root.position.set(-3, 0, -.6); dev.root.rotation.y = Math.PI;
  const lamp = new THREE.PointLight(0xffb060, 8, 4); lamp.position.set(-3, 2.4, -1.4); scene.add(lamp);
  const c = cam(30), dur = T0 - VS;
  return { scene, camera: c, update(t) {
    rn.update(t); const k = easeInOut(range(t, .3, dur));
    dev.setPose({ rSh: [-1.4 * k, 0, -.15], rEl: [-.6 * k, 0, 0], lSh: [.05, 0, .16], lEl: [-.25, 0, 0], head: [-.1, 0, 0] }); dev.setMouth(.15);
    place(c, [lerp(-2.4, -2.55, t / dur), 1.62, lerp(-1.6, -1.45, t / dur)], [-3, 1.58, -.6]);
    return { dof: { focus: 1.0, aperture: .012, maxblur: .016 }, bloom: .6, exposure: 1.25 };
  } };
}));

// ======================= TWIST — bitten this morning
const BIT = cue('twist', 'bitten'), DONT = cue('twist', "don't open");
shots.push(R(T0, BIT + 2.6, ({ makeStage }) => {            // 21 · flash: her bandaged forearm in red light, behind the door
  const scene = night(makeStage, { fog: .02 }); const sis = makeZombie(3); scene.add(sis.root); sis.root.rotation.y = .4;
  const red = new THREE.PointLight(0xff3020, 6, 6); red.position.set(1.4, 2.2, 1.6); scene.add(red);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .16, 24), new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: .95 }));
  sis.j.lEl.add(band); band.position.y = -.12;
  const stain = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5a0a0a, roughness: .6 })); band.add(stain); stain.position.set(.06, .02, .03);
  const c = cam(30), dur = BIT + 2.6 - T0;
  return { scene, camera: c, update(t) {
    sis.setPose({ lSh: [-1.2, 0, .3], lEl: [-1.2, 0, 0], rSh: [.05, 0, -.16], head: [.4, 0, 0] }); sis.setMouth(.3);
    place(c, [lerp(1.2, 1.0, t / dur), 1.5, lerp(2.4, 2.0, t / dur)], [.1, 1.35, .2]);
    return { dof: { focus: 2.2, aperture: .012, maxblur: .016 }, bloom: .7, exposure: 1.1 };
  } };
}));
shots.push(R(BIT + 2.6, DURATION, ({ makeStage }) => {      // 22 · the handle turns by itself — cut to black on "door"
  const { scene, d, rn } = roofScene(makeStage); const c = cam(34), t0 = DONT - BIT - 2.6;
  return { scene, camera: c, update(t) {
    rn.update(t); d.userData.handle.rotation.z = -.6 * easeInOut(range(t, t0 - 1.5, t0 + .2));
    place(c, [-2.35, 1.15, lerp(1.6, -.5, easeInOut(range(t, 0, t0 + .3)))], [-2.62, 1.05, -1.82]);
    const black = range(t, t0 + 1.0, t0 + 1.1);
    return { dof: { focus: .5, aperture: .01, maxblur: .016 }, bloom: .8, exposure: 1.2 * (1 - black) + .001 };
  } };
}));

export const SHOTS = shots;
