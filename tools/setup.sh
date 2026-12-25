#!/usr/bin/env bash
# What the scripts for pictures and fonts need, in .tools/ (git-ignored). The site itself needs only Rust.
set -euo pipefail
cd "$(dirname "$0")/.."
want="pillow>=11.3 fonttools brotli numpy"
py=${PYTHON:-python3}
if "$py" -m venv .tools/venv 2> /dev/null; then
  .tools/venv/bin/pip -q install $want
else # (a system without venv: pip as one file)
  rm -rf .tools/venv; "$py" -m venv --without-pip .tools/venv
  curl -sSf https://bootstrap.pypa.io/pip/pip.pyz -o .tools/pip.pyz
  .tools/venv/bin/python .tools/pip.pyz -q install $want
fi
.tools/venv/bin/python -c 'from PIL import features; assert features.check("avif") and features.check("webp"); import fontTools, brotli, numpy; print("ready")'
