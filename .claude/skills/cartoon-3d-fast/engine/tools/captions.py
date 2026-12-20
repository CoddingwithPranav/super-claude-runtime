"""Word captions + beat labels as an ASS file for a vertical Short (cartoon-3d-fast).

  python3 tools/captions.py [shorts/<slug>]   (run inside the short's folder: reads work/phrases.json, shots.json,
                                               work/plan.json; writes work/captions.ass)

Captions: chunks of <= 3 words INSIDE each Kokoro phrase (never across a sentence), the spoken word in yellow,
Anton 96 px with a thick black outline at ~68 % of the height (clear of the Shorts/Reels bottom UI and the right
rail). Each event ends where the next one starts, so two chunks never overlap. Labels (shots.json "label") show for
2.2 s at the top in a yellow box from the shot's first frame.
"""
import json, os
FPS = 30
T = json.load(open("work/phrases.json")); doc = json.load(open("shots.json"))
plan = json.load(open("work/plan.json")) if os.path.exists("work/plan.json") else []

def ts(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"

head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Anton,118,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,1,0,1,9,3,2,90,150,600,1
Style: Lab,Anton,84,&H00141414,&H00141414,&H0032D2FF,&H0032D2FF,0,0,0,0,100,100,2,0,3,18,0,8,80,80,250,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
ev = []
chunks = []
for p in T["phrases"]:
    w = p["words"]; n = len(w)
    sizes = []
    while n > 0:
        k = 3 if n > 4 or n == 3 else 2 if n in (2, 4) else 1
        sizes.append(k); n -= k
    i = 0
    for k in sizes: chunks.append(w[i:i + k]); i += k
for ci, ch in enumerate(chunks):
    nxt = chunks[ci + 1][0]["start"] if ci + 1 < len(chunks) else ch[-1]["end"] + 0.6
    end_chunk = min(nxt, ch[-1]["end"] + 0.45)
    for wi, w in enumerate(ch):
        a = w["start"]; b = ch[wi + 1]["start"] if wi + 1 < len(ch) else end_chunk
        txt = " ".join(("{\\c&H0032D2FF&}" + x["w"].upper() + "{\\c&H00FFFFFF&}") if j == wi else x["w"].upper() for j, x in enumerate(ch))
        ev.append(f"Dialogue: 1,{ts(a)},{ts(b)},Cap,,0,0,0,,{{\\fad(40,0)}}{txt}")
shots = doc["shots"]
for k, s in enumerate(shots):
    if s.get("label") and k < len(plan):
        a = plan[k]["f0"] / FPS + 0.1
        ev.append(f"Dialogue: 2,{ts(a)},{ts(a + 2.2)},Lab,,0,0,0,,{{\\fad(120,200)\\t(0,180,\\fscx112\\fscy112)\\t(180,320,\\fscx100\\fscy100)}}{s['label']}")
open("work/captions.ass", "w").write(head + "\n".join(ev) + "\n")
print(f"work/captions.ass: {len(chunks)} caption chunks, {sum(1 for s in shots if s.get('label'))} labels")
