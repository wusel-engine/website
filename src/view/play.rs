// SPDX-License-Identifier: GPL-3.0-or-later
//! Ladder, achievements, players, tournaments, open games, replays: what Warpzone knows. Names come from strangers and are
//! always escaped (maud does it).

use maud::{Markup, html};

use super::*;
use crate::data::{Achievement, Match, Replay, Room, Round, Side, Standing, Standings, Tournament, said, valid_name};

fn found(title: impl Into<String>, about: impl Into<String>, body: Markup) -> Page {
    Page { status: 200, head: Head { title: title.into(), about: about.into(), hidden: false }, body }
}

/// How long a source may be silent before a page says so, in seconds.
const SILENT: i64 = 900;

/// A player's name as a link to their page, if it is one of Warpzone's names.
fn who(c: &Ctx, name: &str) -> Markup {
    html!(@if c.on("players") && valid_name(name) { a.who href=(c.to(&format!("/players/{name}"))) { (name) } } @else { span.who { (name) } })
}

/// A friendly word where there is nothing yet.
fn empty(title: &str, text: &Markup) -> Markup {
    html!(div.empty { h3 { (title) } @if !text.0.is_empty() { p { (text) } } })
}

/// The pages about playing together, in the order of their menu.
pub const PLACES: [(&str, &str); 6] = [("nav-watch", "/watch"), ("nav-ladder", "/ladder"), ("nav-achievements", "/achievements"), ("nav-tournaments", "/tournaments"), ("nav-replays", "/replays"), ("nav-players", "/players")];

/// The way from one of them to the others.
fn places(c: &Ctx) -> Markup {
    let here = c.route.path();
    html! {
        nav.places aria-label=(c.t("nav-online")) {
            @for (k, p) in PLACES.into_iter().filter(|(_, p)| c.on(&p[1..])) { a href=(c.to(p)) aria-current=[here.starts_with(p).then_some("page")] { (c.t(k)) } }
        }
    }
}

/// One line for the first page: who waits for players. Nothing, if nobody does.
pub fn now(c: &Ctx) -> Markup {
    let open: Vec<&Room> = c.data.rooms.iter().filter(|r| r.can_join()).collect();
    html! {
        @if c.on("watch") && !open.is_empty() {
            p.now { b { (c.t("inn-now")) ":" } " " @for (i, r) in open.iter().take(3).enumerate() { @if i > 0 { ", " } (r.name) } @if open.len() > 3 { " …" } " " a href=(c.to("/watch")) { (c.t("inn-all")) } }
        }
    }
}

// ---- ladder ------------------------------------------------------------------------------------------------------------------------

fn table_of<'a>(c: &'a Ctx, queue: &str, season: Option<&str>) -> Option<&'a Standings> {
    match season {
        Some(s) => c.data.ladders.get(&format!("{queue}/{s}")),
        None => c.data.ladders.values().find(|s| s.queue == queue && s.season == s.current_season),
    }
}

pub fn ladder(c: &Ctx, queue: Option<&str>, season: Option<&str>) -> Page {
    let first = c.data.queues.first().map_or("", |q| q.id.as_str());
    let q = queue.unwrap_or(first);
    let table = table_of(c, q, season);
    if queue.is_some() && (!c.data.queues.iter().any(|x| x.id == q) || (season.is_some() && table.is_none())) {
        return info::missing(c);
    }
    let body = html! {
        (room("gate", c.t("ld-title"), &html!(p { (c.t("ld-lead")) }), &html!()))
        div.yard {
            (places(c))
            (stale(c, "ladder", SILENT))
            @if c.data.queues.len() > 1 { nav.tabs { @for x in &c.data.queues { a.plank href=(c.to(&format!("/ladder/{}", x.id))) aria-current=[(x.id == q).then_some("page")] { (x.name(c.l)) } } } }
            @if let Some(t) = table {
                section.sheet.ladder {
                    h2 { @if let Some(x) = c.data.queues.iter().find(|x| x.id == q) { (x.name(c.l)) } small { " · " (c.f("ld-season", &[("s", &season_name(&t.season))])) } }
                    div data-live=(format!("ladder/{}/{}", t.queue, t.season)) { (standings_of(c, t)) }
                    @if t.seasons.len() > 1 { nav.seasons { h3 { (c.t("ld-seasons")) } @for s in &t.seasons {
                        a.plank href=(c.to(&format!("/ladder/{q}/{s}"))) aria-current=[(*s == t.season).then_some("page")] { (season_name(s)) @if *s == t.current_season { " (" (c.t("ld-now")) ")" } }
                    } } }
                }
            } @else { (sheet("", "", &empty(c.t("ld-off"), &html!()))) }
            @if !c.cfg.soon("ranked") {
                (board("how", c.t("ld-how"), &html! {
                    ol.steps { @for s in c.lines("ld-how-steps") { li { (s) } } }
                    p.small { (c.t("ld-fair")) }
                }))
            }
        }
    };
    found(c.t("ld-title"), c.t("ld-lead"), body)
}

/// `2026-Q4` → `4/2026`
fn season_name(s: &str) -> String {
    s.split_once("-Q").map_or_else(|| s.to_string(), |(y, q)| format!("{q}/{y}"))
}

pub fn standings(c: &Ctx, queue: &str, season: &str) -> Option<Markup> {
    Some(standings_of(c, table_of(c, queue, Some(season))?))
}

fn standings_of(c: &Ctx, t: &Standings) -> Markup {
    let placing = html!(@if t.placing > 0 { p.placing { (c.n("ld-placing", t.placing)) } });
    if t.standings.is_empty() {
        return html!((if c.cfg.soon("ranked") { empty(c.t("ld-soon"), &html!((c.t("ld-soon-text")))) } else { empty(c.t("ld-none"), &html!((c.t("ld-none-text")))) })(placing));
    }
    html! {
        table.ranks {
            thead { tr { th.num scope="col" { (c.t("ld-place")) } th scope="col" { (c.t("ld-player")) } th.num scope="col" { (c.t("ld-rating")) } th.num scope="col" { (c.t("ld-games")) } th.num scope="col" { (c.t("ld-won")) } } }
            tbody { @for s in &t.standings { (rank(c, s)) } }
        }
        (placing)
    }
}

fn rank(c: &Ctx, s: &Standing) -> Markup {
    html! {
        tr class=(format!("r{}", s.rank.min(4))) {
            td.num.rank { span { (s.rank) } }
            th scope="row" { (who(c, &s.username)) }
            td.num { b { (words::number(c.l, s.rating.max(0) as u64)) } }
            td.num { (s.games) }
            td.num { (s.wins) small { " · " (s.wins * 100 / s.games.max(1)) " %" } }
        }
    }
}

// ---- achievements --------------------------------------------------------------------------------------------------------------------

/// Warpzone's picture of an achievement, through us.
pub fn icon(a: &Achievement) -> String {
    format!("/icon/{}.png", a.id)
}

pub fn achievements(c: &Ctx) -> Page {
    let e = &c.data.earned;
    let body = html! {
        (room("treasury", c.t("ac-title"), &html!(p { (c.t("ac-lead")) }), &html!()))
        div.yard {
            (places(c))
            section.sheet.honours {
                p.counted { @if e.players == 0 { (c.t("ac-players-zero")) } @else { (c.n("ac-players", e.players)) } }
                @if c.data.achievements.is_empty() { p { (c.t("ac-none")) } }
                ul { @for a in &c.data.achievements { (honour(c, a, None)) } }
            }
            @if !c.data.leaders.is_empty() {
                (sheet("leaders", c.t("ac-leaders"), &html! {
                    table.ranks { tbody { @for l in &c.data.leaders { tr class=(format!("r{}", l.rank.min(4))) {
                        td.num.rank { span { (l.rank) } } th scope="row" { (who(c, &l.username)) } td.num { b { (c.f("ac-points", &[("n", &words::number(c.l, l.points))])) } } td.num { (l.earned) }
                    } } } }
                }))
            }
        }
    };
    found(c.t("ac-title"), c.t("ac-lead"), body)
}

/// One achievement; `got`: when somebody earned it.
fn honour(c: &Ctx, a: &Achievement, got: Option<i64>) -> Markup {
    let secret = a.hidden && got.is_none();
    let n = c.data.earned.earned.get(&a.id).copied().unwrap_or(0);
    let all = c.data.earned.players;
    html! {
        li.honour class=[got.is_some().then_some("got")] {
            @if secret { span.secret aria-hidden="true" { "?" } } @else { img src=(icon(a)) width="96" height="96" loading="lazy" alt=""; }
            div {
                h3 { @if secret { (c.t("ac-hidden")) } @else { (said(&a.name, c.l)) } }
                p { @if secret { (c.t("ac-hidden-text")) } @else { (said(&a.description, c.l)) } }
                p.small {
                    @if a.points > 0 { b { (c.f("ac-points", &[("n", &a.points.to_string())])) } " · " }
                    @match got {
                        Some(t) => (c.when(t)),
                        None => @if n == 0 { (c.t("ac-few")) } @else { (c.f("ac-rare", &[("p", &percent(c, n, all))])) },
                    }
                }
            }
        }
    }
}

fn percent(c: &Ctx, n: u64, all: u64) -> String {
    let p = n as f64 * 100.0 / all.max(1) as f64;
    let s = if p < 10.0 { format!("{p:.1}") } else { format!("{p:.0}") };
    if matches!(c.l, Lang::En | Lang::Zh) { s } else { s.replace('.', ",") }
}

// ---- players ----------------------------------------------------------------------------------------------------------------------------

fn finder(c: &Ctx) -> Markup {
    html! {
        form.find action=(c.to("/players")) method="get" role="search" {
            label for="name" { (c.t("pl-find")) }
            input #name name="name" type="text" minlength="3" maxlength="16" pattern="[A-Za-z0-9_\\-]{3,16}" required autocomplete="off" autocapitalize="none" spellcheck="false";
            button.plank type="submit" { (c.t("pl-go")) }
        }
    }
}

pub fn players(c: &Ctx) -> Page {
    let best: Vec<&Standing> = c.data.queues.iter().filter_map(|q| table_of(c, &q.id, None)).flat_map(|t| t.standings.iter().take(10)).collect();
    let body = html! {
        (room("garden", c.t("pl-title"), &html!(p { (c.t("pl-lead")) }), &finder(c)))
        div.yard {
            (places(c)) @if !best.is_empty() { (sheet("", c.t("ld-top"), &html!(ul.crowd { @for s in best { li { (who(c, &s.username)) } } }))) } }
    };
    found(c.t("pl-title"), c.t("pl-lead"), body)
}

/// What is known about a player may be this old; then Warpzone is asked again before anything is shown, so that whoever
/// deleted their account there is not to be found here any more.
const KNOWN: i64 = 900;

pub fn player(c: &Ctx, name: &str) -> Page {
    let p = c.data.players.get(&name.to_ascii_lowercase());
    let spelled = p.map(|p| p.username.as_str()).filter(|n| !n.is_empty()).unwrap_or(name);
    let gone = p.is_some_and(|p| p.username.is_empty());
    let body = html! {
        (room("garden", spelled, &html!(p { @match p { Some(p) if !gone && p.created > 0 => (c.f("pl-since", &[("when", &c.date(&day(p.created)))])), _ => (c.t("pl-lead")) } }), &finder(c)))
        div.yard {
            (places(c)) div data-live=(format!("player/{name}")) data-soon[p.is_none()] { (player_body(c, name).unwrap_or_default()) } }
    };
    // found or not: nobody wants strangers' names in search engines
    Page { status: if gone { 404 } else { 200 }, head: Head { title: spelled.into(), about: c.t("pl-lead").into(), hidden: true }, body }
}

pub fn player_body(c: &Ctx, name: &str) -> Option<Markup> {
    if !valid_name(name) {
        return None;
    }
    let silent = c.data.heard.get("rooms").is_none_or(|t| c.now - t > 300);
    let p = c.data.players.get(&name.to_ascii_lowercase()).filter(|p| silent || c.now - p.asked < KNOWN);
    Some(match p {
        None => sheet("", "", &html!(div.looking { (empty(&c.f("pl-looking", &[("name", name)]), &html!((c.t("pl-looking-text"))))) })),
        Some(p) if p.username.is_empty() => sheet("", "", &empty(&c.f("pl-unknown", &[("name", name)]), &html!((c.t("pl-unknown-text"))))),
        Some(p) => {
            let mut got: Vec<_> = p.earned.iter().filter_map(|g| Some((g.unlocked, c.data.achievements.iter().find(|a| a.id == g.id)?))).collect();
            got.sort_by_key(|g| std::cmp::Reverse(g.0));
            let theirs: Vec<&Replay> = c.data.replays.iter().filter(|r| r.players.iter().any(|s| s.name.eq_ignore_ascii_case(&p.username))).collect();
            html! {
                (sheet("ladder", c.t("pl-ratings"), &html! {
                    @if p.ratings.is_empty() { p { (c.t("pl-no-ratings")) } } @else {
                        table.ranks {
                            thead { tr { th scope="col" { (c.f("ld-season", &[("s", "")])) } th.num scope="col" { (c.t("ld-rating")) } th.num scope="col" { (c.t("ld-games")) } th.num scope="col" { (c.t("ld-won")) } } }
                            tbody { @for r in &p.ratings { tr {
                                th scope="row" { (season_name(&r.season)) small { " · " (c.data.queues.iter().find(|q| q.id == r.queue).map_or(r.queue.as_str(), |q| q.name(c.l))) } }
                                td.num { @if r.placing { small { (c.t("pl-placing")) } } @else { b { (words::number(c.l, r.rating.max(0) as u64)) } } }
                                td.num { (r.games) } td.num { (r.wins) }
                            } } }
                        }
                    }
                }))
                section.sheet.honours #earned {
                    h2 { (c.t("pl-earned")) small { " · " (c.f("pl-of", &[("a", &got.len().to_string()), ("b", &c.data.achievements.len().to_string())])) @if p.points > 0 { " · " (c.f("ac-points", &[("n", &words::number(c.l, p.points))])) } } }
                    @if got.is_empty() { p { (c.t("pl-none")) } }
                    ul { @for (t, a) in got { (honour(c, a, Some(t))) } }
                }
                @if !theirs.is_empty() && c.on("replays") { (sheet("replays", c.t("pl-replays"), &html!(ul.replays { @for r in theirs { (replay_line(c, r)) } }))) }
            }
        }
    })
}

// ---- tournaments ------------------------------------------------------------------------------------------------------------------------

pub fn tournaments(c: &Ctx) -> Page {
    let body = html! {
        (room("armoury", c.t("tm-title"), &html!(p { (c.t("tm-lead")) }), &html!()))
        div.yard {
            (places(c))
            (stale(c, "tournaments", SILENT))
            div data-live="tournaments" { (tournament_list(c)) }
        }
    };
    found(c.t("tm-title"), c.t("tm-lead"), body)
}

pub fn tournament_list(c: &Ctx) -> Markup {
    if !c.data.features.contains("tournaments") || !c.data.tournaments.iter().all(Tournament::known) {
        return sheet("", "", &html!((empty(c.t("tm-soon"), &html!((c.t("tm-soon-text"))))) p { (c.rich("tm-soon-until")) }));
    }
    if c.data.tournaments.is_empty() {
        return sheet("", "", &empty(c.t("tm-none"), &c.rich("tm-soon-until")));
    }
    html! { @for state in ["running", "upcoming", "finished"] {
        @let all: Vec<_> = c.data.tournaments.iter().filter(|t| t.state == state).collect();
        @if !all.is_empty() { (sheet(state, c.t(&format!("tm-{state}")), &html!(ul.cups { @for t in all { li {
            h3 { a href=(c.to(&format!("/tournaments/{}", t.id))) { (t.title(c.l)) } }
            p { (facts(c, t)) }
            @if let Some(w) = t.podium.first() { p { b { (c.t("tm-winner")) ": " } (who(c, w)) } }
        } } }))) }
    } }
}

fn facts(c: &Ctx, t: &Tournament) -> Markup {
    html! {
        @if t.starts > 0 { @if t.state == "upcoming" { (c.with("tm-starts", "when", &c.at(t.starts))) } @else { (c.when(t.starts)) } " · " }
        (c.f("tm-players", &[("a", &t.players.to_string()), ("b", &t.max_players.to_string())]))
        @if t.best_of > 1 { " · " (c.f("tm-best-of", &[("n", &t.best_of.to_string())])) }
        @if !t.hosts.is_empty() { " · " (c.f("tm-hosts", &[("who", &t.hosts.join(", "))])) }
    }
}

pub fn tournament(c: &Ctx, id: &str) -> Page {
    let Some(t) = c.data.tournaments.iter().find(|t| t.id == id) else { return info::missing(c) };
    let body = html! {
        (room("armoury", t.title(c.l), &html! {
            p { (facts(c, t)) }
        }, &html!(@if let Some(u) = t.sign_up.as_deref().filter(|u| t.state == "upcoming" && u.starts_with("https://")) { p.go { (plank(u, c.t("tm-sign-up"))) } @if let Some(until) = t.sign_up_until { p.small { (c.with("tm-until", "when", &c.at(until))) } } })))
        div.yard {
            (places(c))
            @if !t.text(c.l).is_empty() { (sheet("", "", &html!(@for s in t.text(c.l).lines().filter(|s| !s.trim().is_empty()) { p { (s) } }))) }
            div data-live=(format!("tournament/{id}")) { (tournament_body(c, t)) }
        }
    };
    found(t.title(c.l), t.text(c.l), body)
}

/// Podium and bracket. Each round is a column; on a phone they are swiped, one at a time.
pub fn tournament_body(c: &Ctx, t: &Tournament) -> Markup {
    let row = |side: &str| t.rounds.iter().filter(|r| r.side == side).collect::<Vec<_>>();
    let (upper, lower) = (t.rounds.iter().filter(|r| r.side != "lower").collect::<Vec<_>>(), row("lower"));
    html! {
        @if !t.podium.is_empty() { section.sheet { ol.podium.big { @for (n, k) in t.podium.iter().zip(["tm-winner", "tm-second", "tm-third"]) { li { small { (c.t(k)) } (who(c, n)) } } } } }
        @for (title, rounds) in [("tm-bracket", upper), ("tm-lower", lower)] { @if !rounds.is_empty() {
            section.sheet.bracket {
                h2 { (c.t(title)) }
                @if rounds.len() > 1 { nav.rounds aria-label=(c.t(title)) { @for (i, r) in rounds.iter().enumerate() { a href=(format!("#{title}-{i}")) { (round_name(c, r)) } } } }
                div.tree tabindex="0" { @for (i, r) in rounds.iter().enumerate() {
                    section.round id=(format!("{title}-{i}")) {
                        h3 { (round_name(c, r)) }
                        ul { @for m in &r.matches { li { (duel(c, m)) } } }
                    }
                } }
            }
        } }
    }
}

/// Warpzone names the rounds in English, or as whoever holds the tournament wants it. The usual names we know in all languages.
fn round_name(c: &Ctx, r: &Round) -> String {
    let n = r.name.trim().to_ascii_lowercase().replace('-', " ");
    let number = n.rsplit(' ').next().filter(|x| x.parse::<u32>().is_ok()).unwrap_or("");
    match n.trim_end_matches('s').trim_end_matches(number).trim_end() {
        "final" => c.t("tm-r-final").into(),
        "grand final" => c.t("tm-r-grand").into(),
        "semi final" | "semifinal" => c.t("tm-r-semi").into(),
        "quarter final" | "quarterfinal" => c.t("tm-r-quarter").into(),
        "round of" | "last" if !number.is_empty() => c.f("tm-r-last", &[("n", number)]),
        "round" if !number.is_empty() => c.f("tm-r-n", &[("n", number)]),
        _ => r.name.clone(),
    }
}

fn duel(c: &Ctx, m: &Match) -> Markup {
    let side = |s: &Side| {
        html! {
            div class=(if s.won { "side won" } else { "side" }) {
                @if s.name.is_empty() { span.open { (c.t("tm-open")) } } @else { (who(c, &s.name)) }
                b { @if let Some(n) = s.score { (n) } @if s.won { span.hid { " (" (c.t("tm-win")) ")" } } }
            }
        }
    };
    html! {
        div.duel class=[(m.state == "running").then_some("live")] {
            @for s in &m.sides { (side(s)) }
            @if m.state == "running" { p.small { (c.t("tm-live")) @if let Some(r) = &m.room { " · " a href=(c.warpzone(&format!("/join/{r}"))) { (c.t("tm-look")) } } } }
            @else if m.state != "finished" { @if let Some(t) = m.starts { p.small { (c.at(t)) } } }
            @if c.on("replays") { @for r in &m.replays { p.small { a href=(c.to(&format!("/replays/{r}"))) { (c.t("tm-replay")) } } } }
        }
    }
}

// ---- open games ---------------------------------------------------------------------------------------------------------------------------

pub fn watch(c: &Ctx) -> Page {
    let body = html! {
        (room("inn", c.t("wt-title"), &html!(p { (c.t("wt-lead")) }), &html!()))
        div.yard {
            (places(c))
            (stale(c, "rooms", 180))
            (sheet("open", c.t("wt-open"), &html!(div data-live="rooms" { (open_rooms(c)) })))
            (sheet("running", c.t("wt-running"), &html!(div data-live="matches" { (running(c)) })))
            (board("together", c.t("inn-title"), &html! {
                p { (c.rich("inn-text")) }
                p { (c.t("wt-need")) }
                // (with nobody there it stands above)
                @if c.data.rooms.iter().any(Room::can_join) { (discord(c)) }
            }))
        }
    };
    found(c.t("wt-title"), c.t("wt-lead"), body)
}

fn discord(c: &Ctx) -> Markup {
    html!(@if !c.cfg.discord.is_empty() { p { (c.t("inn-discord")) } p.go { (plank(&c.cfg.discord, c.t("inn-discord-go"))) } })
}

/// Nobody there: how to open a game, when somebody last played, what comes next, and where people are found.
fn nobody(c: &Ctx) -> Markup {
    let next = c.data.tournaments.iter().filter(|t| c.on("tournaments") && c.data.features.contains("tournaments") && t.known() && t.state == "upcoming" && t.starts > c.now).min_by_key(|t| t.starts);
    html! {
        div.empty {
            h3 { (c.t("wt-none")) }
            p { (c.rich("wt-none-text")) }
            @if let Some(t) = c.data.last_played() { p { (c.with("wt-last", "when", &c.when(t))) } }
            @if let Some(t) = next { p { (c.t("wt-next")) ": " a href=(c.to(&format!("/tournaments/{}", t.id))) { (t.title(c.l)) } " · " (c.with("tm-starts", "when", &c.at(t.starts))) } }
            (discord(c))
        }
    }
}

pub fn open_rooms(c: &Ctx) -> Markup {
    let all: Vec<&Room> = c.data.rooms.iter().filter(|r| r.can_join()).collect();
    if all.is_empty() {
        return nobody(c);
    }
    html!(ul.rooms { @for r in all { (table(c, r)) } })
}

pub fn running(c: &Ctx) -> Markup {
    let all: Vec<&Room> = c.data.rooms.iter().filter(|r| r.can_watch()).collect();
    if all.is_empty() {
        return html!(p.quiet { (c.t("wt-watch-none")) });
    }
    html!(ul.rooms { @for r in all { (table(c, r)) } })
}

fn table(c: &Ctx, r: &Room) -> Markup {
    let to = c.warpzone(&format!("/join/{}", r.id));
    let title = if r.name.is_empty() { &r.host } else { &r.name };
    html! {
        li.room-line {
            div {
                h3 { (title) @if r.ranked { small { " · " (c.t("wt-ranked")) } } }
                p {
                    @let games = games_of(c, r);
                    @if !games.is_empty() { (games.join(" + ")) " · " }
                    @if let Some(m) = map_of(c, r) { (m) " · " }
                    (c.f("wt-players", &[("a", &r.players.to_string()), ("b", &r.max_players.to_string())]))
                    @if r.created > 0 { " · " (c.when(r.created)) }
                }
                p.small {
                    @if !r.host.is_empty() { (c.f("wt-host", &[("who", &r.host)])) }
                    @if r.members.len() > 1 { " · " (c.t("wt-with")) " " @for (i, m) in r.members.iter().filter(|m| **m != r.host).enumerate() { @if i > 0 { ", " } (m) } }
                    @if r.can_watch() && r.spectator_count > 0 { " · " (c.n("wt-seen-by", r.spectator_count)) }
                    @if r.can_watch() && r.spectator_delay_s > 0 { " · " (c.f("wt-delay", &[("s", &r.spectator_delay_s.to_string())])) }
                }
            }
            p.go { @if r.can_join() { a.red.small href=(to) { span { b { (c.t("wt-join")) } } } } @else if r.can_watch() { (plank(&to, c.t("wt-watch"))) } }
        }
    }
}

/// The games in a match: the one whose rules it has, then the others whose tribes play too (`mixed`; older rooms do not say it).
fn games_of(c: &Ctx, r: &Room) -> Vec<&'static str> {
    let word = |k: &str| r.metadata.get(k).map_or("", String::as_str);
    let mut all = Vec::new();
    for g in std::iter::once(word("game")).chain(word("mixed").split(',')).filter_map(|g| game_name(c, g.trim())) {
        if !all.contains(&g) {
            all.push(g);
        }
    }
    all
}

/// The map of a match in words. A random one is named by the key it grows from (`RD_LSGN5SF0`), which says nothing to anybody:
/// `random` is its width. Older rooms say neither that nor a name without the underlines of a file.
fn map_of(c: &Ctx, r: &Room) -> Option<String> {
    let name = r.metadata.get("map").map(|m| m.trim()).filter(|m| !m.is_empty())?;
    let width = r.metadata.get("random").and_then(|n| n.parse::<u16>().ok());
    if width.is_none() && !is_key(name) {
        return Some(format!("{}: {}", c.t("wt-map"), name.replace('_', " ")));
    }
    let size = width.map(|n| format!(", {n}\u{a0}×\u{a0}{n}")).unwrap_or_default();
    // (repeated side by side: `RD_LSGN5SF0 2 × 2`)
    let times = name.split_once(' ').map(|(_, t)| format!(" ({t})")).unwrap_or_default();
    Some(format!("{}{size}{times}", c.t("wt-random")))
}

fn is_key(name: &str) -> bool {
    let key = name.split(' ').next().and_then(|k| k.strip_prefix("RD_")).unwrap_or("");
    (6..=10).contains(&key.len()) && key.bytes().all(|b| b.is_ascii_uppercase() || b.is_ascii_digit())
}

/// The engine writes the number of the game into its rooms.
fn game_name(c: &Ctx, g: &str) -> Option<&'static str> {
    Some(c.t(match g {
        "1" => "s1",
        "2" => "s2",
        "3" => "s3",
        "0" => "s4",
        "5" => "wl",
        _ => return None,
    }))
}

// ---- replays -------------------------------------------------------------------------------------------------------------------------------

pub fn replays(c: &Ctx) -> Page {
    let body = html! {
        (room("terrace", c.t("rp-title"), &html!(p { (c.t("rp-lead")) }), &html!()))
        div.yard {
            (places(c))
            (stale(c, "replays", SILENT))
            section.sheet { div data-live="replays" { (replay_list(c, None)) } }
            (board("how", c.t("rp-how"), &html!(ol.steps { @for s in c.lines("rp-how-steps") { li { (s) } } })))
        }
    };
    found(c.t("rp-title"), c.t("rp-lead"), body)
}

pub fn replay_list(c: &Ctx, max: Option<usize>) -> Markup {
    if c.data.replays.is_empty() {
        return empty(c.t("rp-none"), &html!((c.t("rp-none-text"))));
    }
    html!(ul.replays { @for r in c.data.replays.iter().take(max.unwrap_or(100)) { (replay_line(c, r)) } })
}

/// Milliseconds of a tick in ranked matches, which are of The Settlers IV.
const TICK: u64 = 71;

fn names(c: &Ctx, r: &Replay) -> Markup {
    html!(@for (i, p) in r.players.iter().enumerate() { @if i > 0 { " " small { (c.t("rp-against")) } " " } (who(c, &p.name)) })
}

fn replay_line(c: &Ctx, r: &Replay) -> Markup {
    html! {
        li {
            h3 { a href=(c.to(&format!("/replays/{}", r.id))) { @for (i, p) in r.players.iter().enumerate() { @if i > 0 { " – " } (p.name) } } }
            p.small { (length(c, r)) (c.when(r.created)) " · " (c.f("rp-version", &[("v", &r.version)])) @if r.ranked { " · " (c.t("wt-ranked")) } }
        }
    }
}

fn length(c: &Ctx, r: &Replay) -> Markup {
    html!(@if r.duration_ticks > 0 { (c.f("rp-length", &[("n", &(r.duration_ticks * TICK / 60_000).max(1).to_string())])) " · " })
}

pub fn replay(c: &Ctx, id: &str) -> Page {
    let Some(r) = c.data.replays.iter().find(|r| r.id == id) else {
        let body = room("terrace", c.t("rp-gone"), &html!(p { (c.t("rp-gone-text")) }), &html!(p.go { (plank(&c.to("/replays"), c.t("rp-title"))) }));
        return Page { status: 404, head: Head { title: c.t("rp-gone").into(), about: c.t("rp-gone-text").into(), hidden: true }, body };
    };
    let title = r.players.iter().map(|p| p.name.as_str()).collect::<Vec<_>>().join(" – ");
    let body = html! {
        (room("terrace", &title, &html!(p { (length(c, r)) (c.when(r.created)) }), &html!()))
        div.yard {
            (places(c))
            (sheet("", "", &html! {
                p.versus { (names(c, r)) }
                p { (c.f("rp-version", &[("v", &r.version)])) @if r.ranked { " · " (c.t("wt-ranked")) } " · " (c.size(r.size)) }
                p.go { a.red.small href=(c.warpzone(&format!("/api/v1/replays/{}/file", r.id))) { span { b { (c.t("rp-get")) } } } }
            }))
            (board("how", c.t("rp-how"), &html!(ol.steps { @for s in c.lines("rp-how-steps") { li { (s) } } })))
        }
    };
    let mut p = found(title, c.t("rp-lead"), body);
    p.head.hidden = true;
    p
}
