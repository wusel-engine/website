# SPDX-License-Identifier: GPL-3.0-or-later OR CC-BY-SA-4.0
"""The houses beside the road, one picture each, made of the engine's own village:

    ENGINE=../../upstream blender -b --python village.py -- NAME OUT.png [percent] [samples] [lamps]

NAME: one of SCENES, or `meadow` and `road` (the ground the page repeats). `lamps`: only what the lamps light up, for the
evening. finish.py makes what the site uses out of it: soft edges, day and night, sizes."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.abspath(os.environ.get("ENGINE", os.path.join(HERE, "..", "..", "upstream")))
VILLAGE = os.path.join(ENGINE, "art", "menu", "village")
sys.path.insert(0, VILLAGE)
sys.argv_ = sys.argv
from houses import *                                      # noqa: E402,F403
import houses                                             # noqa: E402
import scene                                              # noqa: E402
import crowd                                              # noqa: E402

FIR, OAK = "firs", "oaks"


def frame(w, h, scale, places, yards=(), roads=(), firs=(), oaks=(), size=None, shore=None, **more):
    return dict(w=w, h=h, scale=scale, places=places, yards=yards, roads=roads, firs=firs, oaks=oaks, size=size or {}, shore=shore, more=more)


# Pixels of the picture at 100 percent. The middle of each is worn ground or the house, the rim always meadow: it fades out.
SCENES = dict(
    castle=frame(1200, 1100, 2.6, dict(hq=(560, 680)), [(600, 640, 480, 270)], (), [(1000, 250, 100), (170, 330, 90)], [(1050, 890, 40)]),
    arena=frame(1100, 900, 2.6, dict(arena=(550, 520)), [(550, 470, 440, 280)], (), [(150, 160, 90)], [(980, 170, 40), (120, 720, 30)]),
    inn=frame(1000, 860, 3.3, dict(inn=(480, 540)), [(440, 500, 330, 190)], (), [(820, 160, 100)], [(180, 200, 40)]),
    smithy=frame(960, 820, 3.3, dict(toolmaker=(470, 540)), [(480, 480, 300, 180)], (), [(180, 150, 80)], [(810, 180, 40)]),
    monument=frame(900, 860, 3.0, dict(monument=(450, 560)), [(450, 540, 250, 150)], (), [(180, 170, 80), (740, 150, 70)], ()),
    stall=frame(1000, 820, 3.2, dict(map_stall=(430, 500)), [(500, 480, 320, 170)], (), [(820, 130, 80)], [(150, 190, 40)]),
    lookout=frame(760, 900, 3.0, dict(lookout=(380, 620)), [(380, 620, 190, 110)], (), [(140, 260, 90), (640, 330, 80)], ()),
    easel=frame(1400, 1080, 4.6, dict(easel=(640, 800)), [(660, 880, 560, 130)], (), (), ()),
    lab=frame(1000, 800, 2.9, dict(lab=(520, 470)), [(480, 430, 360, 200)], (), [(860, 150, 80)], [(130, 170, 30)]),
    table=frame(860, 720, 3.2, dict(table_land=(430, 420)), [(440, 420, 280, 140)], (), [(700, 110, 60)], [(130, 130, 30)]),
    coast=frame(2400, 1240, 2.4, dict(), [(1330, 600, 330, 170)], [([(1200, -40), (1206, 120), (1240, 300), (1300, 470)], 25)],
                [(330, 60, 150), (700, 30, 100), (1720, 110, 120), (2100, 200, 170), (2330, 420, 110)], [(930, 180, 50), (1640, 520, 60), (2000, 600, 50)], None,
                "coast", quay=(1330, 640), lighthouse=(640, 560), ship=(640, 930), boat=(1500, 1010), harbour_size=1.05),
    store=frame(1000, 820, 2.7, dict(store=(480, 480)), [(500, 420, 360, 210)], (), [(860, 140, 80)], [(140, 180, 40)]),
)


def coast(X, Y):
    """How far into the sea, in pixels: the shore runs along the quay in the middle and flat to both sides."""
    line = 700 + np.interp(X, [0, 560, 900, 1360, 1640, 2400], [-210, -250, -200, 40, 150, 190])
    return (Y - line - 22 * np.sin(X / 130) - 9 * np.sin(X / 47)) * .8


def build(name, lamps):
    s = SCENES[name]
    v = View(s["w"], s["h"], s["scale"])
    P = dict(s["places"], size=s["size"], **s["more"])
    if name == "easel":
        houses.TABLE[0] = 160 / 1.5
    L = Land(v, s["roads"], s["yards"], coast if s["shore"] else None, ())
    where = dict(scale=v.scale, w=v.W, h=v.H)
    for n in s["places"]:
        f, t = scene.HOUSES[n]
        p, k = v.at(*P[n]), P["size"].get(n, 1.0)
        P["size"][n] = k
        put(scene.calm(thing(n, f), scene.CALM.get(n) if n != "store" else None), p, t, k)
        x, y, rx, ry = scene.ROOM[n]
        q = v.scale / 1.5 * k
        L.keep_free(P[n][0] + x * q, P[n][1] + y * q, rx * q, ry * q)
        if n in scene.SMOKE:
            where["smoke"] = (P[n][0] + scene.SMOKE[n][0] * q, P[n][1] + scene.SMOKE[n][1] * q)
        if n == "easel":
            where["canvas"] = [v.pixel(c) for c in frame_corners(v.at(*P[n]), k)]
        if lamps:
            for c, power in scene.LAMPS.get(n, ()):
                lamp(p + V(c) * k, power * 1.5, (1, .56, .22), 6)
    if name == "coast":
        scene.harbour(v, P, L)
        scene.ship_at(v.at(*P["ship"]), 166, 1.15)
        L.keep_free(1300, 480, 420, 230)
        if lamps:
            q = v.at(*P["quay"])
            lamp(q + V((20, 90, 60)), 160000, (1, .56, .22), 6)
            lamp(v.at(*P["lighthouse"]) + V((-26, -26, 150)), 160000, (1, .7, .35), 8)
    P["size"].pop("easel", None) if name != "easel" else P["size"].update(easel=1.0)
    p = plants()
    area = v.W * v.H / (1920 * 1080) * (1.5 / v.scale) ** 2
    L.scatter(p["tufts"], int(1500 * area), 1, sizes=(.6, 1.1), room=.85)
    L.scatter(p["flowers"], int(60 * area) + 2, 2, sizes=(.7, 1.1))
    L.scatter(p["pebbles"], int(40 * area) + 2, 3, road=1, sand=1, sizes=(.5, 1.0))
    L.scatter(p["bushes"], int(20 * area) + 1, 4)
    if s["firs"]:
        L.scatter(p[FIR], 4 * len(s["firs"]), 11, near=s["firs"], sizes=(.7, 1.0), rock_=.9)
    if s["oaks"]:
        L.scatter(p[OAK], len(s["oaks"]), 12, near=s["oaks"], sizes=(.75, 1.0))
    crowd.folk(v, P, L)
    still(crowd.MOVERS, v)
    return v, L, where


def still(movers, v):
    """Whoever moves in the engine's menu stands still here."""
    for m in movers:
        kind, move, head, team, size = m["row"]
        if kind != "flag":
            man(kind, move, m["frame"], v.at(m["x"], m["y"]) + UP * .6, head, tuple(team), size)


def ground(name):
    """What repeats: 1.25 times as large as the piece, finish.py lays the edges over each other."""
    if name == "meadow":
        v = View(1280, 1280, 2.4)
        roads = ()
    else:                                                 # the road winds once from the top to the bottom
        v = View(700, 1500, 2.4)
        turn = lambda y: 350 + 92 * math.sin(2 * math.pi * (y - 150) / 1200)
        roads = [([(turn(y), y) for y in range(-200, 1720, 20)], 25)]
    L = Land(v, roads, (), None, ())
    p = plants()
    area = v.W * v.H / (1920 * 1080) * (1.5 / v.scale) ** 2
    L.scatter(p["tufts"], int(1500 * area), 5, sizes=(.6, 1.1))
    L.scatter(p["flowers"], int(50 * area), 6, sizes=(.7, 1.1))
    L.scatter(p["pebbles"], int((26 if name == "meadow" else 90) * area), 7, road=1, sand=1, sizes=(.5, 1.0))
    return v, L, {}


if __name__ == "__main__":
    import json
    a = sys.argv[sys.argv.index("--") + 1:]
    name, out = a[0], os.path.abspath(a[1])
    percent, samples = int(a[2]) if len(a) > 2 else 50, int(a[3]) if len(a) > 3 else 12
    lamps = "lamps" in a[4:]
    fresh()
    if lamps:
        LAMP[0] = 14
    v, L, where = ground(name) if name in ("meadow", "road") else build(name, lamps)
    v.camera()
    light(**(dict(EVENING, sun=0, sky=0) if lamps else DAY))
    with open(out.rsplit(".", 1)[0] + ".json", "w") as f:
        json.dump(where, f)
    if percent:
        render(out, v.W, v.H, samples, percent)
    print("ready", name, flush=True)
