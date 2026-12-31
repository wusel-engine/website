// SPDX-License-Identifier: GPL-3.0-or-later
//! The first page, five parts and nothing else: what this is and how to get it, the games, pictures, what is special, news.

use maud::{Markup, html};

use super::*;
use crate::files::{self, Kind};
use crate::route::GAMES;

/// The pictures below the games, the first one large.
const PICTURES: [&str; 5] = ["settlers-3-beside-4", "hd-town", "split-screen", "two-styles", "map-editor"];
/// The games, those that are furthest first.
const ORDER: [&str; 4] = ["s4", "s3", "s2", "s1"];

pub fn page(c: &Ctx) -> Page {
    let body = html! {
        (hero(c))
        div.yard.front {
            section #games {
                h2 { (c.t("games-title")) }
                ul.cards { @for id in ORDER { (card(c, id)) } }
                p.after { a href=(c.to("/games")) { (c.t("games-all")) } }
            }
            section #look {
                h2 { (c.t("see-title")) }
                p.under { (c.t("see-more")) }
                div.gallery { @for (i, s) in PICTURES.into_iter().enumerate() {
                    (shot(c, s, if i == 0 { "(min-width: 1180px) 1140px, 95vw" } else { "(min-width: 700px) 570px, 95vw" }))
                } }
            }
            section #why {
                h2 { (c.t("why-title")) }
                ul.points { @for (title, text, to) in [("preset-title", "why-presets", "/games#presets"), ("why-mix-title", "why-mix", "/games#mixing"), ("maps-title", "why-maps", "/games#maps"), ("inn-title", "why-together", if c.on("watch") { "/watch" } else { "/games" })] {
                    li { h3 { a href=(c.to(to)) { (c.t(title)) } } p { (c.rich(text)) } }
                } }
            }
            section #news { h2 { (c.t("lookout-title")) } (latest(c)) }
        }
    };
    Page { status: 200, head: Head { title: c.t("home-title").into(), about: c.t("tagline").into(), hidden: false }, body }
}

/// The name, one sentence, the right file, and what one needs besides.
fn hero(c: &Ctx) -> Markup {
    html! {
        div.hero {
            (scene("hero-wide", "", "100vw", "Wusel Engine"))
            div.claim {
                h1 { (c.t("home-claim")) }
                p.one { (c.t("home-lead")) }
                (get(c))
                p.need { (c.rich("need-games")) }
                div data-live="now" { (play::now(c)) }
            }
        }
    }
}

fn card(c: &Ctx, id: &str) -> Markup {
    let slug = GAMES.iter().find(|g| g.0 == id).map_or("", |g| g.1);
    html! {
        li.card {
            (picture(&format!("shot-{}", info::shots(id)[0]), "", "(min-width: 1180px) 570px, (min-width: 700px) 48vw, 95vw", "", true))
            div {
                h3 { a href=(c.to(&format!("/games/{slug}"))) { (c.t(id)) } }
                (info::badge(c, id))
                p { (c.t(&format!("{id}-line"))) }
            }
        }
    }
}

/// The systems, as in the keys of the words and the parts of the page of files.
const SYSTEMS: [&str; 5] = ["windows", "linux", "deck", "macos", "android"];

/// The right file for this visitor, beside it the other ones.
pub fn get(c: &Ctx) -> Markup {
    let (way, kinds): (&str, &[Kind]) = match c.os {
        Os::Windows => ("windows", &[Kind::Online, Kind::Setup, Kind::Windows]),
        Os::Linux => ("linux", &[Kind::Linux, Kind::AppImage]),
        Os::Mac => ("macos", &[Kind::Mac]),
        Os::Android => ("android", &[Kind::Android]),
        Os::Ios | Os::Unknown => ("", &[]),
    };
    let mut files = kinds.iter().filter_map(|k| files::newest(c.data, *k).map(|(r, a)| (*k, r, a)));
    let first = files.next();
    let rest: Vec<_> = files.collect();
    let os = |w: &str| c.t(&format!("os-{w}"));
    html! {
        div.getting {
            div.pick {
                @match first {
                    Some((k, r, a)) => {
                        @let name = c.t(&format!("file-{}", k.id()));
                        // the small setup fetches the rest itself: its own size would only mislead
                        (red(&files::address(c.data, r, a), Some(way), &c.f("get-for", &[("os", os(way))]), &if k == Kind::Online { format!("{name} · {}", c.t("file-online-does")) } else { format!("{name} · {}", c.size(a.size)) }))
                    }
                    None => (red(&c.to("/download"), None, if c.os == Os::Ios { c.t("get-phone") } else { c.t("get-any") }, "")),
                }
                details.drop.others {
                    summary { (c.t(if rest.is_empty() { "get-systems" } else { "get-more" })) }
                    ul {
                        @for (k, r, a) in &rest { li { a href=(files::address(c.data, r, a)) { (c.t(&format!("file-{}", k.id()))) " " small { (c.size(a.size)) } } } }
                        @if !rest.is_empty() { li.head { (c.t("get-systems")) } }
                        @for w in SYSTEMS.into_iter().filter(|w| *w != way) { li { a href=(c.to(&format!("/download#{}", if w == "deck" { "linux" } else { w }))) { (os(w)) } } }
                    }
                }
            }
            @if c.os == Os::Ios { p.sorry { (c.t("get-ios")) } }
            // (not every release has a file for every system; the small setup counts its own versions and loads the newest engine)
            @if let Some((k, r, _)) = first && k != Kind::Online && c.data.releases.iter().find(|r| !r.prerelease).is_some_and(|n| n.tag_name != r.tag_name) {
                p.sorry { (c.f("get-older", &[("os", os(way)), ("v", r.version())])) }
            }
            @if c.os == Os::Windows && first.is_some() { p.warns { (c.rich("get-warns")) } }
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
            p.after {
                @if lines.len() > 3 { a href=(c.to(&format!("/news/{}", n.version))) { "… " (c.n("lookout-more", lines.len() as u64 - 3)) } " · " }
                a href=(c.to("/news")) { (c.t("lookout-all")) }
            }
        }
    }
}
