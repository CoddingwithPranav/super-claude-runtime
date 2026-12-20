"""Turn each still into a moving shot: Depth-Anything-V2 depth map, then a 2.5D camera move
(near things move more than far things) rendered on the GPU with grid_sample, plus a slow
breathing light flicker. Writes clips/shot-NN.mp4 at 1080x1920, 30 fps, exact shot length.
usage: animate.py [index...]   (uses picks.json to choose v0/v1 per shot, default v0)"""
import json, math, os, subprocess, sys
import numpy as np, torch, torch.nn.functional as F
from PIL import Image
from transformers import pipeline
from shots import SHOTS

W, H, FPS = 1080, 1920, 30
dev = 'cuda'
os.makedirs('clips', exist_ok=True); os.makedirs('depth', exist_ok=True)
picks = json.load(open('picks.json')) if os.path.exists('picks.json') else {}
depth_pipe = pipeline('depth-estimation', model='depth-anything/Depth-Anything-V2-Small-hf', device=0)

# camera moves: (dx, dy, zoom) at the end of the shot; parallax scales with nearness
MOVES = {'push': (0.0, 0.0, 0.12), 'pull': (0.0, 0.0, -0.10), 'pan_l': (-0.05, 0.0, 0.05), 'pan_r': (0.05, 0.0, 0.05),
         'rise': (0.0, -0.05, 0.06), 'sink': (0.0, 0.05, 0.06), 'drift': (0.03, -0.015, 0.05)}


def ease(k): return k * k * (3 - 2 * k)


def render(i):
    ch, _, dur, _, move = SHOTS[i]
    src = f'stills/shot-{i:02d}-{picks.get(str(i), "v0")}.png'
    img = Image.open(src).convert('RGB')
    dpath = f'depth/shot-{i:02d}.npy'
    if os.path.exists(dpath): d = np.load(dpath)
    else:
        d = np.asarray(depth_pipe(img)['depth'], dtype=np.float32); np.save(dpath, d)
    # upscale still with Lanczos to 1.15x the frame so moves never show an edge
    big = img.resize((int(W * 1.15), int(H * 1.15)), Image.LANCZOS)
    t_img = torch.from_numpy(np.asarray(big)).permute(2, 0, 1)[None].float().div(255).to(dev)
    dm = torch.from_numpy(d)[None, None].to(dev)
    dm = F.interpolate(dm, size=(H, W), mode='bilinear', align_corners=False)
    dm = (dm - dm.min()) / (dm.max() - dm.min() + 1e-6)          # 1 = near
    dm = F.avg_pool2d(F.pad(dm, (7, 7, 7, 7), mode='replicate'), 15, 1)  # soften depth edges
    ys, xs = torch.meshgrid(torch.linspace(-1, 1, H, device=dev), torch.linspace(-1, 1, W, device=dev), indexing='ij')
    dx, dy, zoom = MOVES[move]
    n = round(dur * FPS)
    out = f'clips/shot-{i:02d}.mp4'
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    base = 1 / 1.15
    for f in range(n):
        k = ease(f / max(n - 1, 1))
        z = 1 + zoom * k
        par = 0.035 * k                                   # parallax amount grows over the shot
        sx = xs * base / z + dx * k + (dm[0, 0] - 0.5) * par * (1 if dx >= 0 else -1) * (1 if dx != 0 else 0)
        sy = ys * base / z + dy * k + (dm[0, 0] - 0.5) * par * (1 if dy >= 0 else -1) * (1 if dy != 0 else 0)
        if move in ('push', 'pull'):                      # dolly: near things grow faster than far ones
            s = 1 + (dm[0, 0] - 0.5) * 0.06 * k * (1 if move == 'push' else -1)
            sx, sy = sx / s, sy / s
        frame = F.grid_sample(t_img, torch.stack([sx, sy], -1)[None], mode='bicubic', padding_mode='reflection', align_corners=False)
        flicker = 1 + 0.025 * math.sin(f / FPS * 2 * math.pi * 0.7 + i) + 0.012 * math.sin(f / FPS * 2 * math.pi * 3.1 + i * 2)
        frame = (frame * flicker).clamp(0, 1)
        ff.stdin.write((frame[0].permute(1, 2, 0).mul(255).byte().cpu().numpy()).tobytes())
    ff.stdin.close(); ff.wait()
    print(out, n, 'frames', flush=True)


for i in ([int(a) for a in sys.argv[1:]] or range(len(SHOTS))):
    render(i)
