// SPDX-License-Identifier: GPL-3.0-or-later
//! Made-up players, matches and tournaments, to see and to test what the pages look like when a lot is going on. Every page
//! says DEMO, and the program refuses to show this at the public address.
//!
//! `data/demo.json` is real: two releases, the queue and the achievements as Warpzone and GitHub told them one day.

use crate::data::*;

const NAMES: [&str; 40] = [
    "Anna",
    "Bertil",
    "Cosima",
    "Dragomir",
    "Elif",
    "Frieda",
    "Gustav",
    "Hanne",
    "Ilias",
    "Jolanta",
    "Kasimir",
    "Linnea",
    "Marit",
    "Nuria",
    "Oskar",
    "Paulina",
    "Quirin",
    "Rosalie",
    "Svenja",
    "Tamino",
    "Ulla",
    "Vukan",
    "Wanda",
    "Xaver",
    "Yara",
    "Zdenka",
    "Honigbrot",
    "Steinmetz_7",
    "Waldlaeufer",
    "Schafhirte",
    "Bierbrauerin",
    "Leuchtturm",
    "x_Kiesgrube_x",
    "Muehlrad",
    "Fischerin",
    "Holz-und-Brett",
    "Eselstreiber",
    "Goldwaescher12",
    "Bogenschuetzin",
    "Lagerverwalter16",
];

/// Always the same numbers, so that pictures and tests can be compared.
struct Dice(u64);

impl Dice {
    fn up_to(&mut self, n: u64) -> u64 {
        self.0 = self.0.wrapping_mul(6_364_136_223_846_793_005).wrapping_add(1_442_695_040_888_963_407);
        (self.0 >> 33) % n
    }
}

fn s(x: &str) -> String {
    x.to_string()
}

pub fn data() -> Data {
    let mut d: Data = serde_json::from_str(include_str!("../data/demo.json")).expect("data/demo.json can be read");
    let now = now();
    let (hour, day) = (3600, 86400);
    let mut dice = Dice(4);

    // the ladder: this season and the one before
    let queue = d.queues.first().map_or(s("1v1"), |q| q.id.clone());
    let seasons = vec![s("2026-Q4"), s("2026-Q3")];
    for (i, season) in seasons.iter().enumerate() {
        let mut rating = 2143 - 160 * i as i64;
        let standings = (0..32 - 9 * i)
            .map(|k| {
                rating -= dice.up_to(46) as i64 + 3;
                let games = 5 + dice.up_to(70);
                let wins = games * (62 - k as u64) / 100;
                Standing { rank: k as u64 + 1, username: s(NAMES[(k * 7 + i * 3 + 27) % NAMES.len()]), rating, games, wins }
            })
            .collect();
        d.ladders.insert(format!("{queue}/{season}"), Standings { queue: queue.clone(), season: season.clone(), current_season: seasons[0].clone(), seasons: seasons.clone(), standings, placing: if i == 0 { 6 } else { 0 } });
    }

    // achievements
    d.earned.players = 412;
    for (i, a) in d.achievements.iter_mut().enumerate() {
        a.points = 5 * (1 + dice.up_to(8) as u32);
        d.earned.earned.insert(a.id.clone(), [301, 12, 268, 240, 77, 51, 133, 9, 64, 1, 190, 22, 0, 35][i % 14]);
    }
    if let Some(a) = d.achievements.last_mut() {
        a.hidden = true;
    }
    d.leaders = (0..10).map(|i| Leader { rank: i + 1, username: s(NAMES[(i as usize * 11 + 3) % NAMES.len()]), points: 310 - 23 * i, earned: 13 - i }).collect();

    // open games and matches to look on at
    let room = |id: &str, name: &str, host: usize, players: u64, max: u64, game: &str, map: &str| Room {
        id: s(id),
        name: s(name),
        host: s(NAMES[host]),
        players,
        max_players: max,
        entry: s("open"),
        members: (0..players as usize).map(|k| s(NAMES[(host + k) % NAMES.len()])).collect(),
        created: now - 60 * (host as i64 * 3 + 2),
        metadata: [(s("game"), s(game)), (s("map"), s(map))].into(),
        ..Room::default()
    };
    let with = |mut r: Room, k: &str, v: &str| {
        r.metadata.insert(s(k), s(v));
        r
    };
    let watched = |r: Room, n| Room { spectators: s("everyone"), spectator_delay_s: 120, spectator_count: n, ..r };
    d.rooms = vec![
        room("DEMO-1", "Gemütlich bauen, kein Angriff vor 60 Minuten", 5, 2, 4, "0", "Vier Inseln"),
        with(room("DEMO-2", "Roads and flags", 14, 1, 2, "2", "Bergruh"), "mixed", "0,2"),
        with(room("DEMO-3", "Новички, заходите!", 21, 3, 6, "3", "RD_4K2M7QX"), "random", "384"),
        room("DEMO-4", "", 8, 1, 8, "5", "Lake of Tranquility"),
        watched(Room { ranked: true, ..room("DEMO-5", "", 27, 2, 2, "0", "Zwillingstal") }, 14),
        watched(room("DEMO-6", "Halbfinale", 0, 2, 2, "0", "Zwillingstal"), 1),
    ];

    // replays
    d.replays = (0..23)
        .map(|i| {
            let (a, b) = (dice.up_to(40) as usize, dice.up_to(39) as usize);
            let b = if b >= a { b + 1 } else { b };
            Replay {
                id: format!("demo-{i}"),
                version: d.releases[0].version().into(),
                ranked: true,
                visibility: s("public"),
                size: 90_000 + dice.up_to(700_000),
                created: now - (i as i64 * 7 + 2) * hour,
                duration_ticks: 14_000 + dice.up_to(60_000),
                match_id: None,
                players: [a, b].map(|k| Seat { account: None, name: s(NAMES[k]) }).into(),
            }
        })
        .collect();

    // one tournament of each state, and one with a second chance
    d.features.insert(s("tournaments"));
    d.features.insert(s("achievement_leaders"));
    let cup = |id: &str, name: &str, state: &str, starts: i64, players: u64, max: u64| Tournament {
        id: s(id),
        name: s(name),
        about: s("One evening, map and tribes are drawn before each match.\nWhoever is ten minutes late has lost the match."),
        about_i18n: [(s("de"), s("Ein Abend; Karte und Völker werden vor jeder Partie ausgelost.\nWer zehn Minuten zu spät kommt, hat die Partie verloren."))].into(),
        state: s(state),
        format: s("single"),
        best_of: 3,
        starts,
        players,
        max_players: max,
        hosts: vec![s("Anna")],
        ..Tournament::default()
    };
    d.tournaments = vec![
        Tournament { rounds: knock_out(16, 2, now, &mut dice), ..cup("demo-winter", "Winter Cup", "running", now - 2 * hour, 16, 16) },
        Tournament { sign_up: Some(s("https://example.org/")), sign_up_until: Some(now + 5 * day), ..cup("demo-new-year", "New Year Cup", "upcoming", now + 6 * day, 11, 32) },
        {
            let mut t = cup("demo-autumn", "Autumn Cup", "finished", now - 40 * day, 8, 8);
            t.format = s("double");
            t.rounds = knock_out(8, 9, now - 40 * day, &mut dice);
            t.podium = second_chance(&mut t.rounds, &mut dice);
            t
        },
    ];

    // players: those of the ladder, one with nothing yet, and one nobody knows
    for (i, name) in NAMES.iter().enumerate() {
        let mut p = Player { username: s(name), created: now - (30 + 11 * i as i64) * day, asked: now + day, ..Player::default() };
        for season in &seasons {
            if let Some(x) = d.ladders[&format!("{queue}/{season}")].standings.iter().find(|x| x.username == *name) {
                p.ratings.push(Rating { game: s("wusel-engine"), queue: queue.clone(), season: season.clone(), rating: x.rating, games: x.games, wins: x.wins, placing: false });
            }
        }
        if i != 25 {
            p.earned = d.achievements.iter().enumerate().filter(|(k, _)| (k * 5 + i) % 7 < 4).map(|(k, a)| Got { game: s("wusel-engine"), id: a.id.clone(), unlocked: now - (k as i64 * 3 + 1) * day }).collect();
            p.points = p.earned.iter().filter_map(|g| d.achievements.iter().find(|a| a.id == g.id)).map(|a| u64::from(a.points)).sum();
        }
        d.players.insert(name.to_ascii_lowercase(), p);
    }
    d.players.insert(s("nobody"), Player { asked: now + day, ..Player::default() });
    for k in ["info", "game", "releases", "rooms", "ladder", "earned", "replays", "leaders", "tournaments"] {
        d.heard.insert(s(k), now);
    }
    d
}

/// A bracket for `n` players in which `done` rounds are over and the next one is under way.
fn knock_out(n: usize, done: usize, begin: i64, dice: &mut Dice) -> Vec<Round> {
    let mut left: Vec<String> = (0..n).map(|i| s(NAMES[(i * 3 + 26) % NAMES.len()])).collect();
    let mut rounds = vec![];
    let mut at = 0;
    while left.len() > 1 {
        let name = match left.len() {
            2 => s("Final"),
            4 => s("Semi-finals"),
            8 => s("Quarter-finals"),
            k => format!("Round of {k}"),
        };
        let mut next = vec![];
        let matches = left
            .chunks(2)
            .enumerate()
            .map(|(i, p)| {
                let first = dice.up_to(2) == 0;
                let known = p.iter().all(|x| !x.is_empty());
                let over = at < done || (at == done && i == 0 && known);
                let live = !over && at == done && known;
                next.push(if over { p[usize::from(!first)].clone() } else { String::new() });
                let lost = dice.up_to(2);
                let side = |k: usize| {
                    let won = over && (k == 0) == first;
                    Side { name: p[k].clone(), score: if over { Some(if won { 2 } else { lost }) } else { live.then(|| dice_one(k)) }, won }
                };
                Match {
                    id: format!("m{at}-{i}"),
                    state: s(if over {
                        "finished"
                    } else if live {
                        "running"
                    } else {
                        "waiting"
                    }),
                    sides: vec![side(0), side(1)],
                    starts: Some(begin + 2700 * at as i64),
                    room: live.then(|| s("DEMO-6")),
                    replays: if over { vec![format!("demo-{}", (at * 5 + i) % 23)] } else { vec![] },
                }
            })
            .collect();
        rounds.push(Round { name, side: s("upper"), matches });
        left = next;
        at += 1;
    }
    rounds
}

fn dice_one(k: usize) -> u64 {
    u64::from(k == 0)
}

/// The second row of a double knock-out for eight, and who stood on the podium.
fn second_chance(rounds: &mut Vec<Round>, dice: &mut Dice) -> Vec<String> {
    let losers = |r: &Round| r.matches.iter().flat_map(|m| m.sides.iter().filter(|x| !x.won).map(|x| x.name.clone())).collect::<Vec<_>>();
    let falls: Vec<Vec<String>> = rounds.iter().map(losers).collect();
    let mut n = 0;
    let mut play = |name: &str, names: &[String]| -> (Round, Vec<String>) {
        let mut through = vec![];
        let matches = names
            .chunks(2)
            .map(|p| {
                let w = dice.up_to(2) as usize;
                through.push(p[w].clone());
                n += 1;
                Match { id: format!("l{n}"), state: s("finished"), sides: (0..2).map(|k| Side { name: p[k].clone(), score: Some(if k == w { 2 } else { 1 }), won: k == w }).collect(), ..Match::default() }
            })
            .collect();
        (Round { name: s(name), side: s("lower"), matches }, through)
    };
    let mix = |a: Vec<String>, b: &[String]| a.into_iter().zip(b.iter().cloned()).flat_map(|(x, y)| [x, y]).collect::<Vec<_>>();
    let (r1, t) = play("Round 1", &falls[0]);
    let (r2, t) = play("Round 2", &mix(t, &falls[1]));
    let (r3, t) = play("Round 3", &t);
    let (r4, t) = play("Round 4", &mix(t, &falls[2]));
    let third = r4.matches[0].sides.iter().find(|x| !x.won).unwrap().name.clone();
    let best = rounds.last().unwrap().matches[0].sides.iter().find(|x| x.won).unwrap().name.clone();
    rounds.extend([r1, r2, r3, r4]);
    let (mut last, w) = play("Grand final", &[best.clone(), t[0].clone()]);
    last.side = s("upper");
    let other = if w[0] == best { t[0].clone() } else { best };
    rounds.push(last);
    vec![w[0].clone(), other, third]
}
