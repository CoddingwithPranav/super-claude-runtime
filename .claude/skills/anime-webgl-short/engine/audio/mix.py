# The sound of the film: score stems (sfizz renders), whale voices built from real humpback recordings blended with
# a real diaphone foghorn, steam and timber, thunder, and the faintest air. Every sound is placed at its on-screen
# distance; the music holds one steady near distance. Mastered to -32 LUFS integrated, true peak <= -3 dBTP,
# with true digital silence where the film is silent.
import os, subprocess, numpy as np, soundfile as sf
from fractions import Fraction
from scipy.signal import butter, sosfiltfilt, sosfilt, resample_poly, fftconvolve
import pyloudnorm as pyln

HERE = os.path.dirname(os.path.abspath(__file__))
REC = os.path.join(HERE, 'lib', 'rec')
BUILD = os.path.join(HERE, 'build')
SR = 48000
DUR = 100.1
N = int(DUR * SR)
rng = np.random.default_rng(7)

_cache = {}
def load(name):
    if name not in _cache:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(REC, name), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
        x = np.frombuffer(raw, np.float32).astype(np.float64)
        _cache[name] = x / (np.abs(x).max() + 1e-9)
    return _cache[name]

def fade(x, a=0.03, b=0.08):
    na, nb = int(a * SR), int(b * SR)
    x = x.copy()
    if na: x[:na] *= 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, na))
    if nb: x[-nb:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, nb))
    return x

def seg(name, t0, dur, pad=0.1):
    x = load(name); a = max(0, int((t0 - pad) * SR)); b = min(len(x), int((t0 + dur + pad) * SR))
    return fade(x[a:b], pad, pad * 1.5)

def shift(x, semis):
    # pitch by resampling (slower and lower together, as a bigger body would sound)
    r = Fraction(2 ** (-semis / 12)).limit_denominator(200)
    return resample_poly(x, r.numerator, r.denominator)

def lp(x, fc, order=4): return sosfiltfilt(butter(order, min(fc, SR * 0.45), 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, fc, order=2): return sosfiltfilt(butter(order, fc, 'high', fs=SR, output='sos'), x, axis=0)
def env(x, ms=40):
    k = int(ms / 1000 * SR); e = np.sqrt(np.convolve(x ** 2, np.ones(k) / k, 'same')); return e / (e.max() + 1e-9)
def db(g): return 10 ** (g / 20)

# ---------------------------------------------------------------- reverbs (synthetic decaying noise IRs, stereo)
def ir(rt60, pre=0.02, damp=6000, seed=1):
    r = np.random.default_rng(seed); n = int(rt60 * 1.2 * SR)
    t = np.arange(n) / SR
    e = np.exp(-6.91 * t / rt60)
    L = r.standard_normal(n) * e; R = r.standard_normal(n) * e
    L, R = lp(L, damp, 2), lp(R, damp, 2)
    out = np.zeros((n + int(pre * SR), 2)); out[int(pre * SR):, 0] = L; out[int(pre * SR):, 1] = R
    return out / np.sqrt((out ** 2).sum() / 2)
HALL = ir(2.4, 0.025, 7000, 3)
SKY = ir(4.2, 0.06, 3200, 5)        # open air over the clouds: long, dark, diffuse
def reverb(x, R):
    out = np.zeros((len(x) + len(R) - 1, 2))
    for c in range(2): out[:, c] = fftconvolve(x[:, c] if x.ndim == 2 else x, R[:, c])
    return out[:len(x) + len(R) - 1]

# ---------------------------------------------------------------- buses
music = np.zeros((N + SR * 6, 2)); musicSend = np.zeros_like(music)
fx = np.zeros_like(music); fxSend = np.zeros_like(music)

def pan2(x, pan, width=1.0):
    if x.ndim == 1:
        a = (pan + 1) * np.pi / 4
        return np.stack([x * np.cos(a), x * np.sin(a)], 1) * np.sqrt(2)
    m, s = (x[:, 0] + x[:, 1]) / 2, (x[:, 0] - x[:, 1]) / 2 * width
    a = (pan + 1) * np.pi / 4
    return np.stack([(m + s) * np.cos(a) * np.sqrt(2), (m - s) * np.sin(a) * np.sqrt(2)], 1)

def add(bus, x, t):
    i = int(t * SR); n = min(len(x), len(bus) - i)
    if n > 0 and i >= 0: bus[i:i + n] += x[:n]

# distance → (gain dB, high cut, dry, sky send, stereo width)
DIST = {'near': (0, 14000, 1.0, 0.18, 0.9), 'mid': (-6, 7000, 0.75, 0.35, 0.6), 'far': (-14, 3200, 0.45, 0.6, 0.35), 'vfar': (-22, 1800, 0.25, 0.75, 0.15)}
def place(x, t, dist='mid', gain=0.0, pan=0.0, muffle=None):
    g, fc, dry, send, width = DIST[dist]
    y = lp(x, fc, 2)
    if muffle: y = lp(y, muffle, 4)
    y = y * db(g + gain)
    st = pan2(y, pan, 1.0) if y.ndim == 1 else pan2(y, pan, width)
    if y.ndim == 1:
        # give mono sources a little width by decorrelating a whisper of the sky return
        pass
    add(fx, st * dry, t); add(fxSend, st * send, t)

# ---------------------------------------------------------------- the whale's voice: humpback + brass diaphone + steam
MOANS = {
    'call': ('Humpback-Whale-Song-and-Foraging-Behavior-on-an-Antarctic-Feeding-Ground-pone.0051214.s002.oga', 25.42, 2.64, 369.2),
    'whoop': ('Humpback-Whale-Song-and-Foraging-Behavior-on-an-Antarctic-Feeding-Ground-pone.0051214.s001.oga', 24.3, 1.82, 355.6),
    'desc': ('Humpback-Whale-Song-and-Foraging-Behavior-on-an-Antarctic-Feeding-Ground-pone.0051214.s001.oga', 44.12, 1.24, 585.4),
    'groan': ('Humpback-Whale-Song-and-Foraging-Behavior-on-an-Antarctic-Feeding-Ground-pone.0051214.s002.oga', 12.0, 1.16, 246.2),
    'pip': ('Humpback-Whale-Song-and-Foraging-Behavior-on-an-Antarctic-Feeding-Ground-pone.0051214.s002.oga', 7.18, 0.94, 246.2),
    'sweep': ('Humpbackwhale2.ogg', 28.76, 1.04, 242.4),
    'deep': ('Humpback-Whale-Song-on-the-Southern-Ocean-Feeding-Grounds-Implications-for-Cultural-Transmission-pone.0079422.s002.oga', 34.6, 0.78, 234.1),
    'high': ('Humpbackwhale2.ogg', 34.6, 1.6, 774.2),
    'mid': ('Humpback-Whale-Song-and-Foraging-Behavior-on-an-Antarctic-Feeding-Ground-pone.0051214.s001.oga', 13.64, 1.02, 406.8),
    'low': ('Humpback-Whale-Song-and-Foraging-Behavior-on-an-Antarctic-Feeding-Ground-pone.0051214.s002.oga', 51.02, 0.84, 166.1),
}
HORN = ('East_Brother_Light_Diaphone_Foghorn.oga', 5.9, 1.9, 164.4)

def hz(note):
    names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
    return 440 * 2 ** ((12 * (int(note[-1]) + 1) + names.index(note[:-1]) - 69) / 12)

def voice(kind, semis=None, to=None, brass=0.32, steam=0.0, length=None, creak=0.0):
    f, t0, d, f0 = MOANS[kind]
    if to: semis = 12 * np.log2(hz(to) / f0)
    if length:   # use only as much of the moan as the target length needs
        d = min(d, length / 2 ** (-semis / 12))
    w = hp(shift(seg(f, t0, d, 0.06), semis), 45)
    w = w / (np.abs(w).max() + 1e-9)
    e = env(w, 60)
    out = w.copy()
    if brass > 0:
        # the diaphone, tuned to the same pitch and breathing with the whale's envelope: a living creature that is also a ship
        hf, ht0, hd, hf0 = HORN
        target = f0 * 2 ** (semis / 12)
        while target > 260: target /= 2
        b = shift(seg(hf, ht0, hd, 0.05), 12 * np.log2(target / hf0))
        b = np.resize(b, len(w)) * e
        b = lp(b, 1800, 2); b /= np.abs(b).max() + 1e-9
        out = out * (1 - brass * 0.5) + b * brass
    if steam > 0:
        s = seg('Aveling_Porter_traction_engine_releasing_steam.ogg', 6.0, len(out) / SR, 0.05)
        s = np.resize(lp(hp(s, 300), 2600, 2), len(out)) * e
        out += s / (np.abs(s).max() + 1e-9) * steam
    if creak > 0:
        c = seg('Creaky_wooden_swivel_chair.ogg', 4.2, 1.2, 0.05)
        c = np.resize(shift(c, -5), len(out)) * (e ** 0.5)
        out += c / (np.abs(c).max() + 1e-9) * creak
    return fade(out / (np.abs(out).max() + 1e-9), 0.08, 0.25)

def breath(dur=1.4, inhale=False, warm=2400):
    s = seg('Aveling_Porter_traction_engine_releasing_steam.ogg', 9.0, dur, 0.05)
    t = np.linspace(0, 1, len(s))
    shape = np.sin(np.pi * t) ** 0.8 * (np.exp(-2.2 * t) if not inhale else t ** 1.5)
    s = lp(hp(s, 180), warm, 2) * shape
    if inhale: s = s[::-1] * 0.7
    return s / (np.abs(s).max() + 1e-9)

def whoosh(dur=1.6, bright=1400):
    s = seg('Windy_breath.ogg', 12.0, dur, 0.05)
    t = np.linspace(0, 1, len(s))
    s = lp(hp(s, 120), bright, 2) * np.sin(np.pi * t ** 0.7) ** 2
    return s / (np.abs(s).max() + 1e-9)

def thunder(src, t0, dur):
    x = seg(src, t0, dur, 0.02)
    return x / (np.abs(x).max() + 1e-9)

# ================================================================ the score
STEMS = {   # stem: (active RMS target dB, pan, width)
    'bass': (-24, 0.4, 0.5), 'bass_trem': (-25, 0.4, 0.5), 'cello': (-22, 0.32, 0.6), 'cello_trem': (-23, 0.3, 0.6), 'viola': (-23, 0.08, 0.6),
    'violin': (-22, -0.32, 0.6), 'violin_q': (-27, -0.3, 0.6), 'vln_pizz': (-26, -0.3, 0.6), 'solo_violin': (-25, -0.15, 0.4), 'horn': (-20.5, -0.12, 0.5),
    'flute': (-24, 0.05, 0.4), 'clarinet': (-25, 0.15, 0.4), 'timp': (-22, 0.18, 0.6), 'timp_roll': (-25, 0.18, 0.6), 'glock': (-29, -0.18, 0.5), 'piano': (-23, 0.0, 0.8),
}
for name, (target, pan, width) in STEMS.items():
    x, sr = sf.read(os.path.join(BUILD, f'{name}.wav'))
    if x.ndim == 1: x = np.stack([x, x], 1)
    act = np.abs(x).max(1) > 1e-4
    rms = np.sqrt((x[act] ** 2).mean()) if act.any() else 1
    x = x * db(target) / (rms + 1e-12)
    st = pan2(x, pan, width)
    add(music, st, 0.0); add(musicSend, st * 0.32, 0.0)
# the score's own dynamics: the dawn swell, the storm's restraint, dusk withdrawing to nothing
t = np.arange(len(music)) / SR
auto = np.ones_like(t)
auto *= np.interp(t, [0, 5.6, 9.0, 12.0, 21.0], [0, 0.35, 0.8, 1.0, 1.0])
auto *= np.interp(t, [36.0, 40.0, 42.0], [1.0, 0.7, 1.0])
auto *= np.interp(t, [58.0, 60.6, 61.0], [1.0, 0.5, 0.0], left=1.0, right=1.0)
auto[(t > 61.0) & (t < 76.0)] = 0
auto *= np.interp(t, [87.5, 89.5, 94.6, 96.5], [1.0, 1.15, 1.25, 1.35])   # the answer comes back warm
auto *= np.interp(t, [99.4, 100.1], [1.0, 0.0])
music *= auto[:, None]; musicSend *= auto[:, None]
# a soft cymbal swell into the breach, and a light crash where the whale bursts out of the storm
cym = sf.read(os.path.join(HERE, 'lib/VSCO-2-CE-master/Percussion/susCymb1-cresc-Long_v1.wav'))[0]
cym = cym.mean(1) if cym.ndim == 2 else cym
cym = cym / np.abs(cym).max() * db(-31)
add(music, pan2(cym, 0.1), 8.75 - len(cym) / SR); add(musicSend, pan2(cym, 0.1) * 0.4, 8.75 - len(cym) / SR)
crash = sf.read(os.path.join(HERE, 'lib/VSCO-2-CE-master/Percussion/cymbal-crash1_mp_rr1.wav'))[0]
crash = (crash.mean(1) if crash.ndim == 2 else crash) / np.abs(crash).max() * db(-33)
add(music, pan2(crash, 0.15), 52.3); add(musicSend, pan2(crash, 0.15) * 0.5, 52.3)

# ================================================================ voices and air, shot by shot
# I. dawn: waking under the cloud, breaking out, the eye catching the sun
place(voice('low', -6, brass=0.4), 6.6, 'far', -6, -0.1, muffle=700)          # a voice from under the cloud sea
place(whoosh(2.4, 900), 7.6, 'far', -15, -0.15)                                # the cloud swelling, barely
place(breath(1.6), 9.3, 'mid', -12, -0.1)                                      # first breath into the open air
place(voice('whoop', to='A3', brass=0.35, steam=0.08), 10.1, 'mid', -3, -0.08)   # the waking song
place(whoosh(1.4, 1600), 13.2, 'mid', -19, 0.1)                                # the fins opening
place(voice('call', to='D4', brass=0.3, length=3.0), 13.4, 'mid', -4, 0.0)     # as the eye catches the sun
place(voice('low', -3, brass=0.3), 18.2, 'mid', -9, 0.15)                      # contented

# II. morning
place(voice('low', -5, brass=0.3), 24.2, 'far', -4, 0.05)
place(whoosh(1.2, 1800), 29.0, 'near', -24, -0.35); place(whoosh(1.2, 1800), 31.7, 'near', -25, -0.3)   # the fin's strokes
place(seg('Creaky_wooden_swivel_chair.ogg', 4.3, 0.9) * 0.5, 29.4, 'near', -28, -0.4)                  # its spars
place(seg('Creaky_wooden_swivel_chair.ogg', 2.7, 0.9) * 0.5, 32.2, 'near', -29, -0.35)
place(voice('mid', -6, brass=0.3), 34.6, 'mid', -6, -0.05)
place(voice('low', -6, brass=0.3), 37.6, 'mid', -10, -0.05, muffle=800)          # already inside the cloud

# III. storm
place(thunder('Thunder_01.ogg', 2.5, 5.5), 41.0, 'vfar', 4, 0.3)
place(thunder('Thunder_Claps.ogg', 8.3, 5.0), 43.3, 'far', 0, -0.35)
place(voice('groan', -4, brass=0.4, creak=0.25), 45.0, 'near', -4, -0.05, muffle=1900)
place(thunder('Thunder_Claps.ogg', 5.4, 4.5), 45.72, 'near', 0, 0.35, muffle=3500)
place(voice('groan', -6, brass=0.45, creak=0.3), 47.3, 'near', -5, -0.05, muffle=1800)
place(thunder('Nosferatu_thunderclap_-_Richard_Humphries.wav', 3.3, 6.0), 48.66, 'near', -1, -0.4, muffle=3500)
place(voice('sweep', -5, brass=0.4, creak=0.2), 50.0, 'near', -6, -0.05, muffle=1700)
place(whoosh(2.0, 2200), 51.6, 'mid', -15, 0.0)                                 # the burst through the top
place(voice('whoop', -3, brass=0.35, steam=0.1), 53.0, 'near', -3, 0.0)          # into the sun
place(voice('low', -2, brass=0.3), 56.4, 'mid', -8, 0.1)

# IV. dusk: a breath, the blow, the call; then the ma, and silence across the cut
place(breath(1.3, inhale=True, warm=1800), 59.8, 'mid', -14, -0.2)
place(breath(2.2, warm=2600), 61.2, 'mid', -11, -0.22)
place(voice('call', to='A3', brass=0.38, steam=0.05), 62.4, 'mid', 0, -0.2)

# V. night
place(breath(1.2, warm=1400), 78.6, 'far', -12, -0.1)
for i, (n, ln) in enumerate([('D3', 1.25), ('A3', 1.15), ('B3', 1.8)]):         # the song: the motif, sung
    place(voice('call', to=n, brass=0.42, length=ln), 81.0 + [0, 1.35, 2.6][i], 'near', -9, 0.05)
for i, (k, s) in enumerate([('sweep', -7), ('pip', 4), ('deep', -12), ('mid', -2), ('high', 0)]):    # far answers along the cloud band
    place(voice(k, s, brass=0.3), 85.4 + i * 0.42, 'vfar', 3, 0.25 + i * 0.08)
for tt, k, s, d, p in [(88.4, 'sweep', -7, 'far', 0.15), (90.0, 'pip', 4, 'far', 0.0), (90.3, 'deep', -12, 'far', 0.25), (91.6, 'mid', -2, 'far', -0.05), (92.8, 'high', 0, 'far', 0.3)]:
    place(whoosh(1.3, 1100), tt - 0.3, 'vfar', -6, p)                          # far cloud-breaks
    place(breath(1.0, warm=1600), tt + 0.4, 'far', -8, p)
    place(voice(k, s, brass=0.3), tt + 1.0, d, 3, p)
place(voice('call', to='D4', brass=0.35, length=2.2), 89.5, 'mid', -3, -0.25)    # the Old Whale answers back
for tt, k, s, p in [(95.4, 'low', -4, -0.1), (96.6, 'mid', -4, 0.2), (97.8, 'low', -8, 0.05)]:
    place(voice(k, s, brass=0.3), tt, 'mid', -9, p)

# ================================================================ sum, space, silence, loudness
mus = music + reverb(musicSend, HALL)[:len(music)] * 0.55
air = fx + reverb(fxSend, SKY)[:len(fx)] * 0.6
mix = (mus + air)[:N]
# true digital silence: the opening breath of silence, and from the end of the call's tail across the hard cut
t = np.arange(N) / SR
gate = np.ones(N)
gate *= np.interp(t, [0, 5.4, 5.6], [0, 0, 1])
gate *= np.interp(t, [66.9, 67.9], [1, 0], right=0) + (t >= 76.0)
gate = np.clip(gate, 0, 1)
gate *= np.interp(t, [99.3, 100.05], [1, 0])
mix *= gate[:, None]
mix[gate == 0] = 0.0
meter = pyln.Meter(SR)
L = meter.integrated_loudness(mix)
mix *= db(-32.0 - L)
# true peak (4× oversampled), held to -3 dBTP with a gentle peak gain if ever needed
up = resample_poly(mix, 4, 1, axis=0)
tp = 20 * np.log10(np.abs(up).max() + 1e-12)
if tp > -3.2:
    mix *= db(-3.2 - tp)
print(f'integrated {meter.integrated_loudness(mix):.2f} LUFS, true peak {20 * np.log10(np.abs(resample_poly(mix, 4, 1, axis=0)).max()):.2f} dBTP')
mix[gate == 0] = 0.0
sf.write(os.path.join(BUILD, 'mix.wav'), mix.astype(np.float32), SR, subtype='PCM_24')
print('silent samples', int((np.abs(mix).max(1) == 0).sum()), 'of', N)
