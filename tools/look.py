#!/usr/bin/env python3
"""Takes pictures of pages without opening a window, and says what is wrong with them:

    tools/look.py [-d] [-n] [-s 1440,1024,390] [-o FOLDER] [--fold] PAGE...

    PAGE    /de/ladder            -d  made-up data (--demo)       -n  by night
    -s      widths; below 700 it is a phone with a finger         --fold  only what one sees first
    --no-js as somebody without JavaScript sees it
    -b URL  a site that runs already instead of target/debug/wusel-site (or $BIN)
    -j JS   run this before the picture (for example to open a menu) and say what it gives back

It reports errors of scripts, things that were not found and pages that are wider than the screen. Needs a Chromium or
chrome-headless-shell ($CHROME); nothing else."""
import argparse
import base64
import glob
import json
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def chrome():
    found = sorted(glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium_headless_shell-*/*/*headless-shell")) + glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium_headless_shell-*/*/headless_shell")))
    return os.environ.get("CHROME") or (found[-1] if found else None) or shutil.which("chromium") or shutil.which("chromium-browser") or shutil.which("google-chrome") or sys.exit("no Chromium found: set CHROME")


class Browser:
    """Speaks with the browser through two pipes."""

    def __init__(self):
        self.home = tempfile.mkdtemp(prefix="look-")
        r1, w1 = os.pipe()
        r2, w2 = os.pipe()

        def hands():
            a, b = os.dup(r1), os.dup(w2)
            os.dup2(a, 3)
            os.dup2(b, 4)
        self.p = subprocess.Popen([chrome(), "--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-pipe", "--disable-background-networking", f"--user-data-dir={self.home}", "about:blank"],
                                  preexec_fn=hands, close_fds=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        os.close(r1)
        os.close(w2)
        self.w, self.r = w1, os.fdopen(r2, "rb")
        self.n, self.answers, self.listen, self.new = 0, {}, {}, threading.Condition()
        threading.Thread(target=self.read, daemon=True).start()

    def read(self):
        buf = b""
        while True:
            c = self.r.read1(1 << 16)
            if not c:
                return
            buf += c
            *all_, buf = buf.split(b"\0")
            for m in map(json.loads, all_):
                with self.new:
                    if "id" in m:
                        self.answers[m["id"]] = m
                    else:
                        self.listen.setdefault(m.get("sessionId"), []).append(m)
                    self.new.notify_all()

    def ask(self, method, session=None, **params):
        with self.new:
            self.n += 1
            n = self.n
            m = {"id": n, "method": method, "params": params}
            if session:
                m["sessionId"] = session
            os.write(self.w, json.dumps(m).encode() + b"\0")
            if not self.new.wait_for(lambda: n in self.answers, 40):
                raise TimeoutError(method)
            a = self.answers.pop(n)
        if "error" in a:
            raise RuntimeError(f"{method}: {a['error']['message']}")
        return a["result"]

    def close(self):
        self.p.kill()
        self.p.wait()
        shutil.rmtree(self.home, ignore_errors=True)


def look(b, base, page, width, o):
    phone = width < 700
    t = b.ask("Target.createTarget", url="about:blank")["targetId"]
    s = b.ask("Target.attachToTarget", targetId=t, flatten=True)["sessionId"]
    ask = lambda m, **k: b.ask(m, s, **k)
    js = lambda e: ask("Runtime.evaluate", expression=e, awaitPromise=True, returnByValue=True)["result"].get("value")
    for d in ("Page", "Runtime", "Network", "Log"):
        ask(d + ".enable")
    high = o.height or (844 if phone else 900 if width < 1700 else 1200)
    scale = o.scale or (2 if phone and o.fold else 1)
    metrics = dict(width=width, deviceScaleFactor=scale, mobile=phone)
    ask("Emulation.setDeviceMetricsOverride", height=high, **metrics)
    ask("Emulation.setEmulatedMedia", features=[dict(name="prefers-color-scheme", value="dark" if o.night else "light")])
    agent = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Mobile Safari/537.36" if phone else "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36"
    ask("Network.setUserAgentOverride", userAgent=o.agent or agent)
    if phone:
        ask("Emulation.setTouchEmulationEnabled", enabled=True)
    if o.no_js:
        ask("Emulation.setScriptExecutionDisabled", value=True)
    ask("Page.navigate", url=base + page)
    end = time.time() + 15
    while time.time() < end and not js("document.readyState=='complete' && location.href!='about:blank'"):
        time.sleep(.05)
    if not o.fold:                                        # as high as the page, so that everything is loaded
        high = min(int(js("document.documentElement.scrollHeight")), 16000)
        ask("Emulation.setDeviceMetricsOverride", height=high, **metrics)
    js("document.fonts.ready.then(()=>1)")
    said = js(o.js) if o.js else None
    js("for(const i of document.images)if(i.offsetParent)i.loading='eager'")
    ready = "[...document.images].filter(i=>i.offsetParent&&!(i.complete&&i.naturalWidth)).length"
    while time.time() < end and js(ready):
        time.sleep(.05)
    js("Promise.all([...document.images].filter(i=>i.offsetParent).map(i=>i.decode().catch(()=>0))).then(()=>1)")
    time.sleep(.35)
    wide = js("document.documentElement.scrollWidth") - width
    name = re.sub(r"[^A-Za-z0-9.-]+", "_", page.strip("/")) or "home"
    to = Path(o.out) / f"{name}-{width}{'-night' if o.night else ''}{'-fold' if o.fold else ''}.png"
    to.write_bytes(base64.b64decode(ask("Page.captureScreenshot", format="png")["data"]))
    faults = [f"{wide} px wider than the screen: " + str(js(f"[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>{width}+1&&getComputedStyle(e).position!='fixed').slice(0,4).map(e=>e.tagName+'.'+e.className).join(', ')"))] if wide > 0 else []
    for m in list(b.listen.get(s, [])):
        p = m["params"]
        if m["method"] == "Runtime.exceptionThrown":
            faults.append("script: " + p["exceptionDetails"].get("exception", {}).get("description", p["exceptionDetails"]["text"])[:300])
        elif m["method"] == "Log.entryAdded" and p["entry"]["level"] == "error" and not (page.startswith("/missing") or "/players/" in page):
            faults.append(f"{p['entry']['text'][:200]} {p['entry'].get('url', '')}")
    b.ask("Target.closeTarget", targetId=t)
    return to, high, faults, said


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("pages", nargs="+")
    a.add_argument("-d", "--demo", action="store_true")
    a.add_argument("-n", "--night", action="store_true")
    a.add_argument("-s", "--sizes", default="1440,390")
    a.add_argument("-o", "--out", default=str(ROOT / "work/look"))
    a.add_argument("-b", "--base")
    a.add_argument("-j", "--js")
    a.add_argument("--no-js", action="store_true")
    a.add_argument("--fold", action="store_true")
    a.add_argument("--height", type=int)
    a.add_argument("--scale", type=float)
    a.add_argument("--agent")
    o = a.parse_args()
    Path(o.out).mkdir(parents=True, exist_ok=True)
    server = None
    if not o.base:
        port = random.randint(20000, 30000)
        o.base = f"http://127.0.0.1:{port}"
        (ROOT / "state").mkdir(exist_ok=True)
        env = dict(os.environ, SITE_LISTEN=f"127.0.0.1:{port}", SITE_URL=o.base, SITE_STATE=str(ROOT / "state"))
        server = subprocess.Popen([os.environ.get("BIN", str(ROOT / "target/debug/wusel-site"))] + ["--demo"] * o.demo, env=env, stderr=open(Path(o.out) / "server.log", "w"))
        for _ in range(100):
            try:
                urllib.request.urlopen(o.base + "/health").read()
                break
            except OSError:
                time.sleep(.05)
        if not o.demo:                                    # until it has asked Warpzone and GitHub
            for _ in range(80):
                if b"/news/" in urllib.request.urlopen(o.base + "/sitemap.xml").read():
                    break
                time.sleep(.1)
    b = Browser()
    jobs = [(p, int(w)) for p in o.pages for w in o.sizes.split(",")]
    bad = 0

    def work():
        nonlocal bad
        while jobs:
            try:
                p, w = jobs.pop(0)
            except IndexError:
                return
            try:
                to, high, faults, said = look(b, o.base, p, w, o)
                print(f"{to}  {w}x{high}" + (f"  {said}" if said is not None else "") + "".join("\n    " + f for f in faults), flush=True)
                bad += bool(faults)
            except Exception as e:                        # noqa: BLE001
                bad += 1
                print(p, w, "failed:", e, flush=True)
    all_ = [threading.Thread(target=work) for _ in range(3)]
    [t.start() for t in all_]
    [t.join() for t in all_]
    b.close()
    if server:
        server.terminate()
    sys.exit(bool(bad))


main()
