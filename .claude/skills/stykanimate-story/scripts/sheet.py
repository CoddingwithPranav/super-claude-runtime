import json, sys
from PIL import Image, ImageDraw
V = json.load(open("work/phrases.json")); fps = 30
ts = [(s["start"] + s["end"]) / 2 for s in V["sentences"]]
cols, w, h = 5, 216, 384
W = Image.new("RGB", (cols * w, ((len(ts) + cols - 1) // cols) * (h + 20)), "white"); d = ImageDraw.Draw(W)
for i, t in enumerate(ts):
    f = min(int(t * fps), json.load(open("work/timeline.json"))["frames"] - 1)
    im = Image.open(f"{sys.argv[1]}/frame-{f:06d}.png").convert("RGB").resize((w, h))
    x, y = (i % cols) * w, (i // cols) * (h + 20); W.paste(im, (x, y)); d.text((x + 4, y + h + 3), f"{i} t={t:.1f}", fill="black")
W.save(sys.argv[2])
