// SPDX-License-Identifier: GPL-3.0-or-later
//! Puts everything in `assets/` and `web/` into the program: each file with a name that changes with its contents (so that
//! browsers may keep it for ever), its size in pixels, and packed with Brotli where that helps.

use std::fmt::Write as _;
use std::path::{Path, PathBuf};
use std::{env, fs};

use sha2::{Digest, Sha256};

fn main() {
    let out = PathBuf::from(env::var("OUT_DIR").unwrap());
    println!("cargo::rerun-if-changed=assets");
    println!("cargo::rerun-if-changed=web");
    println!("cargo::rerun-if-changed=game/dist");
    println!("cargo::rerun-if-changed=data/walkers.json");
    println!("cargo::rerun-if-env-changed=SITE_VERSION");
    println!("cargo::rerun-if-env-changed=SITE_COMMIT");
    let mut files: Vec<(String, Vec<u8>)> = vec![];
    // game/dist: the little game of /play, if it is there
    for e in fs::read_dir("assets").unwrap().flatten().chain(fs::read_dir("game/dist").into_iter().flatten().flatten()) {
        let name = e.file_name().to_string_lossy().into_owned();
        // (an empty file is one that is being written at this moment)
        if e.metadata().unwrap().len() > 0 && e.path().is_file() && !name.starts_with('.') && !name.ends_with(".txt") {
            files.push((name, fs::read(e.path()).unwrap()));
        }
    }
    files.sort();
    let mut table = String::new();
    let mut urls: Vec<(String, String)> = vec![];
    for (name, bytes) in &files {
        urls.push((name.clone(), add(&out, &mut table, name, bytes)));
    }
    // styles and scripts name pictures as url(name); they get the names with the contents' mark
    for name in ["site.css", "site.js"] {
        let mut text = fs::read_to_string(Path::new("web").join(name)).unwrap();
        if name.ends_with("css") {
            text = squeeze(&text);
        }
        for (n, u) in &urls {
            text = text.replace(&format!("url({n})"), &format!("url({u})"));
        }
        if let Some(i) = text.find("url(").filter(|_| name.ends_with("css")) {
            let mut rest = &text[i..];
            while let Some(i) = rest.find("url(") {
                rest = &rest[i + 4..];
                let u = &rest[..rest.find(')').unwrap()];
                assert!(u.starts_with("/a/"), "web/{name}: no such file in assets/: {u}");
            }
        }
        if name.ends_with("js") {
            // the people on the road: their sizes (made by tools/pictures.py) and where their pictures are
            let mut people = fs::read_to_string("data/walkers.json").unwrap();
            for (n, u) in &urls {
                if let Some(who) = n.strip_prefix("walk-").and_then(|n| n.strip_suffix(".webp")) {
                    people = people.replace(&format!("\"{who}\": {{"), &format!("\"{who}\": {{\"u\": \"{u}\", "));
                }
            }
            text = text.replace("WALKERS", people.trim());
        }
        add(&out, &mut table, name, text.as_bytes());
    }
    let first = fs::read_to_string("web/first.js").unwrap();
    let first = first.lines().filter(|l| !l.trim_start().starts_with("//")).map(str::trim).collect::<Vec<_>>().join("");
    fs::write(out.join("assets.rs"), format!("pub static FILES: &[File] = &[\n{table}];\npub const FIRST_JS: &str = {first:?};\n")).unwrap();
}

/// One file; the answer is its address.
fn add(out: &Path, table: &mut String, name: &str, bytes: &[u8]) -> String {
    let hash = Sha256::digest(bytes).iter().take(5).fold(String::new(), |mut s, b| {
        let _ = write!(s, "{b:02x}");
        s
    });
    let (stem, ext) = name.rsplit_once('.').unwrap();
    let url = format!("/a/{stem}.{hash}.{ext}");
    let raw = out.join(name);
    fs::write(&raw, bytes).unwrap();
    let mut packed = "None".to_string();
    if matches!(ext, "css" | "js" | "svg") {
        let mut br = vec![];
        let p = brotli::enc::BrotliEncoderParams { quality: 11, lgwin: 22, ..Default::default() };
        brotli::BrotliCompress(&mut &bytes[..], &mut br, &p).unwrap();
        let to = out.join(format!("{name}.br"));
        fs::write(&to, br).unwrap();
        packed = format!("Some(include_bytes!({to:?}))");
    }
    let (w, h) = size(ext, bytes);
    let _ = writeln!(table, "File {{ name: {name:?}, url: {url:?}, width: {w}, height: {h}, bytes: include_bytes!({raw:?}), packed: {packed} }},");
    url
}

/// Width and height of a picture.
fn size(ext: &str, b: &[u8]) -> (u32, u32) {
    let be = |i: usize| u32::from_be_bytes(b[i..i + 4].try_into().unwrap());
    match ext {
        "avif" => {
            let i = b.windows(4).position(|w| w == b"ispe").expect("an AVIF says its size");
            (be(i + 8), be(i + 12))
        }
        "png" => (be(16), be(20)),
        "webp" => match &b[12..16] {
            b"VP8X" => (1 + u32::from_le_bytes([b[24], b[25], b[26], 0]), 1 + u32::from_le_bytes([b[27], b[28], b[29], 0])),
            b"VP8 " => (u32::from(u16::from_le_bytes([b[26], b[27]]) & 0x3fff), u32::from(u16::from_le_bytes([b[28], b[29]]) & 0x3fff)),
            _ => (0, 0),
        },
        _ => (0, 0),
    }
}

/// CSS without comments and most of its white space.
fn squeeze(css: &str) -> String {
    let mut out = String::with_capacity(css.len());
    let mut rest = css;
    while let Some(i) = rest.find("/*") {
        out.push_str(&rest[..i]);
        rest = &rest[i + rest[i..].find("*/").expect("a comment ends") + 2..];
    }
    out.push_str(rest);
    out.lines().map(str::trim).filter(|l| !l.is_empty()).collect::<Vec<_>>().join("\n")
}
