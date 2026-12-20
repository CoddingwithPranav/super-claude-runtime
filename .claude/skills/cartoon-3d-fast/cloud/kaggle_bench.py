# sc-render-bench: can a Kaggle GPU box render cartoon-3d-fast (three.js in headless Chromium) faster than the RTX 3050?
# Renders frames 0-299 (10 s) of wwyd-lost-forest. Local baseline: 19-21 s wall at conc 2.
import glob, json, os, re, subprocess, time

R = {}
W = '/kaggle/working'
LF = '/tmp/lf'
os.makedirs(W, exist_ok=True)
D = 'shorts/2026-11-11-wwyd-lost-forest'


def sh(cmd, timeout=1800):
    t = time.time()
    p = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=timeout)
    out = (p.stdout + p.stderr)[-3000:]
    print(f'$ {cmd}\n{out}\n[{time.time() - t:.1f}s rc={p.returncode}]', flush=True)
    return p.returncode, out, time.time() - t


# 1. what the box is
R['nvidia_smi'] = sh('nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader')[1].strip()
R['nproc'] = sh('nproc')[1].strip()
R['driver_caps'] = os.environ.get('NVIDIA_DRIVER_CAPABILITIES', '')
R['egl_libs'] = sh('ls /usr/lib/x86_64-linux-gnu/ | grep -iE "libEGL_nvidia|libGLESv2_nvidia|libnvidia-eglcore|libGLX_nvidia" || true')[1].strip()
R['vulkan_icd'] = sh('ls /usr/share/vulkan/icd.d /etc/vulkan/icd.d 2>/dev/null || true')[1].strip()

# 2. node + chromium 1148 (playwright 1.49.1)
t0 = time.time()
sh('find /kaggle/input -maxdepth 4 | head -30')
tgz = glob.glob('/kaggle/input/**/bundle.tgz', recursive=True)
if tgz:
    sh(f'mkdir -p {LF} && tar xzf {tgz[0]} -C {LF}')
else:  # Kaggle unpacked the archive itself: copy the tree that holds render.mjs
    src = os.path.dirname(glob.glob('/kaggle/input/**/render.mjs', recursive=True)[0])
    sh(f'mkdir -p {LF} && cp -r {src}/. {LF}/')
sh(f'ls {LF}')
if sh('node --version')[0] != 0:
    sh('curl -sL https://nodejs.org/dist/v20.18.1/node-v20.18.1-linux-x64.tar.xz | tar xJ -C /opt && ln -sf /opt/node-v20.18.1-linux-x64/bin/* /usr/local/bin/')
sh('cd /tmp && npx -y playwright@1.49.1 install --with-deps chromium', timeout=900)
CH = glob.glob('/root/.cache/ms-playwright/chromium-*/chrome-linux/chrome')[0]
R['setup_s'] = round(time.time() - t0, 1)

FLAGS = {
    'angle-egl': '--use-gl=angle --use-angle=gl-egl',
    'angle-vulkan': '--use-gl=angle --use-angle=vulkan --enable-features=Vulkan',
    'egl': '--use-gl=egl',
}


def wrapper(name):
    p = f'/tmp/chrome-gpu-{name}'  # render.mjs treats a CHROMIUM path containing "gpu" as a GPU browser
    open(p, 'w').write(f'#!/bin/sh\nexec {CH} {FLAGS[name]} --enable-gpu-rasterization --ignore-gpu-blocklist --no-sandbox "$@"\n')
    os.chmod(p, 0o755)
    return p


def render(chrome, frames, conc, out='bench'):
    env = f'DIR={D} CHROMIUM={chrome}' if chrome else f'DIR={D}'
    sh(f'rm -rf {LF}/{out}')
    rc, o, dt = sh(f'cd {LF} && {env} node render.mjs {frames} --out {out} --conc {conc}', timeout=2400)
    m = re.search(r'renderer: (.*)', o)
    sf = re.findall(r'([\d.]+) s/frame', o)
    return {'renderer': m.group(1) if m else None, 's_per_frame': float(sf[-1]) if sf else None, 'wall_s': round(dt, 1), 'rc': rc}


def is_gpu(r):
    return bool(r['renderer']) and not re.search(r'SwiftShader|llvmpipe|softpipe', r['renderer'])


# 3. probe each GPU path on 30 frames
def probe():
    res = {}
    for n in FLAGS:
        res[n] = render(wrapper(n), '0-29', 1)
    return res


R['probe'] = probe()
good = [n for n, r in R['probe'].items() if is_gpu(r)]

# 4. container exposes CUDA only? add the driver's userspace GL/EGL libs from the matching .run and probe again
if not good:
    ver = R['nvidia_smi'].split(',')[1].strip()
    R['egl_fix'] = sh(f'cd /tmp && curl -sLO https://us.download.nvidia.com/tesla/{ver}/NVIDIA-Linux-x86_64-{ver}.run || '
                      f'curl -sLO https://us.download.nvidia.com/XFree86/Linux-x86_64/{ver}/NVIDIA-Linux-x86_64-{ver}.run; '
                      f'sh NVIDIA-Linux-x86_64-{ver}.run --silent --no-kernel-module --no-kernel-module-source --no-x-check '
                      f'--no-nouveau-check --no-nvidia-modprobe --no-systemd --install-libglvnd --no-questions --ui=none; '
                      f'ls /usr/share/glvnd/egl_vendor.d/', timeout=900)[1][-600:]
    R['probe_after_fix'] = probe()
    good = [n for n, r in R['probe_after_fix'].items() if is_gpu(r)]

R['gpu_paths'] = good

# 5. the 10 s test: best GPU path at conc 1/2/4, or one CPU (SwiftShader) sample to show the fallback cost
runs = {}
if good:
    ch = wrapper(good[0])
    for c in (1, 2, 4):
        runs[f'{good[0]}_conc{c}'] = render(ch, '0-299', c)
else:
    runs['swiftshader_conc2_30f'] = render(None, '0-29', 2)
R['runs'] = runs

# 6. encode the 10 s clip: libx264 vs NVENC
if good:
    for name, codec in (('x264', '-c:v libx264 -preset medium -crf 18'), ('nvenc', '-c:v h264_nvenc -preset p5 -cq 19')):
        rc, o, dt = sh(f'cd {LF} && ffmpeg -loglevel error -y -framerate 30 -i bench/f%04d.jpg -t 10 -i {D}/work/master_v2.wav '
                       f'{codec} -pix_fmt yuv420p -c:a aac -shortest {W}/clip_{name}.mp4')
        R[f'encode_{name}_s'] = round(dt, 1) if rc == 0 else f'failed: {o[-200:]}'

print(json.dumps(R, indent=1))
json.dump(R, open(f'{W}/results.json', 'w'), indent=1)
