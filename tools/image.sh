#!/bin/bash
# Packs dist/wusel-site (tools/build.sh) into a container image and everything that belongs to a release into dist/release.
set -euo pipefail
cd "$(dirname "$0")/.."
read -r version commit < <(dist/wusel-site --version)
out=dist/release
rm -rf $out && mkdir -p $out
docker build --quiet --provenance=false --build-arg "VERSION=$version" -t "wusel-site:$version" .
docker save "wusel-site:$version" | gzip -9n > $out/wusel-site-image.tar.gz
python3 - "$version" "$commit" $out <<'PY'
import hashlib, json, sys
from pathlib import Path
version, commit, out = sys.argv[1], sys.argv[2], Path(sys.argv[3])
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
image = out / "wusel-site-image.tar.gz"
v = dict(version=version, commit=commit, file=image.name, size=image.stat().st_size, sha256=sha(image),
         # the server's own files do not come with a release, but the site can say that there are newer ones
         deploy={f: sha(f"deploy/{f}") for f in ("compose.yml", "update.py", "wusel-site-update.service", "wusel-site-update.timer")})
(out / "version.json").write_text(json.dumps(v, indent=2) + "\n")
print(f"{image.name}: {v['size'] / 1e6:.1f} MB")
assert v["size"] < 60e6, "the image has become too large"
PY
(cd $out && sha256sum -- * > SHA256SUMS && cat version.json)
