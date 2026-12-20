// P · ZERO NIGHT — a 15-second premium motion graphic. ~40k glowing particles morph through the story's symbols
// (a world → a knot of fear → the rooftop door → a red handprint → the title) while the camera orbits smoothly and
// settles front-on. Every value is a function of time; bloom, depth of field and grade come from main.js.
import * as THREE from 'three';
import { lerp, smooth, easeInOut, range, clamp, cam, place } from './anim.js';

export const DURATION = 15;
export const CAPTIONS = [];
export const FADES = [[14.35, 14.8, 15, 15.01]];
const N = 40000;
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---- shape samplers: each returns Float32Array(N*3) ----
function sphere(r = 1.25) { const a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, rr = Math.sqrt(1 - y * y), th = i * 2.399963;
  const j = 1 + (hash(i) - .5) * .04; a.set([Math.cos(th) * rr * r * j, y * r * j, Math.sin(th) * rr * r * j], i * 3); } return a; }
function knot(p = 2, q = 3, R = .95, tube = .26) { const a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const u = (i / N) * Math.PI * 2 * 1, t = u * 1;
  const cx = (R + .38 * Math.cos(q * t)) * Math.cos(p * t), cy = (R + .38 * Math.cos(q * t)) * Math.sin(p * t), cz = .38 * Math.sin(q * t);
  const ph = hash(i) * Math.PI * 2, rr = tube * Math.sqrt(hash(i + 7)); a.set([cx + Math.cos(ph) * rr, cy + Math.sin(ph) * rr * .9, cz + Math.sin(ph * 1.3) * rr], i * 3); } return a; }
function fromCanvas(draw, w, h, scale, depth = .08) {   // sample filled pixels of a 2D drawing into a thin slab
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; draw(g);
  const d = g.getImageData(0, 0, w, h).data, pts = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4] > 128) pts.push([x, y]);
  const a = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const p = pts[Math.floor(hash(i * 1.7) * pts.length)] || [w / 2, h / 2];
    a.set([(p[0] - w / 2) * scale + (hash(i + 3) - .5) * scale * 2, -(p[1] - h / 2) * scale + (hash(i + 5) - .5) * scale * 2, (hash(i + 9) - .5) * depth], i * 3); }
  return a;
}
const door = () => fromCanvas(g => { g.lineWidth = 26; g.strokeRect(70, 40, 380, 760); g.fillRect(80, 790, 360, 16);
  g.globalAlpha = .45; g.fillRect(110, 80, 300, 680); g.globalAlpha = 1; g.beginPath(); g.arc(370, 430, 26, 0, 7); g.fill(); g.fillRect(260, 418, 110, 22); }, 520, 840, .0042);
const hand = () => fromCanvas(g => { g.beginPath(); g.ellipse(260, 560, 170, 200, 0, 0, 7); g.fill();
  [[-150, 470, -.55, 200], [-80, 380, -.15, 290], [0, 360, 0, 320], [80, 380, .12, 300], [150, 430, .3, 240]].forEach(([dx, y, r, L]) => { g.save(); g.translate(260 + dx, y + 40); g.rotate(r); g.beginPath(); g.roundRect(-34, -L, 68, L, 34); g.fill(); g.restore(); });
  g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(80 + hash(k) * 360, 250 + hash(k + 4) * 560, 6 + 14 * hash(k + 8), 0, 7); g.fill(); } }, 520, 820, .0044);
const title = () => fromCanvas(g => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 230px sans-serif'; g.fillText('ZERO', 450, 230); g.fillText('NIGHT', 450, 470);
  g.fillRect(170, 610, 560, 10); }, 900, 680, .0017, .04);

// ---- point sprite ----
function spriteTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

export const SHOTS = [{ start: 0, end: 15, build({ makeStage }) {
  const scene = makeStage({ shadowSize: 2, sun: 0 });
  const u = scene.userData.sky.material.uniforms; u.top.value.set(0x020309); u.mid.value.set(0x05081a); u.horizon.value.set(0x0b0f2a); u.floorC.value.set(0x020309);
  scene.traverse(o => { if (o.isLight) o.intensity = 0; if (o.isMesh && o.material && o.material.isShadowMaterial) o.visible = false; });
  scene.environmentIntensity = 0;
  // the shapes and their colours (linear RGB)
  const scatter = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const r = 4 + 6 * hash(i + 11), th = hash(i + 12) * 6.283, ph = Math.acos(2 * hash(i + 13) - 1); scatter.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)], i * 3); }
  const SH = [scatter, sphere(), knot(), door(), hand(), title()];
  const COL = [[.3, .6, 1.4], [.35, .75, 1.6], [.9, .45, 1.8], [2.2, 1.25, .45], [2.4, .18, .12], [.75, .72, .7]];
  // morph keys: [time, shape index]; holds between them
  const KEYS = [[0, 0], [1.6, 1], [3.6, 1], [4.6, 2], [6.4, 2], [7.4, 3], [9.0, 3], [9.9, 4], [11.2, 4], [12.3, 5], [15, 5]];
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: .022, map: spriteTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  // depth: a slow field of dim dust around everything, and a ring of light that orbits the shape
  const dg = new THREE.BufferGeometry(), dp = new Float32Array(3000 * 3); for (let i = 0; i < 3000; i++) dp.set([(hash(i) - .5) * 14, (hash(i + 1) - .5) * 20, (hash(i + 2) - .5) * 14 - 2], i * 3);
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: .03, map: spriteTex(), color: 0x6d7fd8, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(dust);
  const ringG = new THREE.TorusGeometry(2.1, .006, 8, 240), ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0x9fd2ff, transparent: true, opacity: .8, blending: THREE.AdditiveBlending })); scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.5, .004, 8, 240), new THREE.MeshBasicMaterial({ color: 0xff6a5a, transparent: true, opacity: .5, blending: THREE.AdditiveBlending })); scene.add(ring2);
  const c = cam(38);
  return { scene, camera: c, update(lt) {
    // which pair of keys are we between
    let k = 0; while (k < KEYS.length - 2 && lt >= KEYS[k + 1][0]) k++;
    const [t0, a] = KEYS[k], [t1, b] = KEYS[k + 1], m = a === b ? 0 : easeInOut(range(lt, t0, t1));
    const A = SH[a], B = SH[b], ca = COL[a], cb = COL[b];
    const swirl = Math.sin(m * Math.PI);   // mid-morph the particles fly out on curls, then settle
    for (let i = 0; i < N; i++) {
      const j = i * 3, st = clamp((m - hash(i) * .25) / .75), e = easeInOut(st), s = Math.sin(st * Math.PI);
      const ang = hash(i + 21) * 6.283 + lt * .8, rr = s * (.35 + .5 * hash(i + 22));
      pos[j] = lerp(A[j], B[j], e) + Math.cos(ang) * rr; pos[j + 1] = lerp(A[j + 1], B[j + 1], e) + Math.sin(ang * 1.3) * rr * .7; pos[j + 2] = lerp(A[j + 2], B[j + 2], e) + Math.sin(ang) * rr;
      // breathing on holds: a slow shimmer along each shape
      const br = .012 * Math.sin(lt * 3 + i * .37) * (1 - swirl);
      pos[j] += br; pos[j + 1] += br * .6;
      const tw = .75 + .5 * Math.max(0, Math.sin(lt * 4 + i * 1.7));
      col[j] = lerp(ca[0], cb[0], e) * tw; col[j + 1] = lerp(ca[1], cb[1], e) * tw; col[j + 2] = lerp(ca[2], cb[2], e) * tw;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    // a light sweep across the title at the end
    if (lt > 13) { const sx = lerp(-1.8, 1.8, smooth(range(lt, 13.1, 14.1))); for (let i = 0; i < N; i++) { const d = Math.abs(pos[i * 3] - sx); if (d < .25) { const kk = 1 + 2.5 * (1 - d / .25); col[i * 3] *= kk; col[i * 3 + 1] *= kk; col[i * 3 + 2] *= kk; } } }
    pts.rotation.y = lt < 11.5 ? lt * .35 : lerp(11.5 * .35, Math.round(11.5 * .35 / (Math.PI * 2)) * Math.PI * 2, easeInOut(range(lt, 11.5, 12.6)));
    pts.rotation.x = .25 * Math.sin(lt * .4) * (1 - range(lt, 11.5, 12.6));
    dust.rotation.y = lt * .03; dust.position.y = -lt * .05;
    ring.rotation.set(1.1 + .3 * Math.sin(lt * .5), lt * .6, .4); ring2.rotation.set(-.9, -lt * .4, .2 + lt * .1);
    ring.material.opacity = .8 * (1 - range(lt, 11, 12.4)); ring2.material.opacity = .5 * (1 - range(lt, 11, 12.4));
    // the camera: a slow orbit that tightens, then settles square to the title
    const orb = lerp(-.9, .5, easeInOut(range(lt, 0, 12))), settle = easeInOut(range(lt, 11.4, 12.8));
    const a2 = lerp(orb, 0, settle), R = lerp(lerp(6.2, 4.6, easeInOut(lt / 12)), 4.4, settle), y = lerp(1.2 * Math.sin(lt * .35), 0, settle);
    place(c, [Math.sin(a2) * R, y, Math.cos(a2) * R], [0, 0, 0]);
    const pulse = lt > 12.3 ? .25 * Math.exp(-(lt - 12.3) * 3) : 0;
    mat.size = lerp(.022, .013, range(lt, 11.4, 12.6));
    return { dof: { focus: R, aperture: .0025, maxblur: .01 }, bloom: lerp(1.6, 1.0, range(lt, 11.4, 12.6)) + pulse * 2, exposure: 1.05 };
  } };
} }];
