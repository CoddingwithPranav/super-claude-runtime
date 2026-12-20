"""Align the operator's recorded voiceover to work/script.txt (reference/spec.json "timing").

  python3 tools/align.py path/to/voice.mp3 [--speed 1.0]   -> work/vo.wav + work/phrases.json (same schema as voice.py)

Claude can't hear audio, so: ffmpeg silencedetect (-35 dB, 0.12 s) finds the speech segments; the script is split into
phrases at punctuation; a DP matches phrase groups to segment groups by syllable count vs duration, penalising a
sentence end that falls inside one segment; words are spread by syllables inside their phrase's time. The voice is
never edited beyond --speed (rubberband, pitch kept). Prints every phrase with its time so a mismatch is visible:
if script and audio don't match, stop and ask (the only question the spec allows).
"""
import argparse, json, math, re, subprocess

ap = argparse.ArgumentParser(); ap.add_argument("audio"); ap.add_argument("--speed", type=float, default=1.0); ap.add_argument("--script", default="work/script.txt")
a = ap.parse_args(); FPS = 30

af = ["-af", f"rubberband=tempo={a.speed}"] if abs(a.speed - 1) > 1e-3 else []
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", a.audio, *af, "-ac", "1", "-ar", "24000", "work/vo.wav"], check=True)
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", "work/vo.wav"], capture_output=True, text=True).stdout)
log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", "work/vo.wav", "-af", "silencedetect=noise=-35dB:d=0.12", "-f", "null", "-"], capture_output=True, text=True).stderr
sil = [(float(s), float(e)) for s, e in zip(re.findall(r"silence_start: ([\d.]+)", log), re.findall(r"silence_end: ([\d.]+)", log))]
segs, t = [], 0.0
for s, e in sil:
    if s - t > 0.05: segs.append([t, s])
    t = e
if dur - t > 0.05: segs.append([t, dur])

def syl(w):
    w = re.sub(r"[^a-z]", "", w.lower())
    if not w: return 1
    n = len(re.findall(r"[aeiouy]+", w)) - (1 if w.endswith("e") and not w.endswith(("le", "ee")) and len(w) > 2 else 0)
    return max(1, n)

text = open(a.script).read().replace("\n", " ")
phr = [p.strip() for p in re.findall(r"[^,.;:?!…]+[,.;:?!…]*(?:\.\.\.)?", text) if p.strip() and re.search(r"\w", p)]
P = [{"text": p, "words": re.findall(r"[\w'\-]+", p), "end": bool(re.search(r"[.?!…]$", p))} for p in phr]
for p in P: p["syl"] = sum(syl(w) for w in p["words"])
rate = sum(p["syl"] for p in P) / sum(e - s for s, e in segs)  # syllables per second of speech

# DP over (phrases used i, segments used j); a step pairs a phrase group with a segment group (one side has size 1)
INF = float("inf"); n, m = len(P), len(segs)
D = [[INF] * (m + 1) for _ in range(n + 1)]; B = [[None] * (m + 1) for _ in range(n + 1)]; D[0][0] = 0
for i in range(n + 1):
    for j in range(m + 1):
        if D[i][j] == INF: continue
        for kp, ks in [(1, 1), (1, 2), (1, 3), (2, 1), (3, 1)]:
            if i + kp > n or j + ks > m: continue
            sy = sum(p["syl"] for p in P[i:i + kp]); d = segs[j + ks - 1][1] - segs[j][0]
            c = math.log((sy / rate) / max(d, 0.05)) ** 2
            if kp > 1 and any(p["end"] for p in P[i:i + kp - 1]): c += 2.0  # a sentence end with no pause after it
            if ks > 1: c += 0.15 * (ks - 1)
            if D[i][j] + c < D[i + kp][j + ks]: D[i + kp][j + ks] = D[i][j] + c; B[i + kp][j + ks] = (kp, ks)
if D[n][m] == INF: raise SystemExit(f"could not align {n} phrases to {m} speech segments: script and audio don't match — ask")

steps, i, j = [], n, m
while i or j: kp, ks = B[i][j]; steps.append((i - kp, kp, j - ks, ks)); i, j = i - kp, j - ks
steps.reverse()
phrases, words = [], []
for i0, kp, j0, ks in steps:
    group, sg = P[i0:i0 + kp], segs[j0:j0 + ks]
    # speech time inside these segments, spread over the group's words by syllables
    ws = [(w, syl(w), gi) for gi, p in enumerate(group) for w in p["words"]]
    total = sum(s for _, s, _ in ws); speech = sum(e - s for s, e in sg)
    def at(x):  # x seconds of speech into the group -> wall-clock time, skipping the silences between segments
        for s, e in sg:
            if x <= e - s: return s + x
            x -= e - s
        return sg[-1][1]
    acc, cur = 0.0, {}
    for w, s, gi in ws:
        st, en = at(acc / total * speech), at((acc + s) / total * speech); acc += s
        item = {"w": w, "start": round(st, 3), "end": round(en, 3), "f": round(st * FPS)}; words.append(item)
        cur.setdefault(gi, []).append(item)
    for gi, p in enumerate(group):
        ww = cur[gi]; phrases.append({"text": p["text"], "start": ww[0]["start"], "end": ww[-1]["end"], "words": ww, "sentenceEnd": p["end"]})
sents, buf = [], []
for p in phrases:
    buf.append(p)
    if p["sentenceEnd"]: sents.append({"text": " ".join(x["text"] for x in buf), "start": buf[0]["start"], "end": buf[-1]["end"]}); buf = []
if buf: sents.append({"text": " ".join(x["text"] for x in buf), "start": buf[0]["start"], "end": buf[-1]["end"]})
for k, p in enumerate(phrases): p["i"] = k; p["f0"] = round(p["start"] * FPS); p["f1"] = round(p["end"] * FPS)
out = {"fps": FPS, "duration": round(dur, 3), "frames": round(dur * FPS), "voice": "recorded", "speed": a.speed, "sentences": sents, "phrases": phrases, "words": words}
json.dump(out, open("work/phrases.json", "w"), indent=1)
for p in phrases: print(f"{p['start']:6.2f}-{p['end']:6.2f}  {p['text']}")
# check: pauses should fall at sentence ends
gaps = [(segs[k][1], segs[k + 1][0]) for k in range(m - 1)]
for p in phrases:
    if p["sentenceEnd"] and not any(abs(g[0] - p["end"]) < 0.25 for g in gaps) and p is not phrases[-1]: print(f"  ! no pause after sentence end: {p['text']!r}")
print(f"\n{len(words)} words, {len(phrases)} phrases, {len(segs)} speech segments, {dur:.2f}s = {out['frames']} frames, cost {D[n][m]:.2f}")
