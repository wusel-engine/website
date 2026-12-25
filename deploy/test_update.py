#!/usr/bin/env python3
"""Tests the updater without docker: a small program plays docker, a folder plays GitHub. Takes some ten seconds.

    python3 deploy/test_update.py"""
import gzip
import hashlib
import http.server
import io
import json
import os
import shutil
import signal
import socket
import subprocess
import sys
import tarfile
import tempfile
import threading
import unittest
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent

# Plays docker: images are files, containers are small web servers. Whoever asks for something that is not called wusel-site,
# or wants to prune, has made a mistake.
DOCKER = r'''#!/usr/bin/env python3
import http.server, json, os, signal, subprocess, sys, tarfile, time
from pathlib import Path
d = Path(os.environ["FAKE"])
a = sys.argv[1:]
with open(d / "log", "a") as f: f.write(json.dumps(a) + "\n")
image = lambda tag: d / "images" / tag.replace(":", "_")
if a[0] == "serve":                                    # a container
    port, tag = int(a[1]), a[2]
    v = json.loads(image(tag).read_text())
    class H(http.server.BaseHTTPRequestHandler):
        def log_message(self, *x): pass
        def do_GET(self):
            bad = v.get("bad") == "pages" and self.path.startswith("/ru")
            body = json.dumps(v) if self.path == "/version" else "x" * 6000 + ("" if bad else "</html>")
            self.send_response(200); self.end_headers(); self.wfile.write(body.encode())
    http.server.ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
if a[0] == "load":
    with tarfile.open(a[2]) as t:
        for x in json.load(t.extractfile("manifest.json")):
            for tag in x["RepoTags"]: image(tag).write_bytes(t.extractfile("site.json").read())
elif a[0] == "images":
    for f in sorted((d / "images").iterdir()):
        r, _, t = f.name.rpartition("_")
        if r == a[1]: print(r, t)
elif a[:2] == ["image", "inspect"]: sys.exit(not image(a[2]).exists())
elif a[:2] == ["image", "rm"]:
    assert a[2].startswith("wusel-site:"), a
    image(a[2]).unlink(missing_ok=True)
elif a[0] == "run":
    v = json.loads(image(a[-2]).read_text())
    assert a[-1] == "--check" and "none" in a and "--read-only" in a, a
    if v.get("bad") == "check": print("/de/games: broke down", file=sys.stderr); sys.exit(1)
    print("all pages are well")
elif a[0] == "rm": assert a[-1] == "wusel-site-check", a
elif a[0] == "compose":
    assert a[1:4] == ["-p", "wusel-site", "-f"], a
    what, slot = a[5], a[-1]
    port = dict(zip(("blue", "green"), os.environ["SITE_PORTS"].split(",")))[slot]
    pid = d / f"{slot}.pid"
    if what == "up":
        tag = "wusel-site:" + os.environ[slot.upper()]
        if json.loads(image(tag).read_text()).get("bad") == "start": sys.exit(0)
        p = subprocess.Popen([sys.argv[0], "serve", port, tag], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        pid.write_text(str(p.pid))
    elif what == "stop" and pid.exists(): os.kill(int(pid.read_text()), signal.SIGKILL); pid.unlink()
    elif what == "logs": print("thread 'main' panicked at /opt")
else: sys.exit(f"docker {a}: not allowed")
'''


def free():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class Update(unittest.TestCase):
    def setUp(self):
        self.d = Path(tempfile.mkdtemp(prefix="site-update-"))
        self.home, self.github, bin_ = self.d / "home", self.d / "github", self.d / "bin"
        for x in (self.home / "state", self.github, bin_, self.d / "images"):
            x.mkdir(parents=True)
        shutil.copy(HERE / "update.py", self.home)
        shutil.copy(HERE / "compose.yml", self.home)
        (bin_ / "docker").write_text(DOCKER)
        (bin_ / "docker").chmod(0o755)
        (self.d / "images/other-service_1").write_text("{}")
        handler = lambda *a: Quiet(*a, directory=str(self.github))
        self.web = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        threading.Thread(target=self.web.serve_forever, daemon=True).start()
        self.ports = (free(), free())
        self.env = dict(os.environ, PATH=f"{bin_}:{os.environ['PATH']}", FAKE=str(self.d), SITE_RELEASE=f"http://127.0.0.1:{self.web.server_port}", SITE_PORTS=",".join(map(str, self.ports)), SITE_PATIENCE="3")

    def tearDown(self):
        self.web.shutdown()
        self.web.server_close()
        for f in self.d.glob("*.pid"):
            os.kill(int(f.read_text()), signal.SIGKILL)
        shutil.rmtree(self.d)

    def release(self, n, bad=None, name=None, extra=None, sha=None, deploy=None):
        v = dict(version=str(n), commit=f"{n:040x}")
        out = io.BytesIO()
        with tarfile.open(fileobj=out, mode="w") as t:
            files = {"manifest.json": json.dumps([{"RepoTags": [name or f"wusel-site:{n}"]}]), "index.json": json.dumps({"manifests": [{"annotations": {"io.containerd.image.name": f"docker.io/library/wusel-site:{n}", "org.opencontainers.image.ref.name": str(n)}}]}), "site.json": json.dumps(dict(v, bad=bad)), **(extra or {})}
            for f, text in files.items():
                i = tarfile.TarInfo(f)
                i.size = len(text)
                t.addfile(i, io.BytesIO(text.encode()))
        packed = gzip.compress(out.getvalue())
        (self.github / "image.tar.gz").write_bytes(packed)
        (self.github / "version.json").write_text(json.dumps(dict(v, file="image.tar.gz", sha256=sha or hashlib.sha256(packed).hexdigest(), deploy=deploy or {})))

    def update(self, *a):
        p = subprocess.run([sys.executable, str(self.home / "update.py"), *a], env=self.env, capture_output=True, text=True, timeout=60)
        self.assertNotIn("Traceback", p.stderr)
        try:
            return json.loads((self.home / "update/last.json").read_text())
        except OSError:
            return {}

    def running(self):
        """The versions that answer."""
        found = []
        for p in self.ports:
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{p}/version", timeout=2) as r:
                    found.append(json.load(r)["version"])
            except OSError:
                pass
        return found

    def images(self):
        return sorted(f.name for f in (self.d / "images").iterdir())

    def did(self, *what):
        return [a for a in map(json.loads, (self.d / "log").read_text().splitlines()) if a[: len(what)] == list(what)]

    def test_life(self):
        self.release(1)
        self.assertEqual(self.update()["result"], "ok")
        self.assertEqual(self.running(), ["1"])
        # nothing new: nothing is done
        n = len(self.did())
        self.update()
        self.assertEqual(len(self.did()), n)
        # a new one takes over, the old one stops, and only the last two stay on the disk
        for k in (2, 3):
            self.release(k)
            last = self.update()
            self.assertEqual((last["result"], last["version"], last["commit"]), ("ok", str(k), f"{k:040x}"))
            self.assertEqual(self.running(), [str(k)])
        self.assertEqual(self.images(), ["other-service_1", "wusel-site_2", "wusel-site_3"])
        # bad ones: the old one runs on, /version is told why, and they are not tried again
        for k, bad, why in ((4, "check", "own check"), (5, "start", "does not answer"), (6, "pages", "/ru/content is not whole")):
            self.release(k, bad)
            last = self.update()
            self.assertEqual((last["result"], last["version"], last["runs"]), ("refused", str(k), "3"))
            self.assertIn(why, last["reason"])
            self.assertIn("broke down" if bad == "check" else "panicked", str(last["lines"]))
            self.assertEqual(self.running(), ["3"])
            n = len(self.did())
            self.update()
            self.assertEqual(len(self.did()), n)
            self.assertEqual(self.images(), ["other-service_1", "wusel-site_2", "wusel-site_3"])
        # the next good one is taken
        self.release(7)
        self.assertEqual(self.update()["result"], "ok")
        self.assertEqual(self.running(), ["7"])
        # back by hand, and it stays there
        self.assertEqual(self.update("--back")["result"], "back")
        self.assertEqual(self.running(), ["3"])
        self.update()
        self.assertEqual(self.running(), ["3"])
        self.update("--again")
        self.assertEqual(self.running(), ["7"])
        self.assertFalse(self.did("system") or self.did("image", "prune") or self.did("container"))

    def test_strange_images_never_reach_docker(self):
        for k, x in enumerate((dict(name="other-service:1"), dict(name="wusel-site:latest"), dict(extra={"../../etc/cron.d/x": "x"}), dict(extra={"/etc/x": "x"}), dict(extra={"repositories": '{"other-service": {"1": "x"}}'}),
                               dict(extra={"index.json": '{"manifests": [{"annotations": {"io.containerd.image.name": "docker.io/library/other-service:1"}}]}'})), 10):
            self.release(k, **x)
            self.assertEqual(self.update()["result"], "refused", x)
        (self.github / "image.tar.gz").write_bytes(b"no image")
        v = json.loads((self.github / "version.json").read_text())
        (self.github / "version.json").write_text(json.dumps(dict(v, version="20", sha256=hashlib.sha256(b"no image").hexdigest())))
        self.assertEqual(self.update()["reason"], "the image cannot be read")
        self.assertFalse(self.did("load"))

    def test_troubles(self):
        self.release(1)
        self.update()
        # half a release, or one that changes just now: again the next time
        self.release(2, sha="0" * 64)
        self.assertEqual(self.update()["result"], "failed")
        self.assertEqual(self.running(), ["1"])
        self.release(2, deploy={"compose.yml": "0" * 64, "update.py": hashlib.sha256((HERE / "update.py").read_bytes()).hexdigest()})
        last = self.update()
        self.assertEqual((last["result"], last["install_by_hand"]), ("ok", ["compose.yml"]))
        # GitHub is silent, or talks nonsense: nothing happens
        for text in ("nonsense", '{"version": "3; rm -rf /", "commit": "x"}'):
            (self.github / "version.json").write_text(text)
            self.update()
        (self.github / "version.json").unlink()
        self.update()
        self.assertEqual(self.running(), ["2"])


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


if __name__ == "__main__":
    unittest.main()
