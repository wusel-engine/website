#!/bin/bash
# Installs or renews the server's side of the site (README.md). It may run again at any time; the site runs on meanwhile.
#   sudo deploy/install.sh
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "as root, please"; exit 1; }
cd "$(dirname "$(readlink -f "$0")")"
to=/opt/wusel-site
python3 -c 'import sys; sys.exit(sys.version_info < (3, 11))' || { echo "Python 3.11 or newer is needed"; exit 1; }
docker compose version >/dev/null
install -d -m 755 $to $to/update $to/home
install -d -m 750 -o 10001 -g 10001 $to/state
install -m 644 compose.yml $to/compose.yml
install -m 755 update.py $to/update.py.new && mv $to/update.py.new $to/update.py
install -m 644 wusel-site-update.service wusel-site-update.timer $to/     # (to see later whether they are old)
BLUE=none GREEN=none docker compose -p wusel-site -f $to/compose.yml config --quiet
install -m 644 wusel-site-update.service wusel-site-update.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now wusel-site-update.timer
systemctl start wusel-site-update.service || true
cat $to/update/last.json 2>/dev/null || journalctl -u wusel-site-update -n 5 --no-pager
