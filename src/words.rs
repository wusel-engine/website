// SPDX-License-Identifier: GPL-3.0-or-later
//! The six languages. `words/<tag>.toml` has the texts; English is the measure, the tests find what is missing.

use std::collections::HashMap;
use std::sync::LazyLock;

use maud::{Markup, PreEscaped, html};

#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, PartialOrd, Ord)]
pub enum Lang {
    En,
    De,
    Es,
    Fr,
    Ru,
    Zh,
}

pub const ALL: [Lang; 6] = [Lang::En, Lang::De, Lang::Es, Lang::Fr, Lang::Ru, Lang::Zh];

impl Lang {
    /// As in HTML, in Warpzone's texts and in the engine's.
    pub fn tag(self) -> &'static str {
        match self {
            Lang::En => "en",
            Lang::De => "de",
            Lang::Es => "es",
            Lang::Fr => "fr",
            Lang::Ru => "ru",
            Lang::Zh => "zh-Hans",
        }
    }

    pub fn own_name(self) -> &'static str {
        match self {
            Lang::En => "English",
            Lang::De => "Deutsch",
            Lang::Es => "Español",
            Lang::Fr => "Français",
            Lang::Ru => "Русский",
            Lang::Zh => "简体中文",
        }
    }

    pub fn from_tag(t: &str) -> Option<Lang> {
        ALL.into_iter().find(|l| l.tag().eq_ignore_ascii_case(t))
    }

    /// The language a browser asks for (`Accept-Language`).
    pub fn wanted(header: &str) -> Lang {
        let mut all: Vec<(f32, Lang)> = header
            .split(',')
            .filter_map(|p| {
                let mut p = p.trim().split(';');
                let base = p.next()?.split('-').next()?.to_ascii_lowercase();
                let q = p.find_map(|x| x.trim().strip_prefix("q=")).and_then(|q| q.parse().ok()).unwrap_or(1.0);
                let l = if base == "zh" { Lang::Zh } else { Lang::from_tag(&base)? };
                (q > 0.0).then_some((q, l))
            })
            .collect();
        all.sort_by(|a, b| b.0.total_cmp(&a.0));
        all.first().map_or(Lang::En, |x| x.1)
    }

    fn index(self) -> usize {
        ALL.iter().position(|l| *l == self).unwrap()
    }
}

static WORDS: LazyLock<[HashMap<String, String>; 6]> = LazyLock::new(|| {
    [
        include_str!("../words/en.toml"),
        include_str!("../words/de.toml"),
        include_str!("../words/es.toml"),
        include_str!("../words/fr.toml"),
        include_str!("../words/ru.toml"),
        include_str!("../words/zh-Hans.toml"),
    ]
    .map(|t| toml::from_str(t).expect("words/*.toml can be read"))
});

pub fn table(l: Lang) -> &'static HashMap<String, String> {
    &WORDS[l.index()]
}

/// The text with this key; English if the language has none.
pub fn t(l: Lang, key: &str) -> &'static str {
    match table(l).get(key).or_else(|| WORDS[0].get(key)) {
        Some(s) => s,
        None if cfg!(debug_assertions) => panic!("no text {key:?} in words/en.toml"),
        None => "",
    }
}

/// The same with `{name}` filled in.
pub fn f(l: Lang, key: &str, with: &[(&str, &str)]) -> String {
    let mut s = t(l, key).to_string();
    for (n, v) in with {
        s = s.replace(&format!("{{{n}}}"), v);
    }
    s
}

/// A text that depends on a number: `key-one`, `key-few`, `key-other`, with `{n}` in it.
pub fn n(l: Lang, key: &str, n: u64) -> String {
    let form = match l {
        Lang::Zh => "other",
        Lang::Fr if n < 2 => "one",
        Lang::Ru => match (n % 10, n % 100) {
            (1, x) if x != 11 => "one",
            (2..=4, x) if !(12..=14).contains(&x) => "few",
            _ => "other",
        },
        _ if n == 1 => "one",
        _ => "other",
    };
    let form = format!("{key}-{form}");
    let key = if table(l).contains_key(&form) { form } else { format!("{key}-other") };
    f(l, &key, &[("n", &number(l, n))])
}

/// 12 345 as the language writes it.
pub fn number(l: Lang, n: u64) -> String {
    let gap = match l {
        Lang::En | Lang::Zh => ",",
        Lang::De | Lang::Es => ".",
        Lang::Fr | Lang::Ru => "\u{202f}",
    };
    let s = n.to_string();
    let mut out = String::new();
    for (i, c) in s.chars().enumerate() {
        if i > 0 && (s.len() - i).is_multiple_of(3) {
            out.push_str(gap);
        }
        out.push(c);
    }
    out
}

/// Our own texts may have `**bold**`, `` `code` `` and `[links](address)`; everything else is escaped.
pub fn rich(l: Lang, s: &str) -> Markup {
    let mut out = String::new();
    let mut rest = s;
    let esc = |s: &str| html!((s)).into_string();
    while let Some(i) = rest.find(['*', '`', '[']) {
        out.push_str(&esc(&rest[..i]));
        rest = &rest[i..];
        let piece = |open: &str, close: &str| rest.strip_prefix(open).and_then(|r| r.split_once(close));
        if let Some((x, r)) = piece("**", "**") {
            out.push_str(&html!(strong { (x) }).into_string());
            rest = r;
        } else if let Some((x, r)) = piece("`", "`") {
            out.push_str(&html!(code { (x) }).into_string());
            rest = r;
        } else if let Some((text, (url, r))) = piece("[", "](").and_then(|(x, r)| Some((x, r.split_once(')')?))).filter(|(_, (u, _))| u.starts_with("https://") || u.starts_with('/')) {
            // (addresses of our own pages are written without the language)
            let url = if url.starts_with('/') { format!("/{}{url}", l.tag()) } else { url.to_string() };
            out.push_str(&html!(a href=(url) { (text) }).into_string());
            rest = r;
        } else {
            out.push_str(&esc(&rest[..1]));
            rest = &rest[1..];
        }
    }
    out.push_str(&esc(rest));
    PreEscaped(out)
}
