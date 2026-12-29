// SPDX-License-Identifier: GPL-3.0-or-later
//! `site.toml`, which is part of the program, and what the server's environment says differently.

use std::collections::BTreeMap;
use std::env;
use std::path::PathBuf;

use serde::Deserialize;

use crate::words::Lang;

#[derive(Deserialize, Clone, Debug)]
pub struct Config {
    pub url: String,
    pub warpzone: String,
    pub github: String,
    /// The repository of the small setup.
    pub setup: String,
    pub game: String,
    /// The invitation to the Discord server; empty: no link.
    #[serde(default)]
    pub discord: String,
    #[serde(default)]
    pub off: Vec<String>,
    #[serde(default)]
    pub soon: Vec<String>,
    #[serde(default)]
    pub notice: BTreeMap<String, String>,
    #[serde(skip)]
    pub listen: String,
    /// Where the last good data is kept; none: nowhere.
    #[serde(skip)]
    pub state: Option<PathBuf>,
    /// The file in which the server's updater says how it went.
    #[serde(skip)]
    pub update: Option<PathBuf>,
    #[serde(skip)]
    pub demo: bool,
}

impl Config {
    pub fn load() -> Result<Config, String> {
        let mut c: Config = toml::from_str(include_str!("../site.toml")).map_err(|e| format!("site.toml: {e}"))?;
        let var = |n: &str| env::var(n).ok().filter(|v| !v.is_empty());
        for (n, to) in [("SITE_URL", &mut c.url), ("SITE_WARPZONE", &mut c.warpzone), ("SITE_GITHUB", &mut c.github), ("SITE_SETUP", &mut c.setup), ("SITE_GAME", &mut c.game), ("SITE_DISCORD", &mut c.discord)] {
            if let Some(v) = var(n) {
                *to = v;
            }
            *to = to.trim_end_matches('/').to_string();
        }
        if let Some(v) = var("SITE_OFF") {
            c.off = v.split(',').map(|s| s.trim().to_string()).collect();
        }
        c.listen = var("SITE_LISTEN").unwrap_or_else(|| "127.0.0.1:8620".into());
        c.state = var("SITE_STATE").map(PathBuf::from);
        c.update = var("SITE_UPDATE").map(PathBuf::from);
        Ok(c)
    }

    pub fn on(&self, part: &str) -> bool {
        !self.off.iter().any(|p| p == part) && (part != "play" || crate::assets::find("play-still.avif").is_some())
    }

    /// Whether the engine that can be downloaded does not have this yet.
    pub fn soon(&self, what: &str) -> bool {
        self.soon.iter().any(|p| p == what)
    }

    /// `wusel.warpzone.gg`
    pub fn host(&self) -> &str {
        self.url.split("//").nth(1).unwrap_or(&self.url).split('/').next().unwrap_or("")
    }

    /// Whether the address is one that strangers can reach.
    pub fn is_public(&self) -> bool {
        let h = self.host().rsplit_once(':').map_or(self.host(), |(h, _)| h);
        !(h == "localhost" || h.starts_with("127.") || h == "[::1]" || h.ends_with(".test"))
    }

    pub fn notice(&self, l: Lang) -> Option<&str> {
        self.notice.get(l.tag()).or_else(|| self.notice.get("en")).map(String::as_str).filter(|s| !s.is_empty())
    }
}
