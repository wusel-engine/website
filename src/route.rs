// SPDX-License-Identifier: GPL-3.0-or-later
//! The addresses of the site, without the language in front.

use crate::data::valid_name;

#[derive(Clone, PartialEq, Eq, Hash, Debug)]
pub enum Route {
    Home,
    Download,
    Games,
    Game(&'static str),
    Content,
    News,
    Version(String),
    Ladder(Option<String>, Option<String>),
    Achievements,
    Players,
    Player(String),
    Tournaments,
    Tournament(String),
    Watch,
    Replays,
    Replay(String),
    Play,
    Thanks,
    Privacy,
    Missing,
}

pub const GAMES: [(&str, &str); 4] = [("s1", "settlers-1"), ("s2", "settlers-2"), ("s3", "settlers-3"), ("s4", "settlers-4")];
/// Widelands is an add-on, as in the engine: it has its page, and one place on the page of the games leads there.
pub const ADD_ON: (&str, &str) = ("wl", "widelands");

/// The games and the add-on: everything that has a page of its own.
pub fn with_pages() -> impl Iterator<Item = (&'static str, &'static str)> {
    GAMES.into_iter().chain([ADD_ON])
}

/// Names from outside (versions, numbers of tournaments and replays) are short and plain, or they are none.
fn plain(s: &str) -> Option<String> {
    ((1..=64).contains(&s.len()) && s.bytes().all(|b| b.is_ascii_alphanumeric() || b"-_.".contains(&b)) && !s.starts_with('.')).then(|| s.to_string())
}

impl Route {
    pub fn parse(path: &str) -> Option<Route> {
        let p: Vec<&str> = path.trim_matches('/').split('/').collect();
        Some(match p[..] {
            [""] => Route::Home,
            ["download"] => Route::Download,
            ["games"] => Route::Games,
            ["games", g] => Route::Game(with_pages().find(|x| x.1 == g)?.0),
            ["content"] => Route::Content,
            ["news"] => Route::News,
            ["news", v] => Route::Version(plain(v)?),
            ["ladder"] => Route::Ladder(None, None),
            ["ladder", q] => Route::Ladder(Some(plain(q)?), None),
            ["ladder", q, s] => Route::Ladder(Some(plain(q)?), Some(plain(s)?)),
            ["achievements"] => Route::Achievements,
            ["players"] => Route::Players,
            ["players", n] if valid_name(n) => Route::Player(n.to_string()),
            ["tournaments"] => Route::Tournaments,
            ["tournaments", t] => Route::Tournament(plain(t)?),
            ["watch"] => Route::Watch,
            ["replays"] => Route::Replays,
            ["replays", r] => Route::Replay(plain(r)?),
            ["play"] => Route::Play,
            ["thanks"] => Route::Thanks,
            ["privacy"] => Route::Privacy,
            _ => return None,
        })
    }

    pub fn path(&self) -> String {
        match self {
            Route::Home | Route::Missing => "/".into(),
            Route::Download => "/download".into(),
            Route::Games => "/games".into(),
            Route::Game(g) => format!("/games/{}", with_pages().find(|x| x.0 == *g).unwrap().1),
            Route::Content => "/content".into(),
            Route::News => "/news".into(),
            Route::Version(v) => format!("/news/{v}"),
            Route::Ladder(Some(q), Some(s)) => format!("/ladder/{q}/{s}"),
            Route::Ladder(Some(q), None) => format!("/ladder/{q}"),
            Route::Ladder(..) => "/ladder".into(),
            Route::Achievements => "/achievements".into(),
            Route::Players => "/players".into(),
            Route::Player(n) => format!("/players/{n}"),
            Route::Tournaments => "/tournaments".into(),
            Route::Tournament(t) => format!("/tournaments/{t}"),
            Route::Watch => "/watch".into(),
            Route::Replays => "/replays".into(),
            Route::Replay(r) => format!("/replays/{r}"),
            Route::Play => "/play".into(),
            Route::Thanks => "/thanks".into(),
            Route::Privacy => "/privacy".into(),
        }
    }

    /// The part of the site it belongs to: that part can be switched off in `site.toml`.
    pub fn part(&self) -> &'static str {
        match self {
            Route::Ladder(..) => "ladder",
            Route::Achievements => "achievements",
            Route::Players | Route::Player(_) => "players",
            Route::Tournaments | Route::Tournament(_) => "tournaments",
            Route::Watch => "watch",
            Route::Replays | Route::Replay(_) => "replays",
            Route::Play => "play",
            _ => "",
        }
    }
}

/// What a visitor's computer runs, as far as it says so.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)]
pub enum Os {
    Windows,
    Linux,
    Mac,
    Android,
    Ios,
    Unknown,
}

#[cfg(test)]
pub const SYSTEMS: [Os; 6] = [Os::Windows, Os::Linux, Os::Mac, Os::Android, Os::Ios, Os::Unknown];

impl Os {
    pub fn of(agent: &str) -> Os {
        let has = |s: &str| agent.contains(s);
        if has("Android") {
            Os::Android
        } else if has("iPhone") || has("iPad") || has("iPod") {
            Os::Ios
        } else if has("Windows") {
            Os::Windows
        } else if has("Macintosh") {
            Os::Mac
        } else if has("Linux") && !has("CrOS") {
            Os::Linux
        } else {
            Os::Unknown
        }
    }
}
