# How the site gets onto its server

Nobody logs in for a new version. **A push to `main` is the deployment:**

1. GitHub tests the site, builds it as a container image, starts that image, asks its pages, and makes a release of it
   (`.github/workflows/site.yml`).
2. Every two minutes the server looks for a new release (`update.py`, started by a systemd timer).
3. It checks the sum and the name of the image, lets the new version make all its pages once, starts it beside the old one,
   asks it for its pages, and only then stops the old one. If anything is wrong, the old one has never stopped, and
   <https://wusel.warpzone.gg/version> says what it was.

`deploy/wait.sh` waits for the commit you have pushed and says how it went.

## Go back

`git revert <commit>` and push: that is a new release with the old state. Somebody with access to the server can do it
at once: `sudo /opt/wusel-site/update.py --back` (the present release is then not taken again; the next one is).

## What only somebody with access to the server can change

The files in this folder. They run with the power of root, and whoever can write a release shall not have that power on a
server on which other services run. So they are **not** renewed by a release. If they are other ones than in the
repository, `/version` names them under `install_by_hand`; `sudo deploy/install.sh` from a fresh checkout installs them.

An image can do little: it runs as a user without rights, on a file system it cannot write to, without any privilege of a
root user, with limited memory, and is reachable only from the server itself (`compose.yml`). Before docker sees an image,
`update.py` makes sure that it brings exactly one name, `wusel-site:<version>`: otherwise it could replace the image of
another service.

**Rules for this server.** Never `docker system prune` or `docker image prune -a`, never restart or configure the docker
daemon, never touch a container that is not called `wusel-site`. `update.py` keeps the last two images by itself.

## A new server, or a new address

Docker with compose, nginx, certbot and Python 3.11 or newer have to be there.

1. The name leads to the server (DNS).
2. `sudo deploy/install.sh`: puts the files to `/opt/wusel-site`, starts the timer and fetches the first version. The
   site then answers on `127.0.0.1:8620`.
3. The certificate: put the first `server` of `nginx.conf` (port 80) in place, `nginx -t`, reload, then
   `certbot certonly --webroot -w /var/www/acme -d <name>`, then the rest of `nginx.conf`, `nginx -t`, reload.
4. Another address: `SITE_URL=https://…` in `/opt/wusel-site/site.env` (later in `site.toml`, too), then
   `docker compose -p wusel-site -f /opt/wusel-site/compose.yml up -d <blue or green>`; the old name stays in `server_name`
   and is forwarded by the site itself.

| In `/opt/wusel-site` | |
|---|---|
| `compose.yml`, `update.py` | from this folder |
| `state/` | the last good data of Warpzone and GitHub; may be deleted at any time |
| `update/last.json` | how the last update went (`/version`) |
| `memory.json` | which version is blue, which green, what was refused |
| `site.env` | settings of this server, if there are any (`site.toml` names them) |

Logs: `docker logs wusel-site-blue-1` (or `green`), `journalctl -u wusel-site-update`.

`python3 deploy/test_update.py` tests the updater without docker, `tools/try-image.sh` with it.
