# SPDX-License-Identifier: GPL-3.0-or-later OR CC-BY-SA-4.0
"""Houses with their building stages, trees that grow, goods and small things of the little game, each in a cell of one sheet.
blender -b --python things.py -- OUT.png PART[,PART] [samples] [scale]      parts: house names, trees, goods, small
All houses are our own and seen nearly from the front. In them x goes right, y away from us; the point of the house is 0, 0."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from houses import REDS, OCHRES, SLATES, PALE, LIME, gable_roof, stone_wall
import houses as village
rnd = kit.rnd

MOSSY = [(1, 1, 1), (.8, .86, .7), (1.14, 1.0, .86), (.9, .8, .72), (.78, .95, .62), (1.05, 1.02, .9)]
RUSSET = [(1, 1, 1), (1.2, .9, .8), (.8, .74, .7), (1.1, 1.05, .9), (.95, .8, .75)]
HONEY = [(1, 1, 1), (1.14, 1.04, .9), (.84, .78, .7), (1.05, .92, .74), (.94, 1, .88)]
PLANK = [(1.08, 1.02, .92), (.9, .8, .66), (1.02, .9, .72), (1.14, 1.1, 1.0), (.98, .84, .62)]
DUSK = [(1, 1, 1), (.86, .84, 1.04), (1.16, 1.1, 1.12), (.92, .98, 1.05), (.8, .82, .95)]


def mine():
    """Materials: warm wood, whitewash, fieldstone."""
    four.roman()
    material("shingle", [(70, 36, 22), (146, 82, 52), (214, 150, 104)], (.6, .6, .08), 6, (.3, .7), .8)
    material("honey", [(120, 74, 22), (206, 148, 62), (250, 212, 130)], (.6, .6, .08), 6, (.3, .7), .7)
    material("dusk", [(44, 52, 78), (92, 106, 142), (168, 182, 206)], (.5, .5, .1), 6, (.3, .7), .7)
    material("log", [(66, 38, 18), (138, 88, 46), (198, 144, 88)], (.7, .7, .07), 6, (.3, .7), .9)
    material("bark", [(58, 38, 22), (116, 80, 50), (172, 130, 88)], (.7, .7, .09), 6, (.3, .7), .9)
    material("fresh", [(170, 120, 62), (226, 178, 106), (252, 220, 158)], (.8, .8, .06), 5, (.3, .7), .5)
    material("wash", [(180, 168, 146), (236, 226, 204), (254, 248, 234)], (.12, .12, .12), 7, (.25, .6), .5)
    material("birch", [(120, 116, 108), (222, 218, 206), (252, 250, 242)], (.4, .4, .5), 5, (.25, .6), .4)
    material("steel", [(70, 80, 92), (150, 162, 174), (226, 234, 240)], (.2, .2, .2), 4, (.3, .7), .2, .35, .5, crevice=.7)


def feldstones(a, b, z0, z1, s=None):
    ashlar("stone", a, b, z0, z1, 6.4, 9, 4, s, WARM, bevel=1.7)


def wash(a, b, z0, z1, s=None):
    d, o = face(a, b)
    L = (V((*b, 0)) - V((*a, 0))).length
    box("wash", V((*a, z0)) - o * 2, o * 2, d * L, UP * (z1 - z0), .3, .3, vary=.05)


def foundation(x0, y0, x1, y1, stage):
    """Laid out: stones round the edge, beams on them, some wood beside."""
    for (a, b) in around(x0, y0, x1, y1):
        n = max(2, int((V((*b, 0)) - V((*a, 0))).length / 9))
        for i in range(n):
            p = V((*a, 0)).lerp(V((*b, 0)), (i + .5) / n)
            rock("stone", p + UP * 1.5, (5, 4.4, 3.4), .8, .3, tint=rnd.choice(WARM))
    if stage < 2:
        n = int((x1 - x0) / 15)
        for i in range(n + 1):
            x = x0 + 3 + (x1 - x0 - 6) * i / n
            beam("fresh", (x, y0 + 1, 4.4), (x, y1 - 1, 4.4), 1.9)
        for x, y, w in ((x0 - 1, y0 - 12, 34), (x0 + 6, y0 - 16, 30)):
            beam("fresh", (x, y, 1.8), (x + w, y - 2, 1.8), 1.7)


def scaffold(x0, x1, y, high):
    for x in (x0, (x0 + x1) / 2, x1):
        tube("bark", ((x, y, 0), (x + r(-1, 1), y, high + 8)), 1.3, 7)
    for z in (high * .52, high):
        planks("fresh", (x0 - 5, y - 1, z), (x1 - x0 + 10, 0, 0), (0, 8, 0), 3, 1.2, None, .4, 2)
    tube("bark", ((x0 + 6, y - 9, 0), (x0 + 10, y - 1, high + 6)), 1.0, 6)
    tube("bark", ((x0 + 14, y - 9, 0), (x0 + 18, y - 1, high + 6)), 1.0, 6)
    for i in range(6):
        t = (i + .7) / 6.6
        a = V((x0 + 6, y - 9, 0)).lerp(V((x0 + 10, y - 1, high + 6)), t)
        tube("bark", (a, a + V((8, 0, 0))), .8, 6)


def logwall(a, b, z0, z1, skip=None, q=3.1, out=5):
    """Round logs that cross at the corners."""
    d, o = face(a, b)
    L = (V((*b, 0)) - V((*a, 0))).length
    odd = abs(d.y) > .5
    n = int((z1 - z0) / (q * 1.9))
    for i in range(n):
        z = z0 + q * (1.9 * i + 1 + (.95 if odd else 0))
        cuts, start_, step_ = [], -out, 2.0
        x, open_ = -out, False
        while x <= L + out:
            hole_ = bool(skip and skip(x, z))
            if hole_ and not open_:
                cuts.append((start_, x)); open_ = True
            elif not hole_ and open_:
                start_ = x; open_ = False
            x += step_
        if not open_:
            cuts.append((start_, L + out))
        for s, e in cuts:
            if e - s > 3:
                p = V((*a, z)) - o * q * .6
                tube("log", (p + d * s, p + d * e), q * r(.94, 1.05), 9, "cut", .05, tint=rnd.choice(HONEY))


def woodcutter(stage):
    """A cabin of round logs, its gable towards us, moss on the shingles, an axe in the block."""
    x0, y0, x1, y1, H, R = -36, -4, 36, 52, 27, 31
    foundation(x0, y0, x1, y1, stage)
    if stage == 0:
        return
    door = hole((44, 60, 0, 25))
    if stage == 1:
        logs_high = 13
        for i, (a, b) in enumerate(around(x0, y0, x1, y1)):
            logwall(a, b, 3, logs_high + 3, door if i == 1 else None)
        timbers("fresh", x0, y0, x1, y1, H, 0, "y", 1.9, 6, 6)
        return
    core("dark", x0 + 4, y0 + 4, x1 - 4, y1 - 4, 2, H)
    for i, (a, b) in enumerate(around(x0, y0, x1, y1)):
        logwall(a, b, 3, H + 2, hole((43, 61, 0, 26)) if i == 1 else hole((20, 36, 12, 24)) if i == 0 else None)
    # the gable: logs that grow shorter
    if stage == 3:
        for i in range(5):
            z = H + 3 + i * 5.7
            w = 36 * (1 - (z - H) / R) + 1
            if w > 5:
                tube("log", ((-w, y0 + 1, z), (w, y0 + 1, z)), 3, 9, "cut", .05, tint=rnd.choice(HONEY))
        poly("dark", [(-34, y0 + 3, H), (34, y0 + 3, H), (0, y0 + 3, H + R)])
        gable_roof("shingle", x0, y0, x1, y1, H + 1, R, "y", 9, 8, RUSSET + MOSSY[4:5], over=9, front=10, sag=2.4, thick=1.6)
        for s in (-1, 1):                                   # barge boards, crossed on top
            beam("honey", (s * 46, y0 - 11, H - 6), (-s * 5, y0 - 11, H + R + 13), 1.7, 2.6)
        with at(-20, 40):                                   # a chimney of fieldstones
            drum("stone", 8.5, 7, 20, H + R + 14, 6, 8, 4, None, WARM, bevel=1.5)
            lathe("dark", [(5, H + R + 13), (.1, H + R + 13)], 14, vary=0)
        for _ in range(26):                                 # moss
            s, t = r(-40, -4), r(0, 1)
            leaves("turf", [(s + r(-3, 3), y0 - 6 + t * 62 + r(-3, 3), H + 5 + (R * (1 - abs(s) / 36))) for _ in range(5)], 2.6, [(.8, 1, .6), (.7, .9, .5)], (-.4, -.5, .8))
    else:
        timbers("fresh", x0, y0, x1, y1, H, R, "y", 1.9, 8, 9, frame=False)
        for t in (.33, .66):
            for s in (-1, 1):
                y = y0 + (y1 - y0) * t
                beam("fresh", (0, y, H + R + 1), (s * 44, y, H - 5), 1.8)
        scaffold(-30, 2, y0 - 12, 26)
    opening(*around(x0, y0, x1, y1)[1], 45, 59, 2, 25, "honey", "board" if stage == 3 else None, 2.2, out=3.6)
    window(*around(x0, y0, x1, y1)[0], 20, 36, 12, 24, "honey", (1, .82, .5), (1, 1), 1.3, out=3)
    if stage == 3:
        window(*around(x0, y0, x1, y1)[1], 12, 27, 12, 23, "honey", (1, .82, .5), (1, 1), 1.3, out=3.4)
        poly("iron", [(20.5, y0 - 5.4, 13), (22, y0 - 5.4, 13), (22, y0 - 5.4, 14.6), (20.5, y0 - 5.4, 14.6)])
        # the block with the axe, split wood along the wall
        with at(-33, y0 - 14):
            tube("bark", ((0, 0, 0), (0, 0, 9)), 6.4, 12, "cut")
            tube("honey", ((1, -1, 11), (-9, -4, 24)), .9, 7, tint=(1.1, 1, .85))
            box("steel", (-1.2, -2.2, 8.5), (2.6, -.6, 1), (.4, 2.0, .3), (5.2, 1, -1.4), .3, .1, vary=0)
        for row in range(4):
            for i in range(7 - row % 2):
                tube("bark", ((x0 - 8, 8 + i * 5.6 + row % 2 * 2.8, 3 + row * 4.8), (x0 - 19, 8 + i * 5.6 + row % 2 * 2.8, 3 + row * 4.8)), 2.7, 8, "cut", .1, tint=rnd.choice(HONEY))


def forester(stage):
    """A round hut of fieldstones under a roof on which grass and flowers grow, a bed with young trees beside it."""
    X, Y, Q, H = -4, 24, 32, 25
    if stage < 2:
        with at(X, Y):
            for p, o, d in ring(18, Q, 1.5):
                rock("stone", p, (5.4, 5, 3.8), .8, .3, tint=rnd.choice(WARM))
            if stage == 0:
                for i in range(3):
                    beam("fresh", (-26, -14 + i * 14, 4), (26, -14 + i * 14, 4), 1.8)
            else:
                drum("stone", Q, Q, 2, 13, 5.6, 8, 4.4, None, WARM, bevel=1.6)
                lathe("earth", [(Q - 4, 5), (.1, 5)], 20, vary=0)
                for p, o, d in ring(8, Q - 5, 4):
                    beam("fresh", p, p + UP * (H - 2), 1.7)
                for i in range(8):
                    a, b = polar(i * 45, Q - 5, H), polar(i * 45 + 45, Q - 5, H)
                    beam("fresh", a, b, 1.5)
        return
    with at(X, Y):
        lathe("dark", [(Q - 4, 0), (Q - 4, H), (.1, H)], 24, vary=0)
        skip = lambda w, z: False
        drum("stone", Q, Q - 1, 0, H + 2, 5.8, 8.6, 4.4, None, WARM, bevel=1.7)
        R0, top = Q + 13, H + 40
        if stage == 2:
            for i in range(12):
                o = polar(i * 30)
                beam("fresh", o * (Q + 9) + UP * (H - 6), o * 2 + UP * (top - 1), 1.5)
            for k in (.35, .7):
                for i in range(12):
                    a, b = (polar(w, (Q + 9) * (1 - k)) + UP * (H - 6 + (top - H + 5) * k) for w in (i * 30, i * 30 + 30))
                    beam("fresh", a, b, 1.1)
        else:
            lathe("earth", [(R0 - 3, H - 9), (R0 - 1, H - 7), (R0 * .62, H + 14), (R0 * .3, H + 29), (.1, top - 3)], 40, tint=(.7, .8, .5), vary=0)
            straw("turf", cone(0, R0, top, H - 9, 2), lambda t: math.tau * R0 * t + 8, 15, 8.5, 1.5, .62, [(1, 1, 1), (.86, 1, .8), (1.1, 1.06, .8), (.76, .92, .66)], 1.6, .35, .3)
            for _ in range(46):
                t, w = r(.12, .95), r(150, 340)
                p = polar(w, R0 * t + 2) + UP * (top + (H - 9 - top) * t + 5)
                c = rnd.choice([(1, 1, .95), (1, .82, .2), (.98, .45, .5), (.75, .6, 1)])
                leaves("cloth", [p + V((r(-.8, .8), r(-.8, .8), r(-.3, .3))) for _ in range(4)], 2.1, [c], (-.3, -.7, .7))
            with at(13, 12):
                drum("clay", 5, 4.4, top - 24, top + 3, 5, 6, 3, None, REDS, bevel=1)
                lathe("dark", [(3, top + 2.4), (.1, top + 2.4)], 10, vary=0)
    # the porch with the door looks at us
    a, b = (8, Y - Q - 3), (28, Y - Q - 3)
    if stage == 3:
        poly("dark", [(8, a[1] + 2, 0), (27, a[1] + 2, 0), (27, a[1] + 2, 26), (8, a[1] + 2, 26)])
        opening(a, b, 1.5, 16.5, 0, 19, "honey", "board", 2, 5, [(.75, .95, .7), (.7, .9, .66)], .6)
        for s in (0, 1):
            tiles("shingle", (18, Y - Q - 11, 37), (0, 17, 0), ((-1, 1)[s] * 16, 0, -13), 3, 4, 1.4, MOSSY, lift=1.4)
        for x in (7, 28.5):
            beam("honey", (x, Y - Q - 9, 0), (x, Y - Q - 9, 27), 1.5)
        with at(-10, Y - Q * .97):
            box("honey", (-8.5, -3.2, 9), (17, 0, 0), (0, 2, 0), (0, 0, 13), .5, .1, tint=(1.1, 1, .9))
            window((-7, -3.4), (7, -3.4), 0, 14, 10.4, 20.6, "honey", (1, .82, .5), (1, 0), 1.0, out=.4)
            for i in range(9):                              # flowers under the window
                leaves("cloth", [(-7 + i * 1.8, -5, 8.6 + r(-.6, 1)) for _ in range(3)], 2.2, [(.95, .3, .3), (1, .8, .3), (1, 1, 1)][i % 3:i % 3 + 1], (-.3, -.7, .7))
    # the bed
    if stage == 3:
        with at(58, 0):
            for s in ((-11, -11, 22, 0), (-11, 11, 22, 0), (-11, -11, 0, 22), (11, -11, 0, 22)):
                beam("log", (s[0], s[1], 2), (s[0] + s[2], s[1] + s[3], 2), 1.7)
            box("earth", (-10, -10, 0), (20, 0, 0), (0, 20, 0), (0, 0, 3), .4, .2)
            for i, (x, y) in enumerate(((-6, -5), (1, -6), (7, -4), (-5, 5), (3, 5))):
                with at(x, y, 3, 0, .8):
                    young(i % 4, 11 + i % 3 * 2)
        with at(40, -16):                                   # a watering can
            lathe("steel", [(3.4, 0), (3.6, 6), (3, 6.4), (.1, 6)], 14, vary=0)
            tube("steel", ((3, 0, 2), (7.6, 0, 7.4)), [.8, 1.3], 7, vary=0)
            bent("steel", (-3, 0, 6), (-6.5, 0, 5), (-3, 0, 1), .5, 7, vary=0)


def sawmill(stage):
    """A long roof on posts, open towards us; behind a wall of boards, in front the bench on which he saws."""
    x0, y0, x1, y1, H, R = -50, 14, 50, 58, 45, 22
    foundation(x0, y0, x1, y1, min(stage, 1) if stage < 2 else 2)
    if stage == 0:
        return
    fresh_wood = "fresh" if stage < 3 else "log"
    for x in (x0, -17, 17, x1):
        for y in (y0, y1):
            beam(fresh_wood, (x, y, 0), (x, y, H), 2.5, tint=rnd.choice(HONEY))
            rock("stone", (x, y, 1), (5, 5, 3), .8, .2)
    for y in (y0, y1):
        beam(fresh_wood, (x0 - 6, y, H), (x1 + 6, y, H), 2.4)
    for x in (x0, x1):
        beam(fresh_wood, (x, y0, H), (x, y1, H), 2.3)
    if stage == 1:
        return
    planks("fresh" if stage == 2 else "honey", (x0 + 1, y1 - 3, 2), (0, 0, H - 2), (x1 - x0 - 2, 0, 0), 16, 1.4, HONEY, .5, .6)
    planks("fresh" if stage == 2 else "honey", (x0 + 1, y0 + 2, 2), (0, 0, H * (.62 if stage == 2 else 1) - 2), (0, y1 - y0 - 4, 0), 8, 1.4, HONEY, .5, .6)
    m = (y0 + y1) / 2
    for x in ([x0 - 5, -17, 17, x1 + 5] if stage == 3 else [x0 - 5, -28, -6, 17, 39, x1 + 5]):
        for s in (-1, 1):
            beam(fresh_wood, (x, m, H + R + 1), (x, m + s * 33, H - 8), 1.8)
    beam(fresh_wood, (x0 - 9, m, H + R + 2), (x1 + 9, m, H + R + 2), 2.0)
    if stage == 2:
        scaffold(-44, -10, y0 - 12, 30)
        return
    poly("dark", [(x0 + 3, y1 - 5, 0), (x1 - 3, y1 - 5, 0), (x1 - 3, y1 - 5, H - 4), (x0 + 3, y1 - 5, H - 4)][::-1], tint=(9, 6, 4))
    gable_roof("honey", x0, y0, x1, y1, H, R, "x", 15, 6, HONEY, over=5, front=9, sag=2.2, thick=1.6)
    for x in (x0 - 10, x1 + 10):                            # crossed boards at the ends
        for s in (-1, 1):
            beam("shingle", (x, m + s * 36, H - 9), (x, m - s * 6, H + R + 11), 1.6, 2.4)
    # boards and logs inside, tools on the wall
    logs("bark", "cut", (-44, 34, 2), (30, 0, 0), (0, 1, 0), (0, 0, 1), 3, 3, 3.6, HONEY)
    for i in range(6):
        box("fresh", (6 + r(-1, 1), 40, 2 + i * 2.2), (0, 9, 0), (0, 0, 1.6), (34, 0, 0), .2, .1, tint=rnd.choice(HONEY))
    with at(0, y0 - 9, H - 7):                            # a large saw blade as a sign under the eaves
        pts = [(-22, 0, 2), (22, 0, 2)] + [(22 - 44 * i / 22, 0, -3.4 if i % 2 else -.6) for i in range(23)]
        piece("steel", [V(p) for p in pts] + [V(p) + V((0, .8, 0)) for p in pts], [tuple(range(25)), tuple(range(49, 24, -1))], tint=(1.1, 1.1, 1.1), vary=0)
        for x in (-24, 24):
            rock("board", (x, .4, 1.4), (3, 1.6, 2.4), .8, .1)
    for i in range(70):                                     # sawdust lies about
        p = V((r(-14, 34), r(-14, 6), .3))
        rock("fresh", p, (r(.8, 2), r(.8, 2), .4), .8, .3, tint=(1.1, 1.05, .95))


def storage(stage):
    """A barn: fieldstones below, whitewash and timber above, a gable with a crane over the open gate, a bell on the roof."""
    x0, y0, x1, y1, H, R = -70, 0, 70, 58, 36, 33
    foundation(x0, y0, x1, y1, stage)
    if stage == 0:
        return
    wood = "fresh" if stage < 3 else "log"
    front, left = around(x0, y0, x1, y1)[1], around(x0, y0, x1, y1)[0]
    if stage == 1:
        walls(feldstones, x0, y0, x1, y1, 0, 13, {1: hole((54, 86, 0, 40))}, inside=0)
        timbers(wood, x0, y0, x1, y1, H, 0, "x", 2.3, 6, 6, frame=True, between=4)
        return
    walls(feldstones, x0, y0, x1, y1, 0, 13, {1: hole((54, 86, 0, 40))}, inside=5)
    core("dark", x0 + 5, y0 + 5, x1 - 5, y1 - 5, 0, H)
    for i, (a, b) in enumerate(((x0, 0), (-16, 0), (16, 0), (x1, 0))[::1]):
        pass
    wash((x0, y0), (-16, y0), 13, H)
    wash((16, y0), (x1, y0), 13, H)
    for i in (0, 2, 3):
        wash(*around(x0, y0, x1, y1)[i], 13, H)
    for x in (-68, -51, -34, -17.5, 17.5, 34, 51, 68):       # the timber frame
        beam(wood, (x, y0 - 1.6, 12), (x, y0 - 1.6, H), 1.7)
    for xa, xb in ((-68, -51), (51, 68)):
        beam(wood, (xa if xa < 0 else xb, y0 - 1.8, 14), (xb if xa < 0 else xa, y0 - 1.8, H - 1), 1.5)
    for y in (2, 20, 38, 56):
        beam(wood, (x0 - 1.6, y, 12), (x0 - 1.6, y, H), 1.7)
    beam(wood, (x0 - 1.8, 20, 14), (x0 - 1.8, 38, H - 1), 1.5)
    for z in (13, H):
        beam(wood, (x0 - 2, y0 - 1.6, z), (-16, y0 - 1.6, z), 1.7)
        beam(wood, (16, y0 - 1.6, z), (x1 + 2, y0 - 1.6, z), 1.7)
        beam(wood, (x0 - 1.6, y0 - 2, z), (x0 - 1.6, y1 + 2, z), 1.7)
    for q in (22, 92 + 13):
        window(*front, q, q + 13, 18, 30, "honey", (1, .82, .5), (1, 1), 1.2, out=1.4)
    window(*left, 23, 35, 18, 30, "honey", (1, .82, .5), (1, 1), 1.2, out=1.4)
    # the gate house stands out a little
    gx, gy, GH, GR = 19, -7, 42, 22
    for x in (-gx, gx):
        beam(wood, (x, gy, 0), (x, gy, GH), 2.6)
        beam(wood, (x, gy, GH), (x, y0 + 30, GH), 2.0)
    beam(wood, (-gx - 4, gy, GH), (gx + 4, gy, GH), 2.3)
    if stage == 2:
        m = (y0 + y1) / 2
        for x in range(-76, 77, 19):
            for s in (-1, 1):
                beam(wood, (x, m, H + R + 1), (x, m + s * 38, H - 8), 1.7)
        beam(wood, (-78, m, H + R + 2), (78, m, H + R + 2), 2)
        scaffold(-64, -28, y0 - 12, 30)
        return
    gable_roof("dusk", x0, y0, x1, y1, H, R, "x", 20, 8, DUSK, over=9, front=8, sag=2.6, thick=1.6)
    for x in (x0, x1):
        poly("wash", [(x, y0, H), (x, y1, H), (x, (y0 + y1) / 2, H + R)][::1 if x > 0 else -1])
    # over the gate a gable of its own with the crane
    poly("wash", [(-gx, gy + .6, GH), (gx, gy + .6, GH), (0, gy + .6, GH + GR)])
    poly("dark", [(-7, gy, GH + 1), (7, gy, GH + 1), (7, gy, GH + 11), (0, gy, GH + 14), (-7, gy, GH + 11)])
    for s in (-1, 1):
        beam("honey", (s * 7.4, gy - .6, GH), (s * 7.4, gy - .6, GH + 12), 1.2)
    gable_roof("dusk", -gx, gy, gx, y0 + 34, GH, GR, "y", 7, 5, DUSK, over=6, front=6, sag=.8, thick=1.5)
    for s in (-1, 1):
        beam("honey", (s * 26, gy - 7, GH - 7), (-s * 4, gy - 7, GH + GR + 8), 1.4, 2.2)
    beam("log", (0, gy + 4, GH + 17), (0, gy - 17, GH + 17), 1.6)
    tube("rope", ((0, gy - 15, GH + 16), (0, gy - 15, 33)), .55, 5)
    tube("rope", ((-3, gy - 15, 30), (0, gy - 15, 33)), .5, 5); tube("rope", ((3, gy - 15, 30), (0, gy - 15, 33)), .5, 5)
    for i in range(3):
        box("fresh", (-8, gy - 17 + i * .4, 25.6 + i * 1.7), (0, 4, 0), (0, 0, 1.4), (16, 0, 0), .2, .1, tint=rnd.choice(HONEY))
    # open wings of the gate
    for s in (-1, 1):
        planks("honey", (s * gx, gy - 1, 1), (0, 0, 33), (s * 13, -9, 0), 4, 1.3, HONEY, .4, .3)
        for z in (7, 27):
            beam("log", (s * gx, gy - 1.8, z), (s * (gx + 13), gy - 10.8, z), .9)
    # the bell
    with at(38, (y0 + y1) / 2, H + R):
        for x in (-6, 6):
            for y in (-6, 6):
                beam("honey", (x, y, -8), (x, y, 13), 1.2)
        lathe("gilt", [(4.6, 1), (3.6, 3), (2.8, 7), (1.2, 9), (.1, 9.4)], 18, vary=0)
        for i in range(4):
            o, d = polar(i * 90 + 45 - 45), polar(i * 90 + 90 - 45)
            tiles("dusk", o * 0 + UP * 26 - d * .6, d * 1.2, o * 11 - UP * 14, 1, 4, 1.2, DUSK, lift=1)
        cap("dusk", None, 0, 0, 11, 12, 26, 4, 5, DUSK)
        rock("gilt", (0, 0, 27.4), (1.8, 1.8, 2.2), 1, 0, vary=0)


# ---- trees -----------------------------------------------------------------------------------------------------------

FRESH = [(1.2, 1.25, .8), (1.05, 1.15, .75), (1.3, 1.3, .9)]
KINDS = ("fir", "oak", "birch", "rowan")


def young(kind, high):
    """The first two stages: a few leaves on a stick."""
    if kind == 0:
        tube("trunk", ((0, 0, -1), (0, 0, high)), [.8, .3], 6)
        for i in range(4):
            z, q = high * (.2 + .2 * i), high * .34 * (1 - i * .2)
            for k in range(8):
                o = polar(k * 45 + i * 20)
                blade("needle", UP * z, o * q + UP * -q * .25, 1.7 + high * .04, (-.3, -.6, .8), .2, tint=rnd.choice(FRESH))
        blade("needle", UP * high * .7, UP * high * .42, 1.8, (-.3, -1, 0), 0, tint=(1.2, 1.3, .8))
        return
    tube("birch" if kind == 2 else "trunk", ((0, 0, -1), (r(-.6, .6), 0, high * .5), (0, 0, high * .95)), [.9, .7, .3], 6)
    n = int(10 + high * 1.5)
    pts = [polar(r(0, 360), r(0, high * .30)) + UP * r(high * .42, high * 1.08) for _ in range(n)]
    leaves("foliage", pts, 2.4 + high * .06, FRESH if kind != 3 else [(1.2, 1.1, .7), (1.35, .9, .55)], (-.3, -.6, .7))


def crown(high, wide, tints, leafy, parts=9, low=.42, stem="trunk", thick=1.0, extra_=None, size=4.6, tall=1.0):
    """A leafy tree: clouds of leaves round a trunk with boughs."""
    tube(stem, ((0, 0, -2), (r(-1, 1), 0, high * .3), (r(-2, 2), 0, high * .7)), [.062 * high * thick, .045 * high * thick, .02 * high * thick], 9, wobble=.12)
    for i in range(5):                                      # roots
        o = polar(i * 72 + 20)
        tube(stem, (UP * high * .06, o * high * .08 + UP * -.5), [.035 * high * thick, .012 * high * thick], 6)
    clouds = [(V((0, 0, high * .82)), wide * .5)]
    for i in range(parts):
        w, q = i * 137.5, wide * .62 * math.sqrt((i + .6) / parts)
        c = polar(w, q, high * (low + (.88 - low) * (1 - (q / wide) ** 2 * .9) * r(.75, 1.05)))
        clouds.append((c, wide * r(.36, .5)))
        tube(stem, ((0, 0, high * .34), c * .5 + UP * high * .18, c), [.024 * high * thick, .016 * high * thick, .008 * high * thick], 6)
    for c, s in clouds:
        rock("foliage", c, (s * .78, s * .78, s * .7 * tall), 1, .3, tint=(.42, .5, .4), vary=0)
        pts = []
        for _ in range(leafy // len(clouds)):
            d = V((r(-1, 1), r(-1, 1), r(-.6, 1))).normalized()
            pts.append(c + V((d.x, d.y, d.z * tall)) * s * r(.84, 1.14))
        leaves("foliage", pts, size, tints, (-.45, -.55, .7))
        if extra_:
            extra_(rnd.sample(pts, max(1, len(pts) // 9)))


def tree(kind, stage):
    high = ((8, 17, 33, 55, 88), (8, 16, 29, 48, 74), (8, 18, 33, 56, 84), (8, 16, 27, 43, 62))[kind][stage]
    if stage < 2:
        return young(kind, high)
    small = high / (88, 74, 84, 62)[kind]
    if kind == 0:
        return fir(high, 24 * small ** .8, (6, 9, 13)[stage - 2])
    n, size = (500, 1000, 1700)[stage - 2], (3.4, 4.0, 4.7)[stage - 2]
    if kind == 1:
        crown(high, 27 * small, [(1, 1, 1), (.82, .92, .8), (1.14, 1.12, .8), (.92, 1.05, .7)], n, 9, .44, "trunk", 1.15, None, size)
    elif kind == 2:
        crown(high, 17 * small, [(1.35, 1.32, .8), (1.2, 1.25, .75), (1.5, 1.4, .85), (1.1, 1.2, .8)], int(n * .8), 9, .34, "birch", .7, None, size * .82, 1.35)
        for i in range(int(12 * small)):                    # dark marks on the white bark
            w, z = r(180, 360), high * r(.03, .5)
            box("dark", polar(w, high * .036) + UP * z, polar(w + 90) * 2.2, polar(w) * .5, UP * .7, .1, .1)
    else:
        berries = lambda pts: [rock("cloth", p + V((-.4, -.8, .2)), (1.25, 1.25, 1.25), 1, .1, tint=(1, .24, .08), vary=0) for p in pts] if stage > 2 else None
        crown(high, 20 * small, [(1.1, 1.05, .75), (1.3, 1.02, .6), (.95, 1.0, .7), (1.2, 1.12, .7)], int(n * .8), 8, .42, "trunk", .85, berries, size * .9)


def lying():
    """A felled trunk, its butt at the point, pointing to the right."""
    tube("bark", ((3, 0, 4), (34, 1, 3.6), (68, 0, 2.6)), [4.4, 3.6, 1.8], 10, "cut", .05)
    for x, s in ((24, 1), (34, -1), (44, 1), (54, -1), (60, 1)):
        tube("bark", ((x, 0, 4), (x + 5, s * 7, 6)), [1.3, .6], 6, "cut")


def stump():
    tube("bark", ((0, 0, -1), (0, 0, 5)), [5.6, 4.6], 11, "cut", .06)
    for i in range(5):
        tube("bark", (polar(i * 72, 3, 2), polar(i * 72 + 10, 8, -.6)), [1.7, .6], 6)


def fallen(kind):
    """The branches that lie about the trunk until they are cut off."""
    for _ in range(26 if kind else 34):
        x = r(24, 74)
        q = (14 if kind else 12) * (1 - abs(x - 50) / 48)
        c = V((x, r(-q, q), r(2, 9)))
        if kind == 0:
            for _ in range(9):
                blade("needle", c, V((r(4, 9), r(-5, 5), r(-2, 3))), 3, (-.3, -.6, .8), .2, tint=rnd.choice(GREENS))
        else:
            leaves("foliage", [c + V((r(-6, 6), r(-5, 5), r(-2, 4))) for _ in range(18)], 4.2, [(1, 1, 1), (.85, .95, .8)] if kind == 1 else [(1.35, 1.32, .8), (1.2, 1.25, .75)] if kind == 2 else [(1.2, 1.02, .65), (1.1, 1.05, .75)], (-.45, -.55, .7))


# ---- goods, bench, flag ----------------------------------------------------------------------------------------------

def logpile(n):
    """Logs across, seen from their ends: 4, 3, 1."""
    at_ = [(-1.5, 0), (-.5, 0), (.5, 0), (1.5, 0), (-1, 1), (0, 1), (1, 1), (0, 2)]
    if n < 4:
        at_ = [(-.5, 0), (.5, 0), (0, 1)] if n == 3 else [(-.5, 0), (.5, 0)] if n == 2 else [(0, 0)]
    for i in range(n):
        x, k = at_[i]
        tube("bark", ((x * 6.7 + 2, -9, 3.3 + k * 5.7), (x * 6.7 - 2, 12, 3.3 + k * 5.7)), 3.25 * r(.95, 1.05), 11, "cut", .05, tint=rnd.choice(HONEY))


def boardpile(n):
    for i in range(n):
        k = i % 2
        box("fresh", (-15 + r(-1.8, 1.8), -8.4 + k * 8.2 + r(-.6, .6), .4 + (i // 2) * 3.1), (0, 7.2, 0), (0, 0, 2.4), (30, r(-1.4, 1.4), 0), .4, .1, tint=PLANK[(i * 3 + i // 2) % 5], vary=.12)


def bench(n):
    """Two trestles and on them the log; n = 1: one board is off already."""
    for x in (-15, 17):
        for s in (-1, 1):
            beam("log", (x, s * 7, 0), (x, s * -2, 12), 1.1)
        beam("log", (x, -5, 8.6), (x, 5, 8.6), .9)
    tube("bark", ((-24, 0, 14.6), (26, 0, 14.6)), 4.2, 12, "cut", .04) if n == 2 else None
    if n == 1:
        box("fresh", (-24, -3.6, 11.2), (0, 7.4, 0), (0, 0, 3.6), (50, 0, 0), .5, .1)
        box("fresh", (-22, -3.4, 15.0), (0, 7, 0), (0, 0, 1.5), (48, 0, 0), .3, .1, tint=(1.1, 1.08, 1))


def pennant(i):
    """A flag of our own: a swallow-tailed pennant with a yellow edge."""
    tube("honey", ((0, 0, 0), (0, 0, 37)), [1.3, 1.0], 7, wobble=.02)
    rock("gilt", (0, 0, 38.2), (1.7, 1.7, 2), 1, 0, vary=0)
    n, m, q = 12, 6, i * math.tau / 8
    for part, tint in ((range(1, 5), (.95, .09, .05)), ((0, 5), (1.05, .70, .14))):
        pts = []
        for j in range(m + 1):
            for k in range(n + 1):
                t, u = k / n, j / m
                notch = .24 * (1 - abs(2 * u - 1))
                x = 1 + 21 * t * (1 - notch * t)
                pts.append(V((x, math.sin(t * 7 - q + u * .5) * 2.0 * t, 35.6 - u * 12.5 - t * t * 2.4 + math.sin(t * 6 - q) * 1.0 * t)))
        piece("cloth", pts, [(j * (n + 1) + k, j * (n + 1) + k + 1, (j + 1) * (n + 1) + k + 1, (j + 1) * (n + 1) + k) for j in part for k in range(n)], tint=tint, vary=0, smooth=True)
    for k in range(4):
        rock("stone", polar(k * 90, 2.8, .4), (2, 1.9, 1.5), .75, .3, tint=(1.1, 1.1, 1.05))


def peg():
    beam("fresh", (0, 0, 0), (0, 0, 15), 1.1)
    box("cloth", (-1.6, -1.7, 10.5), (3.2, 0, 0), (0, 3.4, 0), (0, 0, 3), .2, .1, tint=(.85, .2, .12), vary=0)


# ---- a sheet ---------------------------------------------------------------------------------------------------------

def cells(part):
    """[(name, build, arguments, (width, height, x and y of its point), shadow)]"""
    if part in HOUSES:
        w = 250 if part == "storage" else 200
        return [(f"house/{part}/{i}", HOUSES[part], (i,), (w, 170, w * .45, 138), True) for i in range(4)]
    if part == "trees":
        return [(f"tree/{k}/{i}", tree, (k, i), (76, 98, 38, 88) if i == 4 else (52, 66, 26, 58) if i == 3 else (36, 44, 18, 38), False) for k in range(4) for i in range(5)] + \
               [("lying", lying, (), (100, 40, 14, 26), True), ("stump", stump, (), (30, 24, 13, 15), True)] + [(f"crown/{k}", fallen, (k,), (112, 50, 16, 32), False) for k in range(4)]
    if part == "goods":
        return [(f"pile/log/{i}", logpile, (i,), (50, 44, 22, 32), True) for i in range(1, 9)] + [(f"pile/board/{i}", boardpile, (i,), (54, 40, 24, 29), True) for i in range(1, 9)] + \
               [(f"bench/{i}", bench, (i,), (86, 44, 34, 32), True) for i in (1, 2)]
    if part == "small":
        return [(f"flag/{i}", pennant, (i,), (60, 48, 12, 40), True) for i in range(8)] + [("peg", peg, (), (24, 24, 9, 18), True)]


HOUSES = dict(woodcutter=woodcutter, forester=forester, sawmill=sawmill, storage=storage)
YAW = dict(woodcutter=16, forester=8, sawmill=10, storage=9)


def main(out, parts, samples, scale, only=None):
    fresh_()
    mine()
    list_ = [c for p in parts for c in cells(p) if not only or any(c[0].endswith(o) for o in only)]
    wide, x, y, line, spots = 1000, 0, 0, 0, []
    for name, f, args, (w, h, ax, ay), shadow in list_:
        if x + w > wide:
            x, y, line = 0, y + line, 0
        spots.append((x, y)); x += w; line = max(line, h)
    W, H = wide if y else x, y + line
    v = View(int(W * scale), int(H * scale), scale)
    where = {}
    for i, ((name, f, args, (w, h, ax, ay), shadow), (x, y)) in enumerate(zip(list_, spots)):
        kind = name.split("/")
        yaw = YAW.get(kind[1], 0) if kind[0] == "house" else 0
        col = thing(name, f, *args, who=TRIBE[0], seed=7 + (sum(map(ord, kind[1])) if len(kind) > 1 else i))
        put(col, v.at((x + ax) * scale, (y + ay) * scale), -45 + yaw)
        if shadow:                                          # the ground under it catches the shadow
            s = V((0, 0, 0))
            q = [v.at((x + a) * scale, (y + b) * scale) for a, b in ((1, 1), (w - 1, 1), (w - 1, h - 1), (1, h - 1))]
            me = bpy.data.meshes.new("ground"); me.from_pydata([p + V((0, 0, -.05)) for p in q], [], [(0, 1, 2, 3)]); me.update()
            o = bpy.data.objects.new("ground", me); bpy.context.scene.collection.objects.link(o); o.is_shadow_catcher = True
        where[name] = [x * scale, y * scale, w * scale, h * scale, ax * scale, ay * scale]
    sunlight()
    v.camera()
    render(out, v.w, v.h, samples, transparent=True)
    json.dump(dict(scale=scale, cells=where), open(out.rsplit(".", 1)[0] + ".json", "w"))


if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:]
    main(a[0], a[1].split(","), int(a[2]) if len(a) > 2 else 24, float(a[3]) if len(a) > 3 else 2.4, a[4].split(",") if len(a) > 4 else None)
