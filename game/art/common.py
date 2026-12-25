# SPDX-License-Identifier: GPL-3.0-or-later OR CC-BY-SA-4.0
"""What all pictures of the little game share: the building blocks of the engine's art/ (folder in ENGINE_ART), camera, light."""
import os, sys
ART = os.environ.get("ENGINE_ART") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../upstream/art")
sys.dont_write_bytecode = True
sys.path[:0] = [ART + "/menu/village", ART + "/people", ART + "/buildings"]
from base import *

POINT = 30                                                  # units between two points of the land
# the sun stands in front on the left, so that walls that look at us are lit; shadows fall to the right and away
SUN = RIGHT * .80 + AWAY * .50 - UP * 1.05


def sunlight(soft=3.0):
    light(tuple(SUN), 4.3, (1, .94, .82), .68, (.74, .84, 1.0), soft)


def fresh_():
    fresh()
    tribe(four.roman)
