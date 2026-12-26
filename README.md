# The site of Wusel Engine

The source of <https://wusel.warpzone.gg>, the players' site of [Wusel Engine](https://github.com/wusel-engine/wusel-engine):
an open-source engine for The Settlers I to IV and Widelands.

It is one village. The first page is a landscape that goes on while you scroll, with a house for every part of the site;
every other page is the inside of its house. Seven languages, day and night, no cookies, no tracking, nothing loaded from
anybody else. Without JavaScript everything is there, too.

One Rust program with everything in it: pages, pictures, texts. It asks [Warpzone](https://warpzone.gg) (ladder, open
games, achievements, replays, tournaments) and GitHub (versions) in the background, and no visitor ever waits for them.

## Try it

    cargo run -- --demo          # with made-up players and tournaments: http://127.0.0.1:8620
    SITE_URL=http://127.0.0.1:8620 cargo run        # with the real ones

or without Rust, with the image of the [newest release](https://github.com/wusel-engine/website/releases/latest):

    docker load -i wusel-site-image.tar.gz          # says which version it is
    docker run --rm -p 8620:8620 -e SITE_URL=http://127.0.0.1:8620 wusel-site:<version>

## Change it

[AGENTS.md](AGENTS.md) tells people and their agents where everything is and how to test, look at and deploy a change;
[CONTRIBUTING.md](CONTRIBUTING.md) is the short form; [deploy/](deploy/README.md) is how it gets onto its server.

Mistakes in a text or a translation: open an issue or a pull request, one line is enough.

## Licence

GPL-3.0-or-later, the pictures of the village as well. The letters are Alegreya (SIL Open Font License, `assets/OFL.txt`).
Screenshots show games of their owners. This is a project by fans, not connected to Ubisoft or Blue Byte; "The Settlers" is
a trademark of Ubisoft Entertainment.
