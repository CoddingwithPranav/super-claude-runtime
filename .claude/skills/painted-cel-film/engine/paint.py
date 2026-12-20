"""Z3 · painted SVG kit. Every scene is layers of hand-shaped vector paint: soft gradients, wobbling edges (a seeded
jitter on every outline), atmospheric haze between depth planes, light shafts and a paper grain over everything.
Functions return SVG strings; scenes are assembled from them and animated by GSAP in the HyperFrames page."""
import math, random

W, H = 1080, 1920
_gid = [0]
def gid(p='g'): _gid[0] += 1; return f'{p}{_gid[0]}'

def wob(pts, seed, amp=3.0, step=28):
    """Subdivide a closed polygon and jitter it: hand-cut edges instead of ruler lines."""
    r = random.Random(seed); out = []
    for i in range(len(pts)):
        (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % len(pts)]
        n = max(1, int(math.hypot(x1 - x0, y1 - y0) / step))
        for k in range(n):
            t = k / n; out.append((x0 + (x1 - x0) * t + r.uniform(-amp, amp), y0 + (y1 - y0) * t + r.uniform(-amp, amp)))
    return out

def path(pts, close=True):
    """Smooth closed path through points (Catmull-Rom → cubic Bézier)."""
    n = len(pts); s = f'M{pts[0][0]:.1f},{pts[0][1]:.1f}'
    for i in range(n if close else n - 1):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6); c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        s += f' C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}'
    return s + (' Z' if close else '')

def poly(pts): return 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + ' Z'

def lin(stops, x1=0, y1=0, x2=0, y2=1):
    i = gid('lg'); st = ''.join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in [(s + (1,))[:3] for s in stops])
    return i, f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{st}</linearGradient>'

def rad(stops, cx=.5, cy=.5, r=.5):
    i = gid('rg'); st = ''.join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in [(s + (1,))[:3] for s in stops])
    return i, f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">{st}</radialGradient>'

def defs_common():
    return '''<filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="7"/>
      <feColorMatrix values="0 0 0 0 .5  0 0 0 0 .45  0 0 0 0 .4  0 0 0 .55 0"/></filter>
    <filter id="brush" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="9"/></filter>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="18"/></filter>
    <filter id="softer" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="45"/></filter>
    <filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'''

def cloud(cx, cy, w, h, body, rim, shade, seed):
    """A painted cumulus: several lobes, a lit upper rim, a shadowed belly."""
    r = random.Random(seed); out = ''
    lobes = [(cx + r.uniform(-w * .45, w * .45), cy + r.uniform(-h * .25, h * .2), r.uniform(.25, .45) * w) for _ in range(7)]
    base = wob([(cx - w * .55, cy + h * .25), (cx + w * .55, cy + h * .25), (cx + w * .5, cy + h * .45), (cx - w * .5, cy + h * .45)], seed, 6)
    out += f'<path d="{path(base)}" fill="{shade}"/>'
    for (x, y, rr) in lobes:
        pts = [(x + rr * math.cos(a) * 1.15, y + rr * .55 * math.sin(a)) for a in [k * math.pi / 8 for k in range(16)]]
        out += f'<path d="{path(wob(pts, seed + int(x), 4, 20))}" fill="{body}"/>'
    for (x, y, rr) in lobes[:4]:   # lit rims on the top lobes
        pts = [(x + rr * math.cos(a) * 1.05, y - rr * .12 + rr * .45 * math.sin(a)) for a in [math.pi + k * math.pi / 10 for k in range(11)]]
        out += f'<path d="{path(pts + [(x + rr * .7, y + rr * .05), (x - rr * .7, y + rr * .05)])}" fill="{rim}" opacity=".75"/>'
    return f'<g filter="url(#brush)">{out}</g>'

def haze(y0, y1, col, a):
    i, d = lin([(0, col, 0), (.5, col, a), (1, col, 0)])
    return f'<defs>{d}</defs><rect x="-200" y="{y0}" width="{W + 400}" height="{y1 - y0}" fill="url(#{i})"/>'

def shafts(x, y, n, length, col, a, seed, spread=.9):
    r = random.Random(seed); out = ''
    for k in range(n):
        ang = math.pi / 2 + r.uniform(-spread / 2, spread / 2); w = r.uniform(30, 110)
        x2, y2 = x + math.cos(ang) * length, y + math.sin(ang) * length
        i, d = lin([(0, col, a * r.uniform(.4, 1)), (1, col, 0)], 0, 0, 0, 1)
        out += f'<defs>{d}</defs><path d="{poly([(x, y), (x2 - w, y2), (x2 + w, y2)])}" fill="url(#{i})" filter="url(#soft)"/>'
    return f'<g style="mix-blend-mode:screen">{out}</g>'

def grain(op=.32):
    return f'<rect width="{W}" height="{H}" filter="url(#paper)" opacity="{op}" style="mix-blend-mode:multiply"/>'

# ---------------- the city (Mumbai) ----------------
def skyline(y, seed, col, lit=None, scale=1.0, dome=False, x0=-120, x1=W + 120):
    """A row of towers / chawls: flat roofs, water tanks, antennas; `lit` = window colour or None."""
    r = random.Random(seed); out = ''; x = x0
    while x < x1:
        w = r.uniform(60, 170) * scale; h = r.uniform(80, 420) * scale
        top = y - h; pts = [(x, y + 400), (x, top), (x + w, top), (x + w, y + 400)]
        out += f'<path d="{poly(wob(pts, seed + int(x), 1.5 * scale, 40))}" fill="{col}"/>'
        if r.random() < .45: tw = w * .28; out += f'<rect x="{x + w * .3:.1f}" y="{top - 26 * scale:.1f}" width="{tw:.1f}" height="{26 * scale:.1f}" rx="{4 * scale:.1f}" fill="{col}"/>'
        if r.random() < .35: out += f'<line x1="{x + w * .75:.1f}" y1="{top:.1f}" x2="{x + w * .75:.1f}" y2="{top - 60 * scale:.1f}" stroke="{col}" stroke-width="{2.5 * scale:.1f}"/>'
        if lit:
            for row in range(int(h / (26 * scale)) - 1):
                for col_i in range(int(w / (20 * scale)) - 1):
                    if r.random() < .14: out += f'<rect x="{x + 8 * scale + col_i * 20 * scale:.1f}" y="{top + 12 * scale + row * 26 * scale:.1f}" width="{8 * scale:.1f}" height="{11 * scale:.1f}" fill="{lit}" opacity="{r.uniform(.55, 1):.2f}"/>'
        x += w + r.uniform(0, 20) * scale
    if dome:   # a temple dome and shikhara among the roofs
        dx = x0 + (x1 - x0) * .62; out += f'<path d="M{dx - 70 * scale},{y - 120 * scale} Q{dx},{y - 300 * scale} {dx + 70 * scale},{y - 120 * scale} Z" fill="{col}"/><rect x="{dx - 80 * scale}" y="{y - 125 * scale}" width="{160 * scale}" height="{530 * scale}" fill="{col}"/><line x1="{dx}" y1="{y - 295 * scale}" x2="{dx}" y2="{y - 345 * scale}" stroke="{col}" stroke-width="{4 * scale}"/>'
    return out

def cables(y, seed, col, n=4, sag=60):
    r = random.Random(seed); out = ''
    for k in range(n):
        ya = y + r.uniform(-80, 80); yb = y + r.uniform(-80, 80)
        out += f'<path d="M-50,{ya:.0f} Q{W / 2 + r.uniform(-200, 200):.0f},{max(ya, yb) + sag + r.uniform(0, 60):.0f} {W + 50},{yb:.0f}" fill="none" stroke="{col}" stroke-width="{r.uniform(2, 4):.1f}"/>'
    return out

def crows(cx, cy, n, seed, col, t=0):
    r = random.Random(seed); out = ''
    for k in range(n):
        x = cx + r.uniform(-260, 260) + t * r.uniform(20, 50); y = cy + r.uniform(-120, 120); s = r.uniform(.6, 1.2); fl = math.sin(t * 9 + k) * 6 * s
        out += f'<path d="M{x - 14 * s:.1f},{y + fl:.1f} Q{x - 6 * s:.1f},{y - 6 * s:.1f} {x:.1f},{y:.1f} Q{x + 6 * s:.1f},{y - 6 * s:.1f} {x + 14 * s:.1f},{y + fl:.1f}" fill="none" stroke="{col}" stroke-width="{2.6 * s:.1f}" stroke-linecap="round"/>'
    return out
