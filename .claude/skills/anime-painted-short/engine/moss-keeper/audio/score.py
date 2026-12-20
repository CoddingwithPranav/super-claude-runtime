"""The Moss Keeper — score and sound effects, all synthesised and seeded (same file every run).
Writes audio/music.wav, audio/sfx.wav and audio/mix.wav (48 kHz stereo).
Cue times follow the picture's cuts (film.js / shotsA.js / shotsB.js)."""
import wave
import numpy as np
from scipy import signal

SR = 48000
DUR = 80.7
N = int(DUR * SR)
rng = np.random.default_rng(1935)

def T(d): return np.arange(int(d * SR)) / SR
def lp(x, hz, o=4): return signal.sosfilt(signal.butter(o, hz, 'low', fs=SR, output='sos'), x)
def hp(x, hz, o=4): return signal.sosfilt(signal.butter(o, hz, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi, o=4): return signal.sosfilt(signal.butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def adsr(n, a, d, s, r):
    e = np.full(n, s, float); ai, di, ri = int(a * SR), int(d * SR), int(r * SR)
    ai = min(ai, n); e[:ai] = np.linspace(0, 1, ai) if ai else 1
    e[ai:ai + di] = np.linspace(1, s, len(e[ai:ai + di]))
    if ri: e[-ri:] *= np.linspace(1, 0, min(ri, n))
    return e
def midi(m): return 440 * 2 ** ((m - 69) / 12)

class Bus:
    def __init__(self): self.x = np.zeros((N, 2))
    def add(self, sig, at, gain=1.0, pan=0.0):
        i = int(at * SR)
        if i >= N: return
        sig = np.asarray(sig, float)
        if sig.ndim == 1: sig = np.stack([sig * np.sqrt(0.5 * (1 - pan)), sig * np.sqrt(0.5 * (1 + pan))], 1)
        j = min(N, i + len(sig)); self.x[i:j] += sig[: j - i] * gain

def reverb(x, secs=2.6, wet=0.3, seed=3):
    r = np.random.default_rng(seed); n = int(secs * SR)
    out = np.zeros_like(x)
    for c in range(2):
        ir = r.standard_normal(n) * np.exp(-np.linspace(0, 6.5, n)); ir = lp(ir, 6000); ir /= np.sqrt((ir ** 2).sum())
        out[:, c] = signal.fftconvolve(x[:, c], ir)[: len(x)]
    return x * (1 - wet) + out * wet * 2.2

# ---------------- instruments ----------------
def harp(m, d=1.6):
    t = T(d); f = midi(m)
    x = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (2.4 + k * 1.6)) / k ** 1.3 for k in range(1, 7))
    return x * (1 - np.exp(-t * 400))
def flute(m, d, vib=0.006):
    t = T(d); f = midi(m) * (1 + vib * np.sin(2 * np.pi * 5.2 * t) * np.clip(t / 0.4, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
    breath = bp(rng.standard_normal(len(t)), midi(m) * 0.9, min(midi(m) * 3, 9000)) * 0.08
    return (x + breath) * adsr(len(t), 0.09, 0.2, 0.8, min(0.3, d * 0.4))
def pad(ms, d, cutoff=1400, a=0.9):
    t = T(d); x = np.zeros(len(t))
    for m in ms:
        for det in (-0.07, 0.0, 0.08):
            f = midi(m + det * 0.1) * (1 + det * 0.004)
            x += signal.sawtooth(2 * np.pi * f * t + rng.uniform(0, 6.28))
    x = lp(x / (len(ms) * 3), cutoff, 2)
    return x * adsr(len(t), a, 0.3, 0.85, min(1.0, d * 0.4))
def horn(ms, d):
    t = T(d); x = np.zeros(len(t))
    for m in ms: x += signal.sawtooth(2 * np.pi * midi(m) * t) + 0.5 * signal.square(2 * np.pi * midi(m) * t, 0.4)
    env = adsr(len(t), 0.25, 0.4, 0.8, 0.5)
    return lp(x / len(ms), 900, 2) * env
def timp(m=38, d=2.2, hard=1.0):
    t = T(d); f = midi(m) * (1 + 0.08 * np.exp(-t * 20))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) + 0.4 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * np.exp(-t * 4)
    x += lp(rng.standard_normal(len(t)), 900) * np.exp(-t * 30) * 0.6 * hard
    return x
def cymbal_swell(d):
    t = T(d); x = hp(rng.standard_normal(len(t)), 4000) * (t / d) ** 2.2
    return x
def crash(d=4.0):
    t = T(d); return hp(rng.standard_normal(len(t)), 3000) * np.exp(-t * 1.1) * (1 - np.exp(-t * 300))
def strings_ost(m, d):
    t = T(d); f = midi(m); x = signal.sawtooth(2 * np.pi * f * t) + signal.sawtooth(2 * np.pi * f * 1.003 * t)
    return lp(x, 2400, 2) * adsr(len(t), 0.01, 0.05, 0.6, 0.04)

# ---------------- the score ----------------
music = Bus()
BAR = 2.7  # one chord per bar in the opening, matching the reference's pad swells
D, Bm, G, A, Em = [50, 54, 57], [47, 50, 54], [43, 47, 50], [45, 49, 52], [40, 43, 47]
prog = [D, Bm, G, A]
# A: 0–28 s — harp arpeggios and string pads; the flute enters with the forest (6.25 s)
for b in range(10):
    t0 = 0.6 + b * BAR; ch = prog[b % 4]
    music.add(pad([m + 12 for m in ch] + [ch[0]], BAR + 1.2, 1100), t0, 0.32)
    arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24, ch[2] + 12, ch[1] + 12, ch[0] + 24, ch[1] + 24]
    for k, m in enumerate(arp): music.add(harp(m), t0 + k * BAR / 8, 0.16 + 0.04 * (k == 0), pan=-0.3 + 0.6 * (k % 2))
mel = [  # (bar offset in eighths, midi, eighths) — D major pentatonic, rising
    (0, 74, 3), (3, 76, 1), (4, 78, 4), (8, 81, 3), (11, 78, 1), (12, 76, 4), (16, 74, 2), (18, 71, 2), (20, 74, 4), (24, 76, 6), (30, 74, 2),
    (32, 78, 3), (35, 81, 1), (36, 83, 4), (40, 81, 2), (42, 78, 2), (44, 76, 4), (48, 78, 3), (51, 76, 1), (52, 74, 8)]
for o, m, l in mel: music.add(flute(m, l * BAR / 8 + 0.12), 6.25 + o * BAR / 8, 0.22, pan=0.1)
# B: 28–40 s — the stirring: low drone, minor colour, soft heartbeat timpani
music.add(pad([38, 45, 50], 13.5, 500, a=2.5), 27.4, 0.5)
music.add(pad([59, 62, 66], 6.0, 900, a=2.0), 30.5, 0.18)
music.add(pad([55, 59, 64], 6.0, 900, a=1.5), 34.4, 0.2)
for k, t0 in enumerate(np.arange(30.5, 37.5, 1.35)): music.add(timp(38, 1.6, 0.4), t0, 0.22 + 0.05 * k)
# C: 37.5–57 s — the rise: ostinato strings, timpani on the bar, horns swelling
beat = 0.5
for b in range(39):
    t0 = 37.5 + b * beat; ch = [D, D, G, A][(b // 8) % 4]
    for k in range(4): music.add(strings_ost(ch[k % 3] + 12 + (12 if b > 24 else 0), beat / 4), t0 + k * beat / 4, 0.07 + 0.003 * b, pan=(-0.4 if k % 2 else 0.4))
    if b % 4 == 0: music.add(timp(38 if (b // 4) % 2 == 0 else 45, 2.0, 1.0), t0, 0.5)
for k, (t0, ch) in enumerate([(39.0, D), (43.0, G), (47.0, A), (48.5, Bm), (50.5, G), (52.5, A), (54.75, A)]):
    music.add(horn([m + 12 for m in ch], 2.6), t0, 0.12 + 0.02 * k)
music.add(pad([50, 57, 62, 66], 9.0, 1500, a=4), 48.5, 0.3)
music.add(cymbal_swell(2.5), 54.75, 0.18)
# D: 57.25–64.7 s — climax: full chord, crashes on the shockwave and the lift-off
for t0, ch, l in [(57.25, D, 3.2), (60.42, A, 1.0), (61.42, D, 3.4)]:
    music.add(horn([m + 12 for m in ch] + [ch[0] + 24], l + 0.5), t0, 0.28)
    music.add(pad([ch[0] - 12] + [m + 12 for m in ch] + [m + 24 for m in ch], l + 1.2, 2600, a=0.05), t0, 0.35)
    music.add(timp(38, 2.5, 1.2), t0, 0.7); music.add(crash(4), t0, 0.22)
for k in range(16): music.add(timp(38, 0.6, 0.6), 59.9 + k * 0.032, 0.18 + 0.02 * k)  # roll into lift-off
music.add(cymbal_swell(1.4), 59.9, 0.2)
# E: 64.7–80 s — the theme, above the clouds, then home
theme = [(0, 74, 2), (2, 76, 2), (4, 78, 4), (8, 81, 4), (12, 83, 2), (14, 81, 2), (16, 78, 6), (22, 76, 2), (24, 78, 4), (28, 74, 8)]
tb = 0.42
for o, m, l in theme:
    music.add(flute(m, l * tb + 0.15, 0.008), 64.9 + o * tb, 0.26)
    music.add(flute(m - 12, l * tb + 0.15, 0.004), 64.9 + o * tb, 0.12, pan=-0.3)
for k, ch in enumerate([D, A, Bm, G, D]):
    music.add(pad([m + 12 for m in ch] + [ch[0]], 3.6, 1800, a=0.6), 64.67 + k * 3.36, 0.3)
    music.add(horn([m + 12 for m in ch], 3.0), 64.67 + k * 3.36, 0.08)
for b in range(4):
    t0 = 71.5 + b * BAR; ch = [G, A, D, D][b]
    music.add(pad([m + 12 for m in ch], BAR + 1.5, 1000), t0, 0.26 * (1 if b < 3 else 0.8))
    for k, m in enumerate([ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24]): music.add(harp(m, 2.2), t0 + k * BAR / 4, 0.14, pan=-0.3 + 0.2 * k)
music.add(harp(74, 3.5), 79.2, 0.12); music.add(harp(81, 3.5), 79.35, 0.1)

# ---------------- sound effects ----------------
fx = Bus()
def chirp(f0=3800, f1=5200, d=0.08, warb=0):
    t = T(d); f = np.linspace(f0, f1, len(t)) + warb * np.sin(2 * np.pi * 40 * t)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2
def song(n=5, base=3600):
    x = [];
    for i in range(n):
        f0 = base * rng.uniform(0.85, 1.2); x.append(chirp(f0, f0 * rng.uniform(1.1, 1.5), rng.uniform(0.05, 0.12), rng.uniform(0, 300))); x.append(np.zeros(int(rng.uniform(0.03, 0.09) * SR)))
    return np.concatenate(x)
def flutter(d=0.6, rate=18):
    t = T(d); am = (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * rate * t))) * np.exp(-t * 2)
    return bp(rng.standard_normal(len(t)), 400, 3000) * am
def rumble(d, lo=30, hi=140):
    return lp(hp(np.cumsum(rng.standard_normal(int(d * SR))) * 0.02, lo, 2), hi)
def thud(d=1.4, f=48):
    t = T(d); return np.sin(2 * np.pi * f * t * (1 + 0.5 * np.exp(-t * 12))) * np.exp(-t * 4) + lp(rng.standard_normal(len(t)), 300) * np.exp(-t * 14) * 0.5
def crumble(d=1.5, density=60):
    x = np.zeros(int(d * SR))
    for _ in range(int(density * d)):
        i = rng.integers(0, len(x) - 3000); g = rng.uniform(0.2, 1) * np.exp(-np.arange(3000) / rng.uniform(150, 700))
        x[i:i + 3000] += bp(rng.standard_normal(3000), rng.uniform(300, 1500), rng.uniform(2500, 7000)) * g
    return x * np.linspace(1, 0.3, len(x))
def servo(d, f0, f1):
    t = T(d); f = np.linspace(f0, f1, len(t)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = signal.sawtooth(ph) * 0.4 + np.sin(ph * 2) * 0.3 + bp(rng.standard_normal(len(t)), 800, 3000) * 0.15
    return lp(x, 2500) * adsr(len(t), 0.15, 0.1, 0.9, 0.3)
def hum(d, f0, f1):
    t = T(d); f = np.geomspace(f0, f1, len(t)); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph) + 0.05 * signal.square(ph * 2)) * adsr(len(t), 1.2, 0.1, 1.0, 0.8)
def whoosh(d, f0, f1, peak=0.5):
    t = T(d); x = rng.standard_normal(len(t)); out = np.zeros(len(t)); step = 2048
    for i in range(0, len(t), step):
        k = i / len(t); fc = f0 * (f1 / f0) ** k; seg = x[max(0, i - 4096):i + step]; y = bp(seg, fc * 0.6, min(fc * 1.6, 20000))
        out[i:i + step] = y[-len(out[i:i + step]):]
    env = np.where(t / d < peak, (t / d / peak) ** 2, ((1 - t / d) / (1 - peak)) ** 1.5)
    return out * env
def roar(d, cutoff=700):
    t = T(d); x = lp(rng.standard_normal(len(t)), cutoff) + 0.3 * crumble(d, 120)[: len(t)] * 0.3
    return x * (1 + 0.25 * np.sin(2 * np.pi * 9 * t) * rng.uniform(0.5, 1))
def ignite():
    t = T(1.2); return lp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 3) * (1 - np.exp(-t * 60)) + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 6) * 0.6
def boom(d=5.0):
    t = T(d); sub = np.sin(2 * np.pi * 36 * t * (1 + np.exp(-t * 5))) * np.exp(-t * 1.2)
    return sub + lp(rng.standard_normal(len(t)), 1800) * np.exp(-t * 1.8) * 0.8
def wind(d, lo=200, hi=1600):
    t = T(d); g = 0.6 + 0.4 * np.sin(2 * np.pi * 0.18 * t + 1) * np.sin(2 * np.pi * 0.07 * t)
    return bp(rng.standard_normal(len(t)), lo, hi, 2) * g
def rustle(d):
    return hp(crumble(d, 30), 2000) * 0.6

# ambience: a quiet forest bed under everything on the ground
fx.add(wind(37.5, 150, 900), 0, 0.05); fx.add(wind(10.0, 150, 900), 70.67, 0.06)
for t0 in [1.8, 3.6, 7.0, 9.3, 11.1, 20.0, 22.4, 27.0, 72.0, 73.6, 76.8, 78.4]: fx.add(song(rng.integers(3, 7), rng.uniform(3000, 4600)), t0, 0.05, pan=rng.uniform(-0.8, 0.8))
for t0 in [7.5, 10.2, 21.5]: fx.add(rustle(1.5), t0, 0.05, pan=rng.uniform(-0.6, 0.6))
# shot 2: the bluebird arrives (flies in 12.5–14.5, lands, hops at 15.5 and 16.7)
fx.add(flutter(1.6, 22), 12.6, 0.3, pan=0.6); fx.add(flutter(0.3, 26), 14.4, 0.35)
for t0 in [14.9, 15.55, 16.75, 17.4]: fx.add(song(2, 4800), t0, 0.22, pan=0.1)
# shot 3: the sun on the face — a soft metallic tick as it warms
for t0 in [20.3, 22.8]: fx.add(chirp(900, 600, 0.05) * 0.5, t0, 0.12)
# shot 4: the lamp kindles — clunk, rising hum
fx.add(thud(0.8, 90), 25.5, 0.35); fx.add(hum(5.4, 55, 110), 25.6, 0.22); fx.add(hum(5.4, 220, 440) * 0.3, 25.6, 0.1)
# shots 5–7: the ground trembles, the bird flees, the flock lifts
fx.add(rumble(7.5), 30.4, 0.9); fx.add(crumble(3.0, 25), 31.0, 0.12)
for t0 in [31.2, 32.6, 34.0]: fx.add(servo(0.9, 70, 45), t0, 0.12)
fx.add(song(4, 5200), 33.05, 0.3); fx.add(flutter(1.0, 24), 33.55, 0.45, pan=-0.3); fx.add(crumble(1.5, 60), 33.4, 0.2)
for k in range(40): fx.add(flutter(rng.uniform(0.4, 1.0), rng.uniform(16, 28)), 34.75 + rng.uniform(0, 1.6), 0.07, pan=rng.uniform(-1, 1))
for k in range(12): fx.add(song(2, rng.uniform(3000, 5000)), 34.9 + rng.uniform(0, 2.2), 0.06, pan=rng.uniform(-1, 1))
# shot 8: the giant rises — rumble, stone grinding, arm servos, thuds, debris
fx.add(rumble(11, 25, 160), 37.5, 1.2)
fx.add(crumble(4.0, 90), 39.0, 0.35); fx.add(crumble(4.0, 70), 42.0, 0.3)
fx.add(servo(4.0, 60, 95), 39.7, 0.2); fx.add(servo(4.0, 64, 100), 39.8, 0.15, pan=0.4)
for t0, g in [(39.0, 0.8), (42.0, 0.7), (44.4, 0.6), (46.4, 0.55)]: fx.add(thud(1.6, 44), t0, g)
for t0 in [41.0, 43.3]: fx.add(whoosh(1.0, 300, 900, 0.4), t0, 0.12)
# shot 9: the head lifts, the eyes light
fx.add(servo(2.0, 80, 140), 48.8, 0.22); fx.add(hum(1.8, 180, 360), 50.1, 0.18); fx.add(chirp(1800, 2600, 0.4) * 0.4, 50.1, 0.08)
fx.add(crumble(2.5, 40), 48.6, 0.2)
# shot 10: looking up — the wind through the canopy
fx.add(whoosh(2.4, 300, 2200, 0.6), 52.5, 0.22); fx.add(rustle(2.3), 52.5, 0.12)
# shot 11: the thrusters ignite one by one, then roar
for i in range(6): fx.add(ignite(), 54.75 + 0.3 + i * 0.18, 0.35, pan=-0.5 + i * 0.1)
fx.add(roar(2.6, 600) * np.linspace(0.2, 1, int(2.6 * SR)), 54.9, 0.25)
# shot 12: the shockwave
fx.add(boom(5.0), 57.65, 0.95); fx.add(whoosh(2.4, 200, 4000, 0.15), 57.65, 0.3); fx.add(rustle(3.0), 57.8, 0.25)
# shots 13–15: lift-off, the blast, the ascent
fx.add(roar(3.0, 900) * np.linspace(0.6, 1, int(3.0 * SR)), 60.42, 0.55)
fx.add(boom(4.0), 61.42, 0.9); fx.add(crumble(2.5, 150), 61.42, 0.4)
fx.add(roar(2.3, 700) * np.linspace(1, 0.15, int(2.3 * SR)) ** 1.5, 62.83, 0.45); fx.add(whoosh(1.8, 3000, 400, 0.1), 62.83, 0.25)
# shot 16: above the clouds — high wind, a pass, the engines fading off
fx.add(wind(6.2, 300, 2400), 64.6, 0.18); fx.add(whoosh(2.0, 400, 1800, 0.35), 64.9, 0.3); fx.add(roar(6.0, 500) * np.linspace(0.6, 0, int(6 * SR)), 64.67, 0.25)
# shot 17: home — leaves, the far trail, the bird returns (lands ~77.1 s, hops 78.1 s)
fx.add(rustle(4.0), 71.0, 0.06); fx.add(flutter(1.8, 22), 75.3, 0.22, pan=0.7); fx.add(song(3, 4800), 77.2, 0.2, pan=0.5); fx.add(song(2, 5000), 78.2, 0.16, pan=0.5)

# ---------------- mix ----------------
def save(path, x):
    x = x / (np.abs(x).max() + 1e-9) * 0.89
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())

m = reverb(music.x, 3.0, 0.32, 5)
f = reverb(fx.x, 1.6, 0.14, 7)
# duck the music a touch under the big hits
duck = np.ones(N)
for t0, d in [(57.6, 2.5), (61.4, 2.0)]:
    i, j = int(t0 * SR), int((t0 + d) * SR); duck[i:j] = np.minimum(duck[i:j], 0.7 + 0.3 * np.linspace(0, 1, j - i))
m *= duck[:, None]
fade = np.ones(N); i = int(79.4 * SR); fade[i:] = np.linspace(1, 0, N - i) ** 1.5; fade[: int(0.5 * SR)] = np.linspace(0, 1, int(0.5 * SR))
save('audio/music.wav', m); save('audio/sfx.wav', f)
mix = (m / (np.abs(m).max() + 1e-9) * 0.7 + f / (np.abs(f).max() + 1e-9) * 0.75) * fade[:, None]
save('audio/mix.wav', np.tanh(mix * 1.2))
print('ok', round(N / SR, 2), 's')
