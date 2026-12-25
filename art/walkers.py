# SPDX-License-Identifier: GPL-3.0-or-later OR CC-BY-SA-4.0
"""Who walks on the road: twelve frames of each, down the page and up, with the shadow.

    ENGINE=../../upstream blender -b --python walkers.py -- OUT.png [samples]

finish.py cuts a strip for each of them."""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.abspath(os.environ.get("ENGINE", os.path.join(HERE, "..", "..", "upstream")))
sys.path.insert(0, os.path.join(ENGINE, "art", "menu", "village"))
from houses import *                                      # noqa: E402,F403
import people                                             # noqa: E402
from crowd import R4, M4, T4, VK, AL                      # noqa: E402
from scene import cart_at                                 # noqa: E402

DOWN, UPWARD = 90, 270
WHO = [("plank", R4, "walk_plank", RED), ("coal", R4, "walk_coal", RED), ("viking", VK, "walk", BLUE), ("mayan", M4, "walk", GREEN),
       ("trojan", T4, "walk_coal", YELLOW), ("alchemist", AL, "walk", PURPLE), ("cart", None, None, RED)]
SCALE, C, D = 2.6, 340, 230
FOOT = (.40, .74)

a = sys.argv[sys.argv.index("--") + 1:]
out, samples = os.path.abspath(a[0]), int(a[1]) if len(a) > 1 else 12
fresh()
tribe(four.roman)
light(**DAY)
rows = [(n, k, m, t, h) for n, k, m, t in WHO for h in (DOWN, UPWARD)]
v = View(C * 12, D * len(rows), SCALE)
for j, (n, kind, move, team, head) in enumerate(rows):
    for i in range(12):
        p = v.at((i + FOOT[0]) * C, (j + FOOT[1]) * D)
        if n == "cart":
            cart_at(p, head, RED, "roman", 1.25, i / 12)
        else:
            many = len(people.F[kind]["moves"][move](people.F[kind]["build"]))
            man(kind, move, (i % (many - 1)) + 1, p, head, team, 1.44)
bpy.ops.mesh.primitive_plane_add(size=9000, location=(0, 0, 0))
bpy.context.object.is_shadow_catcher = True
v.camera()
json.dump(dict(rows=[[r[0], r[4]] for r in rows], cell=[C, D], foot=FOOT, scale=SCALE), open(out.rsplit(".", 1)[0] + ".json", "w"))
render(out, v.w, v.h, samples, transparent=True)
print("ready walkers", flush=True)
