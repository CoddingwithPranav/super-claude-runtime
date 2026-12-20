// The cast, rebuilt on a simple figure with real motion: three.js's sample "Xbot" (a plain Mixamo mannequin) driven
// by its motion-capture clips (idle / walk / run). Dev is a yellow raincoat with a backpack; the dead are grey-green.
// Same interface as the old procedural humans (root, j, setPose, setMouth), so shots.js barely changes:
//   setPose({ clip: 'run'|'walk'|'idle', time, zombie, ...jointOverrides })  → mocap, plus optional joint overrides
//   setPose({ lSh: [..], ... })                                           → a held pose, retargeted from the old rig
// Retargeting is by direction: the old procedural human is kept as an invisible driver; for each limb the Xbot bone is
// turned so it points where the driver's limb points (joint conventions never have to match).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { makeHuman } from './human.js';

const gltf = await new GLTFLoader().loadAsync('./assets/Xbot.glb');
const CLIPS = Object.fromEntries(gltf.animations.map(a => [a.name, a]));
const DRIVER = makeHuman('none');            // invisible: only its joint positions are read
const B = n => 'mixamorig' + n;
// limb chains: [bone, child bone, driver joint, driver child joint]
const AIM = [
  ['LeftArm', 'LeftForeArm', 'lSh', 'lEl'], ['LeftForeArm', 'LeftHand', 'lEl', 'lWr'],
  ['RightArm', 'RightForeArm', 'rSh', 'rEl'], ['RightForeArm', 'RightHand', 'rEl', 'rWr'],
  ['LeftUpLeg', 'LeftLeg', 'lHip', 'lKn'], ['LeftLeg', 'LeftFoot', 'lKn', 'lAn'],
  ['RightUpLeg', 'RightLeg', 'rHip', 'rKn'], ['RightLeg', 'RightFoot', 'rKn', 'rAn'],
  ['Spine', 'Spine1', 'pelvis', 'chest'], ['Neck', 'Head', 'neck', 'head'],
];
const KEYS_OF = { lSh: [0], lEl: [1], rSh: [2], rEl: [3], lHip: [4], lKn: [5], rHip: [6], rKn: [7], spine: [8], chest: [8], pelvis: [8], neck: [9], head: [9] };
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();

function driverDirs(p) {   // pose the driver, return world-space limb directions in the driver's own frame
  DRIVER.setPose(p); DRIVER.root.updateMatrixWorld(true);
  const J = DRIVER.j, pos = k => J[k].getWorldPosition(new THREE.Vector3());
  return AIM.map(([, , a, b]) => pos(b).sub(pos(a)).normalize());
}

function makeFigure(o) {
  const root = new THREE.Group(), model = SkeletonUtils.clone(gltf.scene);
  root.add(model);
  model.traverse(m => {
    if (!m.isMesh) return;
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    m.material = m.material.clone();
    const joints = /Joints/i.test(m.material.name);
    m.material.color.set(joints ? o.joints : o.body); m.material.roughness = o.rough ?? .55; m.material.metalness = 0;
  });
  const bone = {}; model.traverse(b => { if (b.isBone) bone[b.name.replace('mixamorig:', '').replace('mixamorig', '')] = b; });
  const rest = {}; for (const k in bone) rest[k] = bone[k].quaternion.clone();
  const hipsRest = bone.Hips.position.clone();
  // attach points (unit scale, in metres) on bones: the armature is in centimetres
  const attach = (name) => { const g = new THREE.Group(); bone[name].add(g); g.scale.setScalar(100); return g; };
  const j = { rWr: attach('RightHand'), lWr: attach('LeftHand'), lEl: attach('LeftForeArm'), rEl: attach('RightForeArm'), chest: attach('Spine2'), head: attach('Head') };
  // simple face marks: two eyes (Dev: dark; the dead: pale and glowing)
  for (const side of ['LeftEye', 'RightEye']) {   // the rig's own eye bones: a dark (or, for the dead, glowing) eye on the face
    if (!bone[side]) continue;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.013, 14, 10), new THREE.MeshStandardMaterial({ color: o.eye, emissive: o.eyeGlow || 0x000000, emissiveIntensity: o.eyeGlow ? 1.6 : 0, roughness: .25 }));
    const g = attach(side); eye.position.set(0, 0, .042); g.add(eye);
  }
  const mixer = new THREE.AnimationMixer(model), act = {};
  for (const n of ['idle', 'walk', 'run']) { act[n] = mixer.clipAction(CLIPS[n]); act[n].play(); act[n].setEffectiveWeight(0); }

  function aimBone(name, child, worldDir) {   // turn `name` so its child points along worldDir
    const b = bone[name], c = bone[child]; if (!b || !c) return;
    b.parent.updateMatrixWorld(true);
    b.parent.getWorldQuaternion(q1).invert();
    const dParent = v1.copy(worldDir).applyQuaternion(q1).normalize();
    const restDir = v2.copy(c.position).normalize().applyQuaternion(rest[name]);
    q2.setFromUnitVectors(restDir.normalize(), dParent);
    b.quaternion.copy(q2).multiply(rest[name]); b.updateMatrixWorld(true);
  }
  function retarget(p, only = null) {   // copy the driver's limb directions (all, or the chains in `only`)
    const dirs = driverDirs(p);
    root.updateMatrixWorld(true);
    const rootQ = root.getWorldQuaternion(new THREE.Quaternion());
    AIM.forEach(([b, c], i) => { if (only && !only.has(i)) return; aimBone(b, c, dirs[i].clone().applyQuaternion(rootQ)); });
  }

  const fig = {
    root, j, bone,
    setMouth() {},
    setPose(p = {}) {
      if (p.clip) {
        for (const n in act) act[n].setEffectiveWeight(n === p.clip ? 1 : 0);
        const a = act[p.clip]; a.time = ((p.time || 0) % a.getClip().duration + a.getClip().duration) % a.getClip().duration;
        mixer.update(0); model.updateMatrixWorld(true);
        if (p.zombie) {   // the dead: hunched, head hanging, arms reaching ahead (real legs underneath)
          const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())), right = new THREE.Vector3(1, 0, 0).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion()));
          bone.Spine1.rotateOnWorldAxis(right, .32); bone.Neck.rotateOnWorldAxis(right, .35); bone.Head.rotateOnWorldAxis(fwd, .25 * Math.sin((p.time || 0) * 1.3));
          model.updateMatrixWorld(true);
          const sway = .08 * Math.sin((p.time || 0) * 2.2);
          for (const [arm, fore, s] of [['LeftArm', 'LeftForeArm', 1], ['RightArm', 'RightForeArm', -1]]) {
            const d = fwd.clone().multiplyScalar(1).add(new THREE.Vector3(0, -.25 + s * sway, 0)).add(right.clone().multiplyScalar(s * .12)).normalize();
            aimBone(arm, fore, d); aimBone(fore, arm === 'LeftArm' ? 'LeftHand' : 'RightHand', d.clone().add(new THREE.Vector3(0, -.15, 0)).normalize());
          }
        }
        const keys = Object.keys(p).filter(k => KEYS_OF[k]);
        if (keys.length) retarget(p, new Set(keys.flatMap(k => KEYS_OF[k])));
        bone.Hips.position.y += (p.drop || 0) * 100;
      } else {
        for (const n in act) act[n].setEffectiveWeight(0);
        for (const k in bone) bone[k].quaternion.copy(rest[k]);
        bone.Hips.position.copy(hipsRest); model.updateMatrixWorld(true);
        retarget(p);
        bone.Hips.position.y = hipsRest.y + (p.drop || 0) * 100;
      }
      model.updateMatrixWorld(true);
    },
  };
  fig.setPose({ clip: 'idle', time: 0 });
  return fig;
}

export function makeDev() {
  const f = makeFigure({ body: 0xe2a41c, joints: 0x2a3046, eye: 0x1a1414, rough: .4 });
  const pack = new THREE.Mesh(new THREE.BoxGeometry(.32, .42, .16), new THREE.MeshStandardMaterial({ color: 0x24303a, roughness: .8 }));
  pack.position.set(0, .02, -.17); pack.castShadow = true; f.j.chest.add(pack);
  return f;
}
const BODIES = [0x8a9a80, 0x7d8a74, 0x939c88, 0x6f7a6a, 0x8c8f7c];
export function makeZombie(seed = 1) {
  return makeFigure({ body: BODIES[seed % BODIES.length], joints: [0x3b2a2a, 0x2e3340, 0x4a3b2a][seed % 3], eye: 0xdde8c8, eyeGlow: 0xb8ffa0, rough: .75 });
}
// locomotion: phase in cycles → a mocap clip time
const DUR = { run: CLIPS.run.duration, walk: CLIPS.walk.duration, idle: CLIPS.idle.duration };
export const run = ph => ({ clip: 'run', time: ph * DUR.run });
export const shamble = (ph, k = 1) => ({ clip: 'walk', time: ph * DUR.walk * .9, zombie: true });
export const idle = t => ({ clip: 'idle', time: t });
