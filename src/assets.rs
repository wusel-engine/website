// SPDX-License-Identifier: GPL-3.0-or-later
//! The files that are part of the program (made by `build.rs`).

pub struct File {
    pub name: &'static str,
    /// With a mark of its contents, so that browsers may keep it for ever.
    pub url: &'static str,
    pub width: u32,
    pub height: u32,
    pub bytes: &'static [u8],
    pub packed: Option<&'static [u8]>,
}

include!(concat!(env!("OUT_DIR"), "/assets.rs"));

pub fn by_url(url: &str) -> Option<&'static File> {
    FILES.iter().find(|f| f.url == url)
}

pub fn find(name: &str) -> Option<&'static File> {
    FILES.iter().find(|f| f.name == name)
}

/// The address of a file; it has to be there.
pub fn url(name: &str) -> &'static str {
    find(name).map_or_else(|| panic!("no such file in assets/: {name}"), |f| f.url)
}

/// All widths of a picture, small to large: `house-inn-day-640.avif`, `house-inn-day-1200.avif`.
pub fn widths(stem: &str) -> Vec<&'static File> {
    let mut all: Vec<&File> = FILES
        .iter()
        .filter(|f| {
            f.name.strip_prefix(stem).and_then(|r| r.strip_prefix('-')).and_then(|r| r.strip_suffix(".avif")).is_some_and(|w| w.bytes().all(|b| b.is_ascii_digit()))
        })
        .collect();
    all.sort_by_key(|f| f.width);
    all
}

/// Everything the browser should be told once: the release this program was built as.
pub const VERSION: &str = match option_env!("SITE_VERSION") {
    Some(v) => v,
    None => "dev",
};
pub const COMMIT: &str = match option_env!("SITE_COMMIT") {
    Some(v) => v,
    None => "",
};
