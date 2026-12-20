"""Voice-first mix (the operator's proven levels, from ricksclips mix_voice.py 2026-11-09):
  voice : high-pass 80 Hz, +2.5 dB at 3 kHz, gentle compression
  music : gated RMS 18 dB under the voice, ducked ~6 dB more while the voice speaks
  sfx   : gated RMS 12 dB under the voice
then -14 LUFS / -1.5 dBTP (two-pass loudnorm) -> work/master.wav

  uv run --with numpy python mix.py <film dir>        (reads work/vo.wav, work/music.wav, work/sfx.wav)
"""
import json, os, subprocess, sys
import numpy as np

SR = 48000
MUSIC_UNDER, SFX_UNDER, DUCK_DB = 18.0, 12.0, 6.0
D = sys.argv[1] if len(sys.argv) > 1 else "."
W = os.path.join(D, "work")


def load(path, af=None):
    cmd = ["ffmpeg", "-loglevel", "error", "-i", path] + (["-af", af] if af else []) + ["-ac", "1", "-ar", str(SR), "-f", "s16le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, "<i2").astype(np.float64) / 32768


def grms(x):  # RMS over the loud half of 50 ms windows: what the ear calls "level"
    n = SR // 20; w = x[: len(x) // n * n].reshape(-1, n); r = np.sqrt((w ** 2).mean(1)); r = r[r > np.median(r)]
    return float(np.sqrt((r ** 2).mean())) if len(r) else 1e-9


voice = load(f"{W}/vo.wav", "highpass=f=80,equalizer=f=3000:t=q:w=1:g=2.5,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120")
music, sfx = load(f"{W}/music.wav"), load(f"{W}/sfx.wav")
n = max(len(voice), len(music), len(sfx))
pad = lambda x: np.pad(x, (0, n - len(x)))
voice, music, sfx = pad(voice), pad(music), pad(sfx)
v = grms(voice)
music *= v / grms(music) * 10 ** (-MUSIC_UNDER / 20)
sfx *= v / grms(sfx) * 10 ** (-SFX_UNDER / 20)
# sidechain duck: a smoothed voice envelope pulls the music down while he speaks
env = np.convolve(np.abs(voice), np.ones(SR // 10) / (SR // 10), "same")
on = np.clip(env / (np.percentile(env[env > 0], 60) + 1e-9), 0, 1)
on = np.convolve(on, np.ones(SR // 4) / (SR // 4), "same")
music *= 10 ** (-DUCK_DB * on / 20)
mix = voice + music + sfx
mix /= max(1.0, np.abs(mix).max() / 0.95)
raw = f"{W}/mix_raw.wav"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", raw],
               input=(mix * 32767).astype("<i2").tobytes(), check=True)
m = subprocess.run(["ffmpeg", "-i", raw, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                   capture_output=True, text=True).stderr
j = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af",
                f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:"
                f"measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true",
                "-ar", str(SR), "-ac", "2", f"{W}/master.wav"], check=True)
print(f"master -> {W}/master.wav (voice-first: music -{MUSIC_UNDER} dB ducked, sfx -{SFX_UNDER} dB, -14 LUFS)")
