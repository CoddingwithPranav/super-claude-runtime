"""Contact sheets.  python3 tools/sheet.py stills [out.png] [--cols 4]   — tile stills/*.jpg with their frame and time
                   python3 tools/sheet.py video out/short.mp4 [out.png] [--fps 2]  — the finish QA sheet, from the encode
Look at every sheet before the long render and after the encode (reference/spec.json "look_check")."""
import glob, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont

def font(sz):
    for f in ["/usr/share/fonts/TTF/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]:
        if os.path.exists(f): return ImageFont.truetype(f, sz)
    return ImageFont.load_default()

def tile(paths, labels, out, cols=4, tw=270):
    a = Image.open(paths[0]); tw = tw if a.height > a.width else int(tw * 1.5); th = int(tw * a.height / a.width); rows = (len(paths) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw, rows * (th + 26)), "#111")
    d = ImageDraw.Draw(sheet); F = font(16)
    for i, (p, lab) in enumerate(zip(paths, labels)):
        im = Image.open(p).convert("RGB").resize((tw, th), Image.LANCZOS)
        x, y = (i % cols) * tw, (i // cols) * (th + 26)
        sheet.paste(im, (x, y + 26)); d.text((x + 6, y + 4), lab, fill="#ffd23f", font=F)
    sheet.save(out); print(out, f"{len(paths)} tiles")

args = sys.argv[1:]
cols = int(args[args.index("--cols") + 1]) if "--cols" in args else 4
if args and args[0] == "video":
    video = args[1]; out = args[2] if len(args) > 2 and not args[2].startswith("--") else "out/qa-sheet.png"
    fps = float(args[args.index("--fps") + 1]) if "--fps" in args else 2
    tmp = tempfile.mkdtemp()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-i", video, "-vf", f"fps={fps}", f"{tmp}/q%04d.jpg"], check=True)
    ps = sorted(glob.glob(f"{tmp}/q*.jpg"))
    tile(ps, [f"{i / fps:.1f}s" for i in range(len(ps))], out, cols=max(cols, 8), tw=135)
else:
    out = args[1] if len(args) > 1 and not args[1].startswith("--") else "out/stills-sheet.png"
    ps = sorted(glob.glob("stills/f*.jpg"))
    tile(ps, [f"f{int(os.path.basename(p)[1:5])}  {int(os.path.basename(p)[1:5]) / 30:.2f}s" for p in ps], out, cols=cols)
