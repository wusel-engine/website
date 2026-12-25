# Plan of the site

The players' site of [Wusel Engine](https://github.com/wusel-engine/wusel-engine). What it is for, in this order:

1. Somebody who loved The Settlers sees within five seconds what this is, that it is free, and gets the right file.
2. Somebody who plays comes back: what is new, who plays now, ladder, achievements, tournaments, replays.
3. Somebody who looks for maps, campaigns or HD graphics finds what the engine supports, and the makers' own pages.

## The idea: one village

The first page is one landscape that goes on while one scrolls. A road leads from the building site (where settlers
put up the name) past the houses down to the harbour and the sea. Every house is a part of the site, with a board
beside it. Settlers carry goods along the road. By day and by night, as the visitor's device has it.

Every other page is the inside of its house: the wall carries the title, the floor the content.

| Page | House | Page | House |
|---|---|---|---|
| `/download` | harbour | `/achievements` | treasury |
| `/games` | hall of the castle | `/tournaments` | armoury |
| `/content` | map stall | `/watch` | inn |
| `/news` | lookout | `/replays` | terrace |
| `/ladder` | gate | `/players/<name>` | garden |
| `/thanks` | road | `/privacy`, `/help` | workshop, lab |

All pictures are the project's own (Blender, `art/`), made from the scripts of the engine's menu (`art/menu/village` there).

## How it works

- One static Rust program (`src/`), everything embedded. Pages are compiled HTML (`maud`), rendered from a snapshot in
  memory and kept ready packed until the snapshot changes.
- A thread asks Warpzone's public API and GitHub, never a visitor's request. The last good state lies on the disk.
- Addresses begin with the language (`/de/ladder`); without one they lead to the visitor's.
- `--demo` has made-up data for tests and pictures, says DEMO everywhere and refuses the public address.
- It runs in a container of its own (`Dockerfile`: nothing but the program, no shell, no rights, a file system it cannot
  write to), on a server with other services. **Never touch the other containers, the settings of the docker daemon or its
  restart, never prune.**
- Pushing to `main` deploys: GitHub tests, builds the image and makes a release; a timer on the server fetches it, checks
  its sum and its name, lets it make all pages once, starts it beside the old one (blue and green), asks its pages, and only
  then stops the old one. `/version` says how it went. The updater and `compose.yml` do **not** come with a release: they
  run as root next to other services, and whoever can write a release shall not have that power (`deploy/README.md`).

## Order

- [x] First page, download, news, games; pictures of them
- [x] All pages, six languages, made-up data, tests
- [x] Container, updater, workflows, `AGENTS.md`, `NEEDS.md`
- [ ] First push, server, online, looked at from outside
- [ ] One good and one bad release on purpose: the good one comes, the bad one is refused and `/version` says why
- [ ] `/play`: the little game (branch `game`)
- [ ] Ranked matches: take `soon` out of `site.toml` with the release that has them; tournaments in the form of `kit-cup`
- [ ] Polish: as somebody who knows nothing, as somebody who plays, on a phone
