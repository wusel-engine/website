#!/bin/bash
# Makes the program as it runs on the server: dist/wusel-site, one static file for Linux (x86-64).
#   tools/build.sh           the version is the number of commits, as on GitHub
# Needs a C compiler for one library (musl-gcc if there is one, else gcc).
set -euo pipefail
cd "$(dirname "$0")/.."
t=x86_64-unknown-linux-musl
export SITE_VERSION=${SITE_VERSION:-$(git rev-list --count HEAD)} SITE_COMMIT=${SITE_COMMIT:-$(git rev-parse HEAD)}
if ! command -v musl-gcc >/dev/null; then
  export CC_x86_64_unknown_linux_musl=gcc CFLAGS_x86_64_unknown_linux_musl="-U_FORTIFY_SOURCE -D_FORTIFY_SOURCE=0 -fno-stack-protector"
fi
cargo build --release --locked --target $t ${JOBS:+-j "$JOBS"}
mkdir -p dist
cp target/$t/release/wusel-site dist/
echo "dist/wusel-site: version $SITE_VERSION, $(($(stat -c %s dist/wusel-site) / 1000000)) MB"
