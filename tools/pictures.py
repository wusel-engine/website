#!/usr/bin/env python3
"""Makes the files in assets/ out of the renders in work/raw and the pictures of the engine:

    tools/setup.sh; ENGINE=../upstream .tools/venv/bin/python tools/pictures.py [part ...]

Parts: ground houses coast hero rooms bays signs walkers shots marks fonts. Without one: all. What the engine's branch `media` has
(brand, screenshots) is read from MEDIA, a folder with a copy of that branch. Everything here is the project's own: no
picture of the original games but the screenshots that are public already."""
import json
import math
import os
import subprocess
import sys
import types
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "work/raw", ROOT / "assets"
ENGINE = (ROOT / os.environ.get("ENGINE", "../upstream")).resolve()
MEDIA = Path(os.environ.get("MEDIA", ROOT / "work/media"))
SKIN = ENGINE / "crates/wusel-skin-village/assets"
DUSK = np.array((0x50, 0x56, 0x90)) / 255                  # how the engine's menu darkens the day
total = 0


def save(im, name, quality=52, **k):
    """AVIF for pictures; WebP where a few clean colours count (signs, sprites)."""
    global total
    to = OUT / name
    to.parent.mkdir(parents=True, exist_ok=True)
    if to.suffix == ".avif":
        im.save(to, quality=quality, speed=3, subsampling="4:2:0", **k)
    else:
        im.save(to, quality=quality, method=6, **k)
    total += to.stat().st_size
    print(f"{name:36} {im.width:5}x{im.height:<5} {to.stat().st_size / 1024:7.0f} kB")


def arr(im):
    return np.asarray(im, np.float32) / 255


def img(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8))


def night(day, lamps=None, dark=1.0):
    """The day through a blue glass, and what the lamps light up on top of it."""
    a = arr(day.convert("RGB")) * DUSK * dark
    if lamps is not None:
        b = arr(lamps.convert("RGB").resize(day.size, Image.LANCZOS)) * 1.25
        a = (np.clip(a, 0, 1) ** 2.2 + np.clip(b, 0, 1) ** 2.2) ** (1 / 2.2)
    return img(a)


def calm(im, k=.5, r=9):
    """Grass without most of its blades: what stands on it is to be seen (as pack.py of the village does)."""
    a = np.asarray(im.convert("RGB"), np.float32)
    red, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.clip((g - 1.12 * red) / 14, 0, 1) * np.clip((g - 1.35 * b) / 14, 0, 1) * np.clip((g - 62) / 30, 0, 1)
    m = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    m = arr(m)[..., None]
    soft = lambda q: np.asarray(Image.fromarray(np.clip(q, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32)
    w = soft(m[..., 0] * 255)[..., None] / 255
    smooth = soft(a * m) / np.maximum(w, .02)
    return Image.fromarray(np.clip(a * (1 - m * k) + smooth * m * k, 0, 255).astype(np.uint8))


# ---- the ground that repeats ---------------------------------------------------------------------------------------------

def seamless(im, w, h):
    """A piece of w x h that goes on without a seam: what is beyond its right and lower edge fades in at the left and top."""
    a = arr(im.convert("RGB"))
    if a.shape[1] > w:
        n = a.shape[1] - w
        t = np.linspace(0, 1, n)[None, :, None]
        a = np.concatenate([a[:, w:w + n] * (1 - t) + a[:, :n] * t, a[:, n:w]], 1)
    if a.shape[0] > h:
        n = a.shape[0] - h
        t = np.linspace(0, 1, n)[:, None, None]
        a = np.concatenate([a[h:h + n] * (1 - t) + a[:n] * t, a[n:h]], 0)
    return a


def even(a, s=150):
    """Without the large patches of light and dark, which one would see repeat."""
    im = img(a)
    big = Image.new("RGB", (im.width * 3, im.height * 3))
    for x in range(3):
        for y in range(3):
            big.paste(im, (x * im.width, y * im.height))
    low = arr(big.resize((big.width // 8, big.height // 8)).filter(ImageFilter.GaussianBlur(s / 8)).resize(big.size, Image.BICUBIC))
    low = low[im.height:2 * im.height, im.width:2 * im.width]
    return np.clip(a - (low - low.mean((0, 1))) * .8, 0, 1)


MEAN = [None]


def meadow():
    a = even(seamless(calm(Image.open(RAW / "meadow.png")), 1024, 1024))
    MEAN[0] = a.mean((0, 1))
    return a


def ground():
    a = meadow()
    day = img(a)
    save(day, "meadow-day.avif", 42)
    save(night(day), "meadow-night.avif", 36)
    # the road: only its earth and the rim, everything green fades out
    raw = calm(Image.open(RAW / "road.png"))
    r = seamless(raw, raw.width, 1200)
    y = np.arange(1200)
    mid = 350 + 92 * np.sin(2 * math.pi * (y - 150) / 1200)
    x = np.arange(raw.width)[None, :]
    alpha = np.clip((100 - np.abs(x - mid[:, None])) / 42, 0, 1)
    alpha = alpha * alpha * (3 - 2 * alpha)
    # its green as the meadow's, so that no strip of another green lies beside it
    far = alpha < .35
    r = r + (a.mean((0, 1)) - r[far & (np.abs(x - mid[:, None]) < 200)].mean(0)) * np.clip((np.abs(x - mid[:, None]) - 40) / 40, 0, 1)[..., None]
    crop = slice(350 - 200, 350 + 200)
    for t, im in (("day", img(r)), ("night", night(img(r)))):
        im.putalpha(img(alpha))
        save(im.crop((150, 0, 550, 1200)), f"road-{t}.avif", 46)


def edge(w, h, soft=.2, seed=3):
    """1 in the middle, 0 at the rim, with an uneven border."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w]
    d = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / (min(w, h) * soft)
    corner = np.hypot(np.clip((np.abs(x - w / 2) - w * .28) / (w * .22), 0, 1), np.clip((np.abs(y - h / 2) - h * .28) / (h * .22), 0, 1))
    d = np.minimum(d, (1 - corner) * 1.9)
    noise = arr(Image.fromarray((rng.random((max(4, h // 60), max(4, w // 60))) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)) - .5
    t = np.clip(d + noise * .7 * np.clip(d * 3, 0, 1) - .08, 0, 1)
    return t * t * (3 - 2 * t)


def whole(im, alpha):
    """Houses, people and trees that stand near the rim, but not in it, do not fade away with the grass."""
    a = arr(im.convert("RGB").filter(ImageFilter.GaussianBlur(1.2)))
    thing = (a[..., 0] > a[..., 1] * .93) | (a.mean(-1) < .2)
    k = 4
    small = Image.fromarray((thing * 255).astype(np.uint8)).resize((im.width // k, im.height // k), Image.BOX).point(lambda v: 255 if v > 110 else 0)
    small = ImageOps.expand(small, 1, 255)
    ImageDraw.floodfill(small, (0, 0), 0)                 # what touches the rim is cut off there and has to fade
    small = small.crop((1, 1, small.width - 1, small.height - 1)).filter(ImageFilter.MaxFilter(3))
    keep = arr(small.resize(im.size, Image.BICUBIC).filter(ImageFilter.GaussianBlur(2)))
    return np.maximum(alpha, keep)


def onto(im, mean, alpha):
    """The meadow of a picture as green as the one that repeats."""
    a = arr(im.convert("RGB"))
    rim = (alpha > .02) & (alpha < .5)
    grass = rim & (a[..., 1] > a[..., 0] * 1.15) & (a[..., 1] > a[..., 2] * 1.4)
    if grass.sum() > 500:
        a = a + (mean - a[grass].mean(0)) * (1 - alpha[..., None] * .5)
    return img(a)


# ---- houses --------------------------------------------------------------------------------------------------------------

HOUSES = "castle arena inn smithy monument stall lookout easel lab table".split()


def houses(only=HOUSES):
    mean = meadow().mean((0, 1))
    for n in only:
        if not (RAW / f"{n}.png").exists():
            print("no render of", n)
            continue
        im = calm(Image.open(RAW / f"{n}.png"), .4)
        alpha = edge(*im.size)
        day = onto(im, mean, alpha)
        alpha = whole(im, alpha)
        lamps = RAW / f"{n}-lamps.png"
        dark = night(day, Image.open(lamps) if lamps.exists() else None)
        for t, p in (("day", day), ("night", dark)):
            p = p.copy()
            p.putalpha(img(alpha))
            for w in (640, 1200):
                save(p.resize((w, round(w * p.height / p.width)), Image.LANCZOS), f"house-{n}-{t}-{w}.avif", 50)
        if n == "easel":
            q = json.loads((RAW / "easel.json").read_text())
            xs, ys = [c[0] / q["w"] for c in q["canvas"]], [c[1] / q["h"] for c in q["canvas"]]
            print("the canvas in percent: left %.2f top %.2f width %.2f height %.2f" % (min(xs) * 100, min(ys) * 100, (max(xs) - min(xs)) * 100, (max(ys) - min(ys)) * 100))


def coast():
    mean = meadow().mean((0, 1))
    im = calm(Image.open(RAW / "coast.png"), .4)
    w, h = im.size
    y = np.arange(h)[:, None] / h * np.ones((1, w))
    top = np.clip(y / .13, 0, 1)
    top = top * top * (3 - 2 * top)
    day = onto(im, mean, top)
    lamps = RAW / "coast-lamps.png"
    dark = night(day, Image.open(lamps) if lamps.exists() else None)
    for t, p in (("day", day), ("night", dark)):
        sea = arr(p)[int(h * .97):, :].mean((0, 1))
        print("sea", t, "#%02x%02x%02x" % tuple((sea * 255).astype(int)))
        # below, the picture becomes the plain colour of the sea
        a = arr(p)
        k = np.clip((y - .84) / .16, 0, 1)[..., None]
        a = a * (1 - k) + sea * k
        p = img(a)
        p.putalpha(img(top))
        for n, box, wide in (("wide", (0, 0, 1, 1), (1280, 2400)), ("phone", (.33, 0, .73, 1), (960,))):
            c = p.crop((round(box[0] * w), 0, round(box[2] * w), h))
            for q in wide:
                if q <= c.width:
                    save(c.resize((q, round(q * c.height / c.width)), Image.LANCZOS), f"coast-{n}-{t}-{q}.avif", 48)


# ---- the top of the first page -------------------------------------------------------------------------------------------

def hero():
    for form, sizes in (("wide", (1280, 1920, 2560)), ("tall", (780, 1080))):
        for t, f in (("day", "day"), ("night", "dusk")):
            src = RAW / f"hero-{form}-{f}.png"
            if not src.exists() and (form, t) == ("wide", "night"):
                src = MEDIA / "brand/banner.webp"
            if not src.exists():
                print("no render of", src.name)
                continue
            im = Image.open(src).convert("RGB")
            if t == "night":                              # the evening is a little later here than in the banner
                im = img(arr(im) * (.86, .84, .92))
            h = im.height
            fade = np.clip((h - np.arange(h)) / (h * .13), 0, 1)[:, None] * np.ones((1, im.width))
            im.putalpha(img(fade * fade * (3 - 2 * fade)))
            for w in sizes:
                if w <= im.width:
                    save(im.resize((w, round(w * h / im.width)), Image.LANCZOS), f"hero-{form}-{t}-{w}.avif", 50)
    logo = Image.open(MEDIA / "brand/logo.png").convert("RGBA")
    save(logo, "logo.webp", 86)


# ---- rooms ---------------------------------------------------------------------------------------------------------------

ROOMS = "harbour hall stall tower armoury treasury inn garden gate terrace road toolmaker lab store beach".split()


SHELTERS = "stall garden terrace road beach".split()


def rooms():
    """The page shows the same room turned round on both sides of it, so the wide ones end in the middle of a wall or, where
    there are none, of a post: what stands there is as thick as it should be, and the land beyond is not seen."""
    for n in os.environ.get("ROOMS", " ".join(ROOMS)).split():
        im = Image.open(SKIN / f"{n}.webp").convert("RGB")
        lamps = Image.open(SKIN / f"{n}-lamps.webp")
        if n == "armoury":                                 # halves of shields at the right wall: there the empty room is taken
            box = (1690, 270, 1800, 800)
            im.paste(Image.open(ROOT / "work/bays/armoury.png").convert("RGB").resize(im.size, Image.LANCZOS).crop(box), box)
        whole = (33, 0, 1883, 1080) if n in SHELTERS else (12, 0, 1908, 1080)
        for t, p in (("day", im), ("night", night(im, lamps, .95))):
            for form, box, w in (("wide", whole, 1600), ("wide", whole, 1060), ("phone", (0, 0, 1300, 1080), 860)):
                c = p.crop(box)
                save(c.resize((w, round(w * c.height / c.width)), Image.LANCZOS), f"room-{n}-{form}-{t}-{w}.avif", 44)


def bays():
    """The same rooms without anybody in them, for both sides (art/bays.py renders them to work/bays)."""
    # (what the lamps light up is computed as the engine's own pack.py does it, which starts to work when it is imported)
    pack = types.SimpleNamespace(__name__="pack")
    exec((ENGINE / "art/menu/village/pack.py").read_text().rsplit("\nmain()", 1)[0], pack.__dict__)
    for n in ROOMS:
        im = Image.open(ROOT / f"work/bays/{n}.png").convert("RGB")
        k = im.width / 2400
        box = [round(x * k) for x in ((33, 0, 1883, 1080) if n in SHELTERS else (12, 0, 1908, 1080))]
        for t, p in (("day", im), ("night", night(im, pack.lit(im, pack.LIGHTS.get(n, pack.LIGHTS[""])), .95))):
            c = p.crop(box)
            save(c.resize((1060, round(1060 * c.height / c.width)), Image.LANCZOS), f"room-{n}-bay-{t}-1060.avif", 44)


# ---- signs, sprites, marks -------------------------------------------------------------------------------------------------

def nine(im, corner, mid):
    """Corners and a piece of each side: all a frame of any size needs (CSS border-image)."""
    q, m = corner, mid // 2
    w, h = im.size
    m = min(m, w // 2 - q, h // 2 - q)
    out = Image.new("RGBA", (2 * (q + m), 2 * (q + m)))
    for x, u in ((0, 0), (q + m, w - q - m)):
        for y, v in ((0, 0), (q + m, h - q - m)):
            out.paste(im.crop((u, v, u + q + m, v + q + m)), (x, y))
    return out


def signs():
    """The materials of the menu's village: frames, planks, paper."""
    sign = lambda n: Image.open(SKIN / f"{n}.webp").convert("RGBA")
    frame = nine(sign("panel"), 84, 200)                  # the frame without its wood, which repeats behind it
    a = np.asarray(frame).copy()
    a[56:-56, 56:-56, 3] = 0
    save(Image.fromarray(a), "sign-panel.webp", 84)
    paper = np.asarray(nine(sign("sheet"), 70, 420)).copy()     # the rim of the sheet; the paper itself repeats behind it
    h, w = paper.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    d = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y))
    paper[..., 3] = (paper[..., 3] * np.clip((74 - d) / 26, 0, 1)).astype(np.uint8)
    save(Image.fromarray(paper), "sign-sheet.webp", 80)
    paper[..., :3] = (paper[..., :3] * (.215, .19, .185)).astype(np.uint8)
    save(Image.fromarray(paper), "sign-sheet-night.webp", 80)
    for n in ("big-red", "big", "small-dark", "slip", "seal"):
        save(sign(n), f"sign-{n}.webp", 84)
    dark = seamless(sign("plain").convert("RGB"), 200, 130)
    save(img(even(dark, 60)), "slate.webp", 80)
    w = arr(sign("panel").convert("RGB").crop((120, 110, 1336, 866)))
    w = even(seamless(img(w), 1000, 640), 160)
    save(img(w), "wood-day.webp", 62)
    save(img(w * (.27, .235, .22)), "wood-night.webp", 60)
    p = arr(sign("sheet").convert("RGB").crop((60, 60, 836, 636)))
    p = even(seamless(img(p), 640, 480), 120)
    save(img(p), "paper-day.webp", 60)
    save(img(p * (.215, .19, .185)), "paper-night.webp", 60)


def walkers():
    # (of the first site; build.rs leaves these, the houses, the road, the coast and the bays out of the program)
    im = Image.open(RAW / "walkers.png").convert("RGBA")
    of = json.loads((RAW / "walkers.json").read_text())
    im.putalpha(im.getchannel("A").point(lambda a: max(0, round((a - 10) * 255 / 245))))
    C, D = of["cell"]
    css = {}
    for j in range(0, len(of["rows"]), 2):
        n = of["rows"][j][0]
        cells = [[im.crop((i * C, r * D, i * C + C, r * D + D)) for i in range(12)] for r in (j, j + 1)]
        seen = [c.getchannel("A").point(lambda a: 255 if a > 20 else 0).getbbox() for row in cells for c in row]
        x0, y0 = max(0, min(b[0] for b in seen) - 2), max(0, min(b[1] for b in seen) - 2)
        x1, y1 = min(C, max(b[2] for b in seen) + 2), min(D, max(b[3] for b in seen) + 2)
        x1, y1 = x1 + (x1 - x0) % 2, y1 + (y1 - y0) % 2
        w, h = x1 - x0, y1 - y0
        strip = Image.new("RGBA", (w * 12, h * 2))
        for k, row in enumerate(cells):
            for i, c in enumerate(row):
                strip.paste(c.crop((x0, y0, x1, y1)), (i * w, k * h))
        save(strip, f"walk-{n}.webp", 74, alpha_quality=70)
        css[n] = dict(w=w // 2, h=h // 2, x=round((of["foot"][0] * C - x0) / 2, 1), y=round((of["foot"][1] * D - y0) / 2, 1))
    (ROOT / "data/walkers.json").write_text(json.dumps(css) + "\n")


def shots():
    # work/extra: pictures of our own that are not on the branch, taken with the engine (`--shot`, WUSEL_NAME=Anna)
    for f in sorted((MEDIA / "screenshots").glob("*.jpg")) + sorted((ROOT / "work/extra").glob("*.jpg")):
        if len(sys.argv) > 2 and f.stem not in sys.argv:
            continue
        im = Image.open(f).convert("RGB")
        for w in (560, 1100, 1600):
            if w <= im.width:
                save(im.resize((w, round(w * im.height / im.width)), Image.LANCZOS), f"shot-{f.stem}-{w}.avif", 46 if w < 1600 else 42)


def marks():
    brand = MEDIA / "brand"
    icon = Image.open(brand / "icon.png").convert("RGBA")
    for s in (32, 180, 192, 512):
        save(icon.resize((s, s), Image.LANCZOS) if s > 32 else Image.open(ENGINE / "packaging/icon-256.png").convert("RGBA").resize((32, 32), Image.LANCZOS), f"icon-{s}.png")
    save(icon.resize((96, 96), Image.LANCZOS), "icon-96.webp", 88)
    save(Image.open(brand / "social.jpg").convert("RGB"), "social.jpg", 84)
    for n in ("windows", "linux", "macos", "android", "portmaster", "warpzone"):   # the golden signs of the download buttons
        a = np.asarray(Image.open(brand / f"get-{n}.webp").convert("RGBA").crop((22, 22, 154, 154)), np.float32).copy()
        red = np.clip(((a[..., 0] - a[..., 1]) / np.maximum(a[..., 0], 1) - .5) / .14, 0, 1) * np.clip((a[..., 0] - 72) / 50, 0, 1)
        a[..., 3] *= 1 - red                              # without the red wood behind it
        a[:6] = a[-6:] = 0
        a[:, :6] = a[:, -6:] = 0
        save(Image.fromarray(a.astype(np.uint8)), f"way-{n}.webp", 86)
    for f in sorted(brand.glob("emblem-*.webp")):
        save(Image.open(f).convert("RGBA"), f.name, 84)
    for f in sorted((ENGINE / "packaging/warpzone/achievements").glob("*.png")):
        Image.open(f).save(OUT / f"honour-{f.stem}.png", optimize=True)


# ---- letters ---------------------------------------------------------------------------------------------------------------

def fonts():
    from fontTools import subset
    src = ENGINE / "art/menu/village/fonts"
    latin = "U+0020-007E,U+00A0-00FF,U+0152-0153,U+0160-0161,U+0178,U+017D-017E,U+0104-0107,U+0118-0119,U+0141-0144,U+015A-015B,U+0179-017C,U+2010-2015,U+2018-201E,U+2020-2022,U+2026,U+2030,U+2039-203A,U+20AC,U+2190-2193,U+2212,U+00D7"
    russian = "U+0400-045F,U+0490-0491,U+2116"
    for f, to in (("AlegreyaSC-Black", "title"), ("AlegreyaSans-Medium", "text"), ("AlegreyaSans-ExtraBold", "strong"), ("Alegreya-wght", "book")):
        for part, u in (("latin", latin), ("cyrillic", russian)):
            o = subset.Options(flavor="woff2", layout_features=["kern", "liga", "lnum", "tnum", "pnum", "onum", "mark", "mkmk", "locl", "ccmp"], hinting=False, desubroutinize=True, notdef_outline=True)
            font = subset.load_font(str(src / f"{f}.ttf"), o)
            s = subset.Subsetter(o)
            s.populate(unicodes=subset.parse_unicodes(u.replace("U+", "")))
            s.subset(font)
            name = OUT / f"{to}-{part}.woff2"
            subset.save_font(font, str(name), o)
            print(f"{name.name:36} {name.stat().st_size / 1024:7.0f} kB")
    (OUT / "OFL.txt").write_text((src / "OFL.txt").read_text())


ALL = dict(ground=ground, houses=houses, coast=coast, hero=hero, rooms=rooms, bays=bays, signs=signs, walkers=walkers, shots=shots, marks=marks, fonts=fonts)
if __name__ == "__main__":
    for p in sys.argv[1:] or ALL:
        if p in ALL:
            ALL[p]()
        elif p in HOUSES:
            houses([p])
    print(f"together {total / 1048576:.2f} MB")
