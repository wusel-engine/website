// SPDX-License-Identifier: GPL-3.0-or-later
//! Answers requests. `Site::answer` has no network in it, so that the tests can ask it everything.

use std::collections::HashMap;
use std::sync::{Arc, LazyLock, Mutex};
use std::time::{Duration, Instant};

use sha2::{Digest, Sha256};

use crate::assets;
use crate::config::Config;
use crate::data::{now, valid_name};
use crate::poll::Store;
use crate::route::{Os, Route};
use crate::view::{self, Ctx};
use crate::words::{ALL, Lang};

pub struct Site {
    pub cfg: Arc<Config>,
    pub store: Arc<Store>,
    pub since: i64,
    kept: Mutex<HashMap<String, Kept>>,
}

/// A page that is ready, for as long as nothing new is known.
struct Kept {
    turn: u64,
    made: Instant,
    answer: Answer,
}

#[derive(Default, Clone, Copy)]
pub struct Ask<'a> {
    pub method: &'a str,
    pub path: &'a str,
    pub query: &'a str,
    pub host: &'a str,
    pub languages: &'a str,
    pub agent: &'a str,
    pub encodings: &'a str,
    pub tag: &'a str,
}

#[derive(Clone, Default)]
pub struct Answer {
    pub status: u16,
    pub headers: Vec<(&'static str, String)>,
    pub body: Body,
    packed: Option<Body>,
}

#[derive(Clone)]
pub enum Body {
    Fixed(&'static [u8]),
    Made(Arc<Vec<u8>>),
}

impl Default for Body {
    fn default() -> Self {
        Body::Fixed(b"")
    }
}

impl Body {
    pub fn bytes(&self) -> &[u8] {
        match self {
            Body::Fixed(b) => b,
            Body::Made(b) => b,
        }
    }
}

const HTML: &str = "text/html; charset=utf-8";
/// Pages may be kept, but have to be asked for again: usually the answer is "still the same".
const ASK: &str = "no-cache";
const FOREVER: &str = "public, max-age=31536000, immutable";

/// Only our own things may be loaded, and only the one script that stands in the page may run there.
static POLICY: LazyLock<String> = LazyLock::new(|| {
    let hash = base64(&Sha256::digest(assets::FIRST_JS.as_bytes()));
    format!(
        "default-src 'none'; script-src 'self' 'sha256-{hash}'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
    )
});

fn base64(b: &[u8]) -> String {
    const L: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::new();
    for c in b.chunks(3) {
        let n = u32::from(c[0]) << 16 | u32::from(*c.get(1).unwrap_or(&0)) << 8 | u32::from(*c.get(2).unwrap_or(&0));
        for i in 0..4 {
            out.push(if i <= c.len() { L[(n >> (18 - 6 * i)) as usize & 63] as char } else { '=' });
        }
    }
    out
}

fn made(status: u16, kind: &str, cache: &str, body: Vec<u8>) -> Answer {
    let tag = Sha256::digest(&body).iter().take(8).fold(String::from("\""), |s, b| s + &format!("{b:02x}")) + "\"";
    let packed = (body.len() > 600 && !kind.starts_with("image/")).then(|| {
        let mut out = vec![];
        let p = brotli::enc::BrotliEncoderParams { quality: 6, ..Default::default() };
        brotli::BrotliCompress(&mut &body[..], &mut out, &p).expect("packing in memory works");
        Body::Made(Arc::new(out))
    });
    Answer { status, headers: vec![("content-type", kind.into()), ("cache-control", cache.into()), ("etag", tag)], body: Body::Made(Arc::new(body)), packed }
}

fn go(status: u16, to: String) -> Answer {
    Answer { status, headers: vec![("location", to), ("cache-control", if status == 301 { "public, max-age=3600" } else { ASK }.into())], ..Answer::default() }
}

fn text(status: u16, s: &str) -> Answer {
    made(status, "text/plain; charset=utf-8", ASK, s.as_bytes().to_vec())
}

impl Site {
    pub fn new(cfg: Arc<Config>, store: Arc<Store>) -> Site {
        Site { cfg, store, since: now(), kept: Mutex::default() }
    }

    /// What a visitor gets if a page breaks down while it is made.
    pub fn broken() -> Answer {
        text(500, "Something broke here. Please try again in a minute.\n")
    }

    pub fn answer(&self, q: Ask) -> Answer {
        let mut a = if matches!(q.method, "GET" | "HEAD") {
            self.find(q)
        } else {
            let mut a = text(405, "405\n");
            a.headers.push(("allow", "GET, HEAD".into()));
            a
        };
        a.headers.extend([
            ("content-security-policy", POLICY.clone()),
            ("x-content-type-options", "nosniff".into()),
            ("referrer-policy", "strict-origin-when-cross-origin".into()),
            ("cross-origin-opener-policy", "same-origin".into()),
            ("permissions-policy", "camera=(), geolocation=(), microphone=(), browsing-topics=()".into()),
        ]);
        let same = a.status == 200 && !q.tag.is_empty() && a.headers.iter().any(|(k, v)| *k == "etag" && q.tag.split(',').any(|t| t.trim().trim_start_matches("W/") == v));
        if let Some(p) = a.packed.take() {
            a.headers.push(("vary", "accept-encoding".into()));
            if q.encodings.split(',').any(|e| e.split(';').next().unwrap_or("").trim() == "br") {
                a.body = p;
                a.headers.push(("content-encoding", "br".into()));
            }
        }
        if same {
            a.status = 304;
            a.body = Body::default();
            a.headers.retain(|h| !matches!(h.0, "content-type" | "content-encoding"));
        }
        a
    }

    fn find(&self, q: Ask) -> Answer {
        // another name that leads here (an old address) is forwarded; checks from the machine itself are not
        let host = q.host.rsplit_once(':').map_or(q.host, |(h, _)| h);
        if self.cfg.is_public() && !host.is_empty() && host != self.cfg.host() && !host.starts_with("127.") && host != "localhost" && !q.path.starts_with("/version") {
            return go(301, format!("{}{}", self.cfg.url, q.path));
        }
        if let Some(f) = assets::by_url(q.path) {
            return Answer {
                status: 200,
                headers: vec![("content-type", kind(f.name).into()), ("cache-control", FOREVER.into()), ("etag", format!("\"{}\"", f.url))],
                body: Body::Fixed(f.bytes),
                packed: f.packed.map(Body::Fixed),
            };
        }
        match q.path {
            "/version" => return self.version(),
            "/health" => return text(200, "ok\n"),
            "/robots.txt" => return text(200, &if self.cfg.demo { "User-agent: *\nDisallow: /\n".into() } else { format!("User-agent: *\nDisallow: /live/\n\nSitemap: {}/sitemap.xml\n", self.cfg.url) }),
            "/sitemap.xml" => return self.keep("sitemap", || made(200, "application/xml; charset=utf-8", ASK, self.sitemap().into_bytes())),
            "/favicon.ico" => return go(302, assets::url("icon-32.png").into()),
            _ => {}
        }
        if let Some(id) = q.path.strip_prefix("/icon/").and_then(|p| p.strip_suffix(".png")) {
            // Warpzone's picture; until it is here, the one this program was built with
            let bytes = self.store.icon(id).map(Body::Made).or_else(|| assets::find(&format!("honour-{id}.png")).map(|f| Body::Fixed(f.bytes)));
            return match bytes {
                Some(b) => Answer { status: 200, headers: vec![("content-type", "image/png".into()), ("cache-control", "public, max-age=86400".into())], body: b, packed: None },
                None => text(404, "404\n"),
            };
        }
        let os = Os::of(q.agent);
        if let Some(rest) = q.path.strip_prefix("/live/") {
            let Some((l, part)) = rest.split_once('/').and_then(|(l, p)| Some((Lang::from_tag(l)?, p))).filter(|x| x.1.len() < 140) else { return text(404, "404\n") };
            if let Some(n) = part.strip_prefix("player/") {
                self.wish(n);
            }
            return self.keep(&format!("live {} {part}", l.tag()), || self.with(l, os, &Route::Home, |c| view::live(c, part)).map_or_else(|| text(404, "404\n"), |m| made(200, HTML, ASK, m.into_string().into_bytes())));
        }
        // /de/ladder, or /ladder for whatever the browser likes best
        let mut p = q.path.trim_start_matches('/').splitn(2, '/');
        let first = p.next().unwrap_or("");
        let (l, rest) = match Lang::from_tag(first) {
            Some(l) => (Some(l), p.next().unwrap_or("")),
            None if first.eq_ignore_ascii_case("zh") => return go(301, format!("/zh-Hans/{}", p.next().unwrap_or(""))),
            None => (None, q.path.trim_start_matches('/')),
        };
        let wanted = l.unwrap_or_else(|| Lang::wanted(q.languages));
        if rest == "news.xml" {
            let l = l.unwrap_or(Lang::En);
            return self.keep(&format!("feed {}", l.tag()), || self.with(l, os, &Route::News, |c| made(200, "application/atom+xml; charset=utf-8", ASK, view::feed(c).into_bytes())));
        }
        let route = Route::parse(rest).filter(|r| self.cfg.on(r.part()));
        // the form on the page of players
        if let (Some(Route::Players), Some(name)) = (&route, q.query.split('&').find_map(|x| x.strip_prefix("name="))) {
            let name = name.trim_matches(['+', ' ']);
            return go(303, if valid_name(name) { format!("/{}/players/{name}", wanted.tag()) } else { format!("/{}/players", wanted.tag()) });
        }
        if l.is_none() && route.as_ref().is_some_and(|r| *r != Route::Home) {
            let mut a = go(302, format!("/{}/{}", wanted.tag(), rest.trim_end_matches('/')));
            a.headers.push(("vary", "accept-language".into()));
            return a;
        }
        // one address for each page
        if l.is_some() && rest.ends_with('/') && route.is_some() {
            return go(301, format!("/{}/{}", wanted.tag(), rest.trim_end_matches('/')));
        }
        if l.is_some() && rest.is_empty() && !q.path.ends_with('/') {
            return go(301, format!("/{}/", wanted.tag()));
        }
        let route = route.unwrap_or(Route::Missing);
        if let Route::Player(n) = &route {
            self.wish(n);
        }
        let os = if matches!(route, Route::Home | Route::Download) { os } else { Os::Unknown };
        let key = if route == Route::Missing { format!("missing {}", wanted.tag()) } else { format!("{} {} {os:?}", wanted.tag(), route.path()) };
        let mut a = self.keep(&key, || {
            self.with(wanted, os, &route, |c| {
                let p = view::page(c);
                made(p.status, HTML, ASK, view::document(c, &p).into_string().into_bytes())
            })
        });
        // (which file is offered depends on the system the browser names)
        a.headers.push(("vary", if l.is_none() { "accept-language, user-agent" } else { "user-agent" }.into()));
        a
    }

    fn with<T>(&self, l: Lang, os: Os, route: &Route, f: impl FnOnce(&Ctx) -> T) -> T {
        let (data, _) = self.store.now();
        f(&Ctx { cfg: &self.cfg, data: &data, l, os, route, now: now() })
    }

    /// Asks Warpzone for a player if what is known is no longer fresh.
    fn wish(&self, name: &str) {
        let (d, _) = self.store.now();
        if self.cfg.on("players") && valid_name(name) && d.players.get(&name.to_ascii_lowercase()).is_none_or(|p| now() - p.asked > 300) {
            self.store.ask(name);
        }
    }

    /// The answer as it was made before, or a new one if something has changed since (or a minute has passed).
    fn keep(&self, key: &str, make: impl FnOnce() -> Answer) -> Answer {
        let turn = self.store.now().1;
        if let Some(k) = self.kept.lock().unwrap().get(key).filter(|k| k.turn == turn && k.made.elapsed() < Duration::from_secs(60)) {
            return k.answer.clone();
        }
        let answer = make();
        let mut all = self.kept.lock().unwrap();
        if all.len() >= 1500 {
            all.clear();
        }
        all.insert(key.to_string(), Kept { turn, made: Instant::now(), answer: answer.clone() });
        answer
    }

    /// Which build runs, since when, and how the last update went.
    fn version(&self) -> Answer {
        let update = self.cfg.update.as_deref().and_then(|p| std::fs::read(p).ok()).and_then(|b| serde_json::from_slice::<serde_json::Value>(&b).ok());
        let v = serde_json::json!({ "version": assets::VERSION, "commit": assets::COMMIT, "since": view::stamp(self.since), "last_update": update });
        made(200, "application/json", "no-store", serde_json::to_vec_pretty(&v).unwrap_or_default())
    }

    /// All addresses that search engines may know.
    pub fn routes(&self) -> Vec<Route> {
        let (d, _) = self.store.now();
        let mut all = vec![Route::Home, Route::Download, Route::Games];
        all.extend(crate::route::GAMES.map(|g| Route::Game(g.0)));
        all.extend([Route::Content, Route::News]);
        all.extend(d.news.iter().map(|n| Route::Version(n.version.clone())));
        all.extend([Route::Ladder(None, None), Route::Achievements, Route::Players, Route::Tournaments]);
        all.extend(d.tournaments.iter().map(|t| Route::Tournament(t.id.clone())));
        all.extend([Route::Watch, Route::Replays, Route::Play, Route::Thanks, Route::Privacy]);
        all.retain(|r| self.cfg.on(r.part()));
        all
    }

    fn sitemap(&self) -> String {
        let mut s = String::from("<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\" xmlns:xhtml=\"http://www.w3.org/1999/xhtml\">\n");
        for r in self.routes() {
            for l in ALL {
                s += &format!("<url><loc>{}/{}{}</loc>", self.cfg.url, l.tag(), r.path());
                for o in ALL {
                    s += &format!("<xhtml:link rel=\"alternate\" hreflang=\"{}\" href=\"{}/{0}{}\"/>", o.tag(), self.cfg.url, r.path());
                }
                s += "</url>\n";
            }
        }
        s + "</urlset>\n"
    }
}

fn kind(name: &str) -> &'static str {
    match name.rsplit('.').next().unwrap_or("") {
        "css" => "text/css; charset=utf-8",
        "js" => "text/javascript; charset=utf-8",
        "json" => "application/json",
        "svg" => "image/svg+xml",
        "avif" => "image/avif",
        "webp" => "image/webp",
        "png" => "image/png",
        "jpg" => "image/jpeg",
        "woff2" => "font/woff2",
        _ => "application/octet-stream",
    }
}
