#!/usr/bin/env python3
"""Copies the engine's table of places to find maps, campaigns and pictures into data/sources.json:

    ENGINE=../upstream tools/sources.py

Only what the page /content shows; what the engine brings itself is left out."""
import json
import os
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENGINE = (ROOT / os.environ.get("ENGINE", "../upstream")).resolve()
KEEP = ("id", "kind", "games", "name", "page", "people", "more_people", "licence", "permission", "missions", "about", "note")

table = tomllib.loads((ENGINE / "crates/wusel-library/library/known-sources.toml").read_text())
out = []
for s in table["source"]:
    if s.get("built_in"):
        continue
    e = {k: s[k] for k in KEEP if k in s}
    # without a free licence or a yes there is only the address of the page
    e["one_press"] = bool(s.get("one_press")) and s.get("permission") in ("licence", "yes")
    assert s["page"].startswith(("https://", "http://")), s["id"]
    out.append(e)
(ROOT / "data/sources.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
print(len(out), "places,", sum(e["one_press"] for e in out), "of them with one press")
