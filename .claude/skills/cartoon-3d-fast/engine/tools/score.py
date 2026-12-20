"""Long-form score + ambience + SFX for a serious story (Night Channel, 2026-11-09). The template's audio.py writes a
comedy march; a true-survival film needs a quiet suspense score instead. Same contract: reads work/cues.json
(node render.mjs --cues) and writes work/music.wav + work/sfx.wav (48 kHz mono) for tools/mix.py.

cues.json from story.js: {frames, music: [{f0, f1, mood}], amb: [{kind, f0, f1, gain}], sfx: [{f, kind, ...}]}
Moods: suspense | warm | unease | storm | silence | fall | alone | memory | journey | hope | grief | resolve.
All synthesis is seeded numpy, so a re-run is byte-identical.   python3 tools/score.py
"""
import json, wave
import numpy as np

SR, FPS = 48000, 30
C = json.load(open("work/cues.json"))
N = int(C["frames"] / FPS * SR) + SR
rng = np.random.default_rng(11)


def write(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
def t_(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))
def band(x, lo, hi, soft=0.2):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    g = np.clip((f - lo * (1 - soft)) / (lo * soft * 2 + 1e-9), 0, 1) * np.clip((hi * (1 + soft) - f) / (hi * soft * 2 + 1e-9), 0, 1)
    return np.fft.irfft(X * g, len(x))
def norm(x): m = np.abs(x).max(); return x / m if m > 0 else x
def place(buf, t, x, g=1.0):
    i = int(t * SR)
    if i >= len(buf) or i + len(x) <= 0: return
    if i < 0: x = x[-i:]; i = 0
    x = x[: len(buf) - i]; buf[i:i + len(x)] += x * g
def hz(n): return 440 * 2 ** ((n - 69) / 12)  # midi -> Hz
def env(d, a=0.01, r=0.3):
    t = t_(d); return np.clip(t / a, 0, 1) * np.clip((d - t) / r, 0, 1)
def lfo(d, rate, depth=0.5, ph=0.0): return 1 - depth + depth * (0.5 + 0.5 * np.sin(2 * np.pi * rate * t_(d) + ph))

# ---------------------------------------------------------------- instruments
def piano(n, d=2.6, vel=1.0):
    t = t_(d); f = hz(n)
    x = sum(a * np.sin(2 * np.pi * f * k * t * (1 + 0.0004 * k * k)) * np.exp(-t * (1.4 + k * 0.9)) for k, a in [(1, 1), (2, 0.45), (3, 0.22), (4, 0.12), (5, 0.06)])
    return x * np.clip(t / 0.004, 0, 1) * vel
def pad(notes, d, bright=1400, vib=0.003):
    t = t_(d); x = np.zeros(len(t))
    for i, n in enumerate(notes):
        for det in (-0.004, 0.0, 0.0045):
            ph = np.cumsum(hz(n) * (1 + det) * (1 + vib * np.sin(2 * np.pi * (4.6 + i * 0.3) * t)) / SR)
            x += 2 * (ph % 1) - 1
    return band(x, 60, bright) * env(d, 1.2, 1.5) / (len(notes) * 3)
def pulse(n, d, rate):  # soft low heartbeat-ish pulse
    t = t_(d); beat = (t * rate) % 1; e = np.exp(-beat * 9)
    return np.sin(2 * np.pi * hz(n) * t) * e
def drum(d=1.6, f0=70):
    t = t_(d); f = f0 * (1 + 0.6 * np.exp(-t * 12))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.6) + band(noise(d), 40, 300) * np.exp(-t * 5) * 0.4
def cello(n, d):
    t = t_(d); ph = np.cumsum(hz(n) * (1 + 0.004 * np.sin(2 * np.pi * 5 * t)) / SR)
    return band(2 * (ph % 1) - 1, 50, 900) * env(d, 0.6, 0.8)

# D minor material: i - VI - III - VII  (Dm, Bb, F, C), and Dm - Gm - Bb - A for the grief / resolve
PROG = {"minor": [[50, 57, 62, 65], [46, 53, 58, 62], [41, 53, 57, 60], [48, 55, 60, 64]],
        "dark": [[50, 57, 62, 65], [43, 55, 58, 62], [46, 53, 58, 62], [45, 52, 57, 61]],
        "warm": [[50, 57, 62, 66], [43, 55, 59, 62], [47, 54, 59, 62], [45, 52, 57, 61]]}  # D - G - Bm - A

def section(mood, d):
    out = np.zeros(int(d * SR) + SR * 3)
    bar = 4.0
    if mood == "silence":
        return out
    if mood == "warm":   # Lima, Panguana: gentle major piano arpeggios over a soft pad
        for b in range(int(d / bar) + 1):
            ch = PROG["warm"][b % 4]; place(out, b * bar, pad(ch, bar + 1.5, 1800), 0.55)
            for k, n in enumerate([ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 12]):
                place(out, b * bar + k * (bar / 6), piano(n, 2.2, 0.5 - 0.04 * (k % 3)), 0.5)
        return out
    if mood in ("suspense", "unease"):  # low drone, slow pulse, sparse high piano
        dr = pad([38, 45], d + 2, 700) * 1.4 + cello(38, d + 2) * 0.35
        place(out, 0, dr, 1)
        place(out, 0, pulse(26, d, 0.9 if mood == "suspense" else 0.75) * env(d, 2, 2), 0.35)
        for k in range(int(d / 5.3)):
            place(out, 1.5 + k * 5.3, piano([74, 77, 76, 69][k % 4], 4, 0.5), 0.35)
        return out
    if mood == "storm":  # building: low drums, tremolo strings, rising pad
        t = t_(d + 2); rise = np.clip(t / d, 0, 1)
        st = pad([50, 57, 62], d + 2, 900 + 1800 * 0) * (0.5 + 0.8 * rise) * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * t))
        place(out, 0, st, 1)
        for k in range(int(d / 1.1)):
            place(out, k * 1.1, drum(1.4, 60 + (k % 2) * 8), 0.25 + 0.5 * min(1, k * 1.1 / d))
        return out
    if mood == "fall":  # suspended, airy: high cluster, slow bell piano, no beat
        place(out, 0, pad([62, 69, 72, 76], d + 2, 3200, 0.006), 0.8)
        for k in range(int(d / 3.2)):
            place(out, 0.6 + k * 3.2, piano([86, 84, 81, 79][k % 4], 4, 0.4), 0.3)
        return out
    if mood in ("alone", "grief"):  # minor piano, cello line
        prog = PROG["dark"]
        for b in range(int(d / (bar * 1.25)) + 1):
            ch = prog[b % 4]; t0 = b * bar * 1.25
            place(out, t0, pad(ch, bar * 1.25 + 1.5, 1100), 0.5)
            place(out, t0, piano(ch[0] + 12, 3.5, 0.6), 0.5); place(out, t0 + 1.6, piano(ch[3] + 12, 3, 0.45), 0.45)
            place(out, t0 + 3.0, piano(ch[2] + 12, 3, 0.4), 0.4)
            place(out, t0, cello(ch[0], bar * 1.25 + 0.4), 0.35)
        return out
    if mood == "memory":  # the father's lesson: warm, simple, music-box piano
        for k in range(int(d / 0.75)):
            place(out, k * 0.75, piano([74, 78, 81, 78, 76, 74, 73, 76][k % 8], 2.2, 0.45), 0.45)
        for b in range(int(d / bar) + 1): place(out, b * bar, pad(PROG["warm"][b % 4], bar + 1.5, 1600), 0.45)
        return out
    if mood in ("journey", "resolve", "hope"):  # walking pulse, minor -> major lift
        prog = PROG["minor"] if mood == "journey" else PROG["warm"]
        for b in range(int(d / bar) + 1):
            ch = prog[b % 4]; t0 = b * bar
            place(out, t0, pad(ch, bar + 1.5, 1500), 0.55)
            for k in range(8): place(out, t0 + k * 0.5, piano(ch[k % 4] + 12 * (k % 2), 1.4, 0.38 if k % 2 else 0.5), 0.42)
            place(out, t0, cello(ch[0] - 12 + 12, bar), 0.25)
            if mood != "hope": place(out, t0, drum(1.6, 52), 0.18); place(out, t0 + 2, drum(1.6, 52), 0.12)
        return out
    raise ValueError(mood)

music = np.zeros(N)
for s in C["music"]:
    t0, t1 = s["f0"] / FPS, s["f1"] / FPS; d = t1 - t0
    if d <= 0: continue
    x = section(s["mood"], d)
    fade_in, fade_out = 0.6, 1.4
    e = np.ones(len(x)); n_in = int(fade_in * SR); e[:n_in] = np.linspace(0, 1, n_in)
    end = int((d + fade_out) * SR); e[end:] = 0; n_out = int(fade_out * SR); e[end - n_out:end] *= np.linspace(1, 0, n_out)
    place(music, t0, x * e, 1.0)

# ---------------------------------------------------------------- ambience beds
def bed(kind, d):
    if kind == "wind": return band(noise(d), 150, 1200) * lfo(d, 0.13, 0.7) * 0.9 + band(noise(d), 1500, 5000) * lfo(d, 0.31, 0.8, 1) * 0.25
    if kind in ("rain", "rainlight"):
        x = band(noise(d), 1800, 9000) * 0.6
        drops = np.zeros(len(x)); k = int(d * (90 if kind == "rain" else 35))
        for i in rng.integers(0, max(1, len(x) - 600), k): drops[i:i + 400] += np.sin(2 * np.pi * (2000 + rng.random() * 3000) * t_(400 / SR)) * np.exp(-t_(400 / SR) * 120) * rng.random()
        return (x + drops * 0.5) * (1.0 if kind == "rain" else 0.45)
    if kind == "storm": return band(noise(d), 30, 220) * lfo(d, 0.07, 0.6) * 1.4
    if kind == "cabin": t = t_(d); return (np.sin(2 * np.pi * 92 * t) * 0.3 + np.sin(2 * np.pi * 184 * t) * 0.12 + band(noise(d), 100, 900) * 0.6) * (0.9 + 0.1 * np.sin(2 * np.pi * 3.1 * t))
    if kind == "apron": t = t_(d); return np.sin(2 * np.pi * 70 * t) * 0.3 + band(noise(d), 200, 2500) * 0.4
    if kind == "room": return band(noise(d), 80, 600) * 0.25
    if kind == "city": return band(noise(d), 120, 1500) * lfo(d, 0.2, 0.4) * 0.6
    if kind in ("forest", "night"):
        t = t_(d); x = band(noise(d), 300, 3000) * 0.15
        ins = np.sin(2 * np.pi * (4200 if kind == "forest" else 3600) * t) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * (31 if kind == "forest" else 18) * t))) * lfo(d, 0.11, 0.9) * 0.12
        x += ins
        for k in range(int(d / (3.5 if kind == "forest" else 6))):
            tt = t_(0.35); f0 = 2400 + rng.random() * 1800
            chirp = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.3 * np.sin(2 * np.pi * 9 * tt))) / SR) * np.exp(-tt * 9)
            place(x, rng.random() * d, chirp, 0.3)
        return x
    if kind in ("stream", "river"):
        x = band(noise(d), 300 if kind == "stream" else 120, 4000 if kind == "stream" else 2000) * lfo(d, 1.7, 0.5) * 0.7
        for k in range(int(d * 4)): place(x, rng.random() * d, np.sin(2 * np.pi * (500 + rng.random() * 900) * t_(0.04)) * np.exp(-t_(0.04) * 80), 0.25)
        return x
    raise ValueError(kind)

sfx = np.zeros(N)
for a in C["amb"]:
    t0, t1 = a["f0"] / FPS, a["f1"] / FPS; d = t1 - t0
    if d <= 0.05: continue
    x = norm(bed(a["kind"], d + 0.8)) * env(d + 0.8, 0.5, 0.8)
    place(sfx, t0 - 0.2, x, 0.32 * a.get("gain", 1))

# ---------------------------------------------------------------- events
def ev(kind, c):
    d = c.get("dur", 1.0)
    if kind == "whoosh": t = t_(d); return band(noise(d), 200, 2400) * np.sin(np.pi * t / d) ** 2
    if kind == "click": t = t_(0.08); return band(noise(0.08), 1500, 6000) * np.exp(-t * 90)
    if kind == "crash":
        t = t_(2.2); x = band(noise(2.2), 80, 5000) * np.exp(-t * 3)
        for k in range(30): place(x, rng.random() * 1.4, band(noise(0.05), 1500, 7000) * np.exp(-t_(0.05) * 60), 0.5)  # twigs
        return x + np.sin(2 * np.pi * 48 * t) * np.exp(-t * 4) * 0.8
    if kind == "clap":
        x = np.zeros(int(d * SR))
        for k in range(int(d * 40)): place(x, rng.random() * (d - 0.05), band(noise(0.03), 800, 4000) * np.exp(-t_(0.03) * 120), 0.5)
        return x
    if kind in ("stamp", "thunk"): t = t_(0.25); f = 140 * np.exp(-t * 14) + 50; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 18) + band(noise(0.25), 200, 1800) * np.exp(-t * 60) * 0.5
    if kind == "props": t = t_(d); r = np.clip(t / 3, 0, 1); return np.sin(2 * np.pi * (20 + 70 * r) * t) * 0.5 * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * (10 + 40 * r) * t))) + band(noise(d), 200, 3000) * r * 0.5
    if kind == "thunder":
        d = 4.5; t = t_(d); x = band(noise(d), 25, 400 if not c.get("near") else 2500) * np.exp(-t * (0.9 if c.get("near") else 1.4))
        if c.get("near"): x[: int(0.12 * SR)] += band(noise(0.12), 500, 8000) * 2
        return x * lfo(d, 3, 0.5)
    if kind == "rattle": t = t_(d); return band(noise(d), 400, 3000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 13 * t))) * env(d, 0.2, 0.6)
    if kind == "fire":
        x = band(noise(d), 100, 1200) * 0.6 * env(d, 0.3, 1)
        for k in range(int(d * 25)): place(x, rng.random() * d, band(noise(0.02), 1500, 6000) * np.exp(-t_(0.02) * 150), 0.6)
        return x
    if kind == "dive": t = t_(d); r = t / d; return np.sin(2 * np.pi * np.cumsum(300 + 900 * r ** 2) / SR) * 0.25 * r + band(noise(d), 80, 3000) * (0.3 + r) * 0.8
    if kind == "creak": t = t_(2.5); return band(np.sign(np.sin(2 * np.pi * np.cumsum(60 + 30 * np.sin(2 * np.pi * 0.7 * t)) / SR)), 100, 1500) * env(2.5, 0.2, 0.8) * 0.6
    if kind == "rustle": x = band(noise(d), 1500, 7000); g = np.repeat(rng.random(int(d * 60) + 1), SR // 60)[: len(x)] ** 3; return x * g
    if kind == "plane": t = t_(d); return (np.sin(2 * np.pi * 95 * t) * 0.4 + band(noise(d), 100, 900)) * np.sin(np.pi * t / d) ** 2 * 0.6
    if kind == "vulture": t = t_(0.8); return band(noise(0.8), 600, 3000) * np.sin(np.pi * t / 0.8) * 0.5
    if kind == "flap":
        x = np.zeros(int(1.2 * SR))
        for k in range(5): place(x, k * 0.2, band(noise(0.12), 150, 1500) * np.sin(np.pi * t_(0.12) / 0.12), 0.8)
        return x
    if kind == "splash": t = t_(0.5); return band(noise(0.5), 300, 5000) * np.exp(-t * 8)
    if kind == "flies": t = t_(d); return np.sin(2 * np.pi * np.cumsum(220 + 30 * np.sin(2 * np.pi * 1.3 * t) + 20 * np.sin(2 * np.pi * 3.7 * t)) / SR) * lfo(d, 0.6, 0.8) * 0.3
    if kind == "pour":
        x = band(noise(d), 300, 2500) * env(d, 0.1, 0.3) * 0.5
        for k in range(int(d * 18)): place(x, rng.random() * d, np.sin(2 * np.pi * (400 + rng.random() * 500) * t_(0.05)) * np.exp(-t_(0.05) * 50), 0.4)
        return x
    if kind == "voices":  # distant indistinct talk: formant-ish band noise in syllable bursts
        x = np.zeros(int(d * SR)); t = 0.3
        while t < d - 0.5:
            L = 0.12 + rng.random() * 0.2; place(x, t, band(noise(L), 250 + rng.random() * 300, 1200) * np.sin(np.pi * t_(L) / L), 0.6); t += L + rng.random() * 0.25
        return x * env(d, 0.8, 1.2)
    if kind == "paddle":
        x = np.zeros(int(d * SR))
        for k in range(int(d / 1.6)): place(x, k * 1.6, band(noise(0.4), 200, 2500) * np.exp(-t_(0.4) * 7), 0.6)
        return x
    # cartoon-3d-fast additions (2026-11-10)
    if kind == "pop": t = t_(0.12); return np.sin(2 * np.pi * np.cumsum(500 + 900 * t / 0.12) / SR) * np.exp(-t * 40)
    if kind == "poof":  # soft airy puff + a tiny sparkle
        t = t_(0.5); return band(noise(0.5), 400, 6000) * np.exp(-t * 9) + np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 30) * 0.15
    if kind == "boom":  # hook hit: sub drop + noise burst
        t = t_(1.8); f = 70 * np.exp(-t * 1.5) + 32; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) + band(noise(1.8), 60, 900) * np.exp(-t * 6) * 0.5
    if kind == "buzz":  # bees: detuned saw-ish hum with drift
        t = t_(d); ph = np.cumsum(230 + 25 * np.sin(2 * np.pi * 0.9 * t) + 12 * np.sin(2 * np.pi * 2.3 * t)) / SR
        return band(np.sign(np.sin(2 * np.pi * ph)) * 0.6 + np.sin(4 * np.pi * ph) * 0.3, 150, 2200) * env(d, 0.3, 0.5) * 0.4
    raise ValueError(kind)

for c in C["sfx"]:
    x = ev(c["kind"], c)
    place(sfx, c["f"] / FPS, norm(x), 0.6 * c.get("gain", 1.0))

write("work/music.wav", norm(music) * 0.8)
write("work/sfx.wav", norm(sfx) * 0.8)
print(f"work/music.wav ({len(C['music'])} sections), work/sfx.wav ({len(C['amb'])} beds, {len(C['sfx'])} events), {N / SR:.1f}s")
