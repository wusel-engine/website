// SPDX-License-Identifier: GPL-3.0-or-later
//! The first page: the building site on top, the road through the village, the coast at the end.

use maud::{Markup, html};

use super::*;
use crate::assets::widths;
use crate::files::{self, Kind};
use crate::route::GAMES;

/// The pictures on the easel, the first one lies there at the beginning.
const PICTURES: [&str; 9] = ["town", "two-games", "settlers-3", "two-styles", "hd", "split-screen", "sketch", "map-editor", "campaigns"];

pub fn page(c: &Ctx) -> Page {
    let body = html! {
        (hero(c))
        div.village {
            div.road aria-hidden="true" {}
            div.walkers aria-hidden="true" data-walkers {}
            (easel(c))
            (place("castle", "left", board("games", c.t("games-title"), &castle(c))))
            (place("smithy", "right", board("presets", c.t("preset-title"), &html! {
                p { (c.rich("preset-text")) }
                ul { @for k in ["preset-plus", "preset-recommended"] { li { (c.rich(k)) } } }
                p { (c.t("preset-vanilla")) }
                p { (c.t("preset-more")) }
            })))
            (place("table", "left", board("maps", c.t("maps-title"), &html! {
                p { (c.rich("maps-text")) }
                ul { @for k in ["maps-line", "maps-line2", "maps-line3"] { li { (c.rich(k)) } } }
            })))
            @if c.on("play") { (clearing(c)) }
            (place("lab", "right", board("opponents", c.t("lab-title"), &html! {
                p { (c.rich("lab-text")) }
                ul { @for k in ["lab-line", "lab-line2", "lab-line3"] { li { (c.rich(k)) } } }
            })))
            (place("inn", "left", board("together", c.t("inn-title"), &html! {
                p { (c.rich("inn-text")) }
                @if c.on("watch") {
                    h3 { (c.t("inn-now")) }
                    div data-live="rooms/few" { (play::open_rooms(c, 3)) }
                    p.go { (plank(&c.to("/watch"), c.t("inn-all"))) }
                }
                @if !c.cfg.discord.is_empty() {
                    p { (c.t("inn-discord")) }
                    p.go { (plank(&c.cfg.discord, c.t("inn-discord-go"))) }
                }
            })))
            @if c.on("ladder") {
                (place("arena", "right", board("arena", c.t("arena-title"), &html! {
                    p { (c.rich(if c.cfg.soon("ranked") { "arena-text-soon" } else { "arena-text" })) }
                    div data-live="top" { (play::top(c)) }
                    @if c.data.tournaments.is_empty() { p { (c.t("arena-soon")) } }
                    p.go {
                        (plank(&c.to("/ladder"), c.t("arena-ladder")))
                        @if c.on("tournaments") && !c.data.tournaments.is_empty() { (plank(&c.to("/tournaments"), c.t("arena-tournaments"))) }
                    }
                })))
            }
            @if c.on("achievements") {
                (place("monument", "left", board("honours", c.t("honour-title"), &html! {
                    p { (c.rich("honour-text")) }
                    ul.shelf { @for a in c.data.achievements.iter().filter(|a| !a.hidden).take(8) {
                        li { img src=(play::icon(a)) width="72" height="72" loading="lazy" alt=(crate::data::said(&a.name, c.l)) title=(crate::data::said(&a.name, c.l)); }
                    } }
                    p.go { (plank(&c.to("/achievements"), c.t("honour-all"))) }
                })))
            }
            (place("stall", "right", board("content", c.t("stall-title"), &html! {
                p { (c.rich("stall-text")) }
                p.quiet { (c.f("stall-count", &[("n", &info::SOURCES.len().to_string())])) }
                p.go { (plank(&c.to("/content"), c.t("stall-all"))) }
            })))
            (place("lookout", "left", board("news", c.t("lookout-title"), &html! {
                p { (c.rich("lookout-text")) }
                (latest(c))
                p.go { (plank(&c.to("/news"), c.t("lookout-all"))) }
            })))
            section.aboard {
                h2 { (c.t("coast-title")) }
                p { (c.t("coast-text")) }
                (get(c))
            }
        }
    };
    Page { status: 200, head: Head { title: c.t("home-title").into(), about: c.t("tagline").into(), hidden: false }, body }
}

/// The building site with the name, and at once what this is and how to get it.
fn hero(c: &Ctx) -> Markup {
    html! {
        div.hero {
            (scene("hero-wide", "wide", "100vw", "Wusel Engine"))
            (scene("hero-tall", "phone", "100vw", ""))
            img.sign src=(url("logo.webp")) alt="Wusel Engine" width="708" height="423";
            div.claim {
                h1 { (c.t("home-claim")) }
                p { (c.t("home-lead")) }
                p.need { (c.rich("need-games")) }
                (get(c))
                @if let Some(r) = c.data.releases.first() {
                    p.newest {
                        a href=(c.to(&format!("/news/{}", r.version()))) {
                            b { (c.t("news-new")) } " " (c.f("get-version", &[("v", r.version()), ("date", &c.date(r.date()))]))
                        }
                    }
                }
            }
        }
    }
}

/// The right file for this visitor.
pub fn get(c: &Ctx) -> Markup {
    let kinds: &[Kind] = match c.os {
        Os::Windows => &[Kind::Online, Kind::Setup, Kind::Windows],
        Os::Linux => &[Kind::Linux],
        Os::Mac => &[Kind::Mac],
        Os::Android => &[Kind::Android],
        Os::Ios | Os::Unknown => &[],
    };
    let way = match c.os {
        Os::Windows => "windows",
        Os::Linux => "linux",
        Os::Mac => "macos",
        Os::Android => "android",
        Os::Ios | Os::Unknown => "",
    };
    let file = kinds.iter().find_map(|k| files::newest(c.data, *k));
    html! {
        div.getting {
            @match file {
                Some((r, a)) => {
                    (red(&a.browser_download_url, Some(way), &c.f("get-for", &[("os", c.t(&format!("os-{way}")))]), &c.size(a.size)))
                    // (not every release has a file for every system)
                    @if c.data.releases.iter().find(|r| !r.prerelease).is_some_and(|n| n.tag_name != r.tag_name) {
                        p.sorry { (c.f("get-older", &[("os", c.t(&format!("os-{way}"))), ("v", r.version())])) }
                    }
                }
                None => {
                    @if c.os == Os::Ios { p.sorry { (c.t("get-ios")) } }
                    (red(&c.to("/download"), None, if c.os == Os::Ios { c.t("get-phone") } else { c.t("get-any") }, ""))
                }
            }
            a.others href=(c.to("/download")) { (c.t("get-others")) }
        }
    }
}

/// A house beside the road with its board on the other side.
fn place(house: &str, side: &str, board: Markup) -> Markup {
    html! {
        div class={ "place " (side) } {
            div.house { (scene(&format!("house-{house}"), "", "(min-width: 1100px) 50vw, 100vw", "")) }
            (board)
        }
    }
}

fn easel(c: &Ctx) -> Markup {
    let shots: Vec<_> = PICTURES.into_iter().filter(|p| !widths(&format!("shot-{p}")).is_empty()).collect();
    html! {
        div.place.right.showing {
            div.house.easel {
                (scene("house-easel", "", "(min-width: 1100px) 50vw, 100vw", ""))
                a.canvas href=(widths(&format!("shot-{}", shots[0])).last().unwrap().url) data-canvas {
                    (picture(&format!("shot-{}", shots[0]), "", "(min-width: 1100px) 26vw, 52vw", c.t(&format!("shot-{}", shots[0])), true))
                }
            }
            (board("look", c.t("see-title"), &html! {
                p { (c.rich("see-text")) " " (c.t("see-more")) }
                ul.thumbs data-gallery {
                    @for (i, s) in shots.iter().enumerate() {
                        @let w = widths(&format!("shot-{s}"));
                        @let set = w.iter().map(|f| format!("{} {}w", f.url, f.width)).collect::<Vec<_>>().join(", ");
                        li { a href=(w.last().unwrap().url) data-set=(set) aria-current=[(i == 0).then_some("true")] {
                            img src=(w[0].url) width="168" height="95" loading="lazy" alt=(c.t(&format!("shot-{s}")));
                        } }
                    }
                }
                p.caption aria-live="polite" data-caption { (c.t(&format!("shot-{}", shots[0]))) }
            }))
        }
    }
}

fn castle(c: &Ctx) -> Markup {
    html! {
        p { (c.rich("games-text")) }
        ul.five { @for (id, slug) in GAMES {
            li { a href=(c.to(&format!("/games/{slug}"))) {
                b { (c.t(id)) }
                span { (c.t(&format!("{id}-line"))) }
            } }
        } }
        p.go { (plank(&c.to("/games"), c.t("games-all"))) }
    }
}

/// Our own little game has a clearing in the wood.
fn clearing(c: &Ctx) -> Markup {
    html! {
        section.clearing #play {
            h2 { (c.t("play-title")) }
            p { (c.t("play-text")) }
            a.island href=(c.to("/play")) tabindex="-1" aria-hidden="true" {
                picture {
                    source type="image/avif" srcset=(url("play-still.avif"));
                    img src=(url("play-still.webp")) width="640" height="940" alt="" loading="lazy" decoding="async";
                }
            }
            (red(&c.to("/play"), None, c.t("play-go"), ""))
        }
    }
}

/// The beginning of the newest notes.
fn latest(c: &Ctx) -> Markup {
    let Some(n) = c.data.news.first() else { return html!(p { (c.rich("nw-none")) }) };
    let lines = n.lines(c.l);
    html! {
        article.latest {
            h3 { a href=(c.to(&format!("/news/{}", n.version))) { (c.f("nw-version", &[("v", &n.version)])) } " " small { (c.date(&n.date)) } }
            ul { @for s in lines.iter().take(3) { li { (info::shorter(s, 150)) } } }
            @if lines.len() > 3 { p { a href=(c.to(&format!("/news/{}", n.version))) { "… " (c.n("lookout-more", lines.len() as u64 - 3)) } } }
        }
    }
}
