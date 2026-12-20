"""Code-painted backgrounds for StykAnimate films (Pillow + numpy): flat editorial sets that sit behind ink stick figures.
Every helper draws on a Canvas; `png()` returns the bytes `Doc.background()` takes.

    c = Canvas(1080, 1920); c.gradient((10,12,20), (30,34,50)); c.floor(1500, (20,20,24)); c.cone(540, 0, 900, 1500)
    c.stamp("NOV 12, 2026", 540, 220, 64); doc.background(c.png())
"""
import io, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = "/usr/share/fonts/noto/NotoSans-Black.ttf"
FONT_BOLD = "/usr/share/fonts/noto/NotoSans-Bold.ttf"
MONO = "/usr/share/fonts/noto/NotoSansMono-Bold.ttf"


def font(size, path=FONT):
    return ImageFont.truetype(path, size)


class Canvas:
    def __init__(self, w=1080, h=1920, color=(0, 0, 0)):
        self.w, self.h = w, h
        self.im = Image.new("RGB", (w, h), color)
        self.d = ImageDraw.Draw(self.im, "RGBA")

    # ------------------------------------------------ fills
    def gradient(self, top, bottom, y0=0, y1=None):
        y1 = y1 or self.h
        t = np.linspace(0, 1, y1 - y0)[:, None]
        rows = (np.array(top)[None, :] * (1 - t) + np.array(bottom)[None, :] * t).astype(np.uint8)
        band = np.repeat(rows[:, None, :], self.w, axis=1)
        self.im.paste(Image.fromarray(band, "RGB"), (0, y0))
        return self

    def floor(self, y, color, line=None):
        self.d.rectangle([0, y, self.w, self.h], fill=color)
        if line: self.d.rectangle([0, y, self.w, y + 6], fill=line)
        return self

    def rect(self, box, fill, outline=None, width=0, radius=0):
        if radius: self.d.rounded_rectangle(box, radius, fill=fill, outline=outline, width=width)
        else: self.d.rectangle(box, fill=fill, outline=outline, width=width)
        return self

    def ellipse(self, box, fill, outline=None, width=0):
        self.d.ellipse(box, fill=fill, outline=outline, width=width); return self

    def poly(self, pts, fill):
        self.d.polygon(pts, fill=fill); return self

    def line(self, pts, fill, width=6):
        self.d.line(pts, fill=fill, width=width, joint="curve"); return self

    # ------------------------------------------------ light
    def glow(self, x, y, r, color, strength=0.6):
        """Additive soft light blob."""
        layer = Image.new("RGB", (self.w, self.h), (0, 0, 0))
        ImageDraw.Draw(layer).ellipse([x - r, y - r, x + r, y + r], fill=tuple(int(c * strength) for c in color))
        layer = layer.filter(ImageFilter.GaussianBlur(r * 0.45))
        self.im = Image.fromarray(np.clip(np.asarray(self.im, np.int16) + np.asarray(layer, np.int16), 0, 255).astype(np.uint8))
        self.d = ImageDraw.Draw(self.im, "RGBA"); return self

    def cone(self, x, y_top, width_bottom, y_bottom, color=(255, 246, 220), strength=0.22):
        """A stage spotlight beam from (x, y_top) widening to the floor."""
        layer = Image.new("RGB", (self.w, self.h), (0, 0, 0))
        ImageDraw.Draw(layer).polygon([(x - 30, y_top), (x + 30, y_top), (x + width_bottom / 2, y_bottom),
                                       (x - width_bottom / 2, y_bottom)], fill=tuple(int(c * strength) for c in color))
        ImageDraw.Draw(layer).ellipse([x - width_bottom / 2, y_bottom - 60, x + width_bottom / 2, y_bottom + 60],
                                      fill=tuple(int(c * strength * 1.6) for c in color))
        layer = layer.filter(ImageFilter.GaussianBlur(28))
        self.im = Image.fromarray(np.clip(np.asarray(self.im, np.int16) + np.asarray(layer, np.int16), 0, 255).astype(np.uint8))
        self.d = ImageDraw.Draw(self.im, "RGBA"); return self

    def vignette(self, amount=0.55):
        yy, xx = np.mgrid[0:self.h, 0:self.w]
        r = np.sqrt(((xx - self.w / 2) / (self.w * 0.75)) ** 2 + ((yy - self.h / 2) / (self.h * 0.7)) ** 2)
        k = np.clip(1 - amount * np.clip(r - 0.35, 0, 1) ** 1.5, 0, 1)[..., None]
        self.im = Image.fromarray((np.asarray(self.im) * k).astype(np.uint8)); self.d = ImageDraw.Draw(self.im, "RGBA")
        return self

    def grain(self, amount=7, seed=1):
        rng = np.random.default_rng(seed)
        n = rng.normal(0, amount, (self.h, self.w, 1))
        self.im = Image.fromarray(np.clip(np.asarray(self.im, np.float32) + n, 0, 255).astype(np.uint8))
        self.d = ImageDraw.Draw(self.im, "RGBA"); return self

    # ------------------------------------------------ type
    def stamp(self, text, x, y, size, color=(245, 245, 240), path=FONT, anchor="mm", shadow=True, box=None, spacing=1.0):
        f = font(size, path)
        if box:  # a label plate behind the words
            l, t, r, b = self.d.textbbox((x, y), text, font=f, anchor=anchor)
            pad = size * 0.35
            self.d.rounded_rectangle([l - pad, t - pad * 0.7, r + pad, b + pad * 0.7], int(size * 0.18), fill=box)
        if shadow:
            self.d.text((x + size * 0.05, y + size * 0.06), text, font=f, fill=(0, 0, 0, 150), anchor=anchor)
        self.d.text((x, y), text, font=f, fill=color, anchor=anchor)
        return self

    def png(self):
        b = io.BytesIO(); self.im.save(b, "PNG", optimize=False, compress_level=3); return b.getvalue()


def rnd(seed):
    return random.Random(seed)
