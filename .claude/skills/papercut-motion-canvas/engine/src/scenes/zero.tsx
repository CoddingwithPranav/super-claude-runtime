// ZERO NIGHT — papercut diorama on Motion Canvas (vertical 1080×1920, origin at the centre, y down).
// Every shape is a cut-paper layer with a real drop shadow; the cast are jointed paper puppets; the camera is a
// parent node that pushes, cranes and tracks. Each shot runs its own clock signal, so every pose and move is a
// pure function of that clock and the edit lands on the narration (src/timeline.ts, generated).
import {makeScene2D, Node, Rect, Circle, Line, Img, blur} from '@motion-canvas/2d';
import {createSignal, tween, all, easeInOutCubic, easeOutCubic, easeInCubic, linear, Vector2} from '@motion-canvas/core';
import TL from '../timeline';
import grain from '../grain.png';

const CH: any = Object.fromEntries(TL.chapters.map((c: any) => [c.name, c]));
const cue = (ch: string, w: string) => CH[ch].cues.find((q: any) => q.text.includes(w)).start;
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ez = (x: number) => easeInOutCubic(clamp(x));

// ---------- paper ----------
const PAL = { sky: '#1b2140', sky2: '#28305c', far: '#2e3866', mid: '#3d4a80', near: '#1f2646', moon: '#f3e7cc', win: '#f2b24a',
  road: '#171b30', jacket: '#d9532f', jacketDk: '#a43a21', jeans: '#2a2e46', skin: '#c48a63', hair: '#1b1515', zom: '#87a070', zomDk: '#5f7550', rag: '#59627a', ragDk: '#454c62' };
const SH = { shadowColor: 'rgba(0,0,0,0.5)', shadowBlur: 22, shadowOffset: new Vector2(7, 11) };
// a sheet of paper cut by hand: a polygon with slightly irregular edges
function rough(pts: [number, number][], seed: number, j = 3): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 60));
    for (let k = 0; k < n; k++) out.push([lerp(a[0], b[0], k / n) + (hash(seed + i * 17 + k) - .5) * j * 2, lerp(a[1], b[1], k / n) + (hash(seed + i * 31 + k + 9) - .5) * j * 2]); }
  return out;
}
const box = (x: number, y: number, w: number, h: number): [number, number][] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const paper = (pts: [number, number][], fill: string, seed = 1, extra: any = {}) => <Line points={rough(pts, seed)} closed fill={fill} {...SH} {...extra} />;
const glow = (x: number, y: number, r: number, col: string, a: () => number | number = 1) => <Circle x={x} y={y} size={r} fill={col} opacity={a as any} filters={[blur(r * .25)]} compositeOperation={'lighter'} />;

// ---------- the world ----------
function skyline(seed: number, y0: number, n: number, hMin: number, hMax: number, fill: string, lit: (id: number, y: number) => number = () => 0, x0 = -700, x1 = 700) {
  const nodes: any[] = []; let x = x0, i = 0;
  while (x < x1) { const w = lerp(90, 210, hash(seed + i)), h = lerp(hMin, hMax, hash(seed + i * 3.1));
    nodes.push(paper(box(x, y0 - h, w, h + 1400), fill, seed * 100 + i));
    for (let r = 0; r < h / 54 - 1; r++) for (let c = 0; c < w / 40 - 1; c++) { const id = seed * 999 + i * 131 + r * 17 + c;
      if (hash(id) < .25) { const wy = y0 - h + 22 + r * 54; nodes.push(<Rect x={x + 22 + c * 40} y={wy} width={16} height={22} fill={PAL.win} opacity={() => lit(id, wy)} />); } }
    x += w + lerp(6, 40, hash(seed + i * 9)); i++; }
  return <Node>{nodes}</Node>;
}
function rainLayer(t: () => number, n = 60, a = .45) {
  return <Node>{Array.from({ length: n }, (_, i) => <Rect x={() => (hash(i * 3.3) * 1300 - 650 - t() * 60) % 1300} y={() => ((hash(i) * 2200 + t() * 1900 * (.8 + .4 * hash(i + 4))) % 2200) - 1100}
    width={3} height={70 + 50 * hash(i + 2)} fill={'#c9d4ee'} opacity={a * (.4 + .6 * hash(i + 7))} rotation={8} />)}</Node>;
}
function doorHut(o: { knock?: () => number, leak?: () => number, handle?: () => number, bulb?: () => number }) {
  const kn = o.knock || (() => 0);
  return <Node>
    {paper(box(-330, -860, 660, 860), '#4a3f66', 7)}
    {Array.from({ length: 10 }, (_, r) => <Rect x={0} y={-820 + r * 80} width={640} height={3} fill={'#3a3152'} />)}
    <Node x={() => kn() * 6}>
      {paper(box(-160, -660, 320, 660), '#5c6786', 8)}
      {[-540, -320, -110].map(y => <Rect x={0} y={y} width={290} height={14} fill={'#5d6788'} />)}
      <Node x={110} y={-330} rotation={() => -(o.handle ? o.handle() : 0) * 57}>{paper(box(-86, -12, 96, 24), '#dfe2ea', 9)}</Node>
      <Circle x={110} y={-330} size={40} fill={'#aab0c2'} {...SH} />
    </Node>
    <Rect x={0} y={-6} width={310} height={10} fill={'#ffd9a0'} opacity={() => (o.leak ? o.leak() : 0)} />
    {glow(0, -10, 380, '#ffb060', () => .28 * (o.leak ? o.leak() : 0))}
    {glow(0, -760, 520, '#ffc070', () => .32 * (o.bulb ? o.bulb() : 1))}
    <Circle x={0} y={-760} size={40} fill={() => ((o.bulb ? o.bulb() : 1) > .5 ? '#fff4d8' : '#5a5040')} />
  </Node>;
}

// ---------- the cast: jointed paper puppets ----------
type Pose = { lean: number, nod: number, drop: number, lN: number[], lF: number[], aN: number[], aF: number[] };
const at = (p: number[], len: number, a: number) => [p[0] + len * S(a), p[1] + len * C(a)];
const run = (ph: number): Pose => { const s = S(TAU * ph), c = C(TAU * ph); return { lean: .3, nod: 0, drop: -Math.abs(s) * 14,
  lN: [.8 * s, .8 * s - .3 - 1.2 * Math.max(0, -c)], lF: [-.8 * s, -.8 * s - .3 - 1.2 * Math.max(0, c)], aN: [-.9 * s, -.9 * s + 1.5], aF: [.9 * s, .9 * s + 1.5] }; };
const shamble = (ph: number, k = 1): Pose => { const s = S(TAU * ph); return { lean: .4, nod: .35, drop: 0,
  lN: [.3 * s * k, .3 * s * k - .2], lF: [-.3 * s * k, -.3 * s * k - .2], aN: [1.35 + .12 * s, 1.5 + .1 * s], aF: [1.25 - .12 * s, 1.45] }; };
const stand = (o: any = {}): Pose => ({ lean: o.lean ?? .03, nod: o.nod ?? 0, drop: 0, lN: [.04, .04], lF: [-.04, -.04], aN: o.aN || [.1, .25], aF: o.aF || [-.06, .1] });
const sit: Pose = { lean: .25, nod: .5, drop: 230, lN: [1.5, -.1], lF: [1.4, -.2], aN: [1.1, 2.5], aF: [.9, 2.4] };
function joints(J: Pose) {
  const hip = [0, -300 + J.drop], sh = at(hip, 170, Math.PI - J.lean), nk = at(sh, 30, Math.PI - J.lean * .7), head = at(nk, 52, Math.PI - J.lean - J.nod);
  const kN = at(hip, 150, J.lN[0]), fN = at(kN, 150, J.lN[1]), kF = at(hip, 150, J.lF[0]), fF = at(kF, 150, J.lF[1]);
  const eN = at(sh, 108, J.aN[0]), hN = at(eN, 100, J.aN[1]), eF = at(sh, 108, J.aF[0]), hF = at(eF, 100, J.aF[1]);
  return { hip, sh, nk, head, kN, fN, kF, fF, eN, hN, eF, hF };
}
function puppet(o: { x: number | (() => number), y: number | (() => number), s: number, dir?: number, pose: () => Pose, dead?: boolean, seed?: number, bow?: boolean, band?: boolean }) {
  const J = () => joints(o.pose()), dir = o.dir || 1, sd = o.seed || 0;
  const P = o.dead ? { top: hash(sd) < .5 ? PAL.rag : '#6a5a4a', topDk: PAL.ragDk, leg: '#3d4054', skin: PAL.zom, skinDk: PAL.zomDk, hair: '#2a2a22' }
                   : { top: PAL.jacket, topDk: PAL.jacketDk, leg: PAL.jeans, skin: PAL.skin, skinDk: '#9c6a4a', hair: PAL.hair };
  const seg2 = (a: string, b: string, w: number, col: string) => <Line points={() => { const j: any = J(); return [j[a], j[b]]; }} lineWidth={w} stroke={col} lineCap={'round'} {...SH} />;
  const foot = (k: string, col: string) => <Line points={() => { const j: any = J(); return [[j[k][0] - 6, j[k][1] - 4], [j[k][0] + 40, j[k][1] + 2]]; }} lineWidth={22} stroke={col} lineCap={'round'} {...SH} />;
  return <Node x={o.x as any} y={o.y as any} scale={[o.s * dir, o.s]}>
    {seg2('sh', 'eF', 30, P.topDk)}{seg2('eF', 'hF', 24, P.topDk)}<Circle position={() => J().hF as any} size={30} fill={P.skinDk} />
    {seg2('hip', 'kF', 46, '#22253a')}{seg2('kF', 'fF', 32, '#22253a')}{foot('fF', '#141522')}
    <Line points={() => { const j = J(); return rough([[j.hip[0] - 46, j.hip[1] + 18], [j.hip[0] + 42, j.hip[1] + 18], [j.sh[0] + 50, j.sh[1] + 10], [j.sh[0] - 50, j.sh[1] - 6]] as any, sd + 3, o.dead ? 7 : 2); }} closed fill={P.top} {...SH} />
    {o.dead ? Array.from({ length: 4 }, (_, i) => <Line points={() => { const j = J(); return [[j.hip[0] - 40 + i * 22, j.hip[1] + 14], [j.hip[0] - 30 + i * 22, j.hip[1] + 50 + 22 * hash(i + sd)], [j.hip[0] - 20 + i * 22, j.hip[1] + 14]]; }} closed fill={P.top} />) : null}
    {o.dead ? null : <Line points={() => { const j = J(); return [[j.sh[0] - 42, j.sh[1] + 4], [j.sh[0] - 90, j.sh[1] + 24], [j.hip[0] - 84, j.hip[1] - 20], [j.hip[0] - 40, j.hip[1] - 14]]; }} closed fill={'#2d3a52'} {...SH} />}
    {seg2('sh', 'nk', 30, P.skin)}
    <Node position={() => J().head as any} rotation={() => o.pose().nod * 30}>
      <Circle size={[86, 96]} fill={P.skin} {...SH} />
      <Line points={rough(o.dead ? [[-46, -20], [-30, -54], [10, -56], [30, -40], [8, -36], [-10, -44], [-30, -24]] : [[-48, -6], [-40, -52], [0, -64], [40, -46], [44, -26], [6, -34], [-24, -24], [-30, 4]], sd + 5, 3)} closed fill={P.hair} />
      <Circle x={22} y={-2} size={[16, o.dead ? 16 : 20]} fill={o.dead ? '#eef2e0' : '#fbf5ea'} />
      {o.dead ? null : <Circle x={25} y={0} size={8} fill={'#1b1515'} />}
      {o.dead ? <Rect x={26} y={26} width={22} height={10} radius={4} fill={'#3a1a1a'} /> : <Line points={[[18, 26], [34, 24]]} stroke={'#5a2a20'} lineWidth={3} lineCap={'round'} />}
      {o.bow ? <Node x={-26} y={-52} rotation={-20}>{paper([[-34, -16], [0, 0], [-34, 16]], '#e86a8e', 3)}{paper([[34, -16], [0, 0], [34, 16]], '#e86a8e', 4)}<Circle size={14} fill={'#c04a6a'} /></Node> : null}
    </Node>
    {seg2('hip', 'kN', 48, P.leg)}{seg2('kN', 'fN', 34, P.leg)}{foot('fN', '#141522')}
    {seg2('sh', 'eN', 32, P.top)}{seg2('eN', 'hN', 26, P.top)}<Circle position={() => J().hN as any} size={34} fill={P.skin} {...SH} />
    {o.band ? <Node position={() => J().eN as any}><Rect y={34} width={46} height={58} radius={10} fill={'#ece4d2'} rotation={-20} {...SH} /><Circle x={6} y={34} size={22} fill={'#951820'} /></Node> : null}
  </Node>;
}

// ---------- shots ----------
type Shot = [number, number, (t: () => number, dur: number) => any];
const H1 = CH.city.start, PH = cue('city', 'Phones died'), EMP = cue('city', 'emptied'), GRN = cue('city', 'groaning');
const N0 = CH.noise.start, AL = cue('noise', 'car alarm'), HUN = cue('noise', 'Hundreds'), K0 = CH.chase.start, K1 = CH.climb.start, kd = (K1 - K0) / 4;
const LEAP = cue('climb', 'leapt'), GRAB = cue('climb', 'hand grabbed'), KICK = cue('climb', 'kicked'), ROOF = cue('climb', 'The roof');
const G0 = CH.night.start, FULL = cue('night', 'street was full'), KN = cue('night', 'a knock'), V0 = CH.voice.start, PL = cue('voice', 'please');
const T0 = CH.twist.start, BIT = cue('twist', 'bitten'), DONT = cue('twist', "don't open"), END = TL.duration;
const knocks = (lt: number, ks: number[]) => ks.reduce((a, k) => a + (lt > k ? Math.exp(-(lt - k) * 10) : 0), 0);
const sky = (top = PAL.sky, bot = PAL.sky2) => <Rect width={1600} height={2600} fill={top}><Rect y={500} width={1600} height={1600} fill={bot} opacity={.6} /></Rect>;
const moon = (x = 260, y = -600, r = 220) => <Node>{glow(x, y, r * 2.6, '#fff1d0', .35)}<Circle x={x} y={y} size={r} fill={PAL.moon} {...SH} /></Node>;
const cam = (t: () => number, dur: number, z0: number, z1: number, y0 = 0, y1 = 0, x0 = 0, x1 = 0) => ({ scale: () => lerp(z0, z1, ez(t() / dur)), y: () => lerp(y0, y1, ez(t() / dur)), x: () => lerp(x0, x1, ez(t() / dur)) });
const shake = (t: () => number, amt: () => number) => ({ x: () => (hash(Math.floor(t() * 30)) - .5) * 30 * amt(), y: () => (hash(Math.floor(t() * 30) + 5) - .5) * 24 * amt() });

const SHOTS: Shot[] = [
  // 1 · the door in the rain, three knocks
  [0, 4.6, (t, d) => { const kn = () => knocks(t(), [.45, 1.55, 2.65]);
    return <Node>{sky()}{moon(330, -720, 160)}<Node {...cam(t, d, 1.05, 1.2, 80, 40)}><Node {...shake(t, kn)} y={500}>{skyline(3, -300, 0, 300, 700, PAL.far)}{paper(box(-700, 0, 1400, 900), PAL.road, 2)}{doorHut({ knock: () => kn() * (Math.floor(t() * 30) % 2 ? 1 : -1), leak: () => .9 })}</Node></Node>{rainLayer(t)}</Node>; }],
  // 2 · Dev, close: the eyes go wide on each knock, then he sets his jaw
  [4.6, H1, (t, d) => <Node>{sky('#2a2140', '#4a2f58')}{glow(320, -200, 900, '#ffb060', .25)}<Node {...cam(t, d, 1, 1.08, 0, -20)}>{puppet({ x: -20, y: 1720, s: 3.6, pose: () => stand({ nod: -.05 + .04 * S(t() * 2) }) })}</Node>{rainLayer(t, 70)}</Node>],
  // 3 · Mumbai at sunset, block by block going dark
  [H1, PH - .1, (t, d) => { const k = () => seg(t(), .8, d - .4), lit = (id: number, y: number) => 1 - seg(k(), .1 + (900 - y) / 1500 * .6 + hash(id) * .2, .2 + (900 - y) / 1500 * .6 + hash(id) * .2);
    return <Node>{sky('#3a2a55', '#d07a5a')}<Circle x={-200} y={180} size={() => 300} fill={'#f6b86a'} opacity={() => 1 - k() * .7} />
      <Node {...cam(t, d, 1.15, 1, -150, 60)}>{skyline(11, 520, 0, 300, 900, PAL.far, lit)}{skyline(17, 900, 0, 500, 1100, PAL.near, lit)}{paper(box(-800, 880, 1600, 600), PAL.road, 4)}</Node></Node>; }],
  // 4 · his phone dies in his hand
  [PH - .1, EMP - .1, (t, d) => { const on = () => t() < .9 ? 1 : t() < 1.15 ? Math.floor(t() * 16) % 2 : 0;
    return <Node>{sky()}<Node {...cam(t, d, 1, 1.06)}><Node x={60} y={60} rotation={-10} scale={1.6}>
      {paper(box(-150, -280, 300, 520), '#26262e', 11)}<Rect x={0} y={-20} width={250} height={440} radius={14} fill={() => (on() ? '#bfe2ff' : '#0c0c14')} />
      {glow(0, -20, 900, '#bfe2ff', () => .5 * on())}
      <Node x={-150} y={260} rotation={-50}><Line points={[[0, 0], [-500, 300]]} lineWidth={150} stroke={PAL.jacket} lineCap={'round'} {...SH} /></Node>
      {[0, 1, 2, 3].map(i => <Line points={[[-150, -150 + i * 70], [-210, -130 + i * 70]]} lineWidth={44} stroke={PAL.skin} lineCap={'round'} {...SH} />)}
      <Line points={[[-120, 200], [40, 120]]} lineWidth={52} stroke={PAL.skin} lineCap={'round'} {...SH} />
    </Node></Node>{rainLayer(t, 40)}</Node>; }],
  // 5 · an emptied street, one lamp still on; Dev small in the middle (a small hero in a big paper world)
  [EMP - .1, GRN - .2, (t, d) => <Node>{sky()}{moon(-280, -700, 150)}<Node {...cam(t, d, .95, 1.05, 60, 0)}>
    {skyline(23, 200, 0, 400, 900, PAL.far)}{skyline(29, 500, 0, 500, 1100, PAL.mid, () => .3)}{paper(box(-800, 480, 1600, 900), PAL.road, 5)}
    {[[-380, 480], [400, 480]].map(([x, y], i) => <Node x={x} y={y}><Line points={[[0, 0], [0, -620], [80, -660]]} lineWidth={14} stroke={'#14172a'} {...SH} />{glow(90, -640, 360, '#ffcf80', () => i ? .55 : .55 * (Math.floor(t() * 7) % 5 ? 1 : .1))}</Node>)}
    {puppet({ x: 0, y: 560, s: .42, pose: () => stand({ nod: .2 * S(t() * 1.3) }) })}</Node>{rainLayer(t, 60)}</Node>],
  // 6 · the groaning: they slide out of the alley, one paper layer at a time
  [GRN - .2, N0, (t, d) => <Node>{sky()}<Node {...cam(t, d, 1, 1.2, 0, -60)}>{skyline(31, 300, 0, 500, 1200, PAL.mid)}
    {paper(box(-260, -500, 380, 1200), '#0d0f1d', 6)}{glow(-70, 200, 700, '#7dffb0', .18)}{paper(box(-800, 640, 1600, 900), PAL.road, 7)}
    {[0, 1, 2, 3, 4].map(i => puppet({ x: () => lerp(-70, -300 + i * 150, ez(seg(t(), i * .6, i * .6 + 2.5))), y: 600 + i * 50, s: .55 + i * .08, dead: true, seed: i, pose: () => shamble(t() * .45 + hash(i)) }))}</Node>{rainLayer(t, 50)}</Node>],
  // 7 · rule one: the car alarm — he ducks behind it
  [N0, HUN - .1, (t, d) => { const on = () => t() + N0 >= AL, fl = () => (on() && Math.floor((t() + N0 - AL) * 4) % 2 === 0 ? 1 : 0);
    return <Node>{sky()}<Rect width={1600} height={2600} fill={'#ff5a2a'} opacity={() => .12 * fl()} /><Node {...cam(t, d, 1.05, 1.18, 0, -80)}>{skyline(37, 300, 0, 500, 1100, PAL.mid)}{paper(box(-800, 600, 1600, 900), PAL.road, 8)}
      <Node x={80} y={620}>{paper([[-300, -40], [-280, -150], [-140, -170], [-80, -260], [150, -260], [220, -160], [310, -140], [320, -40]], '#b5434e', 21)}{paper([[-60, -245], [130, -245], [180, -165], [-120, -165]], '#2c3b6e', 22)}
        <Circle x={-180} y={-30} size={110} fill={'#1a1820'} {...SH} /><Circle x={200} y={-30} size={110} fill={'#1a1820'} {...SH} />
        {glow(310, -110, 520, '#ffb040', () => .9 * fl())}{glow(-300, -110, 460, '#ff4030', () => .9 * fl())}</Node>
      {puppet({ x: -380, y: 640, s: .62, pose: () => (on() ? { ...sit, lean: .7, drop: 160 } : stand({ nod: .1 })) })}</Node>{rainLayer(t, 50)}</Node>; }],
  // 8 · hundreds turned at once: a field of paper heads flips from black backs to white eyes, front to back
  [HUN - .1, K0, (t, d) => <Node>{sky('#151a33', '#3a1e2a')}<Rect width={1600} height={2600} fill={'#ff5a2a'} opacity={() => .1 * (Math.floor(t() * 4) % 2)} /><Node {...cam(t, d, 1, 1.12, 0, 60)}>{skyline(41, -300, 0, 400, 800, PAL.far)}
    {Array.from({ length: 12 }, (_, r) => Array.from({ length: 7 + (r % 2) }, (_, i) => { const id = r * 31 + i, x = -560 + (i + .5 + .3 * hash(id)) / (7 + (r % 2)) * 1120, y = -260 + r * 100 + r * r * 3, sc = .5 + r * .1, t0 = .3 + (11 - r) * .12 + hash(id) * .3;
      return <Node x={x} y={y} scale={sc}>
        <Line points={rough([[-50, 60], [50, 60], [70, 220], [-70, 220]], id, 5)} closed fill={PAL.rag} {...SH} />
        <Node scale={() => [Math.abs(C(Math.PI * ez(seg(t(), t0, t0 + .25)))) * (1 + 0 * id), 1]}>
          <Circle size={[96, 108]} fill={() => (ez(seg(t(), t0, t0 + .25)) > .5 ? PAL.zom : '#1d1f2c')} {...SH} />
          <Node opacity={() => (ez(seg(t(), t0, t0 + .25)) > .5 ? 1 : 0)}><Circle x={-18} y={-6} size={18} fill={'#eef2e0'} /><Circle x={18} y={-6} size={18} fill={'#eef2e0'} /><Rect y={26} width={30} height={12} radius={4} fill={'#3a1a1a'} /></Node>
        </Node></Node>; })).flat()}</Node>{rainLayer(t, 50)}</Node>],
  // 9 · the chase, side on: three paper layers slide at three speeds
  [K0, K0 + kd, (t, d) => <Node>{sky()}{moon(300, -700, 140)}
    <Node x={() => -t() * 60}>{skyline(43, 100, 0, 400, 900, PAL.far, () => .2, -800, 2400)}</Node>
    <Node x={() => -t() * 260}>{skyline(47, 500, 0, 500, 1000, PAL.mid, () => .35, -800, 3600)}</Node>{paper(box(-800, 480, 1600, 900), PAL.road, 9)}
    {puppet({ x: 160, y: 560, s: .7, pose: () => run(t() * 1.6) })}
    {[0, 1, 2, 3, 4, 5].map(i => puppet({ x: () => -520 + i * 80 + 40 * S(t() + i), y: 560 + (i % 2) * 20, s: .62, dead: true, seed: i + 10, pose: () => run(t() * 1.15 + hash(i)) }))}
    <Node x={() => 900 - ((t() * 1700) % 2600)}>{paper(box(0, -1100, 90, 2400), '#090b16', 31)}</Node>{rainLayer(t, 50)}</Node>],
  // 10 · close on him running: hood, breath, paper strips of neon whipping past
  [K0 + kd, K0 + 2 * kd, (t, d) => <Node>{sky('#1a1638', '#2b1d44')}
    {Array.from({ length: 14 }, (_, i) => <Rect x={() => 900 - ((hash(i) * 2400 + t() * 2600) % 2400)} y={-900 + hash(i + 3) * 1800} width={300 + 300 * hash(i + 1)} height={14 + 24 * hash(i + 2)} fill={['#ff6fa0', '#5fe3d0', '#ffb45a'][i % 3]} opacity={.75} {...SH} />)}
    <Node y={() => 10 * S(t() * 18)} {...{}}>{puppet({ x: -60, y: 1400, s: 2.6, pose: () => ({ ...run(t() * 1.6), nod: -.15 }) })}</Node>{rainLayer(t, 60)}</Node>],
  // 11 · the horde, close and low, hands first
  [K0 + 2 * kd, K0 + 3 * kd, (t, d) => <Node>{sky()}<Node {...cam(t, d, 1, 1.25)}>{skyline(53, 100, 0, 500, 1100, PAL.mid)}{paper(box(-800, 200, 1600, 900), PAL.road, 10)}
    {[[-340, 700, 1.2, 0], [330, 760, 1.3, 1], [0, 960, 1.65, 2], [-200, 1150, 2.1, 3]].map(([x, y, s, i]) => puppet({ x, y, s, dir: x > 0 ? -1 : 1, dead: true, seed: i + 20, pose: () => shamble(t() * .7 + hash(i), 1.2) }))}</Node>{rainLayer(t, 60)}</Node>],
  // 12 · over his shoulder as he looks back: the street behind is full
  [K0 + 3 * kd, K1, (t, d) => <Node>{sky()}<Node {...cam(t, d, 1, 1.1)}>{skyline(59, -100, 0, 400, 900, PAL.far)}{paper(box(-800, -120, 1600, 1600), PAL.road, 11)}
    {Array.from({ length: 30 }, (_, i) => puppet({ x: -560 + (i % 8) * 150 + 40 * hash(i), y: () => -60 + Math.floor(i / 8) * 130 + t() * 30 * (1 + Math.floor(i / 8)), s: .32 + Math.floor(i / 8) * .1, dir: -1, dead: true, seed: i + 30, pose: () => shamble(t() + hash(i)) }))}
    {puppet({ x: 420, y: 1500, s: 3.2, dir: -1, pose: () => ({ ...run(t() * 1.5), nod: -.4 }) })}</Node>{rainLayer(t, 60)}</Node>],
  // 13 · rule two: the fire escape; he leaps for the ladder
  [K1, LEAP + 1.4, (t, d) => { const jt = LEAP - K1 + .3, J = () => ez(seg(t(), jt, jt + .7));
    return <Node>{sky()}<Node {...cam(t, d, 1, 1.08, 0, 120)}>{wallLayer()}{fireEscape(200, 560)}{paper(box(-800, 560, 1600, 900), PAL.road, 12)}
      {puppet({ x: () => (t() < jt ? -420 + t() * 120 : lerp(-420 + jt * 120, 300, J())), y: () => (t() < jt ? 600 : lerp(600, 240, J()) - S(J() * Math.PI) * 140), s: .6,
        pose: () => (t() < jt ? run(t() * 1.6) : { lean: 0, nod: 0, drop: 0, lN: [.2, -.2], lF: [-.2, -.5], aN: [-2.9, -3], aF: [-2.8, -3] }) })}
      {[0, 1, 2, 3, 4].map(i => puppet({ x: () => -620 + i * 80 + t() * 40, y: 600 + (i % 2) * 20, s: .56, dead: true, seed: i + 40, pose: () => shamble(t() * 1.3 + hash(i), 1.2) }))}</Node>{rainLayer(t, 50)}</Node>; }],
  // 14 · insert: a hand closes on his shoe; he kicks free
  [LEAP + 1.4, KICK + 1.1, (t, d) => { const g0 = GRAB - LEAP - 1.4, k0 = KICK - LEAP - 1.4, grab = () => ez(seg(t(), g0 - .5, g0)), kick = () => ez(seg(t(), k0, k0 + .2));
    return <Node>{sky('#232a4a', '#3a3152')}<Node {...shake(t, () => (kick() > 0 && kick() < 1 ? 1 : 0))}>
      {[-230, 230].map(x => <Rect x={x} width={40} height={2400} fill={'#0f1120'} {...SH} />)}{Array.from({ length: 9 }, (_, r) => <Rect y={-900 + r * 230} width={500} height={26} fill={'#0f1120'} {...SH} />)}
      <Node y={() => -kick() * 300}><Line points={[[0, -1200], [0, -260]]} lineWidth={150} stroke={PAL.jeans} lineCap={'round'} {...SH} />{paper([[-80, -280], [80, -290], [210, -220], [210, -150], [-80, -150]], '#141522', 33)}</Node>
      <Node y={() => lerp(1100, -100, grab()) + kick() * 500} rotation={-10}><Line points={[[-200, 1200], [0, 0]]} lineWidth={130} stroke={PAL.zom} lineCap={'round'} {...SH} />
        {[0, 1, 2, 3].map(f => <Line points={() => [[-40 + f * 26, -10], [-40 + f * 26 + C(-2.3 + f * .35 + grab() * .6) * 120, -10 + S(-2.3 + f * .35 + grab() * .6) * 120]]} lineWidth={30} stroke={PAL.zom} lineCap={'round'} {...SH} />)}</Node>
    </Node>{rainLayer(t, 40)}<Rect width={1600} height={2600} fill={'#fff'} opacity={() => Math.pow(1 - seg(t(), k0, k0 + .3), 3) * (t() > k0 ? 1 : 0)} /></Node>; }],
  // 15 · crane up the wall as he climbs; below, paper arms reach and fall short
  [KICK + 1.1, ROOF - .3, (t, d) => <Node>{sky()}<Node y={() => lerp(0, 2300, ez(t() / d))}>{wallLayer()}{fireEscape(200, 560)}{paper(box(-800, 560, 1600, 900), PAL.road, 13)}
    {puppet({ x: 330, y: () => lerp(220, -2100, ez(seg(t(), 0, d * .9))), s: .6, pose: () => ({ lean: 0, nod: 0, drop: 0, lN: [.6 * S(t() * 7), -.4], lF: [-.6 * S(t() * 7), -.6], aN: [-2.8 + .3 * S(t() * 7), -3], aF: [-2.8 - .3 * S(t() * 7), -3] }) })}
    {Array.from({ length: 12 }, (_, i) => puppet({ x: -560 + i * 100, y: 600 + (i % 3) * 18, s: .56, dir: i % 2 ? 1 : -1, dead: true, seed: i + 50, pose: () => ({ ...stand(), lean: .1, nod: -.5, aN: [-2.7 + .2 * S(t() * 3 + i), -3], aF: [-2.6, -2.9] }) }))}</Node>{rainLayer(t, 50)}</Node>],
  // 16 · the roof under a paper moon: the whole city below; he stands at the edge (Safe.)
  [ROOF - .3, G0, (t, d) => <Node>{sky('#1d2448', '#3a4a7a')}{moon(150, -420, 520)}<Node {...cam(t, d, 1.15, 1, 60, 0)}>{skyline(61, 420, 0, 200, 500, PAL.far, () => .45)}{skyline(67, 560, 0, 100, 300, PAL.mid, () => .35)}
    {paper(box(-800, 540, 1600, 900), '#141830', 14)}{puppet({ x: -240, y: 560, s: .6, pose: () => stand({ nod: -.1 }) })}</Node>{rainLayer(t, 30, .3)}</Node>],
  // 17 · 3 A M: rain on paper; he sits against the parapet
  [G0, FULL - .2, (t, d) => <Node>{sky('#141a30', '#232c4c')}<Node {...cam(t, d, 1, 1.1)}>{skyline(71, 260, 0, 300, 800, PAL.far)}{paper(box(-800, 300, 1600, 160), '#2b2542', 15)}{paper(box(-800, 460, 1600, 900), '#141830', 16)}
    {puppet({ x: 0, y: 860, s: 1.1, pose: () => sit })}</Node>{rainLayer(t, 120, .55)}<Rect width={1600} height={2600} fill={'#eef4ff'} opacity={() => { const d2 = t() + G0 - cue('night', 'Rain'); return d2 > 0 && d2 < .6 ? (Math.floor(d2 * 10) % 2 ? .6 : .15) : 0; }} /></Node>],
  // 18 · straight down: the street packed with paper heads
  [FULL - .2, KN - .1, (t, d) => <Node><Rect width={1600} height={2600} fill={PAL.road} /><Node {...cam(t, d, 1, 1.15, 0, 0)} rotation={() => 4 * ez(t() / d)}>
    {Array.from({ length: 90 }, (_, i) => <Node x={() => -480 + ((i * .618) % 1) * 960 + 8 * S(t() * 1.4 + i)} y={-950 + (i / 90) * 1900 + 30 * hash(i)}><Circle size={[78, 70]} fill={PAL.zom} {...SH} /><Circle x={-14} y={-4} size={12} fill={'#eef2e0'} /><Circle x={14} y={-4} size={12} fill={'#eef2e0'} /></Node>)}</Node>{rainLayer(t, 70)}</Node>],
  // 19 · the knock: the door shudders; his head turns
  [KN - .1, V0, (t, d) => { const kn = () => knocks(t(), [.4, 1.0, 1.6]);
    return <Node>{sky()}<Node {...cam(t, d, 1, 1.08)}><Node {...shake(t, kn)}>{skyline(73, 100, 0, 300, 700, PAL.far)}{paper(box(-800, 520, 1600, 900), '#141830', 17)}<Node x={200} y={540} scale={.75}>{doorHut({ knock: () => kn() * (Math.floor(t() * 30) % 2 ? 1 : -1), leak: () => .8 })}</Node>
      {puppet({ x: -320, y: 800, s: 1, pose: () => ({ ...sit, nod: t() > .5 ? -.2 : .5, lean: t() > .5 ? .05 : .25 }) })}</Node></Node>{rainLayer(t, 90)}</Node>; }],
  // 20 · the voice: push in; under the door, the light — and two feet standing in it
  [V0, PL + .3, (t, d) => <Node>{sky()}<Node {...cam(t, d, 1, 2.1, 300, -420)} y={() => lerp(300, 900, ez(t() / d))}>{paper(box(-800, 0, 1600, 900), '#141830', 18)}{doorHut({ leak: () => 1, bulb: () => (hash(Math.floor(t() * 10)) > .85 ? .2 : 1) })}
    {[-60, 40].map(x => <Rect x={() => x + 10 * S(t() * 2)} y={-4} width={50} height={9} fill={'#08080c'} />)}</Node>{rainLayer(t, 70)}</Node>],
  // 21 · his hand rises to the bolt — and stops
  [PL + .3, T0, (t, d) => <Node><Rect width={1600} height={2600} fill={'#7d88a8'} />{glow(0, -700, 1400, '#ffb060', .25)}{paper(box(-260, -260, 520, 110), '#aab0c2', 41)}{paper(box(-70, -310, 140, 210), '#dfe2ea', 42)}
    <Node x={() => lerp(-700, -220, ez(seg(t(), .2, d * .8)))} y={() => lerp(900, 100, ez(seg(t(), .2, d * .8)))} rotation={-35}>
      <Line points={[[0, 0], [-500, 700]]} lineWidth={170} stroke={PAL.jacket} lineCap={'round'} {...SH} /><Circle size={150} fill={PAL.skin} {...SH} />
      {[0, 1, 2, 3].map(f => <Line points={[[-40 + f * 28, -40], [-30 + f * 32, -170 + Math.abs(f - 1.5) * 20]]} lineWidth={38} stroke={PAL.skin} lineCap={'round'} {...SH} />)}</Node></Node>],
  // 22 · flash: her, behind the door — the sister, the pink bow, green paper, a bandage soaked red
  [T0, BIT + 2.4, (t, d) => <Node><Rect width={1600} height={2600} fill={'#4a0f16'} />{glow(0, -200, 1500, '#ff4030', .35)}<Node {...cam(t, d, 1.05, 1.15)}>
    {puppet({ x: 0, y: 1450, s: 2.3, dead: true, bow: true, band: true, seed: 3, pose: () => ({ ...shamble(t() * .3), aN: [1.7, 2.2] }) })}</Node>
    <Rect width={1600} height={2600} fill={'#fff'} opacity={() => Math.pow(1 - seg(t(), 0, .3), 3)} /></Node>],
  // 23 · the handle turns by itself; black on "door"
  [BIT + 2.4, END, (t, d) => { const t0 = DONT - BIT - 2.4;
    return <Node>{sky()}<Node scale={() => lerp(2.6, 3.1, ez(t() / d))} x={-280} y={1000}>{paper(box(-800, 0, 1600, 900), '#141830', 19)}{doorHut({ leak: () => 1, handle: () => .7 * ez(seg(t(), t0 - 1.6, t0 + .2)), bulb: () => (hash(Math.floor(t() * 10)) > .85 ? .2 : 1) })}</Node>
      {rainLayer(t, 60)}<Rect width={1600} height={2600} fill={'#000'} opacity={() => seg(t(), t0 + .9, t0 + 1.0)} /></Node>; }],
];
function wallLayer() { return <Node>{paper(box(-700, -3200, 1400, 3800), '#3b3358', 51)}{Array.from({ length: 14 }, (_, r) => [0, 1, 2, 3].map(c => <Rect x={-420 + c * 280} y={-3000 + r * 260} width={130} height={170} fill={hash(r * 7 + c) < .25 ? PAL.win : '#1c1830'} {...SH} />)).flat()}</Node>; }
function fireEscape(x: number, y: number) { return <Node x={x} y={y}>{[0, 1, 2, 3, 4, 5].map(k => <Node y={-520 - k * 520}><Rect width={520} height={16} fill={'#0f1120'} {...SH} /><Rect y={-110} width={520} height={8} fill={'#0f1120'} />{Array.from({ length: 9 }, (_, i) => <Rect x={-250 + i * 62} y={-55} width={6} height={110} fill={'#0f1120'} />)}</Node>)}
  {[150, 230].map(dx => <Rect x={dx} y={-340} width={10} height={360} fill={'#0f1120'} {...SH} />)}{Array.from({ length: 7 }, (_, r) => <Rect x={190} y={-200 - r * 50} width={80} height={6} fill={'#0f1120'} />)}</Node>; }

export default makeScene2D(function* (view) {
  view.fill('#0a0c18');
  const tSig = createSignal(0);
  for (const [s, e, build] of SHOTS) {
    const dur = e - s, lt = createSignal(0);
    const node = build(() => lt(), dur);
    view.add(node);
    view.add(<Img src={grain} width={1080} height={1920} opacity={.18} compositeOperation={'multiply'} />);
    yield* tween(dur, (v) => lt(v * dur));
    view.removeChildren();
  }
});
