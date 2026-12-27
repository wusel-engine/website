# How to work on this site

For everybody, people and agents. The site is <https://wusel.warpzone.gg>. **A push to `main` puts it online** a few
minutes later, if the tests pass and the server likes it.

    cargo run -- --demo                 # http://127.0.0.1:8620 with made-up data
    cargo test                          # every page in every language, a few seconds
    tools/look.py /de/ladder            # pictures, wide and as a phone, without opening a window
    git push && deploy/wait.sh          # online, and says whether it worked

## What the site is

1. For somebody who loved The Settlers: within five seconds what this is, that it is free, and the right file.
2. For players: what is new, who plays now, ladder, achievements, tournaments, replays.
3. For those who look for maps, campaigns and HD pictures: what the engine supports and the makers' own pages.

The look is **calm and only what matters** (wishes of players, 26 December 2026): one quiet ground, wood, parchment and the
engine's lettering for headings, day and night. The first page has five parts and gets no more: name and download, the games,
large pictures, what is special, news. The menu has at most five entries; everything about playing together stands behind
"Online" and is joined by `places()`. Other pages begin with `room()`: a strip of a house's inside with the title, the
lead below it, then boards and sheets. Texts are short, friendly and plain, for players and not for programmers.

## Rules

- **True.** Nothing is promised that is not released. What nobody has done yet is said in a friendly way ("the first place
  is still free"). Made-up names and numbers exist only in `--demo`, which says so on every page and refuses to run at a
  public address.
- **Kind to others.** Other projects are named with respect. Maps, campaigns and graphics are linked at their maker's page;
  never a link to a file, and no copy, without a free licence or the maker's yes.
- **Ours.** Pictures are the project's own renders, or screenshots of the engine that are public already (branch `media` of
  the engine). Nothing cut out of the original games, no logos of Ubisoft or Blue Byte.
- **Private things stay out**: no names of people who have not published something here themselves, no machines, no internal
  addresses, no plans of others. The `pre-push` hook of the maintainers' checkouts is never passed by.
- **For everybody.** Works without JavaScript, with a keyboard, with fingers (44 px), with big letters, by day and night,
  from 320 px on; contrast WCAG AA. Moving things stop with `prefers-reduced-motion`.
- **Light.** Nothing from other servers, no cookies, no counting. The first page without its large pictures stays under
  150 kB (a test says so). Think twice before a new dependency.

## Where everything is

| Path | What |
|---|---|
| `words/<language>.toml` | All texts. `en.toml` is the measure and says at its top how they are written |
| `site.toml` | Address, sources of the data, parts that are switched off, a line above all pages (`notice`) |
| `src/route.rs` | The addresses |
| `src/view/` | The pages: `home.rs`, `info.rs` (download, games, content, news, thanks, privacy), `play.rs` (ladder, achievements, players, tournaments, watch, replays), `mod.rs` (frame, pieces such as `room`, `sheet`, `board`, `plank`, `red`) |
| `src/data.rs`, `src/poll.rs` | What is known, and the thread that asks Warpzone and GitHub |
| `src/http.rs` | Answers: languages, caching, security headers, `/version`, `/live/…` (pieces that renew themselves) |
| `src/demo.rs`, `data/demo.json` | The made-up data |
| `src/tests.rs` | The tests |
| `web/` | `site.css`, `site.js` (deferred, optional comforts), `first.js` (day or night, before anything is drawn) |
| `assets/` | Pictures and letters. `build.rs` packs them in, each under a name with its checksum (`/a/…`) |
| `data/sources.json`, `data/engine.json` | Copied from the engine every day: places to find maps, names of its pages. Do not change them here |
| `art/`, `tools/pictures.py` | The village's Blender scripts and how pictures are made of the renders |
| `game/` | The little game of `/play`: [its README](game/README.md). The site serves `game/dist/` |
| `deploy/` | Container, updater, nginx: [its README](deploy/README.md) |
| `NEEDS.md` | What the site would like Warpzone and the engine to offer |

`PLAN.md` says what is done and what comes next: keep it up to date.

## Usual changes

**A text.** Change it in all seven `words/*.toml`; the tests say what is missing. German says "du", French "tu", Spanish "tú",
Russian "вы", Polish "ty". What the engine calls something in its own menu is written as `{@page-sources}`: look for the key in the
engine's `crates/wusel-menu/i18n/en.ftl`, use it, and run `ENGINE=<checkout of the engine> tools/engine.py`. Russian and Polish have a
third form for numbers (`…-few`), Chinese only `…-other`.

**The look.** `web/site.css`. Colours are `light-dark(day, night)`; frames and wood are pictures stretched with
`border-image`. Then look at it: `tools/look.py -s 1440,1024,390 /de/ /de/ladder`, the same with `-n` (night) and `-d`
(demo). It also reports script errors, missing files and pages that are too wide.

**A new page.** An entry in `route.rs` (enum, `parse`, `path`; `part` if it can be switched off), a function in `src/view/`
that begins with `room(…)`, a line in `page()` in `view/mod.rs`, a link from the page it belongs to (or an entry in
`play::PLACES`) and in `foot()`, the texts. The menu does not grow.
Add it to `Site::routes()` in `http.rs`: then the tests, `--check` and the sitemap know it.

**New data from Warpzone.** A struct in `data.rs` (`#[serde(default)]`: fields may be missing), a job in `poll.rs`, something
in `demo.rs`, then the page. Always say what it looks like when there is nothing yet, and when Warpzone is silent
(`stale()`). Things that Warpzone only offers later are switched on by its list of features (`d.features`).

**A piece that renews itself.** Give its element `data-live="…"` and answer that name in `view::live`.

**A picture.** Put it into `assets/` as `<name>-<width>.avif` (a photo, a render) or `.webp` (few clean colours), each in two
or three widths; for day and night `<name>-day-…`, `<name>-night-…`. Use it with `picture()` or `scene()`; a screenshot with
`shot()`, which opens it large in the page. Those of the first site (houses, road, coast) rest: `RESTING` in `build.rs`.
`tools/setup.sh` and `tools/pictures.py` make all of those that exist.

**Another address.** `url` in `site.toml`, then `deploy/README.md`.

**Something is broken at Warpzone.** `off = ["ladder"]` in `site.toml` takes a part off the site, `[notice]` puts a line above
all pages.

## Deploying

    git commit -am "…" && git push
    deploy/wait.sh                      # 0: online; 1: refused, and why; 2: nothing happened

- Pull requests are tested, `main` is tested and released: `.github/workflows/site.yml`.
- The server fetches the newest release within two minutes, tries it and keeps the old one if it is bad.
- <https://wusel.warpzone.gg/version>: what runs, since when, and how the last update went, with the reason and the last
  lines if it was refused.
- **To go back**: `git revert <commit>` and push.
- After a deployment look at the page itself, once wide and once as a phone:
  `tools/look.py -b https://wusel.warpzone.gg /de/…`

The site runs in a container on a server with other services. Its rules (never prune, never touch another container or the
docker daemon) and what only somebody with access can change are in `deploy/README.md`.

## Style

Rust: `cargo fmt`, `cargo clippy` without warnings, comments that say why. Texts of commits: English, one line that a player
would understand if it is about something they see.
