# SPDX-License-Identifier: GPL-3.0-or-later
"""Where on a finished house its flag stands, its smoke rises and the bench is: units to the right and down from its point; for
flags also how many rows nearer to us they stand."""
PLACES = dict(
    woodcutter=dict(flag=[50, 3, .7], smoke=[-24, -95]),
    forester=dict(flag=[-46, 2, .5], smoke=[14, -92]),
    sawmill=dict(flag=[62, -20, -1.2], bench=[-6, 0]),
    storage=dict(flag=[70, 6, .6]),
)
