// SPDX-License-Identifier: GPL-3.0-or-later
//! Download, games, maps and more, news, thanks, privacy.

use std::sync::LazyLock;

use maud::{Markup, html};
use serde::Deserialize;

use super::*;
use crate::data::{Release, Texts, said};
use crate::files::{self, Kind};
use crate::route::{ADD_ON, GAMES, with_pages};

fn found(title: impl Into<String>, about: impl Into<String>, body: Markup) -> Page {
    Page { status: 200, head: Head { title: title.into(), about: about.into(), hidden: false }, body }
}

/// A text of at most about `max` letters, cut between words.
pub fn shorter(s: &str, max: usize) -> String {
    if s.chars().count() <= max {
        return s.into();
    }
    let cut: String = s.chars().take(max).collect();
    // Chinese has no spaces: there it is cut anywhere
    let end = cut.rfind(' ').filter(|i| *i > cut.len() / 2).unwrap_or(cut.len());
    format!("{} …", cut[..end].trim_end_matches([',', ';', ':', '.', ' ']))
}

pub fn missing(c: &Ctx) -> Page {
    let body = room("road", c.t("nf-title"), &html!(p { (c.t("nf-lead")) }), &html!(p.go { (plank(&c.to("/"), c.t("nf-home"))) }));
    Page { status: 404, head: Head { title: c.t("nf-title").into(), about: c.t("nf-lead").into(), hidden: true }, body }
}

// ---- download --------------------------------------------------------------------------------------------------------------------

/// The systems and the files that are for them, best one first.
const WAYS: [(&str, &[Kind]); 5] = [("windows", &[Kind::Online, Kind::Setup, Kind::Windows]), ("linux", &[Kind::Linux, Kind::AppImage]), ("macos", &[Kind::Mac]), ("android", &[Kind::Android]), ("portmaster", &[Kind::PortMaster])];

/// Where one line in a terminal does it all, and what is said about it.
const LINES: [(&str, &str); 2] = [("linux", "dl-line"), ("macos", "dl-line-macos")];

pub fn download(c: &Ctx) -> Page {
    let github = format!("https://github.com/{}/releases", c.cfg.github);
    let any = files::newest(c.data, Kind::Linux).or_else(|| files::newest(c.data, Kind::Windows)).is_some();
    let mine = match c.os {
        Os::Windows => "windows",
        Os::Linux => "linux",
        Os::Mac => "macos",
        Os::Android => "android",
        _ => "",
    };
    let mut ways = WAYS;
    ways.sort_by_key(|w| w.0 != mine);
    let has_setup = files::newest(c.data, Kind::Setup).is_some();
    let steps = |w: &str| -> Vec<(&'static str, String)> {
        match w {
            "windows" if has_setup => vec![("", "steps-setup".into())],
            // (the program that makes an entry in the menu came together with the setup for Windows)
            "linux" => vec![("os-linux", if has_setup { "steps-linux-setup" } else { "steps-linux" }.into()), ("os-deck", "steps-deck".into())],
            w => vec![("", format!("steps-{w}"))],
        }
    };
    // on a phone only its own system lies open: nobody has to scroll through the others
    let phone = matches!(c.os, Os::Android | Os::Ios);
    let body = html! {
        (room("harbour", c.t("dl-title"), &html!(p { (c.t("dl-lead")) }), &html! {
            @if any { (home::get(c)) p.need { (c.rich("need-games")) } } @else { p { (c.t("dl-none")) } p.go { (plank(&github, c.t("dl-github"))) } }
            @if let Some(r) = c.data.releases.first() { p.newest { a href=(c.to(&format!("/news/{}", r.version()))) { (c.f("get-version", &[("v", r.version()), ("date", &c.date(r.date()))])) } } }
        }))
        div.yard {
            div.ways { @for (w, kinds) in ways {
                @let all: Vec<_> = kinds.iter().filter_map(|k| Some((*k, files::newest(c.data, *k)?))).collect();
                @if !all.is_empty() || !any {
                    (way(w, phone && w != mine, &html! {
                        img src=(url(&format!("way-{w}.webp"))) width="66" height="66" alt="";
                        h2 { (c.t(&format!("os-{w}"))) @if w == "linux" { small { " · " (c.t("os-deck")) } } }
                    }, &html! {
                        @for (i, (k, (r, a))) in all.iter().enumerate() {
                            p.go { a class=(if i == 0 { "red small" } else { "plank" }) href=(files::address(c.data, r, a)) {
                                span { b { (c.t(&format!("file-{}", k.id()))) } small { @if *k == Kind::Online { (c.t("file-online-does")) } @else { (c.size(a.size)) " · " (r.version()) } } }
                            } }
                        }
                        @if let Some((_, said)) = LINES.iter().find(|l| l.0 == w) { @if let Some(line) = files::line(c.data) {
                            p { (c.t(said)) }
                            ul.sums { li { code { (line) } button.copy type="button" data-copy=(line) data-done=(c.t("dl-copied")) { (c.t("dl-copy")) } } }
                        } }
                        @for (h, key) in steps(w) {
                            @if !h.is_empty() { h3 { (c.t(h)) } }
                            ol.steps { @for s in c.lines(&key) { li { (s) } } }
                        }
                    }))
                }
            }
                section.way #warpzone {
                    header { img src=(url("way-warpzone.webp")) width="66" height="66" alt=""; h2 { (c.t("dl-warpzone")) } }
                    p { (c.rich("dl-warpzone-text")) }
                    p.go { (plank(&c.cfg.warpzone, c.t("dl-warpzone-go"))) }
                    h3 { (c.rich("dl-old")) }
                    p { (c.rich("dl-old-text")) }
                }
            }
            (warning(c, phone))
            (board("own", c.t("dl-own"), &html! {
                p { (c.rich("dl-own-text")) }
                p { (c.t("dl-own-links")) }
                (shops(c))
            }))
            @if any { (sheet("files", c.t("dl-files"), &html! {
                (file_table(c, &files::KINDS.into_iter().filter_map(|k| files::newest(c.data, k).map(|(r, a)| (k, r, a))).collect::<Vec<_>>()))
                p.small { a href=(github) { (c.t("dl-github")) } " · " (c.rich("dl-help")) }
            })) }
        }
    };
    found(c.t("dl-title"), c.t("tagline"), body)
}

/// A box with a red head, open or to be opened with a tap.
fn way(id: &str, folded: bool, head: &Markup, body: &Markup) -> Markup {
    html!(@if folded { details.way #(id) { summary { (head) } (body) } } @else { section.way #(id) { header { (head) } (body) } })
}

/// What browsers and Windows say about a file that few people have loaded, how to be sure of ours, and what to press. The
/// little windows are drawn here (nobody's screenshots): the thing to press has a ring.
fn warning(c: &Ctx, folded: bool) -> Markup {
    let file = "Wusel-Engine-Online-Setup.exe";
    let says = c.f("warn-edge-says", &[("file", file)]);
    let button = |key: &str, hit: bool| html!(span.key.hit[hit] { (c.t(key)) });
    let sure = c.f("warn-edge-sure", &[("file", file)]);
    let delete = |hit: bool| html!(span.key.main { (c.t("warn-edge-delete")) span.arrow.hit[hit] { "⌄" } });
    let edge = [
        html!(p.say { (says) } span.dots.hit { "…" }),
        html!(p.say { (says) } span.list { (button("warn-edge-delete", false)) (button("warn-edge-keep", true)) }),
        html!(p.sure { (sure) } span.keys { (button("warn-edge-cancel", false)) (delete(true)) }),
        html!(p.sure { (sure) } span.keys { (button("warn-edge-cancel", false)) (delete(false)) } span.list.under { (button("warn-edge-anyway", true)) }),
    ];
    let win = [
        html!(p.big { (c.t("warn-win-says")) } span.link.hit { (c.t("warn-win-more")) } span.keys { (button("warn-win-dont", false)) }),
        html!(p.big { (c.t("warn-win-says")) } p.say { (file) } span.keys { (button("warn-win-run", true)) (button("warn-win-dont", false)) }),
    ];
    let clicks = |class: &str, all: &[Markup], key: &str| html!(ol.clicks { @for (pane, text) in all.iter().zip(c.lines(key)) { li { div class={ "pane " (class) } aria-hidden="true" { (pane) } p { (text) } } } });
    let body = html! {
        p { (c.rich("warn-why")) }
        h3 { (c.t("warn-sure")) }
        ul { @for s in c.lines("warn-sure-lines") { li { (s) } } }
        h3 { (c.t("warn-edge")) }
        (clicks("edge", &edge, "warn-edge-steps"))
        h3 { (c.t("warn-win")) }
        (clicks("win", &win, "warn-win-steps"))
        h3 { (c.t("warn-others")) }
        ul { @for s in c.lines("warn-others-lines") { li { (s) } } }
    };
    if folded { way("warning", true, &html!(h2 { (c.t("warn-title")) }), &html!(div.on { (body) })) } else { board("warning", c.t("warn-title"), &body) }
}

fn file_table(c: &Ctx, all: &[(Kind, &Release, &crate::data::Asset)]) -> Markup {
    html! {
        div.scroll { table.files {
            thead { tr { th scope="col" { (c.t("dl-file")) } th.num scope="col" { (c.t("dl-size")) } } }
            tbody { @for (k, _, a) in all {
                tr {
                    td { a href=(a.browser_download_url) { (a.name) } small { (c.t(&format!("dl-kind-{}", k.id()))) } }
                    td.num { (c.size(a.size)) }
                }
            } }
        } }
        @let sums: Vec<_> = all.iter().filter_map(|(_, _, a)| Some((&a.name, files::checksum(a)?))).collect();
        @if !sums.is_empty() {
            details.fold {
                summary { (c.t("dl-check")) }
                p.small { (c.t("dl-check-about")) }
                ul.sums { @for (name, s) in sums { li { b { (name) } code { (s) } button.copy type="button" data-copy=(s) data-done=(c.t("dl-copied")) { (c.t("dl-copy")) } } } }
            }
        }
    }
}

const UBISOFT: &str = "https://www.ubisoft.com/en-gb/games/";
const GOG: &str = "https://www.gog.com/en/game/";

/// Where each game can be bought: the edition, the shop, its page.
fn sellers(game: &str) -> Vec<(&'static str, &'static str, String)> {
    const HE: &str = "History Edition";
    match game {
        "s1" => vec![(HE, "Ubisoft", format!("{UBISOFT}the-settlers-history-edition"))],
        "s2" => vec![("Gold Edition", "GOG", format!("{GOG}the_settlers_2_gold_edition")), (HE, "Ubisoft", format!("{UBISOFT}the-settlers-ii-veni-vidi-vici-history-edition"))],
        "s3" => vec![("Ultimate Collection", "GOG", format!("{GOG}the_settlers_3_ultimate_collection")), (HE, "Ubisoft", format!("{UBISOFT}the-settlers-iii-history-edition"))],
        "s4" => vec![("Gold Edition", "GOG", format!("{GOG}the_settlers_4_gold_edition")), (HE, "Ubisoft", format!("{UBISOFT}the-settlers-iv-history-edition"))],
        "wl" => vec![("Widelands", "widelands.org", "https://www.widelands.org/".into())],
        _ => vec![("Settlers Bundle", "GOG", format!("{GOG}settlers_bundle")), ("History Collection", "Ubisoft", format!("{UBISOFT}the-settlers-history-collection"))],
    }
}

fn shops(c: &Ctx) -> Markup {
    let row = |name: &str, game: &str| {
        html! {
            tr {
                th scope="row" { (name) }
                td { @for (i, (e, n, u)) in sellers(game).iter().enumerate() { @if i > 0 { " · " } a href=(u) rel="noopener" { (e) " (" (n) ")" } } }
            }
        }
    };
    html!(table.shops { tbody { @for (id, _) in GAMES { (row(c.t(id), id)) } (row(c.t("dl-all"), "")) } })
}

// ---- games -----------------------------------------------------------------------------------------------------------------------

pub fn state(id: &str) -> &'static str {
    match id {
        "s4" => "state-full",
        "s1" | "s2" | "s3" => "state-good",
        _ => "state-young",
    }
}

pub fn games(c: &Ctx) -> Page {
    let body = html! {
        (room("hall", c.t("gm-title"), &html!(p { (c.t("gm-lead")) }), &html!()))
        div.yard {
            div.banners { @for (id, slug) in GAMES {
                @let to = c.to(&format!("/games/{slug}"));
                article.banner class=(id) {
                    a.view href=(to) tabindex="-1" aria-hidden="true" { (picture(&format!("shot-{}", shots(id)[0]), "", "(min-width: 1100px) 520px, 92vw", "", true)) }
                    div {
                        h2 { a href=(to) { (c.t(id)) } }
                        p { (badge(c, id)) }
                        p { (c.t(&format!("{id}-line"))) }
                        p.tribes { (c.t(&format!("{id}-tribes"))) }
                    }
                }
            } }
            (sheet("", "", &html!(p { (c.rich("see-text")) })))
            (presets(c))
            (mixing(c))
            (add_on(c))
            (board("maps", c.t("maps-title"), &html! {
                p { (c.rich("maps-text")) }
                ul { @for k in ["maps-line", "maps-line2", "maps-line3"] { li { (c.rich(k)) } } }
                p.go { (plank(&c.to("/content"), c.t("nav-content"))) }
            }))
            (board("opponents", c.t("lab-title"), &html! {
                p { (c.rich("lab-text")) }
                ul { @for k in ["lab-line", "lab-line2", "lab-line3"] { li { (c.rich(k)) } } }
            }))
        }
    };
    found(c.t("gm-title"), c.t("gm-lead"), body)
}

fn mixing(c: &Ctx) -> Markup {
    board(
        "mixing",
        c.t("gm-mix"),
        &html! {
            p { (c.t("gm-mix-text")) }
            div.half {
                ul { @for s in c.lines("gm-mix-lines") { li { (s) } } }
                (shot(c, "settlers-3-beside-4", "(min-width: 1100px) 480px, 90vw"))
            }
        },
    )
}

/// The one place that speaks of Widelands, besides its own page.
fn add_on(c: &Ctx) -> Markup {
    board("add-on", c.t("gm-add-on"), &html!(p { (c.rich("gm-add-on-text")) } p { (c.rich("wl-on")) } p.go { (plank(&c.to(&format!("/games/{}", ADD_ON.1)), c.t("gm-add-on-more"))) }))
}

fn presets(c: &Ctx) -> Markup {
    board(
        "presets",
        c.t("gm-presets"),
        &html! {
            p { (c.rich("preset-text")) }
            ul { @for k in ["preset-plus", "preset-recommended"] { li { (c.rich(k)) } } }
            p { (c.t("preset-vanilla")) }
            p { (c.t("preset-more")) }
        },
    )
}

/// The pictures of a game, the one that shows it best first.
pub fn shots(id: &str) -> &'static [&'static str] {
    match id {
        "s1" => &["settlers-1", "campaigns"],
        "s2" => &["settlers-2", "settlers-2-iv", "split-screen"],
        "s3" => &["settlers-3", "mixed"],
        "s4" => &["town", "hd-town", "island", "hd", "campaign"],
        _ => &["widelands", "widelands-iv"],
    }
}

pub fn game(c: &Ctx, id: &str) -> Page {
    let k = |s: &str| format!("{id}-{s}");
    let not = c.lines(&k("not"));
    let all = shots(id);
    let body = html! {
        div.yard.of-game {
            header.title {
                h1 { (c.t(id)) }
                p { (c.t(&k("line"))) " " (badge(c, id)) }
            }
            section.gallery aria-label=(c.t("gm-look")) { @for (i, s) in all.iter().enumerate() {
                (shot(c, s, if i == 0 || (i == 1 && all.len() == 2) { "(min-width: 1180px) 1140px, 95vw" } else { "(min-width: 700px) 570px, 95vw" }))
            } }
            (board("works", c.t("gm-works"), &html! {
                p { (c.t(&format!("{}-text", state(id)))) }
                ul { @for s in c.lines(&k("works")) { li { (s) } } }
                @if !not.is_empty() { h3 { (c.t("gm-not")) } ul.not { @for s in not { li { (s) } } } }
            }))
            (board("edition", c.t(if id == "wl" { "gm-add-on" } else { "gm-edition" }), &html! {
                p { @if id == "wl" { (c.rich("wl-on")) } @else { (c.t("gm-edition-text")) } }
                p.go { @for (e, n, u) in sellers(id) { (plank(&u, &if id == "wl" { n.to_string() } else { format!("{e} ({n})") })) } }
                h3 { (c.t("gm-tribes")) }
                p { (c.t(&k("tribes"))) }
                @if SOURCES.iter().any(|s| s.games.iter().any(|g| g == id)) { p.go { (plank(&c.to(&format!("/content#g-{id}")), c.t("gm-more-maps"))) } }
            }))
            div.once { (home::get(c)) }
            nav.more aria-label=(c.t("gm-other")) { h2 { (c.t("gm-other")) } p.go { @for (o, slug) in GAMES.into_iter().filter(|g| g.0 != id) { (plank(&c.to(&format!("/games/{slug}")), c.t(o))) } } }
        }
    };
    found(c.t(id), format!("{}: {}", c.t(id), c.t(&k("line"))), body)
}

/// How far the engine is with a game.
pub fn badge(c: &Ctx, id: &str) -> Markup {
    html!(span class={ "badge " (state(id)) } { (c.t(state(id))) })
}

// ---- maps and more -----------------------------------------------------------------------------------------------------------------

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct Source {
    pub id: String,
    pub kind: String,
    pub games: Vec<String>,
    pub name: String,
    pub page: String,
    pub people: Vec<String>,
    pub more_people: bool,
    pub licence: String,
    pub one_press: bool,
    pub missions: Option<u64>,
    pub about: Texts,
    pub note: Texts,
}

/// Copied from the engine by `tools/sources.py`.
pub static SOURCES: LazyLock<Vec<Source>> = LazyLock::new(|| serde_json::from_str(include_str!("../../data/sources.json")).expect("data/sources.json can be read"));

pub fn content(c: &Ctx) -> Page {
    const KINDS: [&str; 4] = ["campaign", "maps", "pictures", "add-ons"];
    let choice = |name: &str, id: &str, text: &str, first: bool| html!(label { input type="radio" name=(name) value=(id) id=(format!("{name}-{id}")) checked[first]; span { (text) } });
    let body = html! {
        (room("stall", c.t("ct-title"), &html!(p { (c.t("ct-lead")) }), &html!()))
        div.yard {
            (board("how", c.t("ct-how"), &html!(ol.steps { @for s in c.lines("ct-how-steps") { li { (s) } } })))
            section.market {
                form.filters {
                    fieldset { legend { (c.t("ct-game")) } (choice("g", "all", c.t("ct-all"), true)) @for (id, _) in with_pages() { @if SOURCES.iter().any(|s| s.games.iter().any(|g| g == id)) { (choice("g", id, c.t(id), false)) } } }
                    fieldset { legend { (c.t("ct-kind")) } (choice("k", "all", c.t("ct-all"), true)) @for k in KINDS { (choice("k", k, c.t(&format!("ct-{}", if k == "campaign" { "campaign" } else { k })), false)) } }
                }
                ul.goods { @for k in KINDS { @for s in SOURCES.iter().filter(|s| s.kind == k) { (good(c, s)) } } }
                p.nothing { (c.t("ct-none")) }
            }
            p.fine { (c.rich("ct-you")) }
        }
    };
    found(c.t("ct-title"), c.t("ct-lead"), body)
}

fn good(c: &Ctx, s: &Source) -> Markup {
    let class = format!("good k-{} {}", s.kind, s.games.iter().map(|g| format!("g-{g}")).collect::<Vec<_>>().join(" "));
    html! {
        li class=(class) id=(s.id) {
            p.of { @for (i, g) in s.games.iter().enumerate() { @if i > 0 { ", " } (c.t(g)) } " · " (c.t(&format!("ct-{}", s.kind))) @if let Some(m) = s.missions { " · " (c.n("ct-missions", m)) } }
            h3 { (s.name) }
            p.who { @if s.people.is_empty() { (c.t("ct-unknown")) } @else { (c.f("by", &[("who", &s.people.join(", "))])) @if s.more_people { " " (c.t("and-others")) } } }
            p { (said(&s.about, c.l)) }
            @let note = said(&s.note, c.l);
            @if !note.is_empty() { p.note { (note) } }
            p.licence { @if s.licence.is_empty() || s.licence == "not-stated" { (c.t("ct-no-licence")) } @else { (c.f("ct-licence", &[("l", &s.licence)])) } @if s.one_press { " · " b { (c.t("ct-one-press")) } } }
            p.go { a.plank href=(s.page) rel="noopener" { (c.t("ct-page")) } }
        }
    }
}

// ---- news --------------------------------------------------------------------------------------------------------------------------

/// So many versions are told on the page of news, those before them with one line each.
const IN_FULL: usize = 5;

pub fn news(c: &Ctx) -> Page {
    let body = html! {
        (room("tower", c.t("nw-title"), &html!(p { (c.t("nw-lead")) }), &html!()))
        div.yard {
            @if c.data.news.is_empty() { (sheet("", "", &html!(p { (c.rich("nw-none")) }))) }
            @for (i, n) in c.data.news.iter().take(IN_FULL).enumerate() {
                (sheet(&format!("v{}", n.version), "", &html! {
                    h2 { a href=(c.to(&format!("/news/{}", n.version))) { (c.f("nw-version", &[("v", &n.version)])) } " " small { (c.date(&n.date)) @if i == 0 { " · " (c.t("nw-newest")) } } }
                    @if let Some((h, _, more)) = n.headline(c.l) { p.headline { (h) } @if !more.is_empty() { p.more-of { (more) } } }
                    (notes(c, n, if i == 0 { 8 } else { 4 }))
                }))
            }
            @if c.data.news.len() > IN_FULL { (sheet("older", c.t("nw-before"), &html!(ul.versions { @for n in &c.data.news[IN_FULL..] { li #(format!("v{}", n.version)) {
                a href=(c.to(&format!("/news/{}", n.version))) { (c.f("nw-version", &[("v", &n.version)])) } " " small { (c.date(&n.date)) }
                @if let Some((h, ..)) = n.headline(c.l) { p { (h) } }
            } } }))) }
            p.go { (plank(&c.to("/news.xml"), c.t("nw-feed"))) (plank(&format!("https://github.com/{}/releases", c.cfg.github), c.t("dl-github"))) }
        }
    };
    found(c.t("nw-title"), c.t("nw-lead"), body)
}

/// The lines of one version, not more than `max`.
fn notes(c: &Ctx, n: &crate::data::News, max: usize) -> Markup {
    let lines = n.lines(c.l);
    html! {
        @if lines.is_empty() { p { (c.t("nw-small")) } }
        // on the page of a version its news stand under the games they are about
        @let parts = if max == usize::MAX { n.by_game(c.l) } else { Vec::new() };
        @if parts.len() > 1 {
            @for (game, lines) in &parts {
                h3 { @if let Some(g) = game { (c.t(g)) } @else { "Wusel Engine" } }
                ul.notes { @for s in lines { li { (s) } } }
            }
        } @else {
            // (the line that gave the headline stands above; on the page of a version only if it is one line of several and
            // the headline is all it says)
            @let above = n.headline(c.l).filter(|h| max != usize::MAX || (h.2.is_empty() && lines.len() > 1)).map(|h| h.1);
            @let below: Vec<_> = lines.iter().enumerate().take(max).filter(|(i, _)| Some(*i) != above).collect();
            @if !below.is_empty() { ul.notes { @for (_, s) in below { li { (s) } } } }
        }
        @if lines.len() > max { p { a href=(c.to(&format!("/news/{}", n.version))) { "… " (c.n("lookout-more", (lines.len() - max) as u64)) } } }
        @if c.l != Lang::En && !n.words.contains_key(c.l.tag()) && !lines.is_empty() { p.small { (c.t("nw-english")) } }
    }
}

pub fn version(c: &Ctx, v: &str) -> Page {
    let Some(i) = c.data.news.iter().position(|n| n.version == v) else { return missing(c) };
    let n = &c.data.news[i];
    let title = c.f("nw-version", &[("v", v)]);
    let release = c.data.releases.iter().find(|r| r.version() == v);
    let body = html! {
        (room("tower", &title, &html!(p { (c.date(&n.date)) @if let Some((h, ..)) = n.headline(c.l) { " · " (h) } }), &html!()))
        div.yard {
            (sheet("", c.t("nav-news"), &notes(c, n, usize::MAX)))
            @if let Some(r) = release { @let all = files::all_of(r); @if !all.is_empty() {
                (sheet("files", c.t("nw-files"), &html! {
                    (file_table(c, &all.into_iter().map(|(k, a)| (k, r, a)).collect::<Vec<_>>()))
                    p.small { a href=(r.html_url) { "GitHub" } }
                }))
            } }
            p.go {
                @if i > 0 { (plank(&c.to(&format!("/news/{}", c.data.news[i - 1].version)), &format!("← {}: {}", c.t("nw-newer"), c.data.news[i - 1].version))) }
                @if let Some(o) = c.data.news.get(i + 1) { (plank(&c.to(&format!("/news/{}", o.version)), &format!("{}: {} →", c.t("nw-older"), o.version))) }
                (plank(&c.to("/news"), c.t("lookout-all")))
            }
        }
    };
    let about = n.lines(c.l).first().map_or_else(|| c.t("nw-lead").to_string(), |s| shorter(s, 200));
    found(format!("{title} ({})", c.date(&n.date)), about, body)
}

/// The news as an Atom feed.
pub fn feed(c: &Ctx) -> String {
    let at = |p: &str| format!("{}{}", c.cfg.url, c.to(p));
    let newest = c.data.releases.first().map_or("2026-01-01T00:00:00Z", |r| r.published_at.as_str());
    let m = html! {
        feed xmlns="http://www.w3.org/2005/Atom" xml:lang=(c.l.tag()) {
            title { "Wusel Engine: " (c.t("nw-title")) }
            subtitle { (c.t("tagline")) }
            id { (at("/news")) }
            link rel="self" type="application/atom+xml" href=(at("/news.xml")) {}
            link rel="alternate" type="text/html" href=(at("/news")) {}
            updated { (newest) }
            author { name { "Wusel Engine" } }
            @for n in c.data.news.iter().take(30) {
                @let when = c.data.releases.iter().find(|r| r.version() == n.version).map_or_else(|| format!("{}T00:00:00Z", n.date), |r| r.published_at.clone());
                entry {
                    title { (c.f("nw-version", &[("v", &n.version)])) @if let Some((h, ..)) = n.headline(c.l) { ": " (h) } }
                    id { (c.cfg.url) "/en/news/" (n.version) "#" (c.l.tag()) }
                    link rel="alternate" type="text/html" href=(at(&format!("/news/{}", n.version))) {}
                    updated { (when) }
                    content type="html" { (html!(ul { @for s in n.lines(c.l) { li { (s) } } }).into_string()) }
                }
            }
        }
    };
    format!("<?xml version=\"1.0\" encoding=\"utf-8\"?>\n{}", m.into_string())
}

// ---- thanks, privacy ------------------------------------------------------------------------------------------------------------------

pub fn thanks(c: &Ctx) -> Page {
    let list = |all: &[(&str, &str, &str)]| html!(ul.names { @for (n, u, k) in all { li { a href=(u) rel="noopener" { (n) } " " span { (c.t(k)) } } } });
    let body = html! {
        (room("terrace", c.t("th-title"), &html!(p { (c.t("th-lead")) }), &html!()))
        div.yard {
            (board("code", c.t("th-code"), &html! {
                (list(&[
                    ("Return to the Roots", "https://www.siedler25.org/", "th-rttr"),
                    ("JSettlers", "https://github.com/jsettlers/settlers-remake", "th-jsettlers"),
                    ("monoSettlers", "https://github.com/meue/monogameSettlers", "th-mono"),
                    ("Settlers.ts", "https://github.com/tomsoftware/Settlers.ts", "th-ts"),
                    ("Widelands", "https://www.widelands.org/", "th-widelands"),
                ]))
                p.small { a href={ "https://github.com/" (c.cfg.github) "/blob/main/NOTICE.md" } { "NOTICE.md" } }
            }))
            (board("learned", c.t("th-learned"), &list(&[
                ("Freeserf", "https://github.com/freeserf/freeserf", "th-freeserf"),
                ("Settlers United", "https://settlers-united.com/en/", "th-united"),
                ("Settlers 4 HD Patch", "https://settlers4-hd.com/", "th-hd"),
                ("Siedler IV Wiki", "https://docs.settlers-united.com/siedler-iv-wiki-de", "th-wiki"),
                ("PortMaster", "https://portmaster.games/", "th-portmaster"),
            ])))
            (board("everybody", c.t("th-everybody"), &html! {
                p { (c.rich("th-everybody-text")) }
                h3 { (c.t("th-games")) }
                p { (c.rich("th-games-text")) }
                p { (c.rich("th-forgot")) }
            }))
            (sheet("made", c.t("th-made"), &html!(p { (c.rich("th-made-text")) } p { (c.rich("th-site")) })))
        }
    };
    found(c.t("th-title"), c.t("th-lead"), body)
}

pub fn privacy(c: &Ctx) -> Page {
    let body = html! {
        (room("toolmaker", c.t("pv-title"), &html!(p { (c.t("pv-lead")) }), &html!()))
        div.yard { (sheet("", "", &html! {
            ul.plain { @for s in c.lines("pv-lines") { li { (s) } } }
            p { (c.rich("pv-game")) }
            p { (c.rich("pv-who")) }
        })) }
    };
    found(c.t("pv-title"), c.t("pv-lead"), body)
}

/// The page of our own little game (folder `game/`); it stands here once the game does.
pub fn little_game(c: &Ctx) -> Page {
    // (game/README.md says what the game wants to find)
    let body = html! {
        link rel="stylesheet" href=(url("play.css"));
        script defer src=(url("play.js")) {}
        div.playing {
            h1 { (c.t("play-title")) }
            p.toy { (c.t("play-text")) }
            div.wg data-game data-land=(url("play-land.avif")) data-land2=(url("play-land.webp")) data-atlas=(url("play-atlas.avif")) data-atlas2=(url("play-atlas.webp")) data-get=(c.to("/download")) {
                picture {
                    source media="(min-aspect-ratio: 1/1)" type="image/avif" srcset=(url("play-still-wide.avif"));
                    source media="(min-aspect-ratio: 1/1)" srcset=(url("play-still-wide.webp"));
                    source type="image/avif" srcset=(url("play-still.avif"));
                    img src=(url("play-still.webp")) alt=(c.t("play-still")) fetchpriority="high";
                }
            }
            noscript { p.strip { (c.t("play-nojs")) } }
            div.yard { (board("how", c.t("play-go"), &html!(p { (c.t("play-how")) } p.small { (c.t("play-own")) }))) }
        }
    };
    found(c.t("play-title"), c.t("play-text"), body)
}
