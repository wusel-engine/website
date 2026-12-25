#!/usr/bin/env python3
"""Brings the newest release of the site onto this server, checks it, and keeps the old one if it is bad.

    update.py            looks for a new release (a timer does this every two minutes)
    update.py --back     goes back to the version before, and does not take the present one again
    update.py --again    forgets which releases were refused, and looks again
    update.py --status   says what runs

Everything lies in the folder of this file: compose.yml, state/ (the site's data), update/last.json (how it went; the site
shows it at /version), memory.json (what runs where, what was refused).

What it does with a release: load version.json; load the image and compare its checksum; look into it, that it has exactly
the one name it may have; hand it to docker; let the new program make all its pages once, without a net; start it in the free
place (blue or green); ask it for its pages; and only then stop the old one. Whatever goes wrong before that, the old one
has never stopped.

It touches nothing that is not called wusel-site, never prunes, and needs nothing but Python and docker with compose.
It does not renew itself or compose.yml: those run with the power of root, and a release may not have that power. If the
ones in the repository are newer, /version says so, and somebody with access installs them (README.md)."""
import datetime
import fcntl
import gzip
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

HOME = Path(__file__).resolve().parent
RELEASE = os.environ.get("SITE_RELEASE", "https://github.com/wusel-engine/website/releases/latest/download")
NAME = "wusel-site"
PORTS = dict(zip(("blue", "green"), map(int, os.environ.get("SITE_PORTS", "8620,8621").split(","))))
OWN_FILES = ("compose.yml", "update.py", "wusel-site-update.service", "wusel-site-update.timer")
MOST = 120 << 20                     # bytes of an image, packed
ROOM = 600 << 20                     # bytes that have to stay free on the disk
PAGES = ("/", "/en/", "/de/download", "/fr/games", "/ru/content", "/zh-Hans/news", "/es/ladder")
PATIENCE = float(os.environ.get("SITE_PATIENCE", 60))   # seconds a new version has to come up


class Refused(Exception):
    """The release is bad. `lines`: what it said itself."""

    def __init__(self, reason, lines=()):
        super().__init__(reason)
        self.lines = list(lines)


def say(*a):
    print(*a, flush=True)


def write(path, data):
    new = path.with_name(path.name + ".new")
    new.write_text(json.dumps(data, indent=2) + "\n")
    new.chmod(0o644)
    new.replace(path)


def read(path, default):
    try:
        return json.loads(path.read_text())
    except (OSError, ValueError):
        return default


def fetch(url, most, to=None):
    """A file from the net; into the open file `to`, or as bytes. Never more than `most`."""
    q = urllib.request.Request(url, headers={"user-agent": "wusel-site-update"})
    got, parts = 0, []
    with urllib.request.urlopen(q, timeout=30) as r:
        while b := r.read(1 << 18):
            got += len(b)
            if got > most:
                raise Refused(f"{url.rsplit('/', 1)[1]} is larger than it may be")
            parts.append(b) if to is None else to.write(b)
    return b"".join(parts)


def docker(*a, wait=60, check=True, **k):
    p = subprocess.run(["docker", *a], capture_output=True, text=True, timeout=wait, **k)
    if check and p.returncode:
        raise RuntimeError(f"docker {a[0]}: {(p.stderr or p.stdout).strip()[-400:]}")
    return p


def compose(images, *a, wait=90):
    env = dict(os.environ, **{slot.upper(): v or "none" for slot, v in images.items()})
    return docker("compose", "-p", NAME, "-f", str(HOME / "compose.yml"), *a, wait=wait, env=env)


# ---- what is in a release ------------------------------------------------------------------------------------------------


def newest():
    v = json.loads(fetch(f"{RELEASE}/version.json", 1 << 16))
    if not (re.fullmatch(r"[0-9]{1,9}", str(v.get("version"))) and re.fullmatch(r"[0-9a-f]{40}", str(v.get("commit"))) and re.fullmatch(r"[0-9a-f]{64}", str(v.get("sha256"))) and re.fullmatch(r"[A-Za-z0-9._-]{1,80}", str(v.get("file")))):
        raise Refused("version.json is not as it should be")
    v["version"] = str(v["version"])
    return v


def inspect(image, tag):
    """An image file may bring nothing but one image with the one name it should have: `docker load` would take over any other
    name, also one that another service on this server uses."""
    want = f"{NAME}:{tag}"
    try:
        with gzip.open(image) as z, tarfile.open(fileobj=z, mode="r|") as t:
            seen, size = {}, 0
            for m in t:
                size += m.size
                if size > 6 * MOST or len(seen) > 200:
                    raise Refused("the image is larger than it may be")
                if m.name.startswith("/") or ".." in m.name.split("/") or not (m.isfile() or m.isdir()):
                    raise Refused("there is something strange in the image", [m.name[:100]])
                name = m.name.removeprefix("./")
                if name in seen:
                    raise Refused("a file is twice in the image", [name[:100]])
                seen[name] = json.loads(t.extractfile(m).read(1 << 20)) if name in ("manifest.json", "index.json", "repositories") else None
    except (tarfile.TarError, OSError, EOFError, ValueError) as e:
        raise Refused("the image cannot be read", [str(e)[:200]]) from e
    m = seen.get("manifest.json")
    if not (isinstance(m, list) and len(m) == 1 and m[0].get("RepoTags") == [want]):
        raise Refused("the image has another name than it should have")
    if "index.json" in seen:
        for x in seen["index.json"].get("manifests", []):
            notes = x.get("annotations") or {}
            if notes.get("io.containerd.image.name", want) not in (want, f"docker.io/library/{want}") or notes.get("org.opencontainers.image.ref.name", tag) != tag:
                raise Refused("the image has another name than it should have")
    if "repositories" in seen and (list(seen["repositories"]) != [NAME] or list(seen["repositories"][NAME]) != [tag]):
        raise Refused("the image has another name than it should have")


# ---- the running site ----------------------------------------------------------------------------------------------------


def ask(port, path):
    q = urllib.request.Request(f"http://127.0.0.1:{port}{path}", headers={"user-agent": "wusel-site-update"})
    with urllib.request.urlopen(q, timeout=10) as r:
        return r.status, r.read(4 << 20).decode("utf-8", "replace")


def logs(images, slot):
    try:
        return compose(images, "logs", "--no-color", "--no-log-prefix", "--tail", "8", slot).stdout.strip().splitlines()[-8:]
    except Exception:
        return []


def answers(port, v):
    """Asks a running site for a few of its pages; says what is wrong, or None."""
    try:
        status, body = ask(port, "/version")
        runs = json.loads(body)
        if (runs.get("version"), runs.get("commit")) != (v["version"], v["commit"]):
            return "another version answers"
        for p in PAGES:
            status, body = ask(port, p)
            if status != 200 or not body.rstrip().endswith("</html>") or len(body) < 5000:
                return f"{p} is not whole"
    except urllib.error.HTTPError as e:
        return f"{e.url.split('/', 3)[-1] or '/'}: {e.code}"
    except (OSError, ValueError) as e:
        return f"it does not answer ({type(e).__name__})"
    return None


def try_out(v, images, slot):
    """Everything a new version has to pass. The old one runs all the time."""
    tag = f"{NAME}:{v['version']}"
    # all its pages once, without a net and with the present data
    p = docker("run", "--rm", "--network", "none", "--read-only", "--user", "10001:10001", "--cap-drop", "ALL", "--security-opt", "no-new-privileges", "--memory", "256m", "--memory-swap", "256m", "--pids-limit", "64",
               "--name", f"{NAME}-check", "-v", f"{HOME / 'state'}:/state:ro", "-e", "SITE_STATE=/state", tag, "--check", wait=120, check=False)
    if p.returncode:
        raise Refused("it does not pass its own check", (p.stdout + p.stderr).strip().splitlines()[-6:])
    say(p.stdout.strip())
    compose(images, "up", "-d", "--no-deps", "--no-build", slot)
    end, wrong = time.monotonic() + PATIENCE, "it does not come up"
    while time.monotonic() < end:
        wrong = answers(PORTS[slot], v)
        if wrong is None:
            break
        time.sleep(1)
    # and still there a moment later
    for _ in range(3 if wrong is None else 0):
        time.sleep(min(2, PATIENCE / 10))
        wrong = wrong or answers(PORTS[slot], v)
    if wrong:
        raise Refused(wrong, logs(images, slot))


def stop(images, slot):
    compose(images, "stop", slot)
    compose(images, "rm", "-f", slot)


def tidy(memory):
    """Only the version that runs and the one before stay on the disk."""
    keep = {memory["images"].get(memory["live"]), memory.get("before")}
    for tag in docker("images", NAME, "--format", "{{.Repository}} {{.Tag}}").stdout.split("\n"):
        repository, _, tag = tag.partition(" ")
        if repository == NAME and re.fullmatch(r"[0-9]{1,9}", tag) and tag not in keep:
            docker("image", "rm", f"{NAME}:{tag}", check=False)


def old_files(v):
    """Which of the files that a release may not exchange are other ones in the repository now."""
    theirs = v.get("deploy") or {}
    return [f for f in OWN_FILES if f in theirs and (HOME / f).exists() and hashlib.sha256((HOME / f).read_bytes()).hexdigest() != theirs[f]]


# ---- what to do ------------------------------------------------------------------------------------------------------------


def switch(v, memory):
    """To a version whose image is here. Raises Refused and leaves the old one alone if it is no good."""
    old = memory["live"]
    new = "green" if old == "blue" else "blue"
    images = dict(memory["images"], **{new: v["version"]})
    try:
        try_out(v, images, new)
    except BaseException:
        docker("rm", "-f", f"{NAME}-check", check=False)
        try:
            stop(images, new)
        except Exception as e:
            say("cleaning up:", e)
        raise
    before = memory["images"].get(old)
    memory.update(live=new, images=images, before=before, commits=dict(memory.get("commits") or {}, **{v["version"]: v["commit"]}))
    write(HOME / "memory.json", memory)
    if before:
        stop(images, old)


def report(v, result, reason=None, lines=(), **more):
    r = dict(result=result, version=v.get("version"), commit=v.get("commit"), at=datetime.datetime.now(datetime.UTC).strftime("%Y-%m-%dT%H:%M:%SZ"))
    if reason:
        r["reason"] = reason
    if lines:
        # (paths of this server are nobody's business)
        r["lines"] = [str(x).replace(str(HOME), "…")[:300] for x in lines]
    r.update(more)
    (HOME / "update").mkdir(exist_ok=True)
    write(HOME / "update/last.json", r)
    say(result, v.get("version"), reason or "", *lines)


def update(memory):
    v = newest()
    if v["version"] == memory["images"].get(memory["live"]):
        old = old_files(v)
        last = read(HOME / "update/last.json", {})
        if last.get("version") == v["version"] and last.get("result") == "ok" and (last.get("install_by_hand") or []) != old:
            last.pop("install_by_hand", None)
            write(HOME / "update/last.json", dict(last, **({"install_by_hand": old} if old else {})))
        return 0
    if v["sha256"] in memory["refused"]:
        return 0
    say("new:", v["version"], v["commit"])
    tag = f"{NAME}:{v['version']}"
    try:
        if shutil.disk_usage(HOME).free < ROOM:
            raise RuntimeError("there is no room on the disk")
        with tempfile.TemporaryDirectory(prefix="load-", dir=HOME) as d:
            image = Path(d) / "image.tar.gz"
            with open(image, "wb") as f:
                fetch(f"{RELEASE}/{v['file']}", MOST, f)
            with open(image, "rb") as f:
                if hashlib.file_digest(f, "sha256").hexdigest() != v["sha256"]:
                    # (a release that is being exchanged at this moment looks like this, too: it is tried again)
                    raise RuntimeError("the checksum of the image is another one")
            inspect(image, v["version"])
            docker("load", "-i", str(image), wait=180)
        docker("image", "inspect", tag)
        switch(v, memory)
    except Refused as e:
        memory["refused"] = (memory["refused"] + [v["sha256"]])[-50:]
        write(HOME / "memory.json", memory)
        docker("image", "rm", tag, check=False)
        report(v, "refused", str(e), e.lines, runs=memory["images"].get(memory["live"]))
        return 1
    except Exception as e:
        # something here is wrong and not the release: it is tried again the next time
        docker("image", "rm", tag, check=False)
        report(v, "failed", "the server could not take it, it tries again", [f"{type(e).__name__}: {e}"], runs=memory["images"].get(memory["live"]))
        return 1
    tidy(memory)
    old = old_files(v)
    report(v, "ok", **({"install_by_hand": old} if old else {}))
    return 0


def back(memory):
    before = memory.get("before")
    commit = (memory.get("commits") or {}).get(before)
    if not before or not commit:
        sys.exit("there is no version before this one")
    now = memory["images"][memory["live"]]
    v = {"version": before, "commit": commit}
    switch(v, memory)
    try:
        n = newest()
        if n["version"] == now:
            memory["refused"].append(n["sha256"])
    except Exception as e:
        say("the present release could not be marked as refused:", e)
    write(HOME / "memory.json", memory)
    report(v, "back", f"somebody went back from version {now}")
    return 0


def main():
    memory = read(HOME / "memory.json", {})
    memory = {"live": "green", "images": {}, "refused": [], **memory}
    how = sys.argv[1] if len(sys.argv) > 1 else ""
    if how == "--status":
        say(json.dumps(memory, indent=2))
        return 0
    with open(HOME / "lock", "w") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | (0 if how else fcntl.LOCK_NB))
        except BlockingIOError:
            return 0
        memory = {"live": "green", "images": {}, "refused": [], **read(HOME / "memory.json", {})}
        if how == "--back":
            return back(memory)
        if how == "--again":
            memory["refused"] = []
            write(HOME / "memory.json", memory)
        elif how:
            sys.exit(__doc__)
        try:
            return update(memory)
        except Refused as e:
            say(e)
            return 1
        except (OSError, ValueError) as e:
            say("not reached:", e)               # no net, or GitHub has a break: the next time
            return 0


if __name__ == "__main__":
    sys.exit(main())
