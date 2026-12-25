# Contributing

Thank you! Small things are welcome as they are: a better word in `words/<language>.toml`, a fault in the look, a new place
for maps (that table lives in the
[engine](https://github.com/wusel-engine/wusel-engine/blob/main/crates/wusel-library/library/known-sources.toml)).

1. `cargo test` has to pass. It looks at every page in every language.
2. If something looks different: `tools/look.py -s 1440,390 /en/…`, look at the pictures by day and with `-n` by night,
   and add them to the pull request.
3. What the site says has to be true, and its live data real. Nothing made up outside `--demo`.
4. No graphics cut out of the games, no logos of Ubisoft or Blue Byte, no files of makers who have not allowed it.

Everything else is in [AGENTS.md](AGENTS.md). Your changes are under GPL-3.0-or-later.
