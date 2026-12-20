"""Z3 · the score and the sound, composed in code (48 kHz stereo → soundtrack.wav, 92 s).

One motif carries the film: D minor, piano — A F E D | C D A — first at golden dusk over strings, then as a music box
in the memory, and last at dawn resolved into D major. The chase is a low-string ostinato at 140 bpm with taiko hits;
the jump drops it out to a held swell; the cut to black is true silence. Sound design is the cinematic kind (bass
impacts, whooshes, risers, rain, thunder, steel knocks), placed on the film's own cues; the music ducks under each line."""
import json, os, re, wave
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR, DUR = 48000, 92.0
HERE = os.path.dirname(os.path.abspath(__file__)); NR = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
rng = np.random.default_rng(7)
N = int(DUR * SR)
T = lambda d: np.arange(int(d * SR)) / SR
lp = lambda x, f: signal.sosfilt(signal.butter(2, f, 'low', fs=SR, output='sos'), x)
hp = lambda x, f: signal.sosfilt(signal.butter(2, f, 'high', fs=SR, output='sos'), x)
bp = lambda x, a, b: signal.sosfilt(signal.butter(2, [a, b], 'band', fs=SR, output='sos'), x)
hz = lambda n: 440 * 2 ** ((n - 69) / 12)   # MIDI → Hz

def reverb(x, secs=2.6, wet=.35, seed=1, bright=4200):
    r = np.random.default_rng(seed); n = int(secs * SR)
    irL = lp(r.standard_normal(n) * np.exp(-np.linspace(0, 6.5, n)), bright); irR = lp(r.standard_normal(n) * np.exp(-np.linspace(0, 6.5, n)), bright)
    out = []
    for ir in (irL, irR):
        y = signal.fftconvolve(x, ir)[: len(x) + n]; y = np.pad(y, (0, len(x) + n - len(y))); y = y / (np.abs(y).max() + 1e-9) * (np.abs(x).max() + 1e-9)
        out.append(np.concatenate([x, np.zeros(n)]) * (1 - wet) + y * wet)
    return np.stack(out, 1)

# —— instruments ——
def piano(f, dur=3.0, vel=1.0):
    t = T(dur); x = np.zeros_like(t)
    for k in range(1, 10):
        fk = f * k * np.sqrt(1 + .0004 * k * k); x += np.sin(2 * np.pi * fk * t) * (1 / k ** 1.25) * np.exp(-t * (1.1 + .55 * k))
    x *= 1 - np.exp(-t * 600); x += lp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 90) * .05
    return x * vel * .5
def bell(f, dur=3.0, vel=1.0):
    t = T(dur); x = np.sin(2 * np.pi * f * t) * np.exp(-t * 1.6) + .45 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 3.5) + .2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 7)
    return x * (1 - np.exp(-t * 800)) * vel * .35
def pad(notes, dur, att=1.6, rel=1.8, cut=1600, vel=1.0):
    t = T(dur); x = np.zeros_like(t)
    for n in notes:
        for d in (-.09, 0, .1): x += signal.sawtooth(2 * np.pi * hz(n + d) * t + rng.uniform(0, 6))
    x = lp(lp(x, cut), cut * 1.4) / (3 * len(notes))
    env = np.minimum(1, t / att) * np.minimum(1, (dur - t) / rel).clip(0)
    return x * env * (1 + .06 * np.sin(2 * np.pi * .3 * t)) * vel
def pluck_low(n, dur=.2, vel=1.0):   # the ostinato: a short, dark string stab
    t = T(dur); x = signal.sawtooth(2 * np.pi * hz(n) * t) + .5 * signal.sawtooth(2 * np.pi * hz(n - 12) * t)
    return lp(x, 700) * np.exp(-t * 14) * (1 - np.exp(-t * 400)) * vel * .4
def taiko(vel=1.0):
    t = T(1.2); f = 48 + 90 * np.exp(-t * 18); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.5)
    return (x + lp(rng.standard_normal(len(t)), 600) * np.exp(-t * 30) * .5) * vel
def boom(dur=3.0, vel=1.0):   # the cinematic sub drop
    t = T(dur); f = 30 + 55 * np.exp(-t * 3); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.3) * (1 - np.exp(-t * 300)) * vel
def drone(n, dur, vel=1.0):
    t = T(dur); x = np.sin(2 * np.pi * hz(n) * t) + .4 * np.sin(2 * np.pi * hz(n + 7) * t + 1) + .25 * lp(signal.sawtooth(2 * np.pi * hz(n + 12) * t), 500)
    return x * np.minimum(1, t / 2) * np.minimum(1, (dur - t) / 2).clip(0) * vel * .4
def riser(dur, vel=1.0):
    t = T(dur); k = t / dur; f = 200 + 2400 * k ** 2
    x = bp(rng.standard_normal(len(t)), 300, 6000) * k ** 2 * .5 + np.sin(2 * np.pi * np.cumsum(f) / SR) * k ** 3 * .25
    return x * vel
def blip():   # the phone dying: a soft descending tone
    t = T(.7); return np.sin(2 * np.pi * np.cumsum(880 * np.exp(-t * 2.2)) / SR) * np.exp(-t * 5) * .4

def load(path):
    sr, x = wavfile.read(path); x = x.astype(np.float64)
    if x.dtype != np.float64 or np.abs(x).max() > 2: x = x / 32768
    if x.ndim == 1: x = np.stack([x, x], 1)
    if sr != SR: x = signal.resample_poly(x, SR, sr, axis=0)
    return x / (np.abs(x).max() + 1e-9)

music, sfx, vo = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
def put(bus, at, x, g=1.0, pan=0.0):
    x = np.asarray(x, np.float64)
    if x.ndim == 1: x = np.stack([x * min(1, 1 - pan), x * min(1, 1 + pan)], 1)
    i = int(at * SR); n = min(len(x), N - i)
    if n > 0: bus[i:i + n] += x[:n] * g

# —— the music ——
MOTIF = [(81, 0, 1.0), (77, .75, .8), (76, 1.5, .8), (74, 2.25, 1.0), (72, 3.4, .7), (74, 4.1, .8), (69, 4.9, 1.0)]   # A F E D | C D A
def motif(at, inst=piano, octave=0, vel=1.0, last=None):
    for n, dt, v in MOTIF:
        if last is not None and n == 69 and dt > 4: n = last
        put(music, at + dt, inst(hz(n + octave), 3.5), .55 * v * vel, pan=(n - 75) / 30)
# hook: a low drone under the knocks; a high glass tone
put(music, 0, drone(38, 5.8, .8), .5); put(music, .2, bell(hz(93), 4), .08)
# title, golden dusk: strings Dm Bb F C under the motif
for k, ch in enumerate([[50, 57, 62, 65], [46, 53, 62, 65], [41, 53, 57, 65], [48, 55, 60, 64]]): put(music, 5.5 + k * 2, pad(ch, 2.6, .9, 1.2, 1800), .5)
motif(6.2, vel=1.0)
# street: the pad carries on, thinner; the blackout ducks it to nothing
put(music, 13, pad([50, 57, 65], 3.8, 1, 1.5, 1200), .35)
# the dark: a drone and a cluster that grows into the eyes
put(music, 17.2, drone(38, 11.5), .55); put(music, 24, pad([62, 63, 68], 4.5, 3, 1, 2200), .22)
# alarm → chase: ostinato 140 bpm (16ths) on D with taiko on 1 and 3, chords moving Dm Bb Gm A
beat = 60 / 140
for sect, (s, e) in enumerate([(31.6, 46.0), (52.0, 57.0)]):
    t = s; i = 0
    while t < e:
        bar = int((t - s) / (beat * 4)); root = [38, 34, 31, 33][bar % 4] + 12
        acc = 1.0 if i % 4 == 0 else .55; put(music, t, pluck_low(root + (7 if i % 8 == 6 else 0), .22, acc), .95 * min(1, (t - s) / 2 + .3))
        if i % 8 == 0 and t > 34.8: put(music, t, taiko(1), .9, pan=-.2)
        if i % 8 == 4 and t > 34.8: put(music, t, taiko(.7), .7, pan=.2)
        if i % 16 == 0 and t > 35: put(music, t, pad([root + 12, root + 19, root + 24], beat * 4.2, .2, .6, 2400), .42)
        t += beat / 2; i += 1   # 8ths read as a pulse; the 16th feel comes from the accents
put(music, 43.0, riser(3.0), .35)
put(music, 46.0, pad([50, 57, 62, 69, 74], 3.6, .3, 1.6, 3000), .45)   # the jump: everything holds, hangs
put(music, 54.0, riser(3.0), .3)
# the roof: almost nothing; then the hut — a low drone and a slow pulse
put(music, 57.3, drone(38, 5.6, .5), .3)
put(music, 63, drone(37, 9.5), .55); put(music, 63, pad([61, 62], 9, 3, 2, 1400), .18)
# memory: the motif as a music box, high and warm over F major
put(music, 72.5, pad([53, 60, 65, 69], 6.6, 1.2, 1.6, 2200), .38); motif(73.2, bell, 12, .8)
# bolt → reveal: rising cluster, then the lightning
put(music, 79, drone(38, 6.5), .5); put(music, 79.2, riser(3.3), .35); put(music, 82.5, pad([50, 51, 56, 57], 3.8, .05, 1.2, 3500), .4)
put(music, 84.5, riser(1.75, 1.2), .45)
# dawn: the motif again, resolved to D major
for k, ch in enumerate([[50, 57, 62, 66], [47, 54, 62, 66], [43, 55, 59, 62], [50, 57, 62, 66]]): put(music, 86.6 + k * 1.4, pad(ch, 2.4, .9, 1.4, 1800), .4)
motif(87.0, vel=.8, last=74)

# —— the sound ——
SF = os.path.join(NR, 'audio', 'sfx'); ZS = os.path.join(NR, 'zombie', 'sfx')
rain, thunder, knocks, alarm, crowd = (load(os.path.join(ZS, n + '.wav')) for n in ('rain', 'thunder', 'knocks', 'alarm', 'crowd'))
imp1, imp2, whoosh, whooshc, hbslow, hbfast = (load(os.path.join(SF, n + '.wav')) for n in ('hf-impact-bass-1', 'hf-impact-bass-2', 'hf-whoosh', 'hf-whoosh-cinematic', 'heartbeat-slow', 'heartbeat-fast'))
def rain_at(s, e, g):
    i = 0
    while s + i * 29 < e: seg = rain[: int(min(29, e - s - i * 29) * SR)]; put(sfx, s + i * 29, seg * np.linspace(1, 1, len(seg))[:, None], g); i += 1
rain_at(0, 5.5, .08); rain_at(22.5, 63, .14); rain_at(63, 86.25, .06)
film = open(os.path.join(HERE, '..', 'film.js')).read()
CUES = json.loads(re.sub(r'(\w+):', r'"\1":', re.search(r'export const CUES = (\{.*?\});', film, re.S).group(1)).replace("'", '"').replace(',\n}', '}'))
k1 = knocks[: int(.45 * SR)]   # one knock from the three-knock file
for t in CUES['knock']: put(sfx, t, k1, .7 if t < 10 else .9)
for t in CUES['hits']: put(sfx, t, imp1 if t in (5.5, 35, 57) else imp2, .42)
for t in CUES['whoosh']: put(sfx, t - .35, whooshc, .5)
for t in CUES['thunder']: put(sfx, t, thunder, .7)
put(sfx, CUES['blackout'], boom(3.5), .9); put(sfx, CUES['blackout'] - .25, whoosh, .3)
put(sfx, CUES['phoneDie'], blip(), .6)
put(sfx, CUES['alarm'], lp(alarm[:, 0], 2200), .22, pan=.3)
put(sfx, 33.0, crowd[: int(10 * SR)], .35); put(sfx, 52.0, crowd[: int(4 * SR)] * np.linspace(1, 0, int(4 * SR))[:, None], .2)
put(sfx, CUES['door'], taiko(1), .6); put(sfx, CUES['bolt'], k1, .35)
put(sfx, 23.0, hbslow[: int(5 * SR)], .3); put(sfx, 64.0, hbslow[: int(8 * SR)], .35); put(sfx, 79.0, hbfast[: int(3.3 * SR)], .4)
put(sfx, 86.6, boom(4, .6), .4)

# —— the voice ——
for name, at in [('l1', .5), ('l2', 2.4), ('l3', 14.0), ('l4', 58.0), ('l5', 68.6), ('l6', 74.0), ('l7', 88.2)]:
    sr, x = wavfile.read(os.path.join(HERE, name + '.wav')); x = x.astype(np.float64) / 32768
    x = reverb(x, .9 if name != 'l5' else 1.6, .12 if name != 'l5' else .3, seed=3)
    put(vo, at, x, 1.0)

# duck music + sfx under the voice (an envelope follower on the VO bus), then the hard cut to black at 86.25
env = np.abs(vo).max(1); env = signal.sosfiltfilt(signal.butter(1, 3, 'low', fs=SR, output='sos'), env); env = np.clip(env / (env.max() + 1e-9) * 3, 0, 1)
duck = (1 - .55 * env)[:, None]
mix = reverb(music.mean(1), 3.2, .3, seed=11, bright=5000)[:N] * .9 + music * .1
mix = mix * duck + sfx * (1 - .3 * env)[:, None] + vo * 1.25
c0, c1 = int(86.25 * SR), int(86.6 * SR); mix[c0:c1] *= 0   # silence
mix[:int(.05 * SR)] *= np.linspace(0, 1, int(.05 * SR))[:, None]; mix[-int(1.2 * SR):] *= np.linspace(1, 0, int(1.2 * SR))[:, None]
mix = mix / (np.abs(mix).max() + 1e-9) * .89
with wave.open(os.path.join(HERE, 'soundtrack-raw.wav'), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('soundtrack-raw.wav', round(len(mix) / SR, 2), 's')
