# SPDX-License-Identifier: GPL-3.0-or-later
"""The picture that stands on the page until the game is loaded:  python tools/still.py PHONE.png WIDE.png  -> dist/play-still*.avif/.webp
The two are the running game's first view without its boards, and without anything around the land:
CLEAR=1 deno run -A tools/look.mjs dev/play.html OUT 390x900@2touch wait:2 "js:document.querySelectorAll('.wg-top, .wg-foot').forEach(e => e.style.visibility = 'hidden')" \
  "js:{ const e = document.querySelector('.wg'); e.style.background = 'none'; e.style.setProperty('--wg-back', 'transparent'); wuselGame.view.resize() }" wait:1 shot:phone
and the same with 1440x810@1 for the wide one. Needs Pillow 11.3 or newer."""
import os, sys
from PIL import Image

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for name, file, width in (("play-still", sys.argv[1], 640), ("play-still-wide", sys.argv[2], 1280)):
    im = Image.open(file).convert("RGBA")
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(f"{HERE}/dist/{name}.avif", quality=36, speed=4, max_threads=3)
    im.save(f"{HERE}/dist/{name}.webp", quality=52, method=6)
    print(name, im.size, *(f"{os.path.getsize(f'{HERE}/dist/{name}.{e}') // 1024} kB {e}" for e in ("avif", "webp")))
