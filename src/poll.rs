// SPDX-License-Identifier: GPL-3.0-or-later
//! One thread that asks Warpzone and GitHub, each thing as often as it changes. No visitor ever waits for it: a page about a
//! player nobody has asked for yet says that it is being looked up, and the thread is told the name.

use std::collections::{BTreeMap, VecDeque};
use std::path::Path;
use std::sync::{Arc, Mutex, RwLock, atomic::AtomicU64, atomic::Ordering};
use std::time::{Duration, Instant};

use serde::de::DeserializeOwned;
use serde_json::Value;

use crate::config::Config;
use crate::data::*;

/// What pages are made of. `turn` grows with every change; whatever was rendered for another one is out of date.
pub struct Store {
    data: RwLock<Arc<Data>>,
    icons: RwLock<BTreeMap<String, Arc<Vec<u8>>>>,
    turn: AtomicU64,
    asked: Mutex<VecDeque<String>>,
}

impl Store {
    pub fn new(data: Data) -> Store {
        Store { data: RwLock::new(Arc::new(data)), icons: RwLock::default(), turn: AtomicU64::new(1), asked: Mutex::default() }
    }

    pub fn now(&self) -> (Arc<Data>, u64) {
        let d = self.data.read().unwrap();
        (d.clone(), self.turn.load(Ordering::Acquire))
    }

    pub fn icon(&self, id: &str) -> Option<Arc<Vec<u8>>> {
        self.icons.read().unwrap().get(id).cloned()
    }

    /// Changes the data; only a real difference counts.
    pub fn change(&self, f: impl FnOnce(&mut Data)) -> bool {
        let old = self.data.read().unwrap().clone();
        let mut new = (*old).clone();
        f(&mut new);
        // when somebody was asked is no news
        let heard = std::mem::take(&mut new.heard);
        let same = Data { heard: BTreeMap::new(), ..(*old).clone() } == new;
        new.heard = heard;
        let mut place = self.data.write().unwrap();
        *place = Arc::new(new);
        if !same {
            self.turn.fetch_add(1, Ordering::Release);
        }
        !same
    }

    /// Somebody wants to see this player. (No more than a few wait at a time: names come from strangers.)
    pub fn ask(&self, name: &str) {
        let mut q = self.asked.lock().unwrap();
        if valid_name(name) && q.len() < 64 && !q.iter().any(|n| n.eq_ignore_ascii_case(name)) {
            q.push_back(name.to_string());
        }
    }
}

pub fn read_state(dir: &Path) -> Option<Data> {
    let text = std::fs::read(dir.join("data.json")).ok()?;
    serde_json::from_slice(&text).map_err(|e| eprintln!("the kept data cannot be read, beginning anew: {e}")).ok()
}

fn write_state(dir: &Path, d: &Data) -> std::io::Result<()> {
    // (while the site is exchanged, the old and the new one write for a moment)
    let new = dir.join(format!("data.json.{}", std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |t| t.subsec_nanos())));
    let done = std::fs::write(&new, serde_json::to_vec(d)?).and_then(|()| std::fs::rename(&new, dir.join("data.json")));
    if done.is_err() {
        let _ = std::fs::remove_file(&new);
    }
    done
}

struct Web {
    agent: ureq::Agent,
    /// Address → (ETag, its last answer has been used).
    tags: BTreeMap<String, String>,
}

enum Answer {
    Same,
    None,
    Body(Vec<u8>),
}

impl Web {
    fn new() -> Web {
        #[allow(deprecated)] // (it wants the larger library for keys that are safe from quantum computers; there is nothing secret here)
        let _ = rustls::crypto::ring::default_provider().install_default();
        let tls = ureq::tls::TlsConfig::builder().provider(ureq::tls::TlsProvider::Rustls).build();
        let agent = ureq::Agent::config_builder().timeout_global(Some(Duration::from_secs(20))).http_status_as_error(false).user_agent("wusel-site (+https://github.com/wusel-engine/website)").tls_config(tls).build().into();
        Web { agent, tags: BTreeMap::new() }
    }

    fn get(&mut self, url: &str) -> Result<Answer, String> {
        let mut q = self.agent.get(url).header("accept", "application/json, */*");
        if let Some(t) = self.tags.get(url) {
            q = q.header("if-none-match", t);
        }
        let mut r = q.call().map_err(|e| format!("{url}: {e}"))?;
        match r.status().as_u16() {
            200 => {}
            304 => return Ok(Answer::Same),
            404 | 410 => return Ok(Answer::None),
            s => return Err(format!("{url}: {s}")),
        }
        let tag = r.headers().get("etag").and_then(|t| t.to_str().ok()).map(str::to_string);
        let body = r.body_mut().with_config().limit(8 << 20).read_to_vec().map_err(|e| format!("{url}: {e}"))?;
        if let Some(t) = tag {
            self.tags.insert(url.to_string(), t);
        }
        Ok(Answer::Body(body))
    }

    /// `None`: nothing new.
    fn json<T: DeserializeOwned>(&mut self, url: &str) -> Result<Option<T>, String> {
        match self.get(url)? {
            Answer::Same => Ok(None),
            Answer::None => Err(format!("{url}: not there")),
            Answer::Body(b) => match serde_json::from_slice(&b) {
                Ok(v) => Ok(Some(v)),
                Err(e) => {
                    self.tags.remove(url);
                    Err(format!("{url}: {e}"))
                }
            },
        }
    }
}

struct Job {
    name: &'static str,
    every: Duration,
    next: Instant,
    /// How often it has failed one after the other: it is asked less often then.
    fails: u32,
}

/// Runs for ever.
pub fn run(cfg: Arc<Config>, store: Arc<Store>) {
    let mut web = Web::new();
    let job = |name, secs| Job { name, every: Duration::from_secs(secs), next: Instant::now(), fails: 0 };
    // GitHub without a key allows 60 questions an hour; one that is answered with "the same" is free
    let mut jobs = vec![job("info", 600), job("game", 600), job("releases", 600), job("rooms", 10), job("ladder", 60), job("earned", 180), job("replays", 120), job("leaders", 300), job("tournaments", 60)];
    let mut written = Instant::now();
    let mut dirty = false;
    loop {
        for j in &mut jobs {
            if j.next > Instant::now() {
                continue;
            }
            match one(j.name, &cfg, &store, &mut web) {
                Ok(changed) => {
                    dirty |= changed;
                    if j.fails > 0 {
                        eprintln!("{}: answers again", j.name);
                    }
                    j.fails = 0;
                    store.change(|d| {
                        d.heard.insert(j.name.into(), now());
                    });
                }
                Err(e) => {
                    if j.fails == 0 {
                        eprintln!("{}: {e}", j.name);
                    }
                    j.fails += 1;
                }
            }
            j.next = Instant::now() + (j.every * (1 << j.fails.min(4))).min(Duration::from_secs(900).max(j.every));
        }
        dirty |= players(&cfg, &store, &mut web);
        if let Some(dir) = cfg.state.as_deref().filter(|_| dirty && written.elapsed() > Duration::from_secs(20)) {
            if let Err(e) = write_state(dir, &store.now().0) {
                eprintln!("the data cannot be kept: {e}");
            }
            (dirty, written) = (false, Instant::now());
        }
        std::thread::sleep(Duration::from_millis(400));
    }
}

fn one(job: &str, cfg: &Config, store: &Store, web: &mut Web) -> Result<bool, String> {
    let api = format!("{}/api/v1", cfg.warpzone);
    let game = format!("{api}/games/{}", cfg.game);
    let has = |f: &str| store.now().0.features.contains(f);
    Ok(match job {
        "info" => match web.json::<Value>(&format!("{api}/info"))? {
            Some(v) => {
                let f = v["features"].as_array().into_iter().flatten().filter_map(|x| x.as_str().map(str::to_string)).collect();
                store.change(|d| d.features = f)
            }
            None => false,
        },
        "game" => {
            let mut changed = false;
            if let Some(v) = web.json::<Value>(&game)? {
                let a: Vec<Achievement> = serde_json::from_value(v["achievements"].clone()).unwrap_or_default();
                let q: Vec<Queue> = serde_json::from_value(v["ladder"].clone()).unwrap_or_default();
                icons(&game, store, web, &a);
                changed = store.change(|d| (d.achievements, d.queues) = (a, q));
            }
            if let Some(v) = web.json::<Value>(&format!("{game}/releases"))? {
                let v = v[0]["version"].as_str().map(str::to_string);
                changed |= store.change(|d| d.warpzone_build = v);
            }
            changed
        }
        "releases" => {
            let changed = match web.json::<Release>(&format!("https://api.github.com/repos/{}/releases/latest", cfg.setup)) {
                Ok(Some(s)) => store.change(|d| d.setup = Some(Release { body: None, ..s })),
                Ok(None) => false,
                // (the engine's releases don't wait for it, and an older one has a small setup, too)
                Err(e) => {
                    eprintln!("{e}");
                    false
                }
            };
            let Some(mut r) = web.json::<Vec<Release>>(&format!("https://api.github.com/repos/{}/releases?per_page=100", cfg.github))? else { return Ok(changed) };
            r.retain(Release::finished);
            // the notes in all languages come with the newest release that has them
            let words = r.iter().find_map(|r| r.assets.iter().find(|a| a.name == "whats-new.json"));
            let mut news: Vec<News> = match words {
                Some(a) => web.json(&a.browser_download_url).unwrap_or_else(|e| {
                    eprintln!("{e}");
                    None
                }),
                None => None,
            }
            .unwrap_or_else(|| store.now().0.news.clone());
            for x in &r {
                if !news.iter().any(|n| n.version == x.version()) {
                    news.push(News { version: x.version().into(), date: x.date().into(), text: x.body.clone().unwrap_or_default(), words: Texts::new() });
                }
            }
            news.retain(|n| r.iter().any(|r| r.version() == n.version));
            news.sort_by_key(|n| std::cmp::Reverse(r.iter().find(|r| r.version() == n.version).map(|r| r.published_at.clone())));
            r.iter_mut().for_each(|r| r.body = None);
            changed | store.change(|d| (d.releases, d.news) = (r, news))
        }
        "rooms" => match web.json::<Vec<Room>>(&format!("{api}/rooms?game={}", cfg.game))? {
            Some(r) => store.change(|d| {
                if r.iter().any(|r| r.players > 1) {
                    // (not to the second: the pages would be made anew all the time)
                    d.played = now() / 600 * 600;
                }
                d.rooms = r;
            }),
            None => false,
        },
        "ladder" => {
            let mut changed = false;
            let queues: Vec<String> = store.now().0.queues.iter().map(|q| q.id.clone()).collect();
            for q in queues {
                let Some(s) = web.json::<Standings>(&format!("{game}/ladder/{q}"))? else { continue };
                // past seasons do not change any more: once is enough
                for old in s.seasons.iter().filter(|x| **x != s.current_season) {
                    let key = format!("{q}/{old}");
                    if !store.now().0.ladders.contains_key(&key)
                        && let Ok(Some(o)) = web.json::<Standings>(&format!("{game}/ladder/{q}?season={old}"))
                    {
                        changed |= store.change(|d| {
                            d.ladders.insert(key, o);
                        });
                    }
                }
                changed |= store.change(|d| {
                    d.ladders.insert(format!("{q}/{}", s.current_season), s);
                });
            }
            changed
        }
        "earned" => match web.json::<Earned>(&format!("{game}/achievements/stats"))? {
            Some(e) => store.change(|d| d.earned = e),
            None => false,
        },
        "replays" => match web.json::<Vec<Replay>>(&format!("{game}/replays?limit=100"))? {
            Some(r) => store.change(|d| d.replays = r),
            None => false,
        },
        "leaders" if has("achievement_leaders") => match web.json::<Vec<Leader>>(&format!("{game}/achievements/leaders?limit=100"))? {
            Some(l) => store.change(|d| d.leaders = l),
            None => false,
        },
        "tournaments" if has("tournaments") => {
            let Some(list) = web.json::<Vec<Tournament>>(&format!("{game}/tournaments"))? else { return Ok(false) };
            let old = store.now().0.tournaments.clone();
            let mut all = vec![];
            for t in list {
                // one that is over stays as it is
                match old.iter().find(|o| o.id == t.id && o.state == "finished") {
                    Some(o) => all.push(o.clone()),
                    None => {
                        let new = web.json(&format!("{api}/tournaments/{}", t.id))?;
                        // nothing new: the bracket we have
                        all.push(new.or_else(|| old.iter().find(|o| o.id == t.id).cloned()).unwrap_or(t));
                    }
                }
            }
            store.change(|d| d.tournaments = all)
        }
        _ => false,
    })
}

/// Warpzone's pictures of the achievements go through us, so that no visitor's browser asks another server.
fn icons(game: &str, store: &Store, web: &mut Web, all: &[Achievement]) {
    for a in all {
        if a.id.bytes().all(|b| b.is_ascii_alphanumeric() || b"-_.".contains(&b))
            && let Ok(Answer::Body(b)) = web.get(&format!("{game}/achievements/{}/icon", a.id))
            && b.starts_with(b"\x89PNG")
        {
            store.icons.write().unwrap().insert(a.id.clone(), Arc::new(b));
        }
    }
}

const FRESH: i64 = 300;

/// Up to three players each time: those somebody has asked for.
fn players(cfg: &Config, store: &Store, web: &mut Web) -> bool {
    let mut changed = false;
    for _ in 0..3 {
        let Some(name) = store.asked.lock().unwrap().pop_front() else { break };
        let key = name.to_ascii_lowercase();
        if store.now().0.players.get(&key).is_some_and(|p| now() - p.asked < FRESH) {
            continue;
        }
        match player(cfg, web, &name) {
            Ok(p) => {
                changed |= store.change(|d| {
                    d.players.insert(key, p);
                    // the longest not asked for go first
                    while d.players.len() > 5000 {
                        let Some(k) = d.players.iter().min_by_key(|(_, p)| p.asked).map(|(k, _)| k.clone()) else { break };
                        d.players.remove(&k);
                    }
                });
            }
            Err(e) => eprintln!("player: {e}"),
        }
    }
    changed
}

fn player(cfg: &Config, web: &mut Web, name: &str) -> Result<Player, String> {
    let url = format!("{}/api/v1/accounts/{name}", cfg.warpzone);
    web.tags.remove(&url);
    let mut p = match web.get(&url)? {
        Answer::Body(b) => serde_json::from_slice::<Player>(&b).map_err(|e| e.to_string())?,
        _ => return Ok(Player { asked: now(), ..Player::default() }),
    };
    web.tags.remove(&url);
    p.ratings.retain(|r| r.game == cfg.game);
    let url = format!("{url}/achievements?game={}", cfg.game);
    if let Answer::Body(b) = web.get(&url)?
        && let Ok(v) = serde_json::from_slice::<Value>(&b)
    {
        p.earned = serde_json::from_value(v["achievements"].clone()).unwrap_or_default();
        p.earned.retain(|g| g.game == cfg.game || g.game.is_empty());
        p.points = v["points"].as_u64().unwrap_or(0);
    }
    web.tags.remove(&url);
    p.asked = now();
    Ok(p)
}
