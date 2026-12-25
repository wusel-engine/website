# SPDX-License-Identifier: GPL-3.0-or-later OR CC-BY-SA-4.0
"""The people of the little game, on the jointed figure of the engine's art/people: a carrier, a builder, a woodcutter, a forester
and a sawyer of our own.   blender -b --python folk.py -- OUTFOLDER [ROLE,ROLE] [samples]
One sheet for each: a cell for every picture; sheet.json says what is in which cell."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import acts
from dress import *
from figure import MAN, Body, Shape, V as P, ring, strap, trunk, turn, unit
from goods import axes, tool
from moves import arm, blend, path, stand, start, swinging, walk
import numpy as np

CELL, HIGH, FEET, SCALE = 64, 62, .80, 2.4                # units a cell, how far down the feet are, pixels a unit
C = lambda *c, **k: dict(color=c, **k)
# short legs, a large head and large hands: ours, and easy to read when it is small
WUSEL = {**MAN, "head": 5.5, "hip": 13.6, "thigh": 6.3, "shin": 5.9, "spine": 10.6, "hand": 2.15, "neck": 4.4, "stride": 8.0, "foot": (9.0, 4.9, 4.0), "arms": (30, 40, 60, 20)}
STOUT = {**WUSEL, "belly": (6.4, 6.8), "chest": (4.9, 6.0), "arm": (2.3, 1.85, 1.9, 1.4)}
LOOKS = dict(skin=C(240, 178, 132, vary=.05), hair=C(98, 58, 30), eye=C(228, 214, 200, vary=0), dark=C(26, 18, 14, vary=0), mouth=C(140, 60, 46, vary=0), sole=C(60, 36, 20),
             shoes=C(94, 56, 32), boots=C(84, 50, 30), strap=C(110, 66, 34), leather=C(142, 88, 48), wood=C(150, 98, 50), metal=C(128, 138, 152, shine=.12, rough=.6, vary=.05),
             bark=C(124, 82, 50, vary=.35, bump=.6), cut=C(240, 196, 122), plank=C(238, 192, 112, vary=.14), plank2=C(218, 166, 86, vary=.14), trousers=C(112, 88, 66), cream=C(238, 226, 200),
             leaf=C(96, 158, 48, vary=.3), leaf2=C(130, 184, 62, vary=.3), root=C(98, 66, 40, vary=.3), feather=C(236, 232, 222), white=C(232, 228, 220))


def tunic(s, b, mat, low=-4.0, hem_=None, out=.35):
    B, K = b.b["belly"], b.b["chest"]
    trunk(s, b, [(low, B[0] + .9, B[1] + .9), (low * .45, B[0] + .3, B[1] + .4), (0, B[0] - .1, B[1] - .1), (.25, *B), (.5, B[0] - .2, B[1] - .1), (.75, *K), (.93, K[0] - 1.3, K[1] - 1.5), (1.02, 1.9, 2.2)], mat, out=out, folds=(.05, 8))
    if hem_:
        trunk(s, b, [(low - .1, B[0] + .9, B[1] + .9), (low + .9, B[0] + .75, B[1] + .75)], hem_, out=out + .3, close=False, hem=False)


def beanie(s, b, mat, band):
    r, R, at = b.b["head"], b.HEAD, b.head
    s.cap(at, R, (r * .95, r * .94, r * 1.04), lambda a: 24 - 26 * smooth_(60, 150, abs(a)), 1.2, mat, .06, 12)
    s.lathe(at, R @ turn(0, -11), [(r * .90, r * .22), (r * .98 + 1.3, r * .24), (r * .94 + 1.4, r * .52), (r * .84, r * .56)], band, 26)
    s.blob(at + R @ P(-.8, 0, r * 1.22), (1.7, 1.7, 1.5), band, R, (8, 10), rough=.2)


def smooth_(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def carrier(s, b, x):
    limbs(s, b, sleeve=("cream", 1.45, .55), leggings=("trousers", 1.9, .5), shoes="shoes")
    tunic(s, b, "coat", -3.6, "coat2")
    ring(s, b, .10, b.b["belly"][0] + .3, b.b["belly"][1] + .3, .7, 1.5, "strap")
    face(s, b, brow="hair")
    hair(s, b, "hair", "short", 1.25)


def builder(s, b, x):
    limbs(s, b, sleeve=("cream", .9, .7), leggings=("trousers", 1.9, .5), shoes="boots")
    tunic(s, b, "coat", -2.4)
    apron(s, b, "leather", low=-5.4)
    face(s, b, brow="hair")
    hair(s, b, "hair", "cap", 1.1)
    p, R = brim(s, b, "straw", 2.6, 4.6, .8, "band", -4, .3)


def woodcutter(s, b, x):
    limbs(s, b, sleeve=("coat", 1.5, .6), leggings=("trousers", 1.9, .55), shoes="boots")
    tunic(s, b, "coat", -2.6, "coat2")
    ring(s, b, .08, b.b["belly"][0] + .3, b.b["belly"][1] + .3, .8, 1.8, "leather")
    for m in (1, -1):                                       # braces
        c = b.b["chest"]
        s.tube([b.middle + b.C @ P(*q) for q in ((c[0] + .5, m * 2.6, -7), (c[0] + .9, m * 2.9, -2.4), (.4, m * 3.4, 2.7), (-c[0] - .9, m * 2.7, -2.4), (-c[0] - .7, m * 2.2, -7))], [(.4, .85)] * 5, "leather", 6, 3, side=b.C @ P(0, 1, 0))
    face(s, b, brow="hair")
    beard(s, b, "hair", 1.1)
    beanie(s, b, "cap", "cap2")


def forester(s, b, x):
    limbs(s, b, sleeve=("coat", 1.7, .7), leggings=("trousers", 1.9, .5), shoes="boots")
    tunic(s, b, "coat", -5.6, "coat2")
    ring(s, b, .08, b.b["belly"][0] + .2, b.b["belly"][1] + .2, .7, 1.6, "leather")
    face(s, b, brow="white")
    beard(s, b, "white", 1.0)
    p, R = brim(s, b, "hat", 3.3, 7.4, .18, "band", -7, 1.1)
    r = b.b["head"]
    s.tube([p + R @ P(-.5, -r - .4, 1.2), p + R @ P(-2.4, -r - .9, 5), p + R @ P(-5.6, -r - .6, 7.6)], [(.4, .5), (.35, 1.2), (.15, .3)], "feather", 8, 3)


def sawyer(s, b, x):
    limbs(s, b, sleeve=("cream", .8, .8), leggings=("trousers", 1.9, .5), shoes="shoes")
    tunic(s, b, "cream", -2.4)
    apron(s, b, "leather", low=-7.0)
    face(s, b, brow="hair")
    s.blob(b.head + b.HEAD @ P(5.2, 0, -2.0), (.9, 2.4, .8), "hair", b.HEAD, (6, 10))     # moustache
    scarf(s, b, "coat")


# ---- what they have in their hands -----------------------------------------------------------------------------------

def axe(s, hand, d, edge):
    end, R = tool(s, hand, d, 21, "wood", .68, .22)
    d = unit(np.asarray(d, float))
    e = unit(np.asarray(edge, float) - d * d.dot(np.asarray(edge, float)))
    n = np.cross(d, e)
    s.box(end - d * 1.3 + e * 1.0, (3.4, 4.2, 1.7), "metal", np.stack([d, e, n], 1))
    R = np.stack([d, n, e], 1)
    s.plate([(-3.4, 2.6), (1.2, 2.6), (2.6, 5.8), (-5.2, 5.8)], .9, "metal", end - d * .2, R)


def spade(s, hand, d, long=27, back=.42):
    end, R = tool(s, hand, d, long, "wood", .62, back)
    d = unit(np.asarray(d, float))
    side = unit(np.cross(d, P(0, 0, 1))) if abs(d[2]) < .96 else P(0, 1, 0)
    n = np.cross(d, side)
    s.plate([(-2.7, -.6), (2.7, -.6), (2.6, 4.6), (0, 6.6), (-2.6, 4.6)], .7, "metal", end, np.stack([side, n, d], 1))
    s.rod(end - d * long - side * 2.1, end - d * long + side * 2.1, .7, "wood")


def hammer(s, hand, d):
    end, R = tool(s, hand, d, 11, "wood", .6, .2)
    d = unit(np.asarray(d, float))
    f = unit(np.cross(d, P(0, 1, 0)))
    s.box(end, (2.4, 6.0, 2.4), "metal", np.stack([d, f, np.cross(d, f)], 1))


def seedling(s, at, high=11):
    s.tube([at, at + P(.3, 0, high * .5), at + P(-.2, .2, high)], (.6, .5, .3), "root", 6, 3)
    s.blob(at + P(0, 0, -.4), (2.2, 2.2, 1.9), "root", rough=.3)
    rnd = np.random.RandomState(4)
    for i in range(16):
        w, z = i * 2.4, high * (.38 + .68 * i / 15)
        q = 4.0 * (1.15 - z / high * .75)
        s.blob(at + P(math.cos(w) * q * .6, math.sin(w) * q * .6, z), (1.9, 1.2, .8), "leaf" if i % 2 else "leaf2", turn(math.degrees(w), rnd.uniform(-40, 10)), (5, 7))


def saw(s, a, b, t):
    """A frame saw lying across, moved by both hands: a and b are the hands."""
    m, f = (a + b) / 2, P(1, 0, 0)
    y = P(0, 1, 0)
    z = P(0, 0, 1)
    w = 4.4
    for e in (-1, 1):
        s.rod(m + y * w * e, m + y * w * e + f * 25, .75, "wood")
    s.rod(m - y * (w + 1), m + y * (w + 1), .85, "wood")
    s.rod(m - y * (w + 1) + f * 25, m + y * (w + 1) + f * 25, .85, "wood")
    s.box(m + f * 12.5, (24, .5, 2.6), "metal")


# ---- moves: lists of (pose, what is seen) ----------------------------------------------------------------------------

ONE = dict(handR=(3.4, -5.0, -.6), elbowR=(.2, -1, -1))     # the right hand holds what lies on the shoulder


def going(b, i, load=None):
    t = start(b, i / 8)
    if load in ("log", "board", "boards"):
        return walk(b, t, hands=ONE, swing=.7), dict(load=load)
    if load == "axe":
        return walk(b, t, hands=lambda u: dict(handR=(3.6, -3.6, -1.6), elbowR=(-.2, -1, -.5), handL=swinging(b, 1, u))), dict(load="axe", dir=(-.78, -.10, .64), edge=(-.6, 0, -.8))
    if load == "spade":
        return walk(b, t, hands=lambda u: dict(handR=(3.6, -3.6, -1.6), elbowR=(-.2, -1, -.5), handL=swinging(b, 1, u))), dict(load="spade", dir=(-.78, -.10, .64))
    if load == "seedling":
        return walk(b, t, hands=lambda u: dict(handR=(3.6, -3.6, -1.6), elbowR=(-.2, -1, -.5), handL=(6.0, 2.6, -4.0), elbowL=(-.5, 1, -.4))), dict(load="seedling", dir=(-.78, -.10, .64))
    return walk(b, t), {}


def standing(b, load=None):
    p, x = going(b, 0, load)
    q = stand(b)
    for k in ("handR", "elbowR", "handL", "elbowL"):
        if k in p and (load or k.startswith("elbow")):
            q[k] = p[k]
    if load in ("axe", "spade", "log", "board", "boards"):
        q["handL"] = arm(b, 1, 4, 22, 9)
    return q, x


def loop(keys, i, n=8):
    return path([(t, k) for t, k in keys], i / n)


def chopping(b, i):
    """The stroke is at picture 5."""
    feet = dict(footL=(4.6, b["apart"] + 1.6, 0, 0, 20), footR=(-4.2, -b["apart"] - 1.2, 0, 0, -30))
    up = stand(b, lean=-5, bend=-6, twist=-40, nod=4, handR=(-1.0, -6.0, 5.6), handL=(1.6, -2.6, 5.0), elbowR=(-.2, -1, 0), elbowL=(.6, .6, -.8), axe=P(-.62, -.30, .74), edge=P(-.7, 0, -.7), **feet)
    hit = stand(b, root=(.8, 0, -1.2), lean=10, bend=12, twist=26, nod=2, handR=(7.4, -.8, -2.6), handL=(8.2, 2.0, -3.4), elbowR=(-.4, -1, .1), elbowL=(-.4, 1, -.2), axe=P(.90, .36, -.14), edge=P(.36, .90, 0), **feet)
    p = loop(((0, up), (.30, up), (.60, hit), (.74, hit), (1, up)), i)
    return p, dict(load="axe", dir=("world",) + tuple(p["axe"]), edge=p["edge"])


def digging(b, i):
    feet = dict(footL=(4.0, b["apart"] + .8, 0, 0, 8), footR=(-3.6, -b["apart"] - .9, 0, 0, -20))
    low = stand(b, root=(-1.0, 0, -1.6), lean=16, bend=18, nod=-6, handL=(6.6, 1.2, -6.0), handR=(3.2, -3.4, -1.6), elbowR=(-.8, -1, .4), spade=P(.55, .10, -.83), **feet)
    push = {**low, "root": (.4, 0, -2.8), "lean": 22, "spade": P(.50, .10, -.86)}
    lift = stand(b, lean=4, bend=8, twist=10, handL=(7.6, 2.0, -4.6), handR=(1.8, -4.0, -3.6), elbowR=(-.8, -1, .2), spade=P(.93, .22, -.12), **feet)
    toss = {**lift, "twist": 40, "spade": P(.80, .56, .08)}
    p = loop(((0, low), (.24, push), (.48, lift), (.62, toss), (.76, toss), (1, low)), i)
    return p, dict(load="spade2", dir=("world",) + tuple(p["spade"]), earth=3 <= i <= 5)


def hammering(b, i):
    hold = dict(handL=(6.8, 2.8, -2.4), elbowL=(-.5, 1, -.4))
    up = stand(b, lean=-2, bend=-4, twist=-14, handR=(1.4, -10.2, 2.6), elbowR=(.1, -1, -.6), hammer=P(-.30, -.62, .72), **hold)
    hit = stand(b, lean=8, bend=10, twist=10, nod=4, handR=(7.8, -1.4, -1.4), elbowR=(-.4, -1, .2), hammer=P(.80, .2, -.52), **hold)
    p = loop(((0, up), (.30, up), (.60, hit), (.72, hit), (1, up)), i)
    return p, dict(load="hammer", dir=("world",) + tuple(p["hammer"]))


def patting(b, i):
    """On his knees: sets the little tree and presses the earth."""
    k = lambda z, **m: {**stand(b), **dict(root=(-4.4, 0, -6.6), lean=26, bend=28, nod=-10, footL=(3.4, b["apart"] + 1.0, 0, 0, 12), footR=(-6.6, -b["apart"] - 1, .4, 52, -8),
                                           handL=("world", 9.6, 3.0, 2.4 + z), handR=("world", 9.6, -3.0, 2.4 + 2.2 - z), elbowL=(-.6, 1, .1), elbowR=(-.6, -1, .1)), **m}
    return loop(((0, k(0)), (.5, k(2.2)), (1, k(0))), i), {}


def sawing(b, i):
    t = (1 - math.cos(math.tau * i / 8)) / 2                 # 0 pulled back, 1 pushed
    x = 3.4 + 6.4 * t
    p = stand(b, root=(-1.2 + 2.0 * t, 0, -1.2), lean=10 + 8 * t, bend=12 + 6 * t, nod=-4, footL=(4.6, b["apart"] + 1, 0, 0, 10), footR=(-4.4, -b["apart"] - 1, 0, 0, -24),
              handL=("world", x + 3.0, 2.2, 18.5), handR=("world", x + 3.0, -2.2, 18.5), elbowL=(-.6, 1, .1), elbowR=(-.6, -1, .1))
    return p, dict(load="saw")


def bending(b, i):
    return acts.bow_down(b, .95, 8.0, 4.0 if i == 0 else 5.5, 3.0), {}


def wares(s, b, x):
    k, d = x.get("load"), x.get("dir")
    along, on = b.C @ unit(P(1, -.06, .20)), b.middle + b.C @ P(-1.6, -5.4, 1.5)   # low enough that one sees his face
    if d is not None:
        d = np.array(d[1:], float) if d[0] == "world" else b.C @ P(*d)
    R = b.arms["R"][2]
    if k == "log":
        log(s, on, along, 25, 2.7)
    elif k in ("board", "boards"):
        planks(s, on, along, 27, 2.3, 2 if k == "board" else 4)
    elif k == "axe":
        axe(s, R, d, x["edge"] if isinstance(x["edge"], np.ndarray) else b.C @ P(*x["edge"]))
    elif k == "spade":
        spade(s, R, d, 25, .22)
    elif k == "seedling":
        spade(s, R, d, 25, .22)
        seedling(s, b.arms["L"][2] + b.C @ P(1.6, 0, -1.4))
    elif k == "spade2":
        spade(s, R, d, 26, .12)
        if x.get("earth"):
            e = R + unit(d) * 26 * .88 + unit(d) * 3
            for q in range(5):
                s.blob(e + P(math.cos(q * 2.5) * 1.4, math.sin(q * 2.5) * 1.4, 1.4 + (q % 2) * .8), (1.6, 1.5, 1.2), "root", rough=.3, seed=q)
    elif k == "hammer":
        hammer(s, R, d)
    elif k == "saw":
        saw(s, b.arms["L"][2], b.arms["R"][2], 0)


ROLES = dict(
    carrier=(carrier, WUSEL, dict(coat=C(196, 62, 40), coat2=C(236, 196, 104)), dict(walk=None, log="log", board="board"), dict(bend=bending)),
    builder=(builder, STOUT, dict(coat=C(226, 164, 52), straw=C(238, 202, 116, vary=.2), band=C(170, 60, 40), hair=C(60, 42, 32)), dict(walk=None), dict(dig=digging, hammer=hammering)),
    woodcutter=(woodcutter, STOUT, dict(coat=C(56, 104, 150), coat2=C(214, 172, 92), cap=C(170, 78, 36), cap2=C(112, 52, 28), hair=C(186, 104, 44), trousers=C(92, 74, 60)), dict(walk="axe", log="log"), dict(chop=chopping, bend=bending)),
    forester=(forester, WUSEL, dict(coat=C(176, 132, 78), coat2=C(70, 122, 56), hat=C(62, 122, 54), band=C(196, 150, 60), trousers=C(116, 92, 62)), dict(walk="spade", out="seedling"), dict(dig=digging, pat=patting)),
    sawyer=(sawyer, STOUT, dict(coat=C(64, 112, 168), hair=C(52, 38, 30), trousers=C(100, 88, 80)), dict(walk=None, board="boards", log="log"), dict(saw=sawing)),
)
SIX = {"bend"}                                              # shown in all six headings; other work only to the right and to the left


def pictures(role):
    """(name, heading, pose and what is seen) for every cell."""
    dress, build, looks, walks, works = ROLES[role]
    out = []
    for move, load in walks.items():
        for d in range(6):
            out += [(f"{move}/{d}/{i}", d, going(build, i, load)) for i in range(8)] + [(f"{move}/{d}/stand", d, standing(build, load))]
    for move, f in works.items():
        for d in range(6) if move in SIX else (0, 3):
            out += [(f"{move}/{d}/{i}", d, f(build, i)) for i in range(1 if move in SIX else 8)]
    if role == "sawyer":                                    # he only goes round his saw
        out = [q for q in out if not q[0].startswith("log/") or q[0] in ("log/0/stand", "log/3/stand")]
    return out


def sheet(role, out, samples, only=None):
    fresh_()
    dress, build, looks, *_ = ROLES[role]
    cells = pictures(role)
    if only:
        cells = [c for c in cells if any(c[0].startswith(o) for o in only)]
    n = 18
    rows = math.ceil(len(cells) / n)
    v = View(int(n * CELL * SCALE), int(rows * HIGH * SCALE), SCALE)
    where = {}
    for i, (name, d, (pose, x)) in enumerate(cells):
        s, b = Shape(), Body(build, pose)
        dress(s, b, x)
        wares(s, b, x)
        o = shaped(f"{role}-{name}", s, {**LOOKS, **looks})
        px, py = (i % n + .5) * CELL * SCALE, (i // n + FEET) * HIGH * SCALE
        o.matrix_world = Matrix.Translation(v.at(px, py)) @ Matrix.Rotation(-math.radians(d * 60 + 45), 4, "Z")
        bpy.context.scene.collection.objects.link(o)
        where[f"{role}/{name}"] = [i % n * CELL * SCALE, i // n * HIGH * SCALE, CELL * SCALE, HIGH * SCALE, .5 * CELL * SCALE, FEET * HIGH * SCALE]
    sunlight()
    v.camera()
    render(f"{out}/{role}.png", v.w, v.h, samples, transparent=True)
    json.dump(dict(scale=SCALE, cells=where), open(f"{out}/{role}.json", "w"))


if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:]
    for role in (a[1].split(",") if len(a) > 1 and a[1] != "*" else ROLES):
        sheet(role, a[0], int(a[2]) if len(a) > 2 else 24, a[3].split(",") if len(a) > 3 else None)
