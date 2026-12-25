#!/bin/bash
# Waits until a commit is online, or says why it is not:   deploy/wait.sh [commit]   (without one: the last commit here)
# Ends with 0 when it runs, 1 when a test or the server refused it, 2 when nothing happened in 25 minutes.
set -uo pipefail
site=${SITE_URL:-https://wusel.warpzone.gg}
repo=${SITE_REPO:-wusel-engine/website}
commit=$(git rev-parse "${1:-HEAD}" 2>/dev/null || echo "${1:?which commit?}")
field() { python3 -c 'import json, sys
d = json.load(sys.stdin)
for k in sys.argv[1].split("."): d = (d or {}).get(k)
print("" if d is None else d if isinstance(d, str) else json.dumps(d, indent=1))' "$1" 2>/dev/null; }
end=$((SECONDS + 1500)) round=0 told=""
while [ $SECONDS -lt $end ]; do
  v=$(curl -fsS -m 10 "$site/version" 2>/dev/null) || v="{}"
  if [ "$(field commit <<<"$v")" = "$commit" ]; then
    echo "online: version $(field version <<<"$v") since $(field since <<<"$v")"; exit 0
  fi
  if [ "$(field last_update.commit <<<"$v")" = "$commit" ] && [ "$(field last_update.result <<<"$v")" = refused ]; then
    echo "refused by the server, version $(field version <<<"$v") runs on: $(field last_update.reason <<<"$v")"; field last_update.lines <<<"$v"; exit 1
  fi
  if [ $((round++ % 6)) = 0 ]; then                  # GitHub answers strangers 60 times an hour
    run=$(curl -fsS -m 10 "https://api.github.com/repos/$repo/actions/workflows/site.yml/runs?head_sha=$commit&per_page=1" 2>/dev/null | python3 -c 'import json, sys
r = json.load(sys.stdin)["workflow_runs"]
print(*(r[0][k] for k in ("status", "conclusion", "html_url")) if r else ["not", "begun", "yet"])' 2>/dev/null) || run="unknown - -"
    [ "$run" = "$told" ] || echo "GitHub: $run"
    told=$run
    case $run in "completed success"*|completed\ skipped*) ;; completed*) echo "the tests refused it: ${run##* }"; exit 1 ;; esac
  fi
  sleep 10
done
echo "nothing happened: $site runs $(field version <<<"$v") of $(field commit <<<"$v")"; exit 2
