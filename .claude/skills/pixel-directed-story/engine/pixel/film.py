"""Pixel film compositor: stages the pxl assets (out/) at 270x480 and pipes frames to ffmpeg at 4x
(nearest neighbour) = 1080x1920. Lighting is quantized to 6 levels so it stays pixel-art.
usage: python film.py <timeline.json> <out.mp4> [t ...]   (with times: writes stills only)"""
import json, math, subprocess, sys
import numpy as np
from PIL import Image

W, H, FPS, SC = 270, 480, 30, 4
OUT = 'out'
TL = json.load(open(sys.argv[1])); CH = {c['name']: c for c in TL['chapters']}
cue = lambda ch, w: next(q['start'] for q in CH[ch]['cues'] if w in q['text'])
end = lambda ch: CH[ch]['start'] + CH[ch]['duration']
clamp = lambda x, a=0., b=1.: max(a, min(b, x))
seg = lambda t, a, b: clamp((t - a) / (b - a))
ss = lambda k: k * k * (3 - 2 * k)
lerp = lambda a, b, k: a + (b - a) * k


def load(path):
    return np.asarray(Image.open(path).convert('RGBA'), np.float32) / 255.0


def anim(name):
    strip = load(f'{OUT}/anims/{name}.png'); meta = json.load(open(f'{OUT}/anims/{name}.json'))
    fr = meta['frames']; fr = list(fr.values()) if isinstance(fr, dict) else fr
    out = []
    for f in fr:
        r = f['frame']; out.append((strip[r['y']:r['y'] + r['h'], r['x']:r['x'] + r['w']], f.get('duration', 100) / 1000))
    return out


A = {n: anim(n) for n in ['arjun_walk', 'arjun_walk_phone', 'arjun_run', 'arjun_wade', 'arjun_cower', 'ghost_float', 'ghost_reach', 'river', 'bird']}
S = {n: load(f'{OUT}/sprites/{n}.png') for n in ['arjun_torch', 'arjun_key', 'arjun_face', 'ghost_face', 'prints', 'truck', 'key_glow', 'camera', 'banyan']}
B = {n: load(f'{OUT}/scenes/{n}.png') for n in ['far', 'mid', 'ground', 'front', 'sky_night', 'sky_dawn', 'road']}


def frame_of(name, t):
    fr = A[name]; total = sum(d for _, d in fr); u = t % total
    for img, d in fr:
        if u < d: return img
        u -= d
    return fr[-1][0]


def blit(dst, img, x, y, flip=False, alpha=1.0, scale=1):
    if flip: img = img[:, ::-1]
    if scale != 1: img = np.repeat(np.repeat(img, scale, 0), scale, 1)
    h, w = img.shape[:2]; x, y = int(round(x)), int(round(y))
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, dst.shape[1]), min(y + h, dst.shape[0])
    if x0 >= x1 or y0 >= y1: return
    s = img[y0 - y:y1 - y, x0 - x:x1 - x]; a = s[..., 3:4] * alpha
    dst[y0:y1, x0:x1, :3] = dst[y0:y1, x0:x1, :3] * (1 - a) + s[..., :3] * a


def layer(dst, img, ox, oy=0, alpha=1.0):          # horizontally tiling parallax layer
    w = img.shape[1]; ox = ox % w
    blit(dst, img, -ox, oy, alpha=alpha); blit(dst, img, -ox + w, oy, alpha=alpha)


def dissolve(img, k, seed=7):                      # pixel dissolve: pixels vanish by a fixed random order
    rng = np.random.default_rng(seed); m = rng.random(img.shape[:2]) > k
    out = img.copy(); out[..., 3] *= m; return out


YY, XX = np.mgrid[0:H, 0:W]


def lights(base, L, amb):
    """base * (amb + sum of quantized radial lights). L: [(x, y, r, intensity, (r,g,b))]."""
    acc = np.zeros((H, W, 3), np.float32) + np.array(amb, np.float32)
    for x, y, r, I, col in L:
        d = np.sqrt((XX - x) ** 2 + (YY - y) ** 2) / r
        v = np.clip(1 - d, 0, 1) ** 1.5 * I
        v = np.floor(v * 6) / 6                              # stepped falloff = pixel-art light pools
        acc += v[..., None] * np.array(col, np.float32)
    return np.clip(base * acc, 0, 1)


CAM = {}


def scene(t):
    CAM.update(x=135, y=240, z=1)
    f = np.zeros((H, W, 3), np.float32)
    L, amb = [], (.16, .18, .3)
    MOON = (205, 70, 260, .5, (.7, .8, 1.0))
    torch = lambda x, y, I=1.0: L.append((x, y, 90, 1.1 * I * (1 + .05 * math.sin(t * 31)), (1.0, .82, .55)))
    glow = lambda x, y, I=1.0: L.append((x, y, 70, .9 * I * (1 + .06 * math.sin(t * 7)), (.6, .85, 1.0)))
    ground = 300
    def world(scroll, dawn=0.0):
        blit(f, B['sky_dawn'] if dawn > .5 else B['sky_night'], 0, 0)
        layer(f, B['far'], scroll * .3); layer(f, B['mid'], scroll * .6); layer(f, B['ground'], scroll)

    if t < end('hook'):                                       # HOOK: his face, terrified; her face behind
        k = seg(t, 0, end('hook'))
        world(0)
        blit(f, S['ghost_face'], 100 - 8 * k, 20 - 6 * k, scale=3, alpha=ss(seg(t, .4, 2.2)))
        blit(f, S['arjun_face'], -24, 150, scale=3)
        torch(150, 330, 1.6); L.append((90, 300, 150, .9, (1, .8, .6))); glow(200, 130, 1.4 * ss(seg(t, .4, 2.2))); amb = (.2, .2, .3)
    elif t < end('lost'):                                     # LOST: dusk walk; phone dies; the jungle goes quiet
        u = seg(t, CH['lost']['start'], end('lost')); died = cue('lost', 'phone died')
        world(u * 260)
        blit(f, frame_of('arjun_walk_phone' if t < died + .5 else 'arjun_walk', t), 110, ground - 46)
        dusk = 1 - ss(seg(t, CH['lost']['start'], cue('lost', 'went silent') + 1.5))
        amb = (lerp(.16, 1.0, dusk), lerp(.18, .72, dusk), lerp(.3, .55, dusk))
        if t >= died + .5: torch(140, ground - 26, .8)
        L.append(MOON); CAM.update(x=124, y=ground + 6, z=2)
    elif t < end('appears'):                                  # APPEARS: humming; footprints; her far off
        fp, late = cue('appears', 'Footprints'), end('appears') - 5
        world(260)
        blit(f, S['prints'], 150, ground + 4)
        blit(f, S['arjun_torch'], 80, ground - 46)
        torch(160 + 30 * math.sin(t * .8), ground - 10, 1.1); L.append(MOON); L.append((180, ground + 4, 40, 1.2, (1, .85, .6)))
        if t > late:
            a = ss(seg(t, late, late + 1.5)); blit(f, frame_of('ghost_float', t), 225, ground - 62, alpha=a); glow(240, ground - 30, a)
        CAM.update(x=150, y=ground + 6, z=2)
        if fp + .1 <= t < late: CAM.update(x=180, y=ground + 20, z=3)          # the backward footprints
        if t >= late: CAM.update(x=170, y=ground + 6, z=2)
    elif t < end('chase'):                                    # CHASE: running; she glides closer
        u = seg(t, CH['chase']['start'], end('chase')); d = (t - CH['chase']['start']) * 150
        world(260 + d)
        gap = lerp(170, 60, ss(u))
        blit(f, frame_of('arjun_run', t), 70, ground - 46)
        blit(f, frame_of('ghost_reach', t), 70 + gap, ground - 64 + 2 * math.sin(t * 3))
        layer(f, B['front'], 260 + d * 1.4, -20)
        torch(105, ground - 26, 1.2); glow(85 + gap, ground - 30); L.append(MOON)
        CAM.update(x=min(135 + gap * .4, 200), y=ground + 6, z=2)
    elif t < end('river'):                                    # RIVER: dives in; she stops at the bank; she watches
        dv, st = cue('river', 'dove'), cue('river', 'stopped')
        world(520)
        blit(f, frame_of('river', t), 0, ground - 4)
        x = lerp(20, 120, seg(t, CH['river']['start'], dv)) if t < dv else lerp(120, 205, ss(seg(t, dv, st)))
        if t < dv: blit(f, frame_of('arjun_run', t), x, ground - 46)
        else:
            img = frame_of('arjun_wade', t) if x < 200 else S['arjun_torch']; dip = 18 if x < 200 else 0
            blit(f, img[:img.shape[0] - dip] if dip else img, x, ground - 46 + dip, flip=t > st + 1)
        gx = min(40, lerp(-40, 40, seg(t, CH['river']['start'], dv + 1)))
        blit(f, frame_of('ghost_float', t), gx, ground - 64, flip=True)
        torch(x + 30, ground - 26); glow(gx + 15, ground - 30); L.append(MOON)
        L.append((140, ground + 20, 120, .25, (.6, .8, 1)))
        CAM.update(x=clamp(x + 10, 70, 200), y=ground + 6, z=2)
        if t >= st: CAM.update(x=135, y=ground - 30, z=1)
        if t >= cue('river', 'watched'): CAM.update(x=gx + 15, y=ground - 10, z=3)
    elif t < end('banyan'):                                   # BANYAN: trapped; she rises; iron; she bursts into pixels
        rise, raised, scream = cue('banyan', 'She rose'), cue('banyan', 'He raised'), cue('banyan', 'She screamed') + .3
        world(780)
        blit(f, S['banyan'], 20, ground - 330)
        up = t >= raised + .3
        ax = lerp(200, 130, ss(seg(t, CH['banyan']['start'], cue('banyan', 'roots trapped') + 1)))
        blit(f, S['arjun_key'] if up else frame_of('arjun_cower', t), ax, ground - 46, flip=True)
        rk = ss(seg(t, rise - .5, rise + 1.2)); gk = ss(seg(t, scream, scream + 1.6))
        g = frame_of('ghost_reach', t); g = dissolve(g, gk) if gk > 0 else g
        cut = int(g.shape[0] * (1 - rk))
        if rk > 0: blit(f, g[:g.shape[0] - cut] if cut else g, lerp(40, 85, ss(seg(t, rise, rise + 2))) - gk * 20, ground - 64 + cut - gk * 30)
        if gk > 0:                                            # her pixels scatter upward
            rng = np.random.default_rng(3)
            for p in range(160):
                px_, py_ = 95 + rng.normal(0, 10), ground - 40 + rng.normal(0, 18)
                vx, vy = rng.normal(0, 30), -abs(rng.normal(40, 25))
                tt = t - scream
                if 0 < tt < 2.5:
                    X, Y = int(px_ + vx * tt), int(py_ + vy * tt)
                    if 0 <= X < W and 0 <= Y < H: f[Y, X] = (.85, .92, 1.0)
        if up: blit(f, S['key_glow'], ax + 2, ground - 64)
        if rk > 0 and gk < 1: glow(100, ground - 32, rk * (1 - gk))
        if up: L.append((ax + 8, ground - 58, 120, .3 + 1.4 * ss(seg(t, raised + .3, scream)) * (1 - .6 * seg(t, scream + 1, scream + 3)), (1, .62, .3)))
        else: torch(ax + 10, ground - 26, .8)
        L.append(MOON)
        CAM.update(x=clamp((ax + 70) / 2 + 30, 68, 202), y=ground + 6, z=2)
        if rise <= t < scream + .3: CAM.update(x=clamp((ax + 90) / 2 + 20, 45, 225), y=ground - 20, z=3)
        flash = max(0, 1 - abs(t - scream) * 6)
        if flash > 0: amb = tuple(a + flash * 2 for a in amb)
    elif t < end('dawn'):                                     # DAWN: sunrise, birds, the road, the truck
        u = seg(t, CH['dawn']['start'], end('dawn')); bird = cue('dawn', 'bird sang')
        sun = ss(seg(t, bird - .6, bird + 3))
        world(900 + u * 120, dawn=1 if sun > .3 else 0)
        blit(f, B['road'], 0, ground + 10)
        blit(f, frame_of('arjun_walk', t), lerp(40, 150, ss(u)), ground - 46)
        blit(f, S['truck'], lerp(-80, 170, ss(seg(u, .55, .95))), ground)
        for k in range(6):
            bt = t - bird - k * .35
            if bt > 0: blit(f, frame_of('bird', t + k), -10 + bt * 45 + k * 14, 140 + k * 9 + 6 * math.sin(bt * 3 + k))
        amb = (lerp(.16, .95, sun), lerp(.18, .8, sun), lerp(.3, .68, sun))
        L.append((135, 250, 300, .5 * sun, (1, .75, .45)))
        CAM.update(x=clamp(lerp(40, 150, ss(u)) + 14, 68, 202), y=ground + 6, z=2)
        if u > .6: CAM.update(x=135, y=ground - 40, z=1)
    else:                                                     # TWIST: camera roll; the last photo; she looks back
        last = cue('twist', 'taken this morning'); photos = [cue('twist', 'scrolled') + 1, cue('twist', 'every photo'), cue('twist', 'every photo') + .9, cue('twist', 'last photo')]
        ph = sum(t >= p for p in photos) - 1
        f[:] = (.05, .05, .08)
        cam = S['camera']; cx, cy = 15, 140
        blit(f, cam, cx, cy, scale=2)
        win = np.zeros((136, 168, 3), np.float32) + (.2, .25, .4)
        mini = np.zeros((H, W, 4), np.float32)
        if ph < 3:
            blit(win, B['mid'], -ph * 90, -60); blit(win, frame_of('ghost_float', 0), 100 - ph * 20, 52, flip=True)
        else:
            win[:] = (.95, .75, .55); blit(win, B['road'], 0, 80); blit(win, S['truck'], 20, 66); blit(win, frame_of('ghost_float', t), 110, 44 - ss(seg(t, last, last + 1)) * 4, flip=True)
        f[cy + 18:cy + 18 + 136, cx + 18:cx + 18 + 168] = win
        if t > last + 1.2:                                    # her face fills the frame, slowly
            k = ss(seg(t, last + 1.2, last + 3.5))
            blit(f, S['ghost_face'], 135 - 72 * (1 + k), 90 - 40 * k, scale=2 + int(k > .5), alpha=k)
        amb = (.9, .88, .85) if t < last else (lerp(.9, .25, seg(t, last, last + 1)),) * 3
        L.append((135, 240, 160, .4, (1, .9, .7)))
    img = lights(f, L, amb)
    z = CAM['z']
    if z == 1: return img
    w, h = W // z, H // z
    x0 = int(clamp(round(CAM['x'] - w / 2), 0, W - w)); y0 = int(clamp(round(CAM['y'] - h * .62), 0, H - h))
    return np.repeat(np.repeat(img[y0:y0 + h, x0:x0 + w], z, 0), z, 1)[:H, :W]


def to8(img): return (np.clip(img, 0, 1) * 255).astype(np.uint8)


if __name__ == '__main__':
    out = sys.argv[2]
    if len(sys.argv) > 3:
        for ts in sys.argv[3:]:
            Image.fromarray(to8(scene(float(ts)))).resize((W * SC, H * SC), Image.NEAREST).save(f'{out}_{ts}.png')
        sys.exit()
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-vf', f'scale={W * SC}:{H * SC}:flags=neighbor', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    n = int(TL['duration'] * FPS)
    for i in range(n):
        ff.stdin.write(to8(scene(i / FPS)).tobytes())
        if i % 300 == 0: print(i, '/', n, flush=True)
    ff.stdin.close(); ff.wait(); print('done', out)
