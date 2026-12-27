# What the site would like to have

Wishes to [Warpzone](https://warpzone.gg) and to the engine, in the form in which the site would use them at once. Everything
works without them: a page then says what is not there yet.

## Warpzone

### 1. The best collectors of achievements

`GET /games/{game}/achievements/leaders?limit=100`, without an account; feature `achievement_leaders`.

    [{"rank": 1, "username": "Anna", "points": 310, "earned": 13}]

Same rank for the same points, players without achievements left out, whoever may not be shown on public lists as well.
Used for "The best collectors" on `/achievements` (`Leader` in `src/data.rs`, already built; it appears by itself).

### 2. Tournaments

Feature `tournaments`. The engine's crate `kit-cup` already has a page of a cup as JSON (`Cup::page`). Two addresses are
enough:

- `GET /games/{game}/tournaments`: the coming, running and lately finished ones, newest first
- `GET /tournaments/{id}`: one with everything, with `ETag`, so that asking every minute costs nothing

What the site shows and therefore needs, wherever it stands in the answer: id; name and description (`…_i18n`); state
(`upcoming`, `running`, `finished`, `cancelled`); begin, end of signing up; number of players and most players; who holds it;
the address to sign up; rounds with their name and side (upper, lower); of each match its state, the sides with name, score
and winner, the time it is planned for, **the room to look on at** while it runs, and **the ids of its replays** afterwards;
first, second and third. `Tournament` in `src/data.rs` is that list as a type; as soon as the form of `kit-cup` is final, the site
reads that one instead.

### 3. A link that opens a match to look on

`https://warpzone.gg/join/{room}` joins as a player. For running matches: `…/join/{room}?as=spectator`, which opens the
launcher and the game as an onlooker. Until then "Look on" leads to the same address.

### 4. More about a replay in the lists

`ReplayInfo` with these, as far as they are known at the end of a match: `winner` (seats), `map` (name), `mode` or `queue`,
`season`, `duration_s` (a tick is not the same time in each of our games), and `metadata` of the room (our number of the
game). Then the list of replays says "The Settlers IV, Twin Valley, 34 minutes, Anna won" instead of two names.

### 5. A link that opens a replay

`https://warpzone.gg/replay/{id}`: opens the launcher and hands the file to the game, like `/join/`. Until then visitors load
the file and open it themselves.

### 6. Small ones

- `GET /games/{game}/ladder/{queue}`: with `placing` there is a number of players on the way, but nothing about the trend.
  `change_7d` for each standing would show who climbs.
- `/rooms`: `metadata` is what our engine writes. Nothing to do for Warpzone, see below.

## The engine

1. **Ranked matches cannot be started** in the version that can be downloaded (its page never gets the list of ladders). The
   site says "with one of the next versions" as long as `soon = ["ranked"]` stands in `site.toml`; whoever releases it takes
   the word out.
2. In the metadata of a room (`games_of`, `map_of` in `src/view/play.rs`): `map` as a readable name, `random=384` (how many
   points wide) when the map is a random one that grows from its key, `game`, and `mixed=0,2` (numbers as in `game`) when
   tribes of several games play. The engine writes them with one of its next versions; rooms without them are shown, too.
3. In `whats-new.json` one line in front of each version's notes as its headline, in all languages: the news and the first
   page would show it.
4. The five lines "what works, what not yet" for each game (page `/games/…`) are written here by hand. A small table in the
   engine (`docs/state.toml`: game, thing, works since) would keep both true.
