#!/bin/bash
# Tries dist/release as the server would: the real updater takes it from a small web server, starts it, asks its pages; then
# it is offered a bad one, which it has to refuse while the good one runs on. Needs docker and the ports 8620 and 8621.
set -euo pipefail
cd "$(dirname "$0")/.."
d=$(mktemp -d)
v=$(python3 -c 'import json; print(json.load(open("dist/release/version.json"))["version"])')
export SITE_RELEASE=http://127.0.0.1:8699 SITE_PATIENCE=15
compose() { BLUE=$v GREEN=none docker compose -p wusel-site -f "$d/compose.yml" "$@"; }
end() { kill "$web" 2>/dev/null || true; compose logs || true; compose down --timeout 5 || true; sudo rm -rf "$d"; }
cp deploy/compose.yml deploy/update.py "$d"
mkdir "$d/state" "$d/release" && sudo chown 10001:10001 "$d/state"
cp dist/release/* "$d/release"
python3 -m http.server --directory "$d/release" --bind 127.0.0.1 8699 >/dev/null 2>&1 & web=$!
update() { sudo --preserve-env=SITE_RELEASE,SITE_PATIENCE python3 "$d/update.py"; }   # (as the server does it: as root)
trap end EXIT
sleep 1
docker image rm "wusel-site:$v" >/dev/null           # it has to come out of the file

echo "== the release"
update
grep -q '"result": "ok"' "$d/update/last.json"
sleep 3
curl -fsS http://127.0.0.1:8620/version
for p in / /de/ /en/download /ru/games/settlers-2 /zh-Hans/content /sitemap.xml /en/news.xml; do
  curl -fsS --compressed -o /dev/null -w "%{http_code} %{size_download} bytes %{time_total}s $p\n" "http://127.0.0.1:8620$p"
done
c=$(docker ps -q --filter name=wusel-site-blue)
[ "$(docker inspect -f '{{.State.Health.Status}} {{.HostConfig.ReadonlyRootfs}} {{.Config.User}} {{.HostConfig.CapDrop}}' "$c")" = "healthy true 10001:10001 [ALL]" ]
docker stats --no-stream --format 'memory {{.MemUsage}}' "$c"

echo "== a bad one: it says that it is another version than its release"
bad=$((v + 1))
docker build --quiet --provenance=false -t "wusel-site:$bad" . >/dev/null
docker save "wusel-site:$bad" | gzip -1 > "$d/release/wusel-site-image.tar.gz"
docker image rm "wusel-site:$bad" >/dev/null
python3 - "$d/release" "$bad" <<'PY'
import hashlib, json, sys
from pathlib import Path
d = Path(sys.argv[1])
v = json.loads((d / "version.json").read_text())
v.update(version=sys.argv[2], sha256=hashlib.sha256((d / "wusel-site-image.tar.gz").read_bytes()).hexdigest())
(d / "version.json").write_text(json.dumps(v))
PY
update && { echo "it was taken"; exit 1; }
curl -fsS http://127.0.0.1:8620/version | tee "$d/after"
grep -q '"refused"' "$d/after" && grep -q "\"version\": \"$v\"" "$d/after"
[ "$(docker images -q "wusel-site:$bad")" = "" ]
echo "== all is well"
