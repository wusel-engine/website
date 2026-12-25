# SPDX-License-Identifier: GPL-3.0-or-later OR CC-BY-SA-4.0
"""The top of the first page: the building site of the engine's banner (art/brand of the engine), by day too, and closer for phones.

    ENGINE=../../upstream blender -b --python hero.py -- wide|tall day|dusk OUT.png [percent] [samples]"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.abspath(os.environ.get("ENGINE", os.path.join(HERE, "..", "..", "upstream")))
sys.path.insert(0, os.path.join(ENGINE, "art", "brand"))
import brand                                              # noqa: E402
from brand import *                                       # noqa: E402,F403

a = sys.argv[sys.argv.index("--") + 1:]
form, time_, out = a[0], a[1], os.path.abspath(a[2])
percent, samples = int(a[3]) if len(a) > 3 else 25, int(a[4]) if len(a) > 4 else 8

fresh()
dress.FRIENDLY[0] = True
base.LAMP[0] = 6
kit.seed(5)
if time_ == "day":
    # the same light as the houses further down the page; the lamps are out
    brand.light = lambda **k: light(**dict(DAY))
    brand.lamp = lambda *k, **q: None
    dusk = brand.sky
    brand.sky = lambda *k, **q: dusk((.42, .70, .93), (.20, .50, .86), (.07, .26, .66), 1.0)
if form == "tall":                                        # the castle and the inn, with sky for the name above
    look_ = brand.Eye
    brand.Eye = lambda w, h, *k: look_(w, h, P(30, 60, 96), 1900, 21, 640, 0, (0, .2))
w, h = dict(wide=(2560, 1114), tall=(1080, 1240))[form]
brand.site(w, h, form == "wide")
render(out, w, h, samples, percent)
print("ready", form, time_, flush=True)
