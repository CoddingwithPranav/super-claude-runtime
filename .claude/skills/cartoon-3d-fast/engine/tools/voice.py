"""Voice work/script.txt with the local Kokoro server, sentence by sentence, with exact word timestamps.

  python3 tools/voice.py [--voice bm_george] [--speed 1.06] [--url http://localhost:8880]

Writes work/vo.wav (24 kHz mono) and work/phrases.json — the same file tools/align.py writes for a voiceover the
operator recorded, so story.js never knows which one it got. Kokoro's /dev/captioned_speech returns every word's
start and end, so nothing here is estimated: a reaction keyed to a word lands on that word.
"""
import argparse, base64, io, json, os, re, urllib.request, wave

ap = argparse.ArgumentParser()
ap.add_argument("--voice", default=os.environ.get("VOICE", "bm_george"))
ap.add_argument("--speed", type=float, default=float(os.environ.get("SPEED", "1.06")))
ap.add_argument("--url", default=os.environ.get("KOKORO_URL", "http://localhost:8880"))
ap.add_argument("--script", default="work/script.txt")
a = ap.parse_args()

RATE, FPS = 24000, 30
# Long-form additions (2026-11-09): names in IPA (misaki "[word](/ipa/)"), a longer gap at blank-line paragraph breaks,
# and short punch lines / quotes spoken slower (SLOW x speed). Kokoro's timestamps still come back per word.
NAMES = {"Juliane's": "juːliˈɑːnəz", "Juliane": "juːliˈɑːnə", "Koepcke": "kˈœpkə", "Panguana": "pɑŋɡwˈɑːnə",
         "Pucallpa": "pukˈɑjpə", "Hans-Wilhelm": "hˈɑns vˈɪlhɛlm", "LANSA": "lˈænsə", "Herzog": "hˈɛɹtsɔɡ", "Maria": "məɹˈiːə"}
PARA_GAP = float(os.environ.get("PARA_GAP", "1.1")); SLOW = float(os.environ.get("SLOW", "0.9"))
def ipa(text):
    for k, v in NAMES.items():
        text = re.sub(rf"(?<![\w\[]){re.escape(k)}(?![\w'])", f"[{k}](/{v}/)", text)
    return text
GAP = {"...": 0.6, ".": 0.22, "?": 0.26, "!": 0.22, ",": 0.0}  # pause appended after each sentence, by its ending


def tts(text, speed=None):
    body = json.dumps({"model": "kokoro", "input": ipa(text), "voice": a.voice, "speed": speed or a.speed,
                       "response_format": "wav", "return_timestamps": True, "stream": False}).encode()
    req = urllib.request.Request(f"{a.url}/dev/captioned_speech", body, {"Content-Type": "application/json"})
    d = json.load(urllib.request.urlopen(req, timeout=600))
    with wave.open(io.BytesIO(base64.b64decode(d["audio"]))) as w:
        assert w.getframerate() == RATE and w.getnchannels() == 1
        pcm = w.readframes(w.getnframes())
    return pcm, d["timestamps"]


raw = open(a.script).read().strip()
# Sentences end at . ? ! or an ellipsis; "..." inside a sentence becomes a held breath before the payoff.
# A blank line ends a paragraph: the sentence before it gets PARA_GAP of silence.
sentences, para_end = [], set()
for para in re.split(r"\n\s*\n", raw):
    for s in re.split(r'(?<=[.?!])\s+|(?<=[.?!]")\s+', para.replace("\n", " ")):
        if s.strip(): sentences.append(s.strip())
    para_end.add(len(sentences) - 1)
pcm, t, words, phrases, sents = b"", 0.0, [], [], []
for si, s in enumerate(sentences):
    parts = [p.strip() for p in re.split(r"(?<=\.\.\.)\s+", s) if p.strip()]  # "casualty... was the pig" -> two takes
    for p in parts:
        slow = p.startswith('"') or len(p.split()) <= 5
        audio, ts = tts(p.replace("...", ","), a.speed * SLOW if slow else None)
        dur = len(audio) / 2 / RATE
        cur = {"text": "", "start": None, "end": None, "words": []}
        for w in ts:
            tok = w["word"].strip()
            if not tok:
                continue
            if re.fullmatch(r"[^\w']+", tok):  # punctuation closes a phrase
                if cur["words"]:
                    phrases.append(cur); cur = {"text": "", "start": None, "end": None, "words": []}
                continue
            st, en = t + w["start_time"], t + w["end_time"]
            item = {"w": tok, "start": round(st, 3), "end": round(en, 3), "f": round(st * FPS)}
            words.append(item); cur["words"].append(item)
            cur["text"] = (cur["text"] + " " + tok).strip()
            cur["start"] = cur["start"] if cur["start"] is not None else item["start"]; cur["end"] = item["end"]
        if cur["words"]:
            phrases.append(cur)
        q = p.rstrip('"'); end = q[-3:] if q.endswith("...") else q[-1]
        gap = GAP.get(end, 0.3) + 0.2
        if si in para_end and p is parts[-1]: gap = PARA_GAP
        sents.append({"text": p, "start": round(t, 3), "end": round(t + dur, 3), "para": len([x for x in para_end if x < si])})
        pcm += audio + b"\0\0" * int(gap * RATE)
        t += dur + gap
        print(f"{t:6.2f}s  {p}")

# trim the trailing gap to a short tail so the final word is the final beat
tail = 0.6
pcm = pcm[: int((sents[-1]["end"] + tail) * RATE) * 2]
duration = len(pcm) / 2 / RATE
os.makedirs("work", exist_ok=True)
with wave.open("work/vo.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(pcm)
for i, p in enumerate(phrases):
    p["i"] = i; p["f0"] = round(p["start"] * FPS); p["f1"] = round(p["end"] * FPS)
out = {"fps": FPS, "duration": round(duration, 3), "frames": round(duration * FPS), "voice": a.voice, "speed": a.speed,
       "sentences": sents, "phrases": phrases, "words": words}
json.dump(out, open("work/phrases.json", "w"), indent=1)
print(f"\n{len(words)} words, {len(phrases)} phrases, {duration:.2f}s = {out['frames']} frames -> work/vo.wav, work/phrases.json")
