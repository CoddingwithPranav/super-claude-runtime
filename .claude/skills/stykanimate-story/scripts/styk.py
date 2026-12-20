"""Write StykAnimate (Pivot-model) documents from code: rigs, poses, props, painted backgrounds, a camera, one keyframe
per output frame. The engine (`styk export --cpu`, run inside box.sh) turns the JSON into PNG frames.

    from styk import Doc, Rig, person, pose, lerp_pose, ease
    doc = Doc(1080, 1920, fps=30)
    man = doc.add(person("Jensen", jacket=True))
    bg = doc.background(png_bytes)
    for f in range(90):
        fr = doc.frame(bg=bg, cam=(540, 960, 1.0))
        fr.put(man, 540, 1400, pose("stand", facing=1))
    doc.write("film.json")

Angles: the document stores every segment's ABSOLUTE angle (radians, y down: 0 = right, pi/2 = down). `Rig.angles`
turns a readable pose (degrees, relative to the body, `facing` = 1 right / -1 left) into those.
"""
import base64, json, math

PI = math.pi
INK = (24, 24, 28)


# ---------------------------------------------------------------- rigs (figure types)
class Rig:
    """A figure type: a tree of segments. Segment 0 is the root point (not a segment)."""

    def __init__(self, name):
        self.name, self.segs, self.by = name, [], {}

    def seg(self, name, parent, length, kind="line", thick=10, color=INK, alpha=1.0, bend=0.0, rest=0.0, z=None):
        sid = len(self.segs) + 1
        self.segs.append(dict(segment_id=sid, parent_id=self.by[parent] if parent else 0, length=float(length),
                              angle_rad=float(rest), thickness=float(thick), bend_rad=float(bend),
                              aux_code=0, flags=0, segment_type="circle" if "circle" in kind else "line",
                              segment_kind=kind, color_rgb=list(color), transparency=int(round((1 - alpha) * 255)),
                              visible=True, z_order=z if z is not None else sid, name=name))
        self.by[name] = sid
        return self

    def json(self, tid):
        return dict(figure_type_id=tid, name=self.name, segment_count=len(self.segs), segments=self.segs,
                    polyfills=[], image_assets=[], text_assets=[])


def person(name, color=INK, jacket=False, kid=False, thick=13, head=46, hair=False):
    """A Pivot-style stick person: Torso, Head, arms, legs (+ jacket panels, hair, glasses).
    Root = hips. Kids are made smaller with the frame's `scale`, not here."""
    r = Rig(name)
    t = thick + (10 if jacket else 0)
    r.seg("Torso", None, 84, thick=t, color=color, z=5)
    r.seg("Neck", "Torso", 10, thick=thick, color=color, z=4)
    r.seg("Head", "Neck", head, kind="circleFill", thick=0, color=color, z=6)
    for side, z in (("L", 2), ("R", 8)):
        r.seg(f"{side}Arm", "Torso", 50, thick=thick + (5 if jacket else 0), color=color, z=z)
        r.seg(f"{side}Fore", f"{side}Arm", 48, thick=thick, color=color, z=z)
        r.seg(f"{side}Hand", f"{side}Fore", 10, kind="circleFill", thick=0, color=color, z=z)
    for side, z in (("L", 1), ("R", 7)):
        r.seg(f"{side}Thigh", None, 66, thick=thick + 1, color=color, z=z)
        r.seg(f"{side}Shin", f"{side}Thigh", 64, thick=thick + 1, color=color, z=z)
        r.seg(f"{side}Foot", f"{side}Shin", 18, thick=thick, color=color, z=z)
    if jacket:  # collar flaps: the leather jacket reads at Short size
        r.seg("Collar", "Torso", 26, thick=8, color=(70, 70, 76), z=9)
    if hair:
        r.seg("Hair", "Head", head * 0.5, thick=12, color=(150, 150, 158) if hair == "grey" else color, z=10)
        r.seg("HairB", "Hair", head * 0.62, thick=12, color=(150, 150, 158) if hair == "grey" else color, z=10)
    return r


# pose: degrees. lean = torso tilt forward; head = head tilt; arms/legs: angle from hanging straight down, + = forward;
# elbows/knees: bend in degrees (elbow folds forward/up, knee folds back).
POSES = {
    "stand":   dict(lean=0, head=0, la=-12, le=10, ra=12, re=10, ll=6, lk=4, rl=-6, rk=4),
    "proud":   dict(lean=-4, head=-8, la=-25, le=95, ra=25, re=95, ll=10, lk=2, rl=-10, rk=2),  # hands on hips
    "point":   dict(lean=4, head=-4, la=-10, le=10, ra=95, re=0, ll=8, lk=4, rl=-6, rk=4),
    "wave":    dict(lean=0, head=-6, la=-12, le=10, ra=150, re=40, ll=6, lk=4, rl=-6, rk=4),
    "think":   dict(lean=6, head=12, la=-8, le=10, ra=40, re=150, ll=6, lk=4, rl=-6, rk=4),
    "sad":     dict(lean=18, head=30, la=-4, le=6, ra=4, re=6, ll=4, lk=8, rl=-4, rk=8),
    "cheer":   dict(lean=-6, head=-15, la=160, le=10, ra=-160, re=-10, ll=10, lk=4, rl=-10, rk=4),
    "scrub":   dict(lean=40, head=10, la=60, le=30, ra=70, re=20, ll=25, lk=40, rl=-10, rk=10),
    "sit":     dict(lean=-4, head=0, la=30, le=60, ra=40, re=60, ll=90, lk=90, rl=85, rk=90),
    "sitwrite": dict(lean=14, head=20, la=50, le=60, ra=60, re=50, ll=90, lk=90, rl=85, rk=90),
    "hold":    dict(lean=0, head=10, la=50, le=50, ra=55, re=50, ll=6, lk=4, rl=-6, rk=4),  # holding in front
    "lift":    dict(lean=-6, head=-20, la=150, le=10, ra=150, re=10, ll=6, lk=4, rl=-6, rk=4),  # raise overhead
    "facepalm": dict(lean=10, head=20, la=-8, le=10, ra=40, re=160, ll=6, lk=4, rl=-6, rk=4),
    "shrug":   dict(lean=0, head=8, la=-40, le=100, ra=40, re=-100, ll=6, lk=4, rl=-6, rk=4),
}


def pose(name, **over):
    p = dict(POSES[name]); p.update(over); return p


def ease(t):
    t = min(1.0, max(0.0, t)); return t * t * (3 - 2 * t)


def lerp_pose(a, b, t):
    t = ease(t); return {k: a[k] + (b[k] - a[k]) * t for k in a}


def walk(phase, stride=30, bob=True):
    """A walk cycle pose; phase in cycles (1.0 = two steps)."""
    s = math.sin(phase * 2 * PI); c = math.cos(phase * 2 * PI)
    return dict(lean=4, head=0, la=-stride * s, le=20 + 10 * max(0, s), ra=stride * s, re=20 + 10 * max(0, -s),
                ll=stride * s, lk=10 + 35 * max(0, -c) * (s < 0) + 8, rl=-stride * s, rk=10 + 35 * max(0, c) * (s > 0) + 8)


def walk_bob(phase):
    return -abs(math.sin(phase * 2 * PI)) * 6


def person_angles(rig, p, facing=1):
    """Readable pose -> absolute segment angles for `person()` rigs."""
    f = facing
    d = math.radians
    up = -PI / 2
    torso = up + d(p["lean"]) * f
    head = torso + d(p.get("head", 0)) * f
    down = PI / 2
    out = {"Torso": torso, "Neck": head, "Head": head}
    for s, a, e in (("L", "la", "le"), ("R", "ra", "re")):
        arm = down - d(p[a]) * f
        fore = arm - d(p[e]) * f
        out.update({f"{s}Arm": arm, f"{s}Fore": fore, f"{s}Hand": fore})
    for s, l, k in (("L", "ll", "lk"), ("R", "rl", "rk")):
        th = down - d(p[l]) * f
        sh = th + d(p[k]) * f
        out.update({f"{s}Thigh": th, f"{s}Shin": sh, f"{s}Foot": sh - (PI / 2) * f})
    out["Collar"] = torso + PI + d(150) * f      # flap falling from the neck, toward the front
    out["Hair"] = head + d(70) * f                # from the crown toward the brow
    out["HairB"] = head - d(115) * f              # back over the crown: a swept-back cut
    return [out.get(s["name"], s["angle_rad"]) for s in rig.segs]


def joint(rig, x, y, p, name, facing=1, scale=1.0):
    """World position of the END of segment `name` (e.g. "RHand") for a person at (x, y) in pose p:
    where a held prop goes."""
    ang = person_angles(rig, p, facing)
    pos = {0: (x, y)}
    for s, a in zip(rig.segs, ang):
        px, py = pos[s["parent_id"]]
        pos[s["segment_id"]] = (px + math.cos(a) * s["length"] * scale, py + math.sin(a) * s["length"] * scale)
    return pos[rig.by[name]]


# ---------------------------------------------------------------- props (rigs whose angles never change)
def chain(name, pts, thick=10, color=INK, closed=False, kind="line"):
    """A polyline prop from root (0,0) through pts [(x,y),...]; returns (rig, angles)."""
    r, ang, prev, last = Rig(name), [], (0.0, 0.0), None
    pts = list(pts) + ([(0.0, 0.0)] if closed else [])
    for i, (x, y) in enumerate(pts):
        dx, dy = x - prev[0], y - prev[1]
        r.seg(f"s{i}", last, math.hypot(dx, dy), kind=kind, thick=thick, color=color)
        ang.append(math.atan2(dy, dx)); last = f"s{i}"; prev = (x, y)
    r.fixed = ang
    return r


def box(name, w, h, thick=10, color=INK):
    return chain(name, [(w, 0), (w, h), (0, h)], thick=thick, color=color, closed=True)


def ring(name, d, thick=8, color=INK, fill=False):
    r = Rig(name); r.seg("c", None, d, kind="circleFill" if fill else "circle", thick=thick, color=color)
    r.fixed = [0.0]; return r


# ---------------------------------------------------------------- the document
class Frame:
    def __init__(self, doc, bg, bg_b, mix, cam):
        self.doc, self.objs = doc, []
        x, y, s = cam if cam else (doc.w / 2, doc.h / 2, 1.0)
        self.k = dict(duration_raw=1, background_id=bg, background_id_b=bg_b if bg_b is not None else bg,
                      background_mix=float(mix) * 255.0, camera=dict(is_default=cam is None, x=x - doc.w / 2, y=y - doc.h / 2,
                                                           scale=1.0 / s, angle_rad=0.0), objects=self.objs)

    def put(self, rig, x, y, p=None, facing=1, scale=1.0, opacity=1.0, angles=None, rot=0.0, uid=None, tint=None):
        """Place a rig. People take a pose dict (+facing); props take their fixed angles (+rot).
        tint=(r,g,b) recolours the whole object (light figures on dark sets)."""
        if angles is None:
            angles = person_angles(rig, p, facing) if p is not None else [a + rot for a in rig.fixed]
        tid = self.doc.tid[id(rig)]
        uid = uid or tid  # one instance per rig by default; pass uid for clones of the same rig
        # the engine reads transparency (0-255) from field28 first; colour override is packed ARGB
        tr = int(round((1 - max(0.0, min(1.0, opacity))) * 255))
        raw = (255 << 24) | (tint[0] << 16) | (tint[1] << 8) | tint[2] if tint else 0
        self.objs.append(dict(object_slot=len(self.objs), unique_id=uid, figure_type_id=tid, root_x=float(x),
                              root_y=float(y), scale=float(scale), color_override_raw=raw, field28=tr,
                              angles=[float(a) for a in angles], len_flag=0, lengths=[], bend_flag=0, bends=[],
                              join=None, color_override_rgb=[0, 0, 0], color_override_mix=0,
                              transparency=tr, opacity=float(opacity)))
        return self


class Doc:
    def __init__(self, w=1080, h=1920, fps=30):
        self.w, self.h, self.fps = w, h, fps
        self.rigs, self.tid, self.bgs, self.frames = [], {}, [], []

    def add(self, rig):
        self.rigs.append(rig); self.tid[id(rig)] = len(self.rigs); return rig

    def background(self, png_bytes):
        bid = len(self.bgs) + 1
        self.bgs.append(dict(background_id=bid, kind=1, data_base64=base64.b64encode(png_bytes).decode()))
        return bid

    def frame(self, bg=0, bg_b=None, mix=0.0, cam=None):
        fr = Frame(self, bg, bg_b, mix, cam); self.frames.append(fr); return fr

    def json(self):
        keys = []
        for fr in self.frames:
            k = fr.k
            k["object_draw_order"] = list(range(len(fr.objs)))
            k["object_draw_order_unique_ids"] = [o["unique_id"] for o in fr.objs]
            keys.append(k)
        return dict(version=5, canvas_width=self.w, canvas_height=self.h, fps=self.fps, auto_easing=False,
                    auto_easing_disabled_raw=1, auto_easing_source="file", backgrounds=self.bgs,
                    figure_types=[r.json(i + 1) for i, r in enumerate(self.rigs)], keyframes=keys,
                    _styk=dict(format="StykAnimate", format_version=1, name="film"))

    def write(self, path):
        with open(path, "w") as fh:
            json.dump(self.json(), fh, separators=(",", ":"))
