// SPDX-License-Identifier: GPL-3.0-or-later
//! What the pages look like: the frame of all of them here, the first page in `home.rs`, everything about playing in
//! `play.rs`, the rest in `info.rs`. All texts are in `words/`, all looks in `web/site.css`.

mod home;
mod info;
mod play;

use maud::{DOCTYPE, Markup, PreEscaped, html};

use crate::assets::{self, url};
use crate::config::Config;
use crate::data::{Data, day};
use crate::route::{Os, Route};
use crate::words::{self, ALL, Lang};

/// Everything a page is made of.
pub struct Ctx<'a> {
    pub cfg: &'a Config,
    pub data: &'a Data,
    pub l: Lang,
    pub os: Os,
    pub route: &'a Route,
    pub now: i64,
}

impl Ctx<'_> {
    pub fn t(&self, key: &str) -> &'static str {
        words::t(self.l, key)
    }
    pub fn f(&self, key: &str, with: &[(&str, &str)]) -> String {
        words::f(self.l, key, with)
    }
    pub fn n(&self, key: &str, n: u64) -> String {
        words::n(self.l, key, n)
    }
    /// A text of ours with **bold** and links.
    pub fn rich(&self, key: &str) -> Markup {
        words::rich(self.l, self.t(key))
    }
    /// The lines of a text, each as an entry of a list.
    pub fn lines(&self, key: &str) -> Vec<Markup> {
        self.t(key).lines().map(str::trim).filter(|s| !s.is_empty()).map(|s| words::rich(self.l, s)).collect()
    }
    /// The address of a page of ours in the reader's language.
    pub fn to(&self, path: &str) -> String {
        format!("/{}{path}", self.l.tag())
    }
    pub fn on(&self, part: &str) -> bool {
        self.cfg.on(part)
    }
    /// `2026-12-25` as the language writes it.
    pub fn date(&self, iso: &str) -> String {
        let mut p = iso.splitn(3, '-').map(|s| s.get(..2.max(s.len().min(4))).unwrap_or(s).trim_start_matches('0'));
        let (Some(y), Some(m), Some(d)) = (p.next(), p.next(), p.next()) else { return iso.into() };
        let month = m.parse::<usize>().ok().and_then(|m| self.t("months").split(' ').nth(m.checked_sub(1)?)).unwrap_or(m);
        self.f("date", &[("d", d), ("month", month), ("y", y)])
    }
    /// A moment: the day in words, and for scripts exactly, which make "3 minutes ago" of it.
    pub fn when(&self, unix: i64) -> Markup {
        html!(time datetime=(stamp(unix)) data-ago { (self.date(&day(unix))) })
    }
    /// A moment to come: the day and the hour, which scripts turn into the reader's own.
    pub fn at(&self, unix: i64) -> Markup {
        let iso = stamp(unix);
        html!(time datetime=(iso) data-at { (self.date(&day(unix))) ", " (iso[11..16]) " UTC" })
    }
    /// A text with a piece of a page in place of `{name}`.
    pub fn with(&self, key: &str, name: &str, piece: &Markup) -> Markup {
        let text = self.t(key);
        let (a, b) = text.split_once(&format!("{{{name}}}")).unwrap_or((text, ""));
        html!((a)(piece)(b))
    }
    /// A size of a file.
    pub fn size(&self, bytes: u64) -> String {
        let unit = |i: usize| match self.l {
            Lang::Fr => ["o", "ko", "Mo"][i],
            Lang::Ru => ["Б", "КБ", "МБ"][i],
            _ => ["B", "kB", "MB"][i],
        };
        match bytes {
            0..=999 => format!("{bytes} {}", unit(0)),
            1000..=999_999 => format!("{} {}", bytes.div_ceil(1000), unit(1)),
            _ => format!("{} {}", (bytes + 500_000) / 1_000_000, unit(2)),
        }
    }
    /// Warpzone's address of a place, for people.
    pub fn warpzone(&self, path: &str) -> String {
        format!("{}{path}", self.cfg.warpzone)
    }
}

/// `2026-12-25T18:05:00Z`
pub fn stamp(unix: i64) -> String {
    let s = unix.rem_euclid(86400);
    format!("{}T{:02}:{:02}:{:02}Z", day(unix), s / 3600, s / 60 % 60, s % 60)
}

/// What stands in the head of a page and in search engines.
pub struct Head {
    pub title: String,
    pub about: String,
    /// Not for search engines.
    pub hidden: bool,
}

/// A page and whether it is there (200) or not (404).
pub struct Page {
    pub status: u16,
    pub head: Head,
    pub body: Markup,
}

pub fn feed(c: &Ctx) -> String {
    info::feed(c)
}

pub fn page(c: &Ctx) -> Page {
    match c.route {
        Route::Home => home::page(c),
        Route::Download => info::download(c),
        Route::Games => info::games(c),
        Route::Game(g) => info::game(c, g),
        Route::Content => info::content(c),
        Route::News => info::news(c),
        Route::Version(v) => info::version(c, v),
        Route::Thanks => info::thanks(c),
        Route::Privacy => info::privacy(c),
        Route::Play => info::little_game(c),
        Route::Ladder(q, s) => play::ladder(c, q.as_deref(), s.as_deref()),
        Route::Achievements => play::achievements(c),
        Route::Players => play::players(c),
        Route::Player(n) => play::player(c, n),
        Route::Tournaments => play::tournaments(c),
        Route::Tournament(id) => play::tournament(c, id),
        Route::Watch => play::watch(c),
        Route::Replays => play::replays(c),
        Route::Replay(id) => play::replay(c, id),
        Route::Missing => info::missing(c),
    }
}

/// A piece of a page that renews itself (`/live/<language>/<part>`).
pub fn live(c: &Ctx, part: &str) -> Option<Markup> {
    Some(match part.split_once('/').unwrap_or((part, "")) {
        ("rooms", "") => play::open_rooms(c),
        ("now", "") => play::now(c),
        ("matches", "") => play::running(c),
        ("ladder", id) => {
            let mut p = id.split('/');
            play::standings(c, p.next()?, p.next()?)?
        }
        ("replays", "") => play::replay_list(c, None),
        ("tournament", id) => play::tournament_body(c, c.data.tournaments.iter().find(|t| t.id == id)?),
        ("tournaments", "") => play::tournament_list(c),
        ("player", name) => play::player_body(c, name)?,
        _ => return None,
    })
}

// ---- the whole document ------------------------------------------------------------------------------------------------------

pub fn document(c: &Ctx, p: &Page) -> Markup {
    let home = matches!(c.route, Route::Home);
    let here = c.route.path();
    let title = if home { p.head.title.clone() } else { format!("{} · Wusel Engine", p.head.title) };
    let at = |l: Lang| format!("{}/{}{here}", c.cfg.url, l.tag());
    let known = p.status == 200 && !p.head.hidden;
    html! {
        (DOCTYPE)
        html lang=(c.l.tag()) class=(if home { "is-home" } else { "is-page" }) {
            head {
                meta charset="utf-8";
                meta name="viewport" content="width=device-width, initial-scale=1";
                title { (title) }
                meta name="description" content=(p.head.about);
                @if known {
                    link rel="canonical" href=(at(c.l));
                    @for l in ALL { link rel="alternate" hreflang=(l.tag()) href=(at(l)); }
                    link rel="alternate" hreflang="x-default" href={ (c.cfg.url) (here) };
                } @else {
                    meta name="robots" content="noindex";
                }
                link rel="alternate" type="application/atom+xml" title=(c.t("foot-feed")) href=(c.to("/news.xml"));
                meta name="theme-color" content="#4a2a17";
                meta name="color-scheme" content="light dark";
                link rel="icon" href=(url("icon-32.png")) sizes="32x32";
                link rel="icon" href=(url("icon-192.png")) sizes="192x192";
                link rel="apple-touch-icon" href=(url("icon-180.png"));
                meta property="og:type" content="website";
                meta property="og:site_name" content="Wusel Engine";
                meta property="og:title" content=(p.head.title);
                meta property="og:description" content=(p.head.about);
                meta property="og:url" content=(at(c.l));
                meta property="og:image" content={ (c.cfg.url) (url("social.jpg")) };
                meta property="og:image:width" content="1280";
                meta property="og:image:height" content="640";
                meta name="twitter:card" content="summary_large_image";
                @let part = if c.l == Lang::Ru { "cyrillic" } else { "latin" };
                @if c.l != Lang::Zh {
                    @for f in ["title", "text"] { link rel="preload" as="font" type="font/woff2" crossorigin href=(url(&format!("{f}-{part}.woff2"))); }
                }
                link rel="stylesheet" href=(url("site.css"));
                script { (PreEscaped(assets::FIRST_JS)) }
                script defer src=(url("site.js")) {}
            }
            body {
                a.skip href="#main" { (c.t("skip")) }
                (beam(c))
                @if c.cfg.demo { p.strip.demo { (c.t("demo")) } }
                @if let Some(n) = c.cfg.notice(c.l) { p.strip { (n) } }
                main #main tabindex="-1" data-words=(format!("{}|{}|{}", c.t("view-prev"), c.t("view-next"), c.t("view-close"))) { (p.body) }
                (foot(c))
            }
        }
    }
}

/// The menu, beside the download: few entries, everything about playing together behind one of them.
fn parts(c: &Ctx) -> Vec<(&'static str, &'static str)> {
    let online = play::PLACES.into_iter().find(|(_, p)| c.on(&p[1..])).map(|(_, p)| ("nav-online", p));
    [("nav-games", "/games"), ("nav-content", "/content"), ("nav-news", "/news")].into_iter().chain(online).collect()
}

/// The beam on top: name, parts, language, day and night, download.
fn beam(c: &Ctx) -> Markup {
    let here = c.route.path();
    let links = html! {
        @for (k, p) in parts(c) {
            @let inside = here.starts_with(p) || (k == "nav-online" && play::PLACES.iter().any(|(_, p)| here.starts_with(p)));
            a href=(c.to(p)) aria-current=[inside.then_some("page")] { (c.t(k)) }
        }
    };
    html! {
        header.beam {
            a.name href=(c.to("/")) aria-label={ "Wusel Engine: " (c.t("home")) } {
                img src=(url("icon-96.webp")) width="44" height="44" alt="";
                span { "Wusel Engine" }
            }
            nav.parts aria-label=(c.t("menu")) { (links) }
            div.tools {
                details.drop.langs {
                    summary aria-label=(c.t("language")) { span { (short(c.l)) } }
                    ul { @for l in ALL {
                        li { a href=(format!("/{}{}", l.tag(), here)) hreflang=(l.tag()) lang=(l.tag()) aria-current=[(l == c.l).then_some("true")] { (l.own_name()) } }
                    } }
                }
                button.sun type="button" data-time-switch aria-label=(c.t("daytime")) title=(c.t("daytime")) { (sun()) }
                a.get href=(c.to("/download")) { (c.t("nav-download")) }
                details.drop.menu {
                    summary { (c.t("menu")) }
                    nav aria-label=(c.t("menu")) { (links) a href=(c.to("/download")) { (c.t("nav-download")) } }
                }
            }
        }
    }
}

fn short(l: Lang) -> &'static str {
    match l {
        Lang::En => "EN",
        Lang::De => "DE",
        Lang::Es => "ES",
        Lang::Fr => "FR",
        Lang::Ru => "RU",
        Lang::Zh => "中文",
        Lang::Pl => "PL",
    }
}

fn sun() -> Markup {
    html! {
        svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" {
            g.as-sun { circle cx="12" cy="12" r="5" {} path d="M12 1v4M12 19v4M1 12h4M19 12h4M4.2 4.2l2.8 2.8M17 17l2.8 2.8M4.2 19.8L7 17M17 7l2.8-2.8" {} }
            path.as-moon d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" {}
        }
    }
}

/// The end of every page: all places, and what is good to know.
fn foot(c: &Ctx) -> Markup {
    let repo = format!("https://github.com/{}", c.cfg.github);
    html! {
        footer.foot {
                div.cols {
                    nav aria-label=(c.t("foot-play")) {
                        h2 { (c.t("foot-play")) }
                        a href=(c.to("/download")) { (c.t("nav-download")) }
                        @for (k, p) in parts(c).into_iter().filter(|(k, _)| *k != "nav-online") { a href=(c.to(p)) { (c.t(k)) } }
                        @for (k, p) in play::PLACES.into_iter().filter(|(_, p)| c.on(&p[1..])) { a href=(c.to(p)) { (c.t(k)) } }
                        // (a toy, not the engine: down here, not in the menu)
                        @if c.on("play") { a href=(c.to("/play")) { (c.t("nav-play")) } }
                    }
                    nav aria-label=(c.t("foot-project")) {
                        h2 { (c.t("foot-project")) }
                        a href=(repo) { (c.t("foot-source")) }
                        a href={ (repo) "/wiki" } { (c.t("foot-wiki")) }
                        a href={ (repo) "/issues" } { (c.t("foot-report")) }
                        @if !c.cfg.discord.is_empty() { a href=(c.cfg.discord) { "Discord" } }
                        a href=(c.cfg.warpzone) { (c.t("foot-warpzone")) }
                        a href="https://github.com/wusel-engine/website" { (c.t("foot-site")) }
                    }
                    nav aria-label=(c.t("foot-know")) {
                        h2 { (c.t("foot-know")) }
                        a href=(c.to("/thanks")) { (c.t("foot-thanks")) }
                        a href=(c.to("/privacy")) { (c.t("foot-privacy")) }
                        a href="https://warpzone.gg/legal" { (c.t("foot-legal")) }
                        a href=(c.to("/news.xml")) { (c.t("foot-feed")) }
                    }
                }
                div.fine { p { (c.t("foot-fan")) } p { (c.t("foot-free")) } }
        }
    }
}

// ---- pieces ----------------------------------------------------------------------------------------------------------------------

/// A picture in all its widths.
pub fn picture(stem: &str, class: &str, sizes: &str, alt: &str, lazy: bool) -> Markup {
    let all = assets::widths(stem);
    assert!(!all.is_empty(), "no such picture in assets/: {stem}");
    let mid = all[all.len() / 2];
    let set = all.iter().map(|f| format!("{} {}w", f.url, f.width)).collect::<Vec<_>>().join(", ");
    html! {
        img class=[(!class.is_empty()).then_some(class)] src=(mid.url) srcset=(set) sizes=(sizes) width=(mid.width) height=(mid.height) alt=(alt) loading=[lazy.then_some("lazy")] decoding="async";
    }
}

/// A picture by day and by night: `<stem>-day-…`, `<stem>-night-…`. Browsers load only the one that is shown (which is why both
/// are lazy).
pub fn scene(stem: &str, class: &str, sizes: &str, alt: &str) -> Markup {
    html! {
        (picture(&format!("{stem}-day"), &format!("day {class}"), sizes, alt, true))
        (picture(&format!("{stem}-night"), &format!("night {class}"), sizes, alt, true))
    }
}

/// A board with its name on a sign.
pub fn board(id: &str, title: &str, body: &Markup) -> Markup {
    html!(section.board id=[(!id.is_empty()).then_some(id)] { h2.plate { span { (title) } } div.on { (body) } })
}

/// A sheet of paper: for tables and longer texts.
pub fn sheet(id: &str, title: &str, body: &Markup) -> Markup {
    html!(section.sheet id=[(!id.is_empty()).then_some(id)] { @if !title.is_empty() { h2 { (title) } } (body) })
}

/// A plank to press.
pub fn plank(href: &str, text: &str) -> Markup {
    html!(a.plank href=(href) { (text) })
}

/// The big red one.
pub fn red(href: &str, way: Option<&str>, text: &str, under: &str) -> Markup {
    html! {
        a.red href=(href) {
            @if let Some(w) = way { img src=(url(&format!("way-{w}.webp"))) width="56" height="56" alt=""; }
            span { b { (text) } @if !under.is_empty() { small { (under) } } }
        }
    }
}

/// The top of a page: the wall of a house with the title on it, below it what the page is about.
pub fn room(house: &str, title: &str, lead: &Markup, rest: &Markup) -> Markup {
    html! {
        div.room {
            (scene(&format!("room-{house}-wide"), "wide", "100vw", ""))
            (scene(&format!("room-{house}-phone"), "phone", "100vw", ""))
            h1 { (title) }
        }
        div.lead { (lead) (rest) }
    }
}

/// A picture of the engine with its caption. Pressed it opens as large as it is: in the page (`site.js`), else by itself.
pub fn shot(c: &Ctx, name: &str, sizes: &str) -> Markup {
    let (stem, said) = (format!("shot-{name}"), c.t(&format!("shot-{name}")));
    html! {
        figure.shot {
            a href=(assets::widths(&stem).last().map_or("", |f| f.url)) data-view { (picture(&stem, "", sizes, said, true)) }
            figcaption { (said) }
        }
    }
}

/// How something was a while ago, if its source is silent.
pub fn stale(c: &Ctx, source: &str, after: i64) -> Markup {
    match c.data.heard.get(source) {
        Some(t) if c.now - t > after => html!(p.stale { (c.f("stale", &[("when", &format!("{} {} UTC", c.date(&day(*t)), &stamp(*t)[11..16]))])) }),
        _ => html!(),
    }
}
