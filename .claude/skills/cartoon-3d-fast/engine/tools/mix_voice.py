"""Voice-first remix (operator 2026-11-09: "less voice, more background, does not sound well").

  python3 tools/mix_voice.py [video_in] [video_out]   -> work/mix_v2.wav, work/master_v2.wav, video_out (picture copied)

mix.py put music and SFX only 6 dB under the voice with no ducking, so the bed buried the narration. Here:
  voice : high-pass 80 Hz, +2.5 dB presence at 3 kHz, gentle 2.5:1 compression (it reads on phone speakers)
  music : gated RMS 18 dB under the voice, then sidechain-ducked by the voice (about -6 dB more while he speaks)
  sfx   : gated RMS 12 dB under the voice, peaks never above half the voice's peak
then -14 LUFS (two-pass loudnorm, -1.5 dBTP). The picture is stream-copied from the published film.
"""
import json, subprocess, sys
import numpy as np

SR = 48000
VIN = sys.argv[1] if len(sys.argv) > 1 else "out/ep1.mp4"
VOUT = sys.argv[2] if len(sys.argv) > 2 else "out/ep1_v2.mp4"
MUSIC_UNDER, SFX_UNDER = 18.0, 12.0


def load(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<i2").astype(np.float64) / 32768


def gated_rms(x, block=0.4, gate_db=-40):
    n = int(block * SR); b = x[: len(x) // n * n].reshape(-1, n); r = np.sqrt((b ** 2).mean(1))
    keep = r > r.max() * 10 ** (gate_db / 20)
    return float(np.sqrt((r[keep] ** 2).mean())) if keep.any() else 1e-9


db = lambda v: 20 * np.log10(max(v, 1e-9))  # noqa: E731
vo, mu, fx = load("work/vo.wav"), load("work/music.wav"), load("work/sfx.wav")
vr, vp = gated_rms(vo), np.abs(vo).max()
mg = db(vr) - MUSIC_UNDER - db(gated_rms(mu))
fg = min(db(vr) - SFX_UNDER - db(gated_rms(fx)), db(0.5 * vp) - db(np.abs(fx).max()))
print(f"voice gated {db(vr):.1f} dBFS; music gain {mg:+.1f} dB; sfx gain {fg:+.1f} dB")

graph = (
    "[0:a]aformat=channel_layouts=mono,highpass=f=80,equalizer=f=3000:t=q:w=1.2:g=2.5,"
    "acompressor=threshold=-22dB:ratio=2.5:attack=8:release=180:makeup=2[v];"
    "[v]asplit[v1][vkey];"
    f"[1:a]aformat=channel_layouts=mono,volume={mg:.2f}dB[m];"
    "[m][vkey]sidechaincompress=threshold=0.02:ratio=4:attack=25:release=450[md];"
    f"[2:a]aformat=channel_layouts=mono,volume={fg:.2f}dB[f];"
    "[v1][md][f]amix=inputs=3:normalize=0:duration=longest[out]"
)
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", "work/vo.wav", "-i", "work/music.wav", "-i", "work/sfx.wav",
                "-filter_complex", graph, "-map", "[out]", "-ar", str(SR), "work/mix_v2.wav"], check=True)
# two-pass loudnorm to -14 LUFS
r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", "work/mix_v2.wav", "-af",
                    "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True)
m = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
ln = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
      f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", "work/mix_v2.wav", "-af", ln, "-ar", str(SR), "-ac", "2",
                "work/master_v2.wav"], check=True)
if VIN == "-":  # cartoon-3d-fast: audio only, make.sh muxes it with the frames + captions
    print("wrote work/master_v2.wav"); sys.exit(0)
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", VIN, "-i", "work/master_v2.wav", "-map", "0:v", "-map", "1:a",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", VOUT], check=True)
print("wrote", VOUT)
