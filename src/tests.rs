// SPDX-License-Identifier: GPL-3.0-or-later
//! Everything is asked without a network: every page in every language, with a lot of data, with none, and with bad data.

use std::collections::{BTreeMap, BTreeSet, HashSet};
use std::sync::Arc;

use crate::data::*;
use crate::http::{Answer, Ask, Site};
use crate::route::{Os, Route, SYSTEMS};
use crate::words::{self, ALL, Lang};
use crate::{assets, config, demo, files, poll};

fn site_with(data: Data, demo: bool) -> Site {
    let mut cfg = config::Config::load().unwrap();
    if demo {
        cfg.demo = true;
        cfg.url = "http://127.0.0.1:8620".into();
    }
    Site::new(Arc::new(cfg), Arc::new(poll::Store::new(data)))
}

/// The made-up data, shown as if it were real: what the public site looks like on a good day.
fn busy() -> Site {
    let mut cfg = config::Config::load().unwrap();
    cfg.soon.clear();
    Site::new(Arc::new(cfg), Arc::new(poll::Store::new(demo::data())))
}

fn quiet() -> Site {
    site_with(Data::default(), false)
}

fn get(s: &Site, path: &str) -> Answer {
    s.answer(Ask { method: "GET", path, host: s.cfg.host(), ..Ask::default() })
}

fn html(a: &Answer) -> String {
    String::from_utf8(a.body.bytes().to_vec()).unwrap()
}

fn header<'a>(a: &'a Answer, name: &str) -> &'a str {
    a.headers.iter().find(|h| h.0 == name).map_or("", |h| h.1.as_str())
}

/// All values of an attribute.
fn values<'a>(page: &'a str, attribute: &str) -> Vec<&'a str> {
    page.split(&format!(" {attribute}=\"")).skip(1).map(|r| r.split('"').next().unwrap()).collect()
}

/// The pages of the map of the site, and those that are not on it.
fn pages(s: &Site) -> Vec<String> {
    let mut all: Vec<String> = s.routes().iter().map(Route::path).collect();
    let (d, _) = s.store.now();
    all.extend(d.players.keys().map(|n| format!("/players/{n}")));
    all.extend(["/players/never-asked".into(), "/no/such/page".into(), "/replays/no-such-replay".into(), "/ladder/no-such-queue".into()]);
    all.extend(d.replays.iter().take(3).map(|r| format!("/replays/{}", r.id)));
    all.extend(d.ladders.keys().map(|k| format!("/ladder/{k}")));
    all
}

/// Reads a page as a strict browser would and says what is wrong with it.
fn whole(at: &str, page: &str, l: Lang) {
    const ALONE: [&str; 9] = ["meta", "link", "img", "input", "br", "hr", "source", "path", "circle"];
    assert!(page.starts_with("<!DOCTYPE html><html lang=\"") && page.ends_with("</html>"), "{at}: not whole");
    assert_eq!(values(page, "lang")[0], l.tag(), "{at}");
    // tags are closed in the order in which they were opened
    let mut open: Vec<&str> = vec![];
    let mut rest = page;
    while let Some(i) = rest.find('<') {
        rest = &rest[i + 1..];
        let end = rest.find('>').unwrap_or_else(|| panic!("{at}: a tag without an end"));
        let tag = &rest[..end];
        let name = tag.trim_start_matches('/').split([' ', '/']).next().unwrap();
        if let Some(closes) = tag.strip_prefix('/') {
            let last = open.pop();
            assert!(last == Some(closes) || ALONE.contains(&closes), "{at}: </{closes}> after <{last:?}>");
            if ALONE.contains(&closes) && last != Some(closes) {
                open.extend(last);
            }
        } else if !tag.starts_with('!') && (!ALONE.contains(&name) || rest[end..].starts_with(&format!("></{name}>"))) {
            open.push(name);
        }
        rest = &rest[end + 1..];
        if name == "script" && !tag.starts_with('/') {
            rest = &rest[rest.find("</script>").unwrap()..];
        }
    }
    assert!(open.is_empty(), "{at}: left open: {open:?}");
    assert_eq!(page.matches("<h1").count(), 1, "{at}: one heading of the page");
    assert_eq!(page.matches("<img").count(), values(page, "alt").len(), "{at}: a picture without alt");
    let title = page.split("<title>").nth(1).unwrap().split("</title>").next().unwrap();
    assert!(title.chars().count() > 5 && title.chars().count() < 110, "{at}: title {title:?}");
    assert!(!values(page, "content")[1].is_empty(), "{at}: no description");
    // nothing left to be filled in, no markup of ours left over, nothing empty
    for bad in ["{@", "{n}", "{v}", "{who}", "{when}", "{name}", "{date}", "{a}", "{b}", "{s}", "{os}", "{l}", "{p}", "**", "](", "href=\"\"", "src=\"\"", "undefined", "<p></p>", "<li></li>", "<h2></h2>"] {
        assert!(!page.contains(bad), "{at}: {bad}");
    }
    let ids = values(page, "id");
    assert_eq!(ids.iter().collect::<HashSet<_>>().len(), ids.len(), "{at}: an id twice: {ids:?}");
}

/// Everything a page loads is our own and there; every link inside the site leads to a page. Links to be followed are added to `todo`.
fn links(at: &str, page: &str, todo: &mut BTreeSet<String>) {
    let ids: HashSet<&str> = values(page, "id").into_iter().collect();
    let head = page.split("</head>").next().unwrap();
    let loads = values(page, "src").into_iter().chain(values(page, "srcset").into_iter().flat_map(|s| s.split(", ").map(|x| x.split(' ').next().unwrap())));
    for u in loads {
        assert!(assets::by_url(u).is_some() || u.starts_with("/icon/"), "{at}: loads {u}");
    }
    for l in head.split("<link ").skip(1).map(|l| l.split('>').next().unwrap()).filter(|l| l.contains("stylesheet") || l.contains("icon") || l.contains("preload")) {
        let l = format!(" {l}");
        let u = values(&l, "href")[0];
        assert!(assets::by_url(u).is_some(), "{at}: loads {u}");
    }
    for u in values(page.split("<body").nth(1).unwrap(), "href") {
        if let Some(id) = u.strip_prefix('#') {
            assert!(ids.contains(id), "{at}: {u} is not on the page");
        } else if u.starts_with('/') {
            todo.insert(u.split('#').next().unwrap().to_string());
        } else {
            // (some makers' pages are older than https)
            assert!(u.starts_with("https://") || (at.contains("/content") && u.starts_with("http://")), "{at}: {u}");
        }
    }
}

#[test]
fn words_are_whole() {
    let en = words::table(Lang::En);
    let holes = |s: &str| s.split('{').skip(1).map(|x| x.split('}').next().unwrap().to_string()).collect::<BTreeSet<_>>();
    let to = |s: &str| s.split("](").skip(1).map(|x| x.split(')').next().unwrap().to_string()).collect::<Vec<_>>();
    let mut wrong = vec![];
    for l in ALL {
        let t = words::table(l);
        for (k, v) in en {
            let Some(w) = t.get(k) else {
                // Chinese has one form for all numbers
                if !(k.ends_with("-one") && t.contains_key(&k.replace("-one", "-other"))) {
                    wrong.push(format!("{}: {k} is missing", l.tag()));
                }
                continue;
            };
            if v.is_empty() != w.is_empty() {
                wrong.push(format!("{}: {k} is empty", l.tag()));
            }
            if !k.ends_with("-one") && holes(v) != holes(w) {
                wrong.push(format!("{}: {k} has {:?} instead of {:?}", l.tag(), holes(w), holes(v)));
            }
            if to(v) != to(w) {
                wrong.push(format!("{}: {k} links to {:?} instead of {:?}", l.tag(), to(w), to(v)));
            }
            if v.trim().lines().count() != w.trim().lines().count() {
                wrong.push(format!("{}: {k} has another number of lines", l.tag()));
            }
            if w.matches("**").count() % 2 != 0 || w.matches('`').count() % 2 != 0 {
                wrong.push(format!("{}: {k}: ** or ` without its partner", l.tag()));
            }
        }
        wrong.extend(t.keys().filter(|k| !en.contains_key(*k) && !k.ends_with("-few")).map(|k| format!("{}: {k} is not in en.toml", l.tag())));
        assert_eq!(t["months"].split(' ').count(), 12, "{}", l.tag());
    }
    assert!(wrong.is_empty(), "{}", wrong.join("\n"));
}

/// Texts nobody shows any more should go, and `t` only breaks down for a missing key when a page is made.
#[test]
fn words_are_used() {
    let mut code = String::new();
    for f in ["src/view/mod.rs", "src/view/home.rs", "src/view/info.rs", "src/view/play.rs", "src/words.rs"] {
        code += &std::fs::read_to_string(f).unwrap();
    }
    let made = ["shot-", "dl-kind-", "steps-", "os-", "s1", "s2", "s3", "s4", "wl", "th-", "ct-", "tm-", "state-", "preset-", "nav-", "file-"];
    let unused: Vec<_> = words::table(Lang::En)
        .keys()
        .filter(|k| !made.iter().any(|m| k.starts_with(m)))
        .filter(|k| {
            let stem = k.trim_end_matches("-one").trim_end_matches("-other").trim_end_matches("-zero");
            !code.contains(&format!("\"{k}\"")) && !code.contains(&format!("\"{stem}\""))
        })
        .collect();
    assert!(unused.is_empty(), "{unused:?}");
}

fn every_page(s: &Site, demo: bool) {
    let mut todo = BTreeSet::new();
    let mut n = 0;
    for l in ALL {
        for p in pages(s) {
            let systems: &[Os] = if p == "/" || p == "/download" || p.starts_with("/games/") { &SYSTEMS } else { &SYSTEMS[..1] };
            for os in systems {
                let agent = match os {
                    Os::Windows => "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
                    Os::Linux => "Mozilla/5.0 (X11; Linux x86_64)",
                    Os::Mac => "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
                    Os::Android => "Mozilla/5.0 (Linux; Android 15; Pixel 9)",
                    Os::Ios => "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)",
                    Os::Unknown => "curl/8",
                };
                assert_eq!(Os::of(agent), *os);
                let path = format!("/{}{p}", l.tag());
                let a = s.answer(Ask { method: "GET", path: &path, host: s.cfg.host(), agent, ..Ask::default() });
                let at = format!("{path} ({os:?})");
                let gone = p.contains("no") && (p.contains("/no/") || p.contains("no-such") || p.ends_with("/nobody"));
                assert_eq!(a.status, if gone { 404 } else { 200 }, "{at}");
                let page = html(&a);
                whole(&at, &page, l);
                links(&at, &page, &mut todo);
                assert_eq!(page.contains(&*maud::html!((words::t(l, "demo"))).into_string()), demo, "{at}: DEMO");
                n += 1;
            }
        }
    }
    assert!(n > 150, "{n}");
    for u in &todo {
        let a = get(s, u);
        let name = u.rsplit('/').next().unwrap();
        assert!(a.status == 200 || u.contains("no-such") || (u.contains("/players/") && a.status == 404 && valid_name(name)), "{u}: {}", a.status);
    }
}

#[test]
fn every_page_when_a_lot_is_going_on() {
    every_page(&busy(), false);
}

#[test]
fn every_page_when_nothing_is_known() {
    every_page(&quiet(), false);
}

#[test]
fn every_page_of_the_demo() {
    every_page(&site_with(demo::data(), true), true);
}

#[test]
fn live_pieces() {
    for s in [busy(), quiet()] {
        for l in ALL {
            for (p, _) in s.routes().iter().map(|r| (r.path(), 0)).chain([("/players/anna".to_string(), 0), ("/players/never-asked".to_string(), 0)]) {
                for part in values(&html(&get(&s, &format!("/{}{p}", l.tag()))), "data-live") {
                    let a = get(&s, &format!("/live/{}/{part}", l.tag()));
                    assert_eq!(a.status, 200, "{part}");
                    // the page contains exactly what the piece says, so that nothing jumps when it renews itself
                    assert!(html(&get(&s, &format!("/{}{p}", l.tag()))).contains(&html(&a)), "{}{p}: {part}", l.tag());
                }
            }
        }
    }
    let s = busy();
    for bad in ["/live/", "/live/de", "/live/xx/rooms", "/live/de/nothing", "/live/de/tournament/none", "/live/de/player/<b>", "/live/de/ladder/1v1"] {
        assert_eq!(get(&s, bad).status, 404, "{bad}");
    }
}

/// Rooms of the engine say their map and games in words; those of older versions have only the name of a file.
#[test]
fn rooms_in_words() {
    let shown = |words: &[(&str, &str)]| {
        let mut d = demo::data();
        d.rooms.truncate(1);
        d.rooms[0].metadata = words.iter().map(|(k, v)| (k.to_string(), v.to_string())).collect();
        html(&get(&site_with(d, false), "/live/en/rooms"))
    };
    let has = |words: &[(&str, &str)], what: &str| {
        let h = shown(words);
        assert!(h.contains(what), "{words:?}: {what}\n{h}");
    };
    has(&[("game", "0"), ("map", "Vier Inseln 2 × 2")], "The Settlers IV · Map: Vier Inseln 2 × 2 · ");
    has(&[("game", "2"), ("map", "Bergruh"), ("mixed", "0,2")], "The Settlers II + The Settlers IV · Map: Bergruh · ");
    has(&[("game", "0"), ("map", "RD_LSGN5SF0"), ("random", "384")], "The Settlers IV · Random map, 384\u{a0}×\u{a0}384 · ");
    has(&[("game", "0"), ("map", "RD_LSGN5SF0 2 × 2"), ("random", "384")], "Random map, 384\u{a0}×\u{a0}384 (2 × 2) · ");
    // older versions
    has(&[("game", "0"), ("map", "RD_LSGN5SF0")], "The Settlers IV · Random map · ");
    has(&[("game", "3"), ("map", "Zwei_Fluesse")], "The Settlers III · Map: Zwei Fluesse · ");
    // nonsense harms nothing
    has(&[("game", "77"), ("map", "RD_x"), ("mixed", ",9,<b>"), ("random", "<b>")], "<p>Map: RD x · ");
    assert!(!shown(&[]).contains("Map"));
}

/// Names, rooms and tournaments come from strangers.
#[test]
fn strangers_cannot_write_html() {
    const EVIL: &str = "\"><script>alert(1)</script><img src=x onerror=alert(1)>'&";
    let e = || EVIL.to_string();
    let mut d = demo::data();
    for r in &mut d.rooms {
        (r.name, r.host, r.id) = (e(), e(), e());
        r.metadata.insert("map".into(), e());
        r.members = vec![e(), e()];
    }
    for t in &mut d.tournaments {
        (t.name, t.about, t.about_i18n) = (e(), e(), BTreeMap::new());
        t.hosts = vec![e()];
        t.podium = vec![e()];
        t.sign_up = Some("javascript:alert(1)".into());
        for r in &mut t.rounds {
            r.name = e();
            for m in &mut r.matches {
                m.room = Some(e());
                m.replays = vec![e()];
                m.sides.iter_mut().for_each(|s| s.name = e());
            }
        }
    }
    for r in &mut d.replays {
        r.version = e();
        r.players.iter_mut().for_each(|p| p.name = e());
    }
    for t in d.ladders.values_mut() {
        t.standings.iter_mut().for_each(|s| s.username = e());
    }
    d.leaders.iter_mut().for_each(|l| l.username = e());
    for a in &mut d.achievements {
        (a.name, a.description) = ([("en".into(), e())].into(), [("en".into(), e())].into());
    }
    for n in &mut d.news {
        n.words = [("en".into(), format!("- {EVIL}\n- [x](javascript:alert(1)) **b**"))].into();
    }
    let s = site_with(d, false);
    for r in s.routes().iter().map(Route::path).chain(["/replays/demo-0".into(), "/players/anna".into()]) {
        let page = html(&get(&s, &format!("/en{r}")));
        assert!(!page.contains("<script>alert") && !page.contains("onerror=alert(1)>'") && !page.contains("href=\"javascript"), "{r}");
        assert_eq!(page.matches("<script").count(), if r == "/play" { 3 } else { 2 }, "{r}");
    }
    let feed = html(&get(&s, "/en/news.xml"));
    assert!(!feed.contains("<script"));
}

/// The news of a version stand under the games they are about.
/// As GitHub lists them, newest first.
#[test]
fn test_versions_are_not_for_everybody() {
    let list = r#"[
        {"tag_name": "v0.6.1", "draft": true, "prerelease": false},
        {"tag_name": "v0.6.0-17", "draft": false, "prerelease": true},
        {"tag_name": "v0.6.0", "draft": false, "prerelease": false},
        {"tag_name": "v0.5.9"}
    ]"#;
    let mut all: Vec<Release> = serde_json::from_str(list).unwrap();
    all.retain(Release::finished);
    assert_eq!(all.iter().map(Release::version).collect::<Vec<_>>(), ["0.6.0", "0.5.9"]);
}

#[test]
fn news_by_game() {
    let one = |text: &str| News { version: "0.5.1".into(), text: text.into(), ..Default::default() };
    let n = one("- Settlers III: smoke\n- One menu for all games\n- The Settlers IV: rings\n- Settlers IV on Windows: dragging\n- 《工人物语 IV》：圆圈\n- The Settlers II and III: signs\n- New option: more\n- Widelands: trees");
    let is: Vec<_> = n.by_game(Lang::En).into_iter().map(|(g, l)| (g.unwrap_or("all"), l.join(" | "))).collect();
    let is: Vec<_> = is.iter().map(|(g, l)| (*g, l.as_str())).collect();
    assert_eq!(is, [("all", "One menu for all games | The Settlers II and III: signs | New option: more"), ("s4", "Rings | Settlers IV on Windows: dragging | 圆圈"), ("s3", "Smoke"), ("wl", "Trees")]);
    // one part alone needs no heading and keeps its lines
    assert_eq!(one("- Settlers IV: rings").by_game(Lang::En), [(None, vec!["Settlers IV: rings".to_string()])]);
    assert!(one("").by_game(Lang::En).is_empty());
}

/// One line above the notes says what a version brings, in the notes' own words.
#[test]
fn headlines() {
    let head = |en: &str, de: &str| {
        let n = News { text: en.into(), words: if de.is_empty() { Default::default() } else { [("de".to_string(), de.to_string())].into() }, ..Default::default() };
        (n.headline(Lang::En), n.headline(Lang::De))
    };
    let en = |s: &str| head(s, "").0.map(|h| h.0);
    // the shortest beginning among the first five lines, and the same line in every language
    let long = "- Help (F1): lists that have only names take the whole width, and whoever plays with a controller sees no keys any more";
    let (e, d) = head(&format!("{long}\n- The page before a match is simple again: beside the players there is little"), "- Kurz\n- Die Seite vor einer Partie ist wieder einfach: Neben den Spielern steht wenig");
    assert_eq!((e.unwrap().0.as_str(), d.unwrap().0.as_str()), ("The page before a match is simple again", "Die Seite vor einer Partie ist wieder einfach"));
    assert_eq!(en("- One, and more, and more\n- Two and more\n- Three and more\n- Four and more\n- Five and more\n- Six").unwrap(), "Two and more");
    // names alone tell nothing; dots, quotes and brackets in the middle end nothing
    assert_eq!(en("- The Settlers I and II, and Widelands: the pictures stay crisp. And more").unwrap(), "The Settlers I and II, and Widelands: the pictures stay crisp");
    assert_eq!(en("- Android: the back button (or gesture) closes windows (new)").unwrap(), "Android: the back button (or gesture) closes windows");
    assert_eq!(en("- A small online setup (0.6 MB): it is new").unwrap(), "A small online setup (0.6 MB): it is new");
    assert_eq!(head("- x", "- Zwei Ansichten, z. B. „Holz. Und Stein“, sind neu; mehr davon").1.unwrap().0, "Zwei Ansichten, z. B. „Holz. Und Stein“, sind neu");
    let pl = News { text: "- x".into(), words: [("pl".to_string(), "- Strona „Która gra? Ta” jest nowa. I jeszcze coś".to_string())].into(), ..Default::default() };
    assert_eq!(pl.headline(Lang::Pl).unwrap().0, "Strona „Która gra? Ta” jest nowa");
    // the line it comes from is known, with what else it says
    let rest = |s: &str| head(s, "").0.map(|h| (h.1, h.2)).unwrap();
    assert_eq!(rest("- Trees grow."), (0, String::new()));
    assert_eq!(rest("- Trees grow. And (often) fall."), (0, "And (often) fall.".into()));
    assert_eq!(rest("- Trees and bushes and flowers grow (only by day)."), (0, "Only by day".into()));
    // nothing short, nothing at all: the number stands alone
    assert_eq!(en(&format!("- {}", "long ".repeat(40))), None);
    assert_eq!(en("_The macOS version may come later._\n<!-- x -->"), None);

    let mut d = demo::data();
    d.news[0].text = "- Trees grow.\n- Houses stand still for a long time".into();
    d.news[0].words.clear();
    let s = site_with(d, false);
    let page = html(&get(&s, "/en/news"));
    assert!(page.contains("<p class=\"headline\">Trees grow</p>") && !page.contains("<li>Trees grow"), "said once");
    assert!(html(&get(&s, "/en/news.xml")).contains(": Trees grow</title>"));
    let of = format!("/en/news/{}", s.store.now().0.news[0].version);
    assert!(!html(&get(&s, &of)).contains("<li>Trees grow"), "nor on its own page");
}

/// The newest versions are told, those before them have a line each and none is missing.
#[test]
fn older_versions_are_short() {
    let mut d = demo::data();
    while d.news.len() < 12 {
        let n = News { version: format!("0.0.{}", d.news.len()), date: "2026-01-02".into(), text: "- Trees grow. And fall.\n- Houses stand still for a long time".into(), ..Default::default() };
        d.news.push(n);
    }
    let page = html(&get(&site_with(d.clone(), false), "/en/news"));
    assert_eq!(page.matches("class=\"headline\"").count(), 5);
    let old = page.split("id=\"older\"").nth(1).unwrap().split("</section>").next().unwrap();
    assert_eq!((old.matches("<li").count(), old.matches("<p>Trees grow</p>").count() > 0, old.contains("Houses")), (7, true, false));
    d.news.truncate(5);
    assert!(!html(&get(&site_with(d, false), "/en/news")).contains("id=\"older\""));
}

/// On a phone the other systems and what Windows says are folded; at a desk everything lies open. Nothing is left out.
#[test]
fn folded_on_a_phone() {
    let s = busy();
    let page = |agent| html(&s.answer(Ask { method: "GET", path: "/en/download", host: s.cfg.host(), agent, ..Ask::default() }));
    let (android, iphone, desk) = (page("Mozilla/5.0 (Linux; Android 15; Pixel 9)"), page("iPhone"), page("Windows NT 10.0"));
    for w in ["windows", "linux", "macos", "warning"] {
        for p in [&android, &iphone] {
            assert!(p.contains(&format!("<details class=\"way\" id=\"{w}\"")), "{w}");
        }
        assert!(desk.contains(&format!("id=\"{w}\"")) && !desk.contains("<details class=\"way\""), "{w}");
    }
    assert!(android.contains("<section class=\"way\" id=\"android\"") && iphone.contains("<details class=\"way\" id=\"android\""));
    // checksums stand folded below the names, each with its file
    let sums = desk.split("<details class=\"fold\"").nth(1).unwrap().split("</details>").next().unwrap();
    assert!(sums.matches("data-copy=").count() > 3 && !sums.contains(" open"));
}

/// Nobody there: when a match was last played, what comes next, and where people are.
#[test]
fn nobody_plays() {
    let shown = |f: &dyn Fn(&mut Data)| {
        let mut d = demo::data();
        d.rooms.clear();
        f(&mut d);
        html(&get(&site_with(d, false), "/en/watch"))
    };
    let page = shown(&|_| ());
    let open = page.split("data-live=\"rooms\"").nth(1).unwrap().split("</section>").next().unwrap();
    for x in ["Last played: <time", "Next tournament: <a href=\"/en/tournaments/demo-new-year\">New Year Cup</a>", "Discord"] {
        assert!(open.contains(x), "{x}: {open}");
    }
    assert_eq!(page.matches("Join the Discord server").count(), 1);
    let page = shown(&|d| {
        d.replays.clear();
        d.features.clear();
    });
    assert!(!page.contains("Last played") && !page.contains("Next tournament"));
    assert!(
        shown(&|d| {
            d.replays.clear();
            d.played = 1_798_156_800;
        })
        .contains("2026-12-25T00:00:00Z")
    );
    assert_eq!(html(&get(&busy(), "/en/watch")).matches("Join the Discord server").count(), 1);
}

#[test]
fn demo_is_not_for_the_public() {
    let mut c = config::Config::load().unwrap();
    assert!(c.is_public(), "{}", c.url);
    for (url, public) in [("http://127.0.0.1:8620", false), ("http://localhost:1", false), ("http://site.test", false), ("https://wusel.warpzone.gg", true), ("http://localhost.example.org", true), ("http://1.2.3.4:80", true)] {
        c.url = url.into();
        assert_eq!(c.is_public(), public, "{url}");
    }
}

#[test]
fn requests() {
    let s = busy();
    let ask = |method, path, languages, tag, encodings| s.answer(Ask { method, path, host: "wusel.warpzone.gg", languages, tag, encodings, ..Ask::default() });
    // only looking is allowed
    for m in ["POST", "PUT", "DELETE", "OPTIONS", "TRACE", "PATCH"] {
        let a = ask(m, "/", "", "", "");
        assert_eq!((a.status, header(&a, "allow")), (405, "GET, HEAD"));
    }
    // the first page speaks the language of the browser; every other address gets it in front
    assert!(html(&ask("GET", "/", "de-AT,de;q=0.9,en;q=0.5", "", "")).contains("<html lang=\"de\""));
    assert!(html(&ask("GET", "/", "pt,ja", "", "")).contains("<html lang=\"en\""));
    let a = ask("GET", "/ladder", "fr", "", "");
    assert_eq!((a.status, header(&a, "location"), header(&a, "vary")), (302, "/fr/ladder", "accept-language"));
    for (from, status, to) in [("/de", 301, "/de/"), ("/de/ladder/", 301, "/de/ladder"), ("/zh/games", 301, "/zh-Hans/games")] {
        let a = ask("GET", from, "", "", "");
        assert_eq!((a.status, header(&a, "location")), (status, to), "{from}");
    }
    // whoever has a page is told that it is still the same
    let a = ask("GET", "/de/games", "", "", "gzip, br");
    let tag = header(&a, "etag").to_string();
    assert_eq!((a.status, header(&a, "content-encoding"), header(&a, "cache-control")), (200, "br", "no-cache"));
    let b = ask("GET", "/de/games", "", &tag, "gzip, br");
    assert_eq!((b.status, b.body.bytes().len()), (304, 0));
    assert_eq!(ask("GET", "/de/games", "", "\"other\"", "").status, 200);
    // files keep their names for ever, because the name says what is in them
    let f = ask("GET", assets::url("site.css"), "", "", "br");
    assert_eq!((f.status, header(&f, "content-encoding")), (200, "br"));
    assert!(header(&f, "cache-control").contains("immutable"));
    assert_eq!(ask("GET", "/a/site.0000000000.css", "", "", "").status, 404);
    // another name is forwarded, but not a check on the machine itself
    let other = s.answer(Ask { method: "GET", path: "/de/games", host: "www.example.org", ..Ask::default() });
    assert_eq!((other.status, header(&other, "location")), (301, "https://wusel.warpzone.gg/de/games"));
    assert_eq!(s.answer(Ask { method: "GET", path: "/de/games", host: "127.0.0.1:8621", ..Ask::default() }).status, 200);
    // the form
    let find = |query| s.answer(Ask { method: "GET", path: "/de/players", query, host: "wusel.warpzone.gg", ..Ask::default() });
    assert_eq!((find("name=Anna").status, header(&find("name=Anna"), "location")), (303, "/de/players/Anna"));
    assert_eq!(header(&find("name=%3Cb%3E"), "location"), "/de/players");
    // strange addresses
    for p in ["//evil.example", "/../../etc/passwd", "/de/%2e%2e/x", "/a/", "/icon/../x.png", "/de/players/<b>", "/de/news/", "/.env", "/wp-login.php", "/en/games/settlers-9"] {
        let a = ask("GET", p, "", "", "");
        assert!(a.status == 404 || (a.status == 301 && header(&a, "location").starts_with("/de/")), "{p}: {}", a.status);
    }
    assert_eq!(ask("GET", &format!("/{}", "x/".repeat(9000)), "", "", "").status, 404);
}

#[test]
fn every_answer_is_locked_down() {
    let s = busy();
    for p in ["/", "/de/", "/ladder", "/nothing", "/version", "/health", "/robots.txt", "/sitemap.xml", assets::url("site.js"), "/en/news.xml"] {
        let a = get(&s, p);
        let c = header(&a, "content-security-policy");
        assert!(c.starts_with("default-src 'none'") && !c.contains("unsafe") && !c.contains("http"), "{p}: {c}");
        assert_eq!(header(&a, "x-content-type-options"), "nosniff");
        assert!(header(&a, "set-cookie").is_empty());
    }
    // the one script inside a page is the one that is allowed, and nothing else runs or is styled in there
    let page = html(&get(&s, "/en/"));
    assert!(page.contains(&format!("<script>{}</script>", assets::FIRST_JS)));
    assert!(!page.contains(" onclick") && !page.contains(" style=\"") && !page.contains("<style"));
}

/// Widelands is an add-on: its page is there, and one place on the page of the games leads to it.
#[test]
fn widelands_stands_in_one_place() {
    let s = busy();
    let links = |p: &str| html(&get(&s, p)).matches("/games/widelands\"").count();
    // (each page also names itself in seven languages in its head, so its own is not asked)
    for l in ALL {
        let l = l.tag();
        for p in ["", "download", "games/settlers-2", "content"] {
            assert_eq!(links(&format!("/{l}/{p}")), 0, "/{l}/{p}");
        }
        assert_eq!(links(&format!("/{l}/games")), 1, "/{l}/games");
        assert_eq!(get(&s, &format!("/{l}/games/widelands")).status, 200);
    }
}

#[test]
fn for_machines() {
    let s = busy();
    let map = html(&get(&s, "/sitemap.xml"));
    assert!(map.contains("<loc>https://wusel.warpzone.gg/zh-Hans/games/widelands</loc>"));
    assert!(map.contains("/play<") && !map.contains("/players/"));
    let robots = html(&get(&s, "/robots.txt"));
    assert!(robots.contains("Sitemap: https://wusel.warpzone.gg/sitemap.xml"));
    let v: serde_json::Value = serde_json::from_slice(get(&s, "/version").body.bytes()).unwrap();
    assert!(v["version"].is_string() && v["commit"].is_string() && v["since"].is_string() && v["last_update"].is_null());
    for l in ALL {
        let feed = html(&get(&s, &format!("/{}/news.xml", l.tag())));
        assert!(feed.contains("<entry>") && feed.trim_end().ends_with("</feed>"));
    }
    assert!(html(&get(&site_with(demo::data(), true), "/robots.txt")).contains("Disallow: /\n"));
}

/// The first page without its big pictures: what has to be there before anything can be read.
#[test]
fn first_view_is_small() {
    let s = busy();
    for l in ALL {
        let a = s.answer(Ask { method: "GET", path: &format!("/{}/", l.tag()), host: s.cfg.host(), encodings: "br", ..Ask::default() });
        let plain = html(&get(&s, &format!("/{}/", l.tag())));
        let size = |u: &str| assets::by_url(u).map_or(0, |f| f.packed.unwrap_or(f.bytes).len());
        let head = plain.split("<body").next().unwrap();
        let more: usize = values(head, "href").iter().chain(&values(head, "src")).filter(|u| [".css", ".js", ".woff2"].iter().any(|e| u.ends_with(e))).map(|u| size(u)).sum();
        let all = a.body.bytes().len() + more;
        assert!(all < 150_000, "{}: {all}", l.tag());
    }
}

#[test]
fn the_right_file() {
    use files::Kind::*;
    let d = demo::data();
    let name = |k| files::newest(&d, k).map(|(_, a)| a.name.as_str());
    assert_eq!(name(Setup), Some("wusel-engine-setup.exe"));
    assert!(name(Windows).unwrap().contains("windows"));
    assert!(name(Android).unwrap().ends_with(".apk"));
    for (n, k) in [
        ("wusel-engine-linux-x86_64.tar.gz", Some(Linux)),
        ("wusel-tool-linux-x86_64.tar.gz", Some(ToolLinux)),
        ("whats-new.json", None),
        ("Wusel-Engine-Setup.exe", Some(Setup)),
        ("Wusel-Engine-Online-Setup.exe", Some(Online)),
        ("Wusel-Engine-Online-Setup.zip", None),
        ("Wusel-Engine-x86_64.AppImage", Some(AppImage)),
        ("Wusel-Engine-x86_64.AppImage.zsync", None),
        ("SHA256SUMS", Some(Sums)),
        ("something.txt", None),
    ] {
        assert_eq!(files::Kind::of(n), k, "{n}");
    }
    // one file for a system, or once more under a name with the version and `-wz` as older releases have it: the same one is offered
    let file = |n: &str| Asset { name: n.into(), ..Asset::default() };
    let mut one = demo::data();
    for more in [&[][..], &["wusel-engine-0.5.1-macos-universal.zip", "wusel-engine-wz-0.5.1-macos-universal.zip"]] {
        one.releases[0].tag_name = "v0.5.1".into();
        one.releases[0].assets = more.iter().chain(&["Wusel-Engine-macOS.zip"]).map(|n| file(n)).collect();
        assert_eq!(files::newest(&one, Mac).unwrap().1.name, "Wusel-Engine-macOS.zip");
        assert_eq!(files::all_of(&one.releases[0]).len(), 1);
    }
    let s = busy();
    let shown = |agent| html(&s.answer(Ask { method: "GET", path: "/en/", host: s.cfg.host(), agent, ..Ask::default() }));
    // Windows: the small setup that loads the newest version, and the whole one where a release has no small one
    assert!(shown("Windows NT 10.0").contains("Wusel-Engine-Online-Setup.exe\""));
    // (it has a repository of its own, and its address is the same for ever)
    let own = "https://github.com/wusel-engine/setup/releases/latest/download/Wusel-Engine-Online-Setup";
    // and it counts its versions itself: that is no older engine
    assert!(!shown("Windows NT 10.0").contains("class=\"sorry\""));
    assert!(shown("Windows NT 10.0").contains(&format!("href=\"{own}.exe\"")));
    assert_eq!(files::line(&d), Some(format!("curl -fsSL {own}.sh | sh")));
    let mut whole = demo::data();
    whole.setup = None;
    assert!(files::newest(&whole, Online).unwrap().1.browser_download_url.contains("/wusel-engine/releases/"));
    whole.releases.iter_mut().for_each(|r| r.assets.retain(|a| files::Kind::of(&a.name) != Some(Online)));
    let whole = site_with(whole, false);
    let page = html(&whole.answer(Ask { method: "GET", path: "/en/", host: whole.cfg.host(), agent: "Windows NT 10.0", ..Ask::default() }));
    assert!(page.contains("wusel-engine-setup.exe\""));
    let there = |s: &Site| html(&s.answer(Ask { method: "GET", path: "/en/download", host: s.cfg.host(), agent: "X11; Linux x86_64", ..Ask::default() })).contains("curl -fsSL");
    assert!(there(&s) && !there(&whole));
    // (on Linux and on a Mac, each with its own words)
    let page = html(&s.answer(Ask { method: "GET", path: "/en/download", host: s.cfg.host(), agent: "Macintosh; Intel Mac OS X", ..Ask::default() }));
    assert_eq!(page.matches("data-copy=\"curl -fsSL").count(), 2);
    assert!(page.contains("into your Applications, without"));
    assert!(shown("X11; Linux x86_64").contains("-linux-x86_64.tar.gz\""));
    assert!(!shown("iPhone").contains(".apk\""));
    // the address of a button stays the same with every release; beside a checksum stands the file it belongs to
    let on = |r: usize, n: &str| Asset { name: n.into(), browser_download_url: format!("https://github.com/a/b/releases/download/{}/{n}", d.releases[r].tag_name), ..Asset::default() };
    let from = |r: usize, n: &str| files::address(&d, &d.releases[r], &on(r, n));
    assert_eq!(from(0, "Wusel-Engine-Online-Setup.exe"), "https://github.com/a/b/releases/latest/download/Wusel-Engine-Online-Setup.exe");
    let named = format!("wusel-engine-{}-macos.zip", d.releases[0].version());
    assert_eq!(from(0, &named), on(0, &named).browser_download_url);
    assert_eq!(from(1, "Wusel-Engine-Online-Setup.exe"), on(1, "Wusel-Engine-Online-Setup.exe").browser_download_url);
    // a release without a file for macOS: the last one that has one, and said so
    let mut d = demo::data();
    assert!(d.releases.len() > 1 && !shown("Macintosh; Intel Mac OS X").contains("not there for macOS yet"));
    let old = d.releases[1].version().to_string();
    d.releases[0].assets.retain(|a| files::Kind::of(&a.name) != Some(Mac));
    let s = site_with(d, false);
    for path in ["/en/", "/en/download"] {
        let mac = html(&s.answer(Ask { method: "GET", path, host: s.cfg.host(), agent: "Macintosh; Intel Mac OS X", ..Ask::default() }));
        assert!(mac.contains("not there for macOS yet") && mac.contains(&format!("/v{old}/wusel-engine-{old}-macos")), "{path}");
    }
}

#[test]
fn an_outage_is_said() {
    let mut d = demo::data();
    d.heard.insert("rooms".into(), now() - 7200);
    let s = site_with(d, false);
    assert!(html(&get(&s, "/en/watch")).contains("Warpzone does not answer"));
    assert!(!html(&get(&busy(), "/en/watch")).contains("Warpzone does not answer"));
}

/// What the released engine cannot do yet is not offered.
#[test]
fn soon_is_not_now() {
    let mut s = busy();
    let now = |s: &Site| (html(&get(s, "/en/ladder")).contains("How to take part"), html(&get(s, "/en/ladder")).contains("Ranked matches come with one of the next versions"));
    assert_eq!(now(&s), (true, false));
    let mut cfg = config::Config::load().unwrap();
    cfg.soon = vec!["ranked".into()];
    // (nobody can stand on it then)
    let mut d = demo::data();
    d.ladders.values_mut().for_each(|t| t.standings.clear());
    s = Site::new(Arc::new(cfg), Arc::new(poll::Store::new(d)));
    assert_eq!(now(&s), (false, true));
}

#[test]
fn small_things() {
    assert_eq!(day(0), "1970-01-01");
    assert_eq!(day(1_798_156_800), "2026-12-25");
    assert_eq!(day(951_782_400), "2000-02-29");
    assert_eq!(words::number(Lang::De, 1_234_567), "1.234.567");
    assert_eq!(words::number(Lang::En, 999), "999");
    assert_eq!(words::n(Lang::Ru, "ct-missions", 1), "1 миссия");
    assert_eq!(words::n(Lang::Ru, "ct-missions", 23), "23 миссии");
    assert_eq!(words::n(Lang::Ru, "ct-missions", 12), "12 миссий");
    let polish = [1, 2, 5, 12, 21, 22, 25, 112].map(|n| words::n(Lang::Pl, "ct-missions", n));
    assert_eq!(polish, ["jedna misja", "2 misje", "5 misji", "12 misji", "21 misji", "22 misje", "25 misji", "112 misji"]);
    assert_eq!(words::n(Lang::En, "ct-missions", 1), "one mission");
    assert_eq!(words::n(Lang::Zh, "ct-missions", 1), "1 个任务");
    for (h, l) in [("", Lang::En), ("zh-CN,zh;q=0.9", Lang::Zh), ("ja, ru;q=0.4, es;q=0.8", Lang::Es), ("de;q=0", Lang::En), ("pl-PL,pl;q=0.9,en;q=0.8", Lang::Pl), ("*", Lang::En)] {
        assert_eq!(Lang::wanted(h), l, "{h}");
    }
    assert_eq!(words::rich(Lang::De, "a **b** `c` [d](/news) [e](javascript:x) <i>").into_string(), "a <strong>b</strong> <code>c</code> <a href=\"/de/news\">d</a> [e](javascript:x) &lt;i&gt;");
    for (n, ok) in [("Anna", true), ("a_b-c", true), ("ab", false), ("<script>", false), ("seventeen-letters", false), ("a/b", false)] {
        assert_eq!(valid_name(n), ok, "{n}");
    }
}

/// Addresses of the places to find more: none leads to a file of somebody who has not allowed it.
#[test]
fn makers_are_respected() {
    let v: serde_json::Value = serde_json::from_str(include_str!("../data/sources.json")).unwrap();
    for x in v.as_array().unwrap() {
        let page = x["page"].as_str().or(x["url"].as_str()).unwrap_or_else(|| panic!("no page: {x}"));
        let end = page.to_ascii_lowercase();
        assert!(page.starts_with("http") && ![".zip", ".7z", ".rar", ".exe", ".msi", ".map", ".swd", ".edm"].iter().any(|e| end.ends_with(e)), "{page}");
    }
}

/// The little game finds everything it wants, its first picture needs no JavaScript, and a site without it says nothing of it.
#[test]
fn the_little_game() {
    let mut s = busy();
    let page = html(&get(&s, "/de/play"));
    for name in ["play.js", "play.css", "play-land.avif", "play-land.webp", "play-atlas.avif", "play-atlas.webp", "play-still.avif", "play-still.webp", "play-still-wide.avif", "play-still-wide.webp"] {
        assert!(page.contains(assets::url(name)), "{name}");
    }
    assert!(page.contains("data-get=\"/de/download\"") && page.contains("<noscript>"));
    let visit: usize = ["play.js", "play.css", "play-land.avif", "play-atlas.avif", "play-still.avif"].iter().map(|n| assets::find(n).unwrap().bytes.len()).sum();
    assert!(visit < 700_000, "{visit} bytes");
    assert!(html(&get(&s, "/en/")).contains("href=\"/en/play\""));
    let mut cfg = config::Config::load().unwrap();
    cfg.off.push("play".into());
    s = Site::new(Arc::new(cfg), s.store.clone());
    assert!(!html(&get(&s, "/en/")).contains("/en/play\"") && get(&s, "/en/play").status == 404);
}

/// Only what matters: five parts on the first page, at most five entries in the menu, and nothing that walks about.
#[test]
fn the_first_page_is_calm() {
    let s = busy();
    let page = html(&get(&s, "/en/"));
    let main = page.split("<main").nth(1).unwrap().split("</main>").next().unwrap();
    assert_eq!((main.matches("class=\"hero\"").count(), main.matches("<section").count()), (1, 4));
    let menu = page.split("<nav class=\"parts\"").nth(1).unwrap().split("</nav>").next().unwrap();
    assert!(menu.matches("<a ").count() < 5, "the download is the fifth");
    // every place is still one or two steps away
    for p in ["/ladder", "/achievements", "/tournaments", "/watch", "/replays", "/players", "/play", "/thanks"] {
        assert!(page.contains(&format!("href=\"/en{p}\"")), "{p}");
    }
    assert!(html(&get(&s, "/en/")).contains("Open now") && !html(&get(&quiet(), "/en/")).contains("Open now"));
}

/// Windows: what the button gives is said in words; the sizes stand with the files that are as large as they say.
#[test]
fn the_web_installer_has_no_size() {
    let s = busy();
    let page = html(&s.answer(Ask { method: "GET", path: "/de/", host: s.cfg.host(), agent: "Windows NT 10.0", ..Ask::default() }));
    let red = page.split("class=\"red\"").nth(1).unwrap().split("</a>").next().unwrap();
    assert!(red.contains("Web-Installer") && !red.contains("kB") && !red.contains("MB"), "{red}");
    let more = page.split("<details class=\"drop others\"").nth(1).unwrap().split("</details>").next().unwrap();
    assert!(more.contains("Offline-Installer") && more.contains("ZIP") && more.contains(" MB") && more.contains("/de/download#linux"), "{more}");
    assert!(page.contains("/de/download#warning") && html(&get(&s, "/de/download")).contains("id=\"warning\""));
}
