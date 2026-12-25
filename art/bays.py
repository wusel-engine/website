# SPDX-License-Identifier: GPL-3.0-or-later OR CC-BY-SA-4.0
"""The engine's rooms without anybody in them, for the bays beside a room (the same picture turned round):
nobody stands there twice, and nothing is cut in halves where two bays meet.

    blender -b --python bays.py -- NAME OUT.png PERCENT SAMPLES

ENGINE: a checkout of the engine, whose art/menu/village this uses. tools/pictures.py makes room-*-bay-* of the results."""
import os
import sys

sys.dont_write_bytecode = True
VILLAGE = os.path.join(os.path.abspath(os.environ.get("ENGINE", "../../upstream")), "art/menu/village")
sys.path.insert(0, VILLAGE)
argv = sys.argv
name, out, percent, samples = argv[argv.index("--") + 1:]
sys.argv = argv[:argv.index("--") + 1]
import rooms
import shell
import scene

nobody = lambda *a, **k: None
rooms.person = rooms.person_ = shell.person = shell.person_ = nobody
rooms.cart_at = scene.cart_at = nobody
rooms.dummy = nobody
# what hangs at the right wall would be cut
edge = rooms.wall(1740, 400).x
for f in ("sword", "round_shield"):
    old = getattr(rooms, f)
    setattr(rooms, f, lambda p, *a, old=old, **k: None if p.x > edge else old(p, *a, **k))
# what somebody held or carried
old_cup = rooms.placed
rooms.placed = lambda n, b, at_, turn=0, size=1.0, *a, **k: old_cup(n, b, at_ - rooms.UP * 90 if (n, size) == ("cup", 1.9) else at_, turn, size, *a, **k)
if name == "stall":
    old_scroll = rooms.scroll
    rooms.scroll = lambda p, *a, **k: None if p.z > rooms.Z0 + 45 else old_scroll(p, *a, **k)

rooms.fresh()
rooms.tribe(rooms.four.roman)
rooms.kit.seed(3)
rooms.materials()
rooms.ROOMS[name]()
rooms.finish(out, int(percent), int(samples))
