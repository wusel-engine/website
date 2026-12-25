#!/usr/bin/env bash
# render.sh PERCENT SAMPLES NAME... : pictures of village.py into ../work/raw (NAME:lamps for the light of the evening).
# BLENDER: the program, or a script that waits for its turn. ENGINE: a checkout of the engine.
set -euo pipefail
cd "$(dirname "$0")"
export ENGINE=${ENGINE:-../../upstream} PYTHONDONTWRITEBYTECODE=1
p=$1 s=$2; shift 2; mkdir -p ../work/raw
one() {
  n=${1%%:*} l=${1#"$n"} l=${l#:}
  ${BLENDER:-blender} -b -noaudio --python-exit-code 1 --python village.py -- "$n" "../work/raw/$n${l:+-$l}.png" "$2" "$3" $l > "../work/raw/$n${l:+-$l}.log" 2>&1 \
    && echo "ready $1" || { echo "failed $1"; grep -E "Error|line [0-9]" "../work/raw/$n${l:+-$l}.log" | tail -4; }
}
export -f one
printf '%s\n' "$@" | xargs -P 2 -I{} bash -c "one {} $p $s"
