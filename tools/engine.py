#!/usr/bin/env python3
"""Copies from the engine what the site says about it, so that both say the same:

    ENGINE=../upstream tools/engine.py

data/sources.json   the table of places to find maps, campaigns and pictures: only what /content shows
data/engine.json    the names of the engine's own pages and buttons that the texts of the site use: {@page-sources}

GitHub does this every day (.github/workflows/engine.yml)."""
import json
import os
import re
import sys
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENGINE = (ROOT / os.environ.get("ENGINE", "../upstream")).resolve()
KEEP = ("id", "kind", "games", "name", "page", "people", "more_people", "licence", "permission", "missions", "about", "note")


def sources():
    table = tomllib.loads((ENGINE / "crates/wusel-library/library/known-sources.toml").read_text())
    out = []
    for s in table["source"]:
        if s.get("built_in"):                 # what the engine brings itself
            continue
        e = {k: s[k] for k in KEEP if k in s}
        # without a free licence or a yes there is only the address of the page
        e["one_press"] = bool(s.get("one_press")) and s.get("permission") in ("licence", "yes")
        assert s["page"].startswith(("https://", "http://")), s["id"]
        out.append(e)
    print(len(out), "places,", sum(e["one_press"] for e in out), "of them with one press")
    return out


def words():
    out, missing = {}, []
    for f in sorted((ROOT / "words").glob("*.toml")):
        lang = f.stem
        ftl = "\n".join((ENGINE / d / "i18n" / f"{lang}.ftl").read_text() for d in ("crates/wusel-menu", "crates/wusel-engine"))
        out[lang] = {}
        for key in sorted(set(re.findall(r"\{@([a-z0-9-]+)\}", f.read_text()))):
            m = re.search(rf"^{re.escape(key)} = ([^{{}}\n]+)$", ftl, re.M)
            if m:
                out[lang][key] = m[1].strip()
            else:
                missing.append(f"{lang}: {key}")
    if missing:
        sys.exit("The engine has no such words any more; change words/*.toml: " + ", ".join(missing))
    print(sum(map(len, out.values())), "words of the engine")
    return out


for name, data in (("sources", sources()), ("engine", words())):
    (ROOT / f"data/{name}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1, sort_keys=name == "engine") + "\n")
