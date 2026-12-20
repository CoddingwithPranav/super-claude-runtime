# Find usable phrases in the field recordings without listening: tonal humpback moans (pitch-tracked),
# loud onsets (thunder), steady noise (steam, wind). Prints candidate segments with their features.
import sys, numpy as np, soundfile as sf, subprocess, json, os
from scipy.signal import resample_poly

REC = os.path.join(os.path.dirname(__file__), 'lib', 'rec')
SR = 48000

def load(name):
    p = os.path.join(REC, name)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def frames(x, hop=0.02, win=0.06):
    h, w = int(hop * SR), int(win * SR)
    n = max(0, (len(x) - w) // h)
    return np.stack([x[i * h:i * h + w] for i in range(n)]), h

def pitch_track(x, fmin=60, fmax=1400):
    F, h = frames(x)
    win = np.hanning(F.shape[1])
    f0 = np.zeros(len(F)); hr = np.zeros(len(F)); rms = np.sqrt((F ** 2).mean(1) + 1e-12)
    lo, hi = int(SR / fmax), int(SR / fmin)
    for i, f in enumerate(F):
        f = (f - f.mean()) * win
        spec = np.fft.rfft(f, 2 * len(f))
        ac = np.fft.irfft(np.abs(spec) ** 2)[:len(f)]
        if ac[0] <= 0: continue
        ac /= ac[0]
        k = lo + np.argmax(ac[lo:hi])
        hr[i] = ac[k]; f0[i] = SR / k
    return f0, hr, rms, h / SR

def tonal_segments(name, min_dur=0.5):
    x = load(name)
    f0, hr, rms, dt = pitch_track(x)
    db = 20 * np.log10(rms + 1e-9)
    floor = np.percentile(db, 30)
    voiced = (hr > 0.55) & (db > floor + 8)
    segs, i = [], 0
    while i < len(voiced):
        if voiced[i]:
            j = i
            while j < len(voiced) and (voiced[j] or (j + 1 < len(voiced) and voiced[j + 1])): j += 1
            if (j - i) * dt >= min_dur:
                ff = f0[i:j]
                segs.append({'file': name, 't0': round(i * dt, 2), 'dur': round((j - i) * dt, 2), 'f0': round(float(np.median(ff)), 1),
                             'glide': round(float(np.log2(np.median(ff[-5:]) / np.median(ff[:5]))), 2), 'hr': round(float(hr[i:j].mean()), 2), 'db': round(float(db[i:j].mean() - floor), 1)})
            i = j
        i += 1
    return segs

def onsets(name, top=6):
    x = load(name)
    F, h = frames(x, 0.01, 0.03)
    e = 20 * np.log10(np.sqrt((F ** 2).mean(1)) + 1e-9)
    d = np.diff(e, prepend=e[0])
    idx = np.argsort(-d)[:top * 8]
    picks = []
    for k in idx:
        if all(abs(k - p) > 150 for p in picks): picks.append(k)
        if len(picks) >= top: break
    return [{'file': name, 't': round(k * 0.01, 2), 'rise_db': round(float(d[k]), 1), 'peak_db': round(float(e[k:k + 50].max()), 1)} for k in sorted(picks)]

def steady(name, seg=1.0):
    x = load(name)
    n = int(seg * SR); out = []
    for i in range(0, len(x) - n, n // 2):
        s = x[i:i + n]; r = np.sqrt((s ** 2).mean())
        sp = np.abs(np.fft.rfft(s * np.hanning(n))); fr = np.fft.rfftfreq(n, 1 / SR)
        cen = (sp * fr).sum() / (sp.sum() + 1e-9)
        out.append({'t': round(i / SR, 1), 'db': round(float(20 * np.log10(r + 1e-9)), 1), 'centroid': int(cen)})
    return out

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'tonal':
        for f in sys.argv[2:]:
            for s in tonal_segments(f): print(json.dumps(s))
    elif mode == 'onsets':
        for f in sys.argv[2:]: print(json.dumps(onsets(f)))
    elif mode == 'steady':
        for f in sys.argv[2:]:
            print(f); [print('  ', json.dumps(s)) for s in steady(f)]
