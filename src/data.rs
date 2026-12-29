// SPDX-License-Identifier: GPL-3.0-or-later
//! What the site knows about the world: everything is fetched in the background (`poll.rs`), kept in one piece in memory and
//! written to the disk, so that neither a restart nor an outage of Warpzone empties a page.
//!
//! Unknown fields are ignored and missing ones are empty: Warpzone and GitHub may grow without breaking the site.

use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};

use crate::words::Lang;

pub type Texts = BTreeMap<String, String>;

/// A text of Warpzone in this language, else in English.
pub fn said(t: &Texts, l: Lang) -> &str {
    t.get(l.tag()).or_else(|| t.get("en")).map_or("", String::as_str)
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Data {
    /// Releases on GitHub, newest first.
    pub releases: Vec<Release>,
    /// The newest release of the small setup, which has a repository of its own.
    pub setup: Option<Release>,
    /// Release notes in all languages, newest first (`whats-new.json` of the newest release).
    pub news: Vec<News>,
    /// The build for Warpzone's launcher.
    pub warpzone_build: Option<String>,
    pub features: BTreeSet<String>,
    pub achievements: Vec<Achievement>,
    pub queues: Vec<Queue>,
    pub earned: Earned,
    /// `queue/season` → standings.
    pub ladders: BTreeMap<String, Standings>,
    pub rooms: Vec<Room>,
    /// When people were last seen together in a room, to ten minutes (Unix time; 0: never yet).
    pub played: i64,
    pub replays: Vec<Replay>,
    pub tournaments: Vec<Tournament>,
    pub leaders: Vec<Leader>,
    /// By name in small letters.
    pub players: BTreeMap<String, Player>,
    /// When each source answered last (Unix time).
    pub heard: BTreeMap<String, i64>,
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Release {
    pub tag_name: String,
    pub html_url: String,
    pub published_at: String,
    pub draft: bool,
    pub prerelease: bool,
    pub body: Option<String>,
    pub assets: Vec<Asset>,
}

impl Release {
    pub fn version(&self) -> &str {
        self.tag_name.trim_start_matches('v')
    }
    pub fn date(&self) -> &str {
        self.published_at.get(..10).unwrap_or("")
    }
    /// For everybody. The engine's test versions are for those who chose them in its options: nothing here leads to one.
    pub fn finished(&self) -> bool {
        !self.draft && !self.prerelease
    }
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Asset {
    pub name: String,
    pub size: u64,
    pub digest: Option<String>,
    pub browser_download_url: String,
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct News {
    pub version: String,
    pub date: String,
    pub text: String,
    pub words: Texts,
}

/// The order of the parts of a version's news; what is about everything comes before them.
const PARTS: [&str; 5] = ["s4", "s3", "s2", "s1", "wl"];

/// The game a line of the notes is about, and the line as it reads below a heading with this name. A line about several
/// games or none is about the program as a whole. (The engine's page of news does the same: `telling.rs` there.)
fn about(line: &str) -> (Option<&'static str>, String) {
    const CHINESE: &str = "工人物语";
    const ROMAN: [(&str, &str); 4] = [("I", "s1"), ("II", "s2"), ("III", "s3"), ("IV", "s4")];
    let whole = || (None, line.to_string());
    let Some((front, rest)) = line.split_once([':', '：']) else { return whole() };
    let settlers = ["Settlers", "Siedler", CHINESE].iter().any(|n| front.contains(n));
    if !settlers && !front.contains("Widelands") {
        return whole();
    }
    let (mut games, mut more) = (Vec::new(), false);
    // digits without a space before them, as in "工人物语4", are words of their own
    let spaced: String = front.replace(CHINESE, " ").chars().flat_map(|c| if ('1'..='4').contains(&c) { vec![' ', c, ' '] } else { vec![c] }).collect();
    for word in spaced.split(|c: char| c.is_whitespace() || "《》,.„“”\"()（），、".contains(c)).filter(|w| !w.is_empty()) {
        let digit = word.parse::<usize>().ok().and_then(|n| ROMAN.get(n.wrapping_sub(1)));
        match ROMAN.iter().find(|r| r.0 == word).or(digit) {
            Some(r) if settlers => games.push(r.1),
            _ if word == "Widelands" => games.push("wl"),
            _ if ["The", "Die", "Settlers", "Siedler"].contains(&word) => {}
            _ => more = true,
        }
    }
    games.dedup();
    match games[..] {
        // (what stands beside the name, such as "on Windows", belongs to what is told)
        [game] if more => (Some(game), line.to_string()),
        [game] => {
            let mut rest = rest.trim_start().chars();
            (Some(game), rest.next().map(|c| c.to_uppercase().chain(rest).collect()).unwrap_or_default())
        }
        _ => whole(),
    }
}

/// How long a text looks: a Chinese sign is as wide as two letters.
fn wide(s: &str) -> usize {
    s.chars().map(|c| if c as u32 > 0x2e7f { 2 } else { 1 }).sum()
}

/// A beginning such as "The Settlers I and II, and Widelands" or "Windows" says what a line is about and tells nothing by itself.
fn only_names(front: &str) -> bool {
    const NAMES: [&str; 23] = ["the", "settlers", "widelands", "i", "ii", "iii", "iv", "and", "or", "in", "on", "with", "windows", "linux", "macos", "android", "ios", "warpzone", "build", "phones", "tablets", "network", "matches"];
    front.split(|c: char| !c.is_alphanumeric()).filter(|w| !w.is_empty()).all(|w| NAMES.contains(&w.to_lowercase().as_str()))
}

/// The beginning of a line of the notes that can stand alone: its first sentence, without what a bracket adds at the end.
/// A colon ends it too if at least `colon` wide words stand before it. Nothing is ever cut within quotes or brackets.
fn beginning(line: &str, colon: Option<usize>) -> &str {
    let mut open: Vec<char> = Vec::new();
    let mut bracket = None;
    for (i, c) in line.char_indices() {
        let (before, after) = (&line[..i], &line[i + c.len_utf8()..]);
        // (German „so“, Polish „so”)
        if open.last() == Some(&c) || (c == '”' && open.last() == Some(&'“')) {
            open.pop();
            continue;
        }
        let end = match c {
            '(' => ')',
            '（' => '）',
            '„' => '“',
            '“' => '”',
            '«' => '»',
            '「' => '」',
            '《' => '》',
            '"' => '"',
            _ => '\0',
        };
        if end != '\0' {
            if open.is_empty() && "(（".contains(c) {
                bracket = Some(i);
            }
            open.push(end);
            continue;
        }
        if !open.is_empty() {
            continue;
        }
        // (a dot within "0.6 MB" or after "z. B." ends nothing)
        let word = before.rsplit(' ').next().unwrap_or_default().chars().count();
        let ends = match c {
            '.' | '!' | '?' => (after.is_empty() || after.starts_with(' ')) && word > 2,
            ';' | '。' | '；' | '！' | '？' => true,
            ':' | '：' => colon.is_some_and(|n| wide(before.trim_end()) >= n),
            _ => false,
        };
        if ends {
            return without(before, bracket);
        }
    }
    without(line, bracket)
}

/// A sentence without the bracket it ends with.
fn without(s: &str, bracket: Option<usize>) -> &str {
    let s = s.trim_end();
    match bracket {
        Some(b) if s.ends_with([')', '）']) && !s[b..].trim_end_matches([')', '）']).contains([')', '）']) && b > 0 => s[..b].trim_end(),
        _ => s,
    }
}

/// What follows a beginning, as a text of its own: "(only on Windows)." becomes "Only on Windows".
fn after(rest: &str) -> String {
    let rest = rest.trim().trim_start_matches([' ', '.', ':', ';', '!', '?', '。', '：', '；', '！', '？']);
    let inside = rest.trim_end_matches(['.', '。']).strip_prefix(['(', '（']).and_then(|s| s.strip_suffix([')', '）'])).filter(|s| !s.contains(['(', ')', '（', '）']));
    let mut rest = inside.unwrap_or(rest).chars();
    rest.next().map(|c| c.to_uppercase().chain(rest).collect()).unwrap_or_default()
}

impl News {
    /// One short line that says what this version brings: the shortest beginning among its first lines, in its own words.
    /// The English notes choose the line, so that every language has the same one. `None` if nothing there is short enough.
    /// With it comes the number of that line and what else the line says, so that nobody has to say the same twice.
    pub fn headline(&self, l: Lang) -> Option<(String, usize, String)> {
        const FIRST: usize = 5;
        const LONGEST: usize = 120;
        let (lines, english) = (self.lines(l), self.lines(Lang::En));
        let same = lines.len() == english.len();
        let from = if same { &english } else { &lines };
        let colon = |s: &str| match beginning(s, Some(32)) {
            b if same && b.len() < beginning(s, None).len() && !only_names(b) => Some(32),
            _ => None,
        };
        let (at, line) = from.iter().take(FIRST).enumerate().min_by_key(|(_, s)| wide(beginning(s, colon(s))))?;
        // a translation is cut where the English line is; its words may be shorter
        let how = if l == Lang::En { colon(line) } else { colon(line).map(|_| 20) };
        let text = beginning(lines[at], how);
        (!text.is_empty() && wide(text) <= LONGEST).then(|| (text.to_string(), at, after(&lines[at][text.len()..])))
    }

    /// The lines by the game they are about, those about everything first (`None`). One part alone keeps its lines as they are.
    pub fn by_game(&self, l: Lang) -> Vec<(Option<&'static str>, Vec<String>)> {
        let lines = self.lines(l);
        let of: Vec<_> = lines.iter().map(|s| about(s)).collect();
        let part = |g: Option<&'static str>| (g, of.iter().filter(|o| o.0 == g).map(|o| o.1.clone()).collect::<Vec<_>>());
        let mut all: Vec<_> = std::iter::once(None).chain(PARTS.map(Some)).map(part).filter(|p| !p.1.is_empty()).collect();
        if let [one] = &mut all[..] {
            *one = (None, lines.iter().map(|s| s.to_string()).collect());
        }
        all
    }

    /// The lines in this language, without their dashes; lines that are no news (comments, notes about macOS) are left out.
    pub fn lines(&self, l: Lang) -> Vec<&str> {
        let t = self.words.get(l.tag()).unwrap_or(&self.text);
        t.lines().filter_map(|s| s.trim().strip_prefix("- ").or_else(|| s.trim().strip_prefix("* "))).map(str::trim).filter(|s| !s.is_empty()).collect()
    }
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Achievement {
    pub id: String,
    #[serde(deserialize_with = "texts")]
    pub name: Texts,
    #[serde(deserialize_with = "texts")]
    pub description: Texts,
    pub points: u32,
    pub hidden: bool,
    pub goal: Option<u64>,
    pub series: Option<String>,
}

/// A text, or one for each language.
fn texts<'de, D: serde::Deserializer<'de>>(d: D) -> Result<Texts, D::Error> {
    #[derive(Deserialize)]
    #[serde(untagged)]
    enum Either {
        Map(Texts),
        One(String),
    }
    Ok(match Either::deserialize(d)? {
        Either::Map(m) => m,
        Either::One(s) => Texts::from([("en".into(), s)]),
    })
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Queue {
    pub id: String,
    pub title: String,
    pub title_i18n: Texts,
}

impl Queue {
    pub fn name(&self, l: Lang) -> &str {
        match said(&self.title_i18n, l) {
            "" if self.title.is_empty() => &self.id,
            "" => &self.title,
            s => s,
        }
    }
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Earned {
    pub players: u64,
    pub earned: BTreeMap<String, u64>,
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Standings {
    pub queue: String,
    pub season: String,
    pub current_season: String,
    pub seasons: Vec<String>,
    pub standings: Vec<Standing>,
    pub placing: u64,
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Standing {
    pub rank: u64,
    pub username: String,
    pub rating: i64,
    pub games: u64,
    pub wins: u64,
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Room {
    pub id: String,
    pub name: String,
    pub host: String,
    pub players: u64,
    pub max_players: u64,
    pub entry: String,
    pub audience: Audience,
    pub ranked: bool,
    pub game_version: String,
    pub metadata: BTreeMap<String, String>,
    pub members: Vec<String>,
    pub local_players: Vec<String>,
    pub created: i64,
    pub spectators: String,
    pub spectator_delay_s: u64,
    pub spectator_count: u64,
}

impl Data {
    /// When a match was last played, as far as anybody can know it from outside.
    pub fn last_played(&self) -> Option<i64> {
        self.replays.iter().map(|r| r.created).chain([self.played]).max().filter(|t| *t > 0)
    }
}

impl Room {
    pub fn can_watch(&self) -> bool {
        self.spectators == "everyone"
    }
    pub fn can_join(&self) -> bool {
        !self.ranked && self.players < self.max_players && self.entry != "code"
    }
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Audience {
    pub languages: Vec<String>,
    pub skill: Option<String>,
    pub style: Option<String>,
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Replay {
    pub id: String,
    pub version: String,
    pub ranked: bool,
    pub visibility: String,
    pub size: u64,
    pub created: i64,
    pub duration_ticks: u64,
    pub match_id: Option<serde_json::Value>,
    pub players: Vec<Seat>,
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Seat {
    pub account: Option<serde_json::Value>,
    pub name: String,
}

/// Somebody's public page at Warpzone: the profile and the achievements of this game.
#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Player {
    /// Empty: Warpzone knows nobody of this name.
    pub username: String,
    pub created: i64,
    pub ratings: Vec<Rating>,
    pub earned: Vec<Got>,
    pub points: u64,
    pub asked: i64,
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Rating {
    pub game: String,
    pub queue: String,
    pub season: String,
    pub rating: i64,
    pub games: u64,
    pub wins: u64,
    pub placing: bool,
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Got {
    pub game: String,
    pub id: String,
    pub unlocked: i64,
}

// ---- not there yet at Warpzone: NEEDS.md has the wished answers in exactly these forms ------------------------------------

/// `GET /games/{game}/achievements/leaders`
#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Leader {
    pub rank: u64,
    pub username: String,
    pub points: u64,
    pub earned: u64,
}

/// `GET /games/{game}/tournaments`, and with everything `GET /tournaments/{id}`
#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Tournament {
    pub id: String,
    pub name: String,
    pub name_i18n: Texts,
    pub about: String,
    pub about_i18n: Texts,
    /// `upcoming`, `running`, `finished`, `cancelled`
    pub state: String,
    /// `single`, `double`, `groups`, `swiss`, `all`
    pub format: String,
    pub best_of: u64,
    pub starts: i64,
    pub ends: Option<i64>,
    pub sign_up_until: Option<i64>,
    pub players: u64,
    pub max_players: u64,
    pub hosts: Vec<String>,
    pub sign_up: Option<String>,
    /// Who won, second and third, once it is over.
    pub podium: Vec<String>,
    /// The rounds from first to last; a double knock-out has `side` "lower" for its second row.
    pub rounds: Vec<Round>,
}

impl Tournament {
    /// Whether Warpzone tells it in the form this site understands.
    pub fn known(&self) -> bool {
        !self.id.is_empty() && !self.name.is_empty() && ["upcoming", "running", "finished", "cancelled"].contains(&self.state.as_str())
    }
    pub fn title(&self, l: Lang) -> &str {
        match said(&self.name_i18n, l) {
            "" => &self.name,
            s => s,
        }
    }
    pub fn text(&self, l: Lang) -> &str {
        match said(&self.about_i18n, l) {
            "" => &self.about,
            s => s,
        }
    }
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Round {
    pub name: String,
    pub side: String,
    pub matches: Vec<Match>,
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Match {
    pub id: String,
    /// `waiting`, `running`, `finished`
    pub state: String,
    pub sides: Vec<Side>,
    pub starts: Option<i64>,
    /// The room to look on at, while it runs and may be watched.
    pub room: Option<String>,
    pub replays: Vec<String>,
}

#[derive(Serialize, Deserialize, Default, Clone, Debug, PartialEq)]
#[serde(default)]
pub struct Side {
    /// Empty: not known yet.
    pub name: String,
    pub score: Option<u64>,
    pub won: bool,
}

/// What Warpzone's names look like. Everything else is no player and never asked for.
pub fn valid_name(n: &str) -> bool {
    (3..=16).contains(&n.len()) && n.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}

pub fn now() -> i64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_secs() as i64)
}

/// `2026-12-25` of a Unix time.
pub fn day(unix: i64) -> String {
    let z = unix.div_euclid(86400) + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let (d, m) = (doy - (153 * mp + 2) / 5 + 1, if mp < 10 { mp + 3 } else { mp - 9 });
    format!("{:04}-{m:02}-{d:02}", yoe + era * 400 + i64::from(m <= 2))
}
