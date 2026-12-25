# SPDX-License-Identifier: GPL-3.0-or-later
"""Puts the renders of art/ together for the browser:  python tools/pack.py RAWFOLDER [atlas|land]
RAWFOLDER has the sheets (NAME.png + NAME.json) of folk.py, things.py and land.py. Out come dist/play-atlas.avif/.webp, dist/play-land.avif/.webp and
atlas.js. Needs Pillow 11.3 or newer (AVIF) and numpy."""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = sys.argv[1]
WHAT = sys.argv[2:] or ["atlas", "land"]
SCALE = 1.7                                                 # pixels a unit in the atlas
FOLK = float(os.environ.get("FOLK", 1.5))                                                  # people a little smaller: there are many pictures of them
WIDTH = 2048
HAZE = 16
QUICK = "QUICK" in os.environ                                # while trying things out: larger files, done in seconds
SHEETS = ["carrier", "builder", "woodcutter", "forester", "sawyer", "h-woodcutter", "h-forester", "h-sawmill", "h-storage", "trees", "goods", "small"]


def bleed(im):
    """Colour under what is transparent: the nearest colours run out smoothly. No dark edges when drawn smaller, and small files."""
    a = np.asarray(im).astype(np.float32)
    al = np.where(a[..., 3:] > 5, a[..., 3:] / 255, 0)
    steps = [(a[..., :3] * al, al)]
    while min(steps[-1][1].shape[:2]) > 1:                  # ever smaller, weighted by how opaque
        c, w = (np.pad(q, ((0, q.shape[0] & 1), (0, q.shape[1] & 1), (0, 0)), mode="edge") for q in steps[-1])
        steps.append(tuple((q[::2, ::2] + q[1::2, ::2] + q[::2, 1::2] + q[1::2, 1::2]) / 4 for q in (c, w)))
    full = steps[-1][0] / np.maximum(steps[-1][1], 1e-6)
    for c, w in reversed(steps[:-1]):                       # and back: what is missing comes from the smaller one
        h, b = w.shape[:2]
        big = np.stack([np.asarray(Image.fromarray(full[..., i], "F").resize((b, h), Image.BILINEAR)) for i in range(3)], -1)
        k = np.clip(w * 4, 0, 1)
        full = np.where(w > 1e-6, c / np.maximum(w, 1e-6), 0) * k + big * (1 - k)
    full = np.where(al > .25, a[..., :3], full)
    return Image.fromarray(np.concatenate([np.clip(full, 0, 255), al * 255], -1).astype(np.uint8), "RGBA")


def smaller(im, k):
    """Resized with the colours weighted by how opaque they are."""
    a = np.asarray(im).astype(np.float32) / 255
    a[..., :3] *= a[..., 3:]
    size = (max(1, round(im.width * k)), max(1, round(im.height * k)))
    ch = [np.asarray(Image.fromarray(a[..., i], "F").resize(size, Image.LANCZOS)) for i in range(4)]
    al = np.clip(ch[3], 0, 1)
    rgb = np.stack([np.clip(c, 0, 1) / np.maximum(al, 1e-3) for c in ch[:3]], -1)
    return Image.fromarray((np.clip(np.concatenate([rgb, al[..., None]], -1), 0, 1) * 255 + .5).astype(np.uint8), "RGBA")


def unveil(im):
    """Takes away the faint veil around a shadow."""
    im.putalpha(im.getchannel("A").point(lambda v: max(0, round((v - HAZE) * 255 / (255 - HAZE)))))
    return im


def fractal(w, h, scale, seed):
    rng = np.random.RandomState(seed)
    out, amp, total = np.zeros((h, w), np.float32), 1.0, 0
    while scale >= 2 and amp > .05:
        g = rng.rand(int(h / scale) + 3, int(w / scale) + 3).astype(np.float32)
        big = Image.fromarray(g, "F").resize((int(g.shape[1] * scale), int(g.shape[0] * scale)), Image.BICUBIC)
        out += amp * np.asarray(big)[:h, :w]
        total += amp; amp *= .55; scale /= 2
    return out / total


def soft(d, a, b):
    t = np.clip((d - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def painted():
    """What needs no Blender: worn ground, places for houses, shades, a puff of smoke."""
    k, out = SCALE, {}
    def oval(w, h, seed, rough=.35, inner=.35):
        W, H = int(w * k), int(h * k)
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        d = np.hypot((x - W / 2) / (W / 2), (y - H / 2) / (H / 2)) + (fractal(W, H, 9 * k, seed) - .5) * rough
        return 1 - soft(d, inner, .92), W, H
    def earth(alpha, W, H, seed, light=1.0):
        q = (fractal(W, H, 7 * k, seed) - .5) * 1.0 + (np.random.RandomState(seed).rand(H, W) - .5) * .06
        lo, mid, hi = np.array([104, 76, 46]), np.array([150, 116, 74]), np.array([190, 156, 108])
        t = np.clip(q + .5, 0, 1)[..., None]
        rgb = np.where(t < .5, lo + (mid - lo) * t * 2, mid + (hi - mid) * (t * 2 - 1)) * light
        return Image.fromarray(np.concatenate([np.clip(rgb, 0, 255), alpha[..., None] * 255], -1).astype(np.uint8), "RGBA")
    for i in range(4):
        a, W, H = oval(48, 31, 20 + i, .5, .22)
        out[f"worn/{i}"] = (earth(a * .9, W, H, 40 + i), W / 2, H / 2)
    for i, (kind, w, h, x, y) in enumerate((("woodcutter", 156, 76, 80, 50), ("forester", 164, 78, 74, 48), ("sawmill", 186, 84, 93, 56), ("storage", 232, 96, 116, 60))):
        a, W, H = oval(w, h, 60 + i, .28, .66)
        out[f"ground/{kind}"] = (earth(a, W, H, 70 + i, .97), x * k, y * k)
    def shade(w, h, x, y, f):
        W, H = int(w * k), int(h * k)
        v, u = np.mgrid[0:H, 0:W].astype(np.float32)
        a = np.clip(f((u + .5) / k - x, (v + .5) / k - y), 0, 1) * (.75 + .5 * fractal(W, H, 5 * k, 5)) * .44
        rgb = np.zeros((H, W, 3)) + (22, 34, 30)
        return Image.fromarray(np.concatenate([rgb, np.clip(a, 0, 1)[..., None] * 255], -1).astype(np.uint8), "RGBA"), x * k, y * k
    ell = lambda u, v, x, y, a, b, turn=-.40, s=.35: 1 - soft(np.hypot(((u - x) * math.cos(turn) + (v - y) * math.sin(turn)) / a, (-(u - x) * math.sin(turn) + (v - y) * math.cos(turn)) / b), 1 - s, 1 + s)
    out["shade/0"] = shade(30, 18, 9, 11, lambda u, v: ell(u, v, 5, -1.6, 8, 4))
    # one unit of height throws its shadow .76 to the right and .32 up
    fir = lambda u, v: np.max([ell(u, v, z * .76, -z * .32, (88 - z) * .27 + 1, (88 - z) * .17 + 1, s=.25) for z in range(10, 88, 5)], 0)
    round_ = lambda z, a, b: lambda u, v: np.maximum(ell(u, v, z * .76, -z * .32, a, b, -.2), ell(u, v, z * .3, -z * .13, z * .36, 3, -.40))
    out["shade/1"] = shade(104, 58, 24, 40, fir)
    out["shade/2"] = shade(104, 60, 24, 42, round_(46, 30, 17))
    out["shade/3"] = shade(104, 56, 20, 42, round_(52, 27, 13))
    out["shade/4"] = shade(90, 50, 20, 36, round_(40, 23, 13))
    out["shade/9"] = shade(40, 24, 11, 16, lambda u, v: np.maximum(ell(u, v, 9, -4, 12, 4.6, -.40), 1.1 * ell(u, v, .6, 0, 7.4, 3.6, 0, .3)))
    a, W, H = oval(22, 20, 90, .5, .1)
    out["puff"] = (Image.fromarray(np.concatenate([np.zeros((H, W, 3)) + (238, 236, 230), a[..., None] * 230], -1).astype(np.uint8), "RGBA"), W / 2, H / 2)
    return out


def hills(land, at):
    """Slopes that face the sun a little brighter, the others darker: so one sees where a house stands well."""
    L = json.load(open(f"{RAW}/land.json"))
    n, m, point, row, rise = L["w"], L["h"], 30, 17.385, .7431   # as in view.js
    g = np.array(L["height"], np.float32).reshape(m, n)
    big = np.stack([np.interp(np.arange(n * 8) / 8 - (j & 1) / 2, np.arange(n), g[j]) for j in range(m)])   # the rows' shift taken out
    big = np.asarray(Image.fromarray(big.astype(np.float32), "F").resize((n * 8, m * 8), Image.BICUBIC))
    dy, dx = np.gradient(big, row / 8 / .6691, point / 8)     # units along the ground
    w, h = land.width // 4, land.height // 4
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    x, y0 = x / w * at["w"] + at["x"], y / h * at["h"] + at["y"]
    pick = lambda f, u, v: f[np.clip((v / row * 8 + 4).astype(int), 0, m * 8 - 1), np.clip((u / point * 8).astype(int), 0, n * 8 - 1)]
    y = y0
    for _ in range(6):
        y = y0 + pick(big, x, y) * rise
    s = np.clip(1 + (pick(dx, x, y) * .8 - pick(dy, x, y) * .5) * 1.15, .74, 1.24)
    s = np.asarray(Image.fromarray(s.astype(np.float32), "F").resize(land.size, Image.BICUBIC))[..., None]
    a = np.asarray(land).astype(np.float32)
    a[..., :3] = np.clip(a[..., :3] * s, 0, 255)
    return Image.fromarray(a.astype(np.uint8), "RGBA")


def save(im, name, webp, avif, speed):
    im.save(f"{HERE}/dist/{name}.webp", quality=webp, alpha_quality=70, method=1 if QUICK else 6)
    try:
        im.save(f"{HERE}/dist/{name}.avif", quality=avif, speed=8 if QUICK else speed, max_threads=3)
    except (KeyError, OSError, ValueError) as e:
        print("no AVIF:", e)


def main():
    pieces = painted()                                      # name: (picture, x and y of its point)
    kinds = {}
    for name in SHEETS:
        if not os.path.exists(f"{RAW}/{name}.json"):
            print("missing:", name); continue
        im, at = Image.open(f"{RAW}/{name}.png").convert("RGBA"), json.load(open(f"{RAW}/{name}.json"))
        k = (FOLK if name in SHEETS[:5] else SCALE) / at["scale"]
        for cell, (x, y, w, h, ax, ay) in at["cells"].items():
            if cell in ("house/storage/0", "house/storage/1", "house/storage/2"):
                continue                                    # it stands from the beginning
            q = im.crop((round(x), round(y), round(x + w), round(y + h)))
            unveil(q)
            box = q.getchannel("A").point(lambda v: 255 if v > 4 else 0).getbbox()
            if not box:
                print("empty:", cell); continue
            box = (max(0, box[0] - 2), max(0, box[1] - 2), min(q.width, box[2] + 2), min(q.height, box[3] + 2))
            pieces[cell] = (smaller(q.crop(box), k), (ax - box[0]) * k, (ay - box[1]) * k)
            if name in SHEETS[:5]:
                kinds[cell] = 1
    # shelves, the highest first
    order = sorted(pieces, key=lambda n: (-pieces[n][0].height, n))
    x = y = line = 0
    spots = {}
    for n in order:
        w, h = pieces[n][0].size
        if x + w + 2 > WIDTH:
            x, y, line = 0, y + line, 0
        spots[n] = (x + 1, y + 1); x += w + 2; line = max(line, h + 2)
    high = (y + line + 3) // 4 * 4
    sheet = Image.new("RGBA", (WIDTH, high))
    frames = {}
    for n in order:
        im, ax, ay = pieces[n]
        sheet.paste(im, spots[n])
        frames[n] = [*spots[n], *im.size, round(ax, 1), round(ay, 1)] + ([1] if n in kinds else [])
    if "atlas" in WHAT:
        sheet = bleed(sheet)
        if QUICK:
            sheet.save(f"{RAW}/atlas.png", compress_level=1)
        save(sheet, "play-atlas", 74, 40, 6)
    meta = dict(scale=SCALE, folk=FOLK)
    if os.path.exists(f"{RAW}/land-picture.png"):
        at = json.load(open(f"{RAW}/land-picture.json"))
        if "land" in WHAT:
            save(bleed(hills(unveil(Image.open(f"{RAW}/land-picture.png").convert("RGBA")), at)), "play-land", 66, 48, 5)
        meta["land"] = {k: round(at[k], 2) for k in "xywh"}
    from places import PLACES
    meta["places"] = PLACES

    text = json.dumps(frames, separators=(",", ":"))
    open(f"{HERE}/atlas.js", "w").write("// Made by tools/pack.py: where each picture lies in the atlas [x, y, width, height, x and y of its point, 1 = people's scale].\n"
                                        f"export const FRAMES = {text};\nexport const META = {json.dumps(meta, separators=(',', ':'))};\n")
    for f in ("dist/play-atlas.webp", "dist/play-atlas.avif", "dist/play-land.webp", "dist/play-land.avif", "atlas.js"):
        if os.path.exists(f"{HERE}/{f}"):
            print(f, os.path.getsize(f"{HERE}/{f}") // 1024, "kB")
    print("atlas", sheet.size, len(frames), "pictures")


if __name__ == "__main__":
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    main()
