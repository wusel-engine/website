// SPDX-License-Identifier: GPL-3.0-or-later
//! Which file of a release is for whom. Names change now and then, so they are recognised by what they end with; of several
//! the one that keeps its name from release to release is taken.

use crate::data::{Asset, Data, Release};

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Kind {
    Setup,
    /// The small setup that loads the newest one.
    Online,
    Windows,
    Linux,
    AppImage,
    Mac,
    Android,
    PortMaster,
    ToolWindows,
    ToolLinux,
    Sums,
}

pub const KINDS: [Kind; 11] = [Kind::Setup, Kind::Online, Kind::Windows, Kind::Linux, Kind::AppImage, Kind::Mac, Kind::Android, Kind::PortMaster, Kind::ToolWindows, Kind::ToolLinux, Kind::Sums];

impl Kind {
    /// As in the keys of the words: `dl-kind-setup`.
    pub fn id(self) -> &'static str {
        match self {
            Kind::Setup => "setup",
            Kind::Online => "online",
            Kind::Windows => "windows",
            Kind::Linux => "linux",
            Kind::AppImage => "appimage",
            Kind::Mac => "macos",
            Kind::Android => "android",
            Kind::PortMaster => "portmaster",
            Kind::ToolWindows => "tool-windows",
            Kind::ToolLinux => "tool-linux",
            Kind::Sums => "sums",
        }
    }

    pub fn of(name: &str) -> Option<Kind> {
        let n = name.to_ascii_lowercase();
        let tool = n.contains("tool");
        Some(match () {
            () if n == "sha256sums" || n == "sha256sums.txt" => Kind::Sums,
            () if n.ends_with(".sig") || n.ends_with(".asc") || n.ends_with(".json") => return None,
            () if tool && n.contains("windows") => Kind::ToolWindows,
            () if tool && n.contains("linux") => Kind::ToolLinux,
            () if tool => return None,
            // (packed as .zip it is the same once more, for whoever may not load programs)
            () if n.contains("online-setup") => return n.ends_with(".exe").then_some(Kind::Online),
            () if n.ends_with("setup.exe") => Kind::Setup,
            () if n.ends_with(".appimage") => Kind::AppImage,
            () if n.contains("portmaster") => Kind::PortMaster,
            () if n.ends_with(".apk") => Kind::Android,
            () if n.contains("windows") => Kind::Windows,
            () if n.contains("linux") => Kind::Linux,
            () if n.contains("macos") => Kind::Mac,
            () => return None,
        })
    }
}

/// The newest file of this kind, with its release: the one for macOS may come a little later than the others, and the small
/// setup comes from its own repository (older releases of the engine have one, too).
pub fn newest(d: &Data, k: Kind) -> Option<(&Release, &Asset)> {
    d.setup.iter().filter(|_| k == Kind::Online).chain(&d.releases).filter(|r| !r.prerelease).find_map(|r| {
        let mut all: Vec<&Asset> = r.assets.iter().filter(|a| Kind::of(&a.name) == Some(k)).collect();
        all.sort_by_key(|a| a.name.contains(r.version()));
        all.first().map(|a| (r, *a))
    })
}

pub fn all_of(r: &Release) -> Vec<(Kind, &Asset)> {
    KINDS
        .into_iter()
        .filter_map(|k| {
            let mut all: Vec<&Asset> = r.assets.iter().filter(|a| Kind::of(&a.name) == Some(k)).collect();
            all.sort_by_key(|a| a.name.contains(r.version()));
            all.first().map(|a| (k, *a))
        })
        .collect()
}

/// Where a file is fetched from: an address that stays the same with every release, so that it can be kept and passed on.
/// A file whose name carries the version, or that the newest release doesn't have (yet), is asked for by its own release.
/// (What stands beside a checksum has to be `browser_download_url`: the sum belongs to that very file.)
pub fn address(d: &Data, r: &Release, a: &Asset) -> String {
    let own = d.setup.as_ref() == Some(r);
    let newest = own || d.releases.iter().find(|n| n.finished()).is_some_and(|n| n.tag_name == r.tag_name);
    match a.browser_download_url.split_once("/releases/download/") {
        Some((home, _)) if newest && (own || !a.name.contains(r.version())) => format!("{home}/releases/latest/download/{}", a.name),
        _ => a.browser_download_url.clone(),
    }
}

/// The line for a terminal that loads and installs the newest version.
pub fn line(d: &Data) -> Option<String> {
    let r = d.setup.as_ref()?;
    let a = r.assets.iter().find(|a| a.name.ends_with(".sh"))?;
    Some(format!("curl -fsSL {} | sh", address(d, r, a)))
}

pub fn checksum(a: &Asset) -> Option<&str> {
    a.digest.as_deref().and_then(|d| d.strip_prefix("sha256:")).filter(|d| d.len() == 64)
}
