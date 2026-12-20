# Flicker and pop finder: every frame against its neighbours, at low resolution.
# A pop is a frame that differs from both neighbours much more than they differ from each other;
# a stutter is a spike in frame-to-frame change that is not a planned cut.
import subprocess, sys, numpy as np, json

W, H, FPS = 192, 108, 48
CUTS = [21.0, 28.0, 33.0, 40.0, 44.5, 51.0, 55.5, 58.0, 68.4, 75.6, 80.6, 85.1, 88.1, 94.6]
src = sys.argv[1] if len(sys.argv) > 1 else 'frames/%05d.png'
cmd = ['ffmpeg', '-v', 'error', '-framerate', str(FPS), '-i', src, '-vf', f'scale={W}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
raw = subprocess.run(cmd, capture_output=True).stdout
f = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32)
n = len(f)
d = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2, 3))          # change from frame i to i+1
cutf = {int(round(c * FPS)) for c in CUTS}
report = {'frames': n, 'pops': [], 'jumps': []}
for i in range(1, n - 1):
    a = np.abs(f[i] - f[i - 1]).mean(); b = np.abs(f[i + 1] - f[i]).mean(); c = np.abs(f[i + 1] - f[i - 1]).mean()
    if i in cutf or i + 1 in cutf: continue
    if min(a, b) > 3.0 * c + 1.0: report['pops'].append({'frame': i, 't': round(i / FPS, 3), 'a': round(float(a), 2), 'b': round(float(b), 2), 'skip': round(float(c), 2)})
med = np.median(d)
for i in range(2, n - 3):
    if i + 1 in cutf: continue
    local = np.median(d[max(0, i - 12):i + 12])
    if d[i] > 4 * local + 2.0: report['jumps'].append({'frame': i, 't': round(i / FPS, 3), 'delta': round(float(d[i]), 2), 'local': round(float(local), 2)})
print(json.dumps(report, indent=1))
