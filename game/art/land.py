# SPDX-License-Identifier: GPL-3.0-or-later OR CC-BY-SA-4.0
"""The piece of land of the little game, cut out of the ground like a model: meadow, pond, brook, stones, flowers.
blender -b --python land.py -- LAND.json OUT.png [samples] [scale]      LAND.json: what land.js says (deno run tools/land.mjs json)
Trees, houses and people are not in it. OUT.json says where the picture lies, in units of the game."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

W, H = 0, 0                                                 # points across and rows, as LAND.json says
ROW = POINT * .8660254
MARGIN = 24                                                 # how far the land goes on beyond the outermost points


def cubic(f, n):
    """Weights of four neighbours for the fraction f, and which they are, clamped."""
    i = np.floor(f).astype(int); t = f - i
    w = [-.5 * t + t * t - .5 * t ** 3, 1 - 2.5 * t * t + 1.5 * t ** 3, .5 * t + 2 * t * t - 1.5 * t ** 3, -.5 * t * t + .5 * t ** 3]
    return [(np.clip(i + k - 1, 0, n - 1), w[k]) for k in range(4)]


def between(grid, x, y):
    """The value at a place (units to the right, units away from the first row) between the points of the land."""
    out = np.zeros(x.shape)
    for j, wj in cubic(y / ROW, H):
        line = np.zeros(x.shape)
        for i, wi in cubic(x / POINT - (j & 1) / 2, W):
            line += wi * grid[j, i]
        out += wj * line
    return out


def blurred(a, q):
    """A field of samples made softer, q samples wide."""
    k = np.exp(-.5 * (np.arange(-3 * q, 3 * q + 1) / q) ** 2); k /= k.sum()
    for axis in (0, 1):
        a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3 * q, mode="edge"), k, "valid"), axis, a)
    return a


def main(land, out, samples=24, scale=1.0):
    global W, H
    fresh_()
    L = json.load(open(land))
    W, H = L["w"], L["h"]
    high, closed = np.array(L["height"], float).reshape(H, W), np.array(L["closed"]).reshape(H, W)
    wide, deep = (W - .5) * POINT, (H - 1) * ROW
    x0, y0 = -MARGIN - 26, -MARGIN - 26                     # units: x to the right, y towards us (rows)
    step = 3.0
    xs, ys = np.arange(x0, wide + MARGIN + 27, step), np.arange(y0, deep + MARGIN + 27, step)
    X, Y = np.meshgrid(xs, ys)
    Z = between(high, X, Y)
    pond = (closed == 1).astype(float)
    wet = blurred(between(pond, X + (fractal(X, Y, 44, 12) - .5) * 26, Y + (fractal(X, Y, 44, 13) - .5) * 26), 4)
    wide_ = blurred(between(pond, X, Y), 14)                 # how far from the shore, roughly
    fine = fractal(X, Y, 60, 3) - .5
    Z += fine * 3.2 * (1 - smooth(.1, .5, wet))
    bed = smooth(.30, .75, wet)
    Z = Z * (1 - bed) + (L["water"] - 7) * bed
    shore = smooth(.05, .32, wet)
    # the outline: a rounded rectangle with a wobble
    cx, cy, rx, ry, q = wide / 2, deep / 2, wide / 2 + MARGIN, deep / 2 + MARGIN, 70
    dx, dy = np.maximum(np.abs(X - cx) - rx + q, 0), np.maximum(np.abs(Y - cy) - ry + q, 0)
    edge = np.maximum(np.hypot(dx, dy) - q, np.maximum(np.abs(X - cx) - rx, np.abs(Y - cy) - ry))   # above 0: outside
    edge = edge + (fractal(X, Y, 46, 8) - .5) * 26 + (fractal(X, Y, 14, 5) - .5) * 9
    Z -= smooth(-12, 0, edge) ** 2 * 5
    world = lambda x, y, z=0.0: RIGHT * (x - cx) + AWAY * (cy - y) + UP * z
    P = np.empty(X.shape + (3,))
    P[..., 0] = RIGHT.x * (X - cx) + AWAY.x * (cy - Y)
    P[..., 1] = RIGHT.y * (X - cx) + AWAY.y * (cy - Y)
    P[..., 2] = Z
    n, m = X.shape
    idx = np.arange(n * m).reshape(n, m)
    f = np.stack([idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:], idx[:-1, :-1]], -1).reshape(-1, 4)
    inside_ = (edge < 0).ravel()
    f = f[inside_[f].all(1)]
    # the rim: edges that belong to one face only; its steps are smoothed away
    count = {}
    for q in f:
        for a, b in zip(q, np.roll(q, -1)):
            count[(int(a), int(b))] = 1
    rim = [(a, b) for (a, b) in count if (b, a) not in count]
    flat, after, before = P.reshape(-1, 3), dict(rim), {b: a for a, b in rim}
    ring = np.array(list(after)); ahead, behind = np.array([after[v] for v in ring]), np.array([before[v] for v in ring])
    for _ in range(6):
        flat[ring, :2] = flat[ring, :2] * .5 + (flat[ahead, :2] + flat[behind, :2]) * .25
    surface = lambda name, p, q, fields: Land.surface(None, name, p, q, fields)
    # a little bare earth where it is steep and at the edge
    gy, gx = np.gradient(Z, step)
    bare = np.clip(smooth(.42, .9, np.hypot(gx, gy)) * .5 + smooth(-7, 0, edge) * .8, 0, 1)
    top = surface("ground", P.reshape(-1, 3), f, dict(road=bare, sand=shore * .75, rock=np.zeros(X.shape)))
    top.data.materials.append(ground_material(dict(grass=[(58, 92, 30), (92, 136, 44), (132, 168, 60), (176, 190, 86)], sand=[(120, 100, 62), (170, 148, 98), (206, 186, 134)])))
    # the sides: every edge of the rim goes down into the ground
    verts, faces = [], []
    layers = (0, 4, 13, 26, 42, 60)
    rng = np.random.RandomState(3)
    push = {}
    def low(v):
        """The points under one of the rim: strata that step in and out a little, the whole growing narrower downwards."""
        if v not in push:
            p, k = flat[v], len(verts)
            c = np.array([0, 0, 0.0]); inward = c - p; inward[2] = 0; inward /= np.linalg.norm(inward)
            far = 44 + 34 * float(fractal(np.array([p[0]]), np.array([p[1]]), 120, 21)[0])
            for i, z in enumerate(layers):
                t = z / layers[-1]
                j = 0 if i == 0 else (noise.noise(V((p[0] * .02, p[1] * .02, i * 2.1))) * 4 + 13 * t * t)
                w = p + inward * j
                verts.append((w[0], w[1], p[2] * (1 - t) - far * t + (noise.noise(V((p[0] * .06, p[1] * .06, i))) * 3 if i else 0)))
            push[v] = k
        return push[v]
    for a, b in rim:
        i, j = low(a), low(b)
        for k in range(len(layers) - 1):
            faces.append((i + k + 1, j + k + 1, j + k, i + k))
    me = bpy.data.meshes.new("side"); me.from_pydata(verts, [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(faces)); me.update()
    side = bpy.data.objects.new("side", me); bpy.context.scene.collection.objects.link(side)
    me.materials.append(soil())
    # water, a little lower than its banks; at the brook's end it falls over the edge
    sea = np.clip((wet - .33) * .5, -1, .26) + smooth(.55, 1.0, wide_) * .5
    Pw = P.copy(); Pw[..., 2] = L["water"] - .5
    keep = ((sea.ravel()[f] > -.06).any(1))
    o = surface("water", Pw.reshape(-1, 3), f[keep], dict(deep=sea))
    o.data.materials.append(water_material())
    place = lambda x, y: world(x, y, float(between(high, np.array([x]), np.array([y]))[0]) - .4)
    at_ = lambda field, x, y: float(field[min(n - 1, max(0, int((y - y0) / step))), min(m - 1, max(0, int((x - x0) / step)))])
    p = plants()
    rnd_ = random.Random(8)
    reeds = [thing(f"reeds{i}", reed_bed, seed=80 + i) for i in range(3)]
    lilies = [thing(f"lily{i}", lily, i, seed=90 + i) for i in range(3)]
    small = [thing(f"stones{i}", pebbles, 4, 2.2 + i * .8, seed=100 + i) for i in range(3)]
    def strew(cols, count_, ok, sizes, z=None):
        done = 0
        for _ in range(count_ * 30):
            if done >= count_:
                break
            x, y = rnd_.uniform(-MARGIN, wide + MARGIN), rnd_.uniform(-MARGIN, deep + MARGIN)
            if at_(edge, x, y) > -6 or not ok(x, y):
                continue
            q = place(x, y)
            if z is not None:
                q.z = z
            put(rnd_.choice(cols), q, rnd_.random() * 360, rnd_.uniform(*sizes))
            done += 1
    dry = lambda x, y: at_(wet, x, y) < .06
    patch = lambda x, y, s, k: float(fractal(np.array([x + 999.0]), np.array([y + 999.0]), 70, s, 2)[0]) > k
    strew(p["tufts"], 260, lambda x, y: dry(x, y) and patch(x, y, 2, .46), (.45, .85))
    strew(p["tufts"], 80, dry, (.35, .7))
    for i, c in enumerate(p["flowers"]):
        strew([c], 24, lambda x, y: dry(x, y) and patch(x, y, 30 + i, .60), (.45, .7))
    strew(p["bushes"][:2], 6, lambda x, y: dry(x, y) and at_(edge, x, y) > -26, (.6, 1.0))
    strew(small, 22, dry, (.4, .9))
    strew(reeds, 20, lambda x, y: .10 < at_(wet, x, y) < .42 and y < (H - 4) * ROW, (.6, .95))
    strew(small, 24, lambda x, y: .08 < at_(wet, x, y) < .34, (.6, 1.3))
    strew(lilies, 9, lambda x, y: .72 < at_(wet, x, y) < 1.02 and y < (H - 4) * ROW, (.7, 1.1), L["water"] - .2)
    for i, c in enumerate(L["rocks"]):
        q = place((c % W + (c // W & 1) / 2) * POINT, (c // W) * ROW)
        put(p["crags"][i % 3], q - UP * 1, i * 70, .92)
        put(p["tufts"][i % 6], q + FRONT * 12, 0, .7)
    waterfall(L, closed, world, edge, at_, wide, deep)
    # the picture: everything, seen as the game sees it
    left, right = -MARGIN - 34, wide + MARGIN + 34
    up, down = -MARGIN * .67 - high.max() * math.cos(E) - 14, deep * math.sin(E) + MARGIN + 74
    v = View(int(round((right - left) * scale)), int(round((down - up) * scale)), scale)
    mid = ((right + left) / 2, (down + up) / 2)
    sunlight()
    v.camera()
    cam = bpy.context.scene.camera
    # the middle of the picture is `mid` in units of the game: x to the right, y down on the screen
    cam.matrix_world = Matrix.Translation(RIGHT * (mid[0] - cx) - (AWAY * math.sin(E) + UP * math.cos(E)) * (mid[1] - cy * math.sin(E))) @ cam.matrix_world
    render(out, v.w, v.h, samples, transparent=True)
    json.dump(dict(x=left, y=up, w=right - left, h=down - up, scale=scale), open(out.rsplit(".", 1)[0] + ".json", "w"))


def soil():
    """Earth in layers with stones in it."""
    m = bpy.data.materials.new("soil"); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]; b.inputs["Roughness"].default_value, b.inputs["Specular IOR Level"].default_value = .95, .1
    geo = n.new("ShaderNodeNewGeometry")
    mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.018, .018, .10)
    l.new(geo.outputs["Position"], mp.inputs["Vector"])
    a = n.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value, a.inputs["Detail"].default_value, a.inputs["Roughness"].default_value = 1, 9, .68
    l.new(mp.outputs[0], a.inputs["Vector"])
    ramp = n.new("ShaderNodeValToRGB"); e = ramp.color_ramp.elements
    stops = [(.32, (60, 40, 26)), (.44, (112, 78, 48)), (.53, (152, 112, 70)), (.60, (118, 92, 66)), (.70, (184, 152, 106))]
    while len(e) < len(stops):
        e.new(.5)
    for i, (q, c) in enumerate(stops):
        e[i].position, e[i].color = q, stage.linear(c)
    l.new(a.outputs["Fac"], ramp.inputs["Fac"]); l.new(ramp.outputs[0], b.inputs["Base Color"])
    vor = n.new("ShaderNodeTexVoronoi"); vor.inputs["Scale"].default_value = .11
    l.new(geo.outputs["Position"], vor.inputs["Vector"])
    bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = .8, 5
    ad = n.new("ShaderNodeMath"); ad.operation = "SUBTRACT"; l.new(a.outputs["Fac"], ad.inputs[0]); l.new(vor.outputs["Distance"], ad.inputs[1])
    l.new(ad.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"])
    return m


def reed_bed():
    for _ in range(16):
        x, y, z = r(-8, 8), r(-5, 5), r(11, 20)
        blade("turf", (x, y, -2), (r(-3, 3), r(-2, 2), z), r(1.0, 1.8), (-.3, -1, .3), .4, tint=rnd.choice([(.8, .9, .7), (1, 1, .8), (.7, .85, .6)]))
        if rnd.random() < .3:
            tube("bark", ((x, y, z * .8), (x + .4, y, z * .8 + 4.5)), .9, 6, tint=(.8, .6, .5))


def lily(i):
    for k in range(4):
        o = polar(k * 97 + i * 31, r(2, 7))
        w0 = r(0, 360)
        pts = [o + polar(w0 + a, r(2.6, 3.3)) for a in range(20, 341, 32)] + [o]
        poly("foliage", pts, tint=rnd.choice([(.9, 1.05, .8), (1.1, 1.15, .8)]), vary=.1)
    if i < 2:
        leaves("cloth", [polar(i * 70, 3) + UP * 1.4 + V((r(-1, 1), r(-1, 1), r(0, 1))) for _ in range(9)], 2.4, [(1, .92, .96), (1, .72, .82)], (-.2, -.7, .7))


def waterfall(L, closed, world, edge, at_, wide, deep):
    """Where the brook reaches the edge it falls in white threads."""
    spots = [x for x in np.arange(0, wide, 2.0) if closed[H - 1, min(W - 1, int(round(x / POINT - .5)))] == 1]
    if not spots:
        return
    a, b = min(spots), max(spots)
    kit.PILES.clear()
    col = bpy.data.collections.new("fall")
    for _ in range(120):
        x = r(a + 4, b - 4)
        y = deep - 20
        while at_(edge, x, y) < -3 and y < deep + 60:
            y += 1.5
        top = world(x, y, L["water"] - 1)
        pts = [top + FRONT * (2 + 7 * t ** .6) + UP * (-62 * t * r(.7, 1.05)) + RIGHT * r(-.8, .8) for t in (0, .12, .3, .55, .8, 1)]
        tube("lime", pts, [r(.4, .9), r(.5, 1.1), .8, .7, .5, .2], 5, wobble=.1, tint=rnd.choice([(.86, .98, 1.04), (.96, 1.04, 1.08), (.7, .9, .98)]))
    flush(col)
    put(col, (0, 0, 0))


if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:]
    main(a[0], a[1], int(a[2]) if len(a) > 2 else 24, float(a[3]) if len(a) > 3 else 1.0)
