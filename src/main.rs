// SPDX-License-Identifier: GPL-3.0-or-later
//! The players' site of Wusel Engine: one program with everything in it.
//!
//!     wusel-site                 serves the site (settings: site.toml, SITE_… in the environment)
//!     wusel-site --demo          with made-up players and tournaments, for tests and pictures; never at the public address
//!     wusel-site --check         reads its data, makes every page once and says whether all is well
//!     wusel-site --health        asks the site that runs beside it whether it answers (for the container)
//!     wusel-site --version

mod assets;
mod config;
mod data;
mod demo;
mod files;
mod http;
mod poll;
mod route;
#[cfg(test)]
mod tests;
mod view;
mod words;

use std::sync::Arc;
use std::time::Duration;

use http_body_util::Full;
use hyper::body::{Bytes, Incoming};
use hyper::{Request, Response, header};

use http::{Ask, Body, Site};

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let has = |a: &str| args.iter().any(|x| x == a);
    if has("--version") {
        println!("{} {}", assets::VERSION, assets::COMMIT);
        return;
    }
    let mut cfg = config::Config::load().unwrap_or_else(|e| fail(&e));
    if has("--health") {
        return health(&cfg.listen).unwrap_or_else(|e| fail(&e.to_string()));
    }
    cfg.demo = has("--demo");
    if cfg.demo {
        if std::env::var("SITE_URL").is_err() {
            cfg.url = format!("http://{}", cfg.listen);
        }
        if cfg.is_public() {
            fail("--demo shows made-up data: it does not run at a public address (SITE_URL)");
        }
        cfg.state = None;
    }
    let data = match (&cfg.state, cfg.demo) {
        (_, true) => demo::data(),
        (Some(dir), _) => poll::read_state(dir).unwrap_or_default(),
        _ => data::Data::default(),
    };
    let store = Arc::new(poll::Store::new(data));
    let cfg = Arc::new(cfg);
    let site = Arc::new(Site::new(cfg.clone(), store.clone()));
    if has("--check") {
        match check(&site) {
            Ok((n, slowest, page)) => println!("{} {}: {n} pages are well, the slowest took {:.1} ms ({page})", assets::VERSION, assets::COMMIT, slowest.as_secs_f64() * 1000.0),
            Err(e) => fail(&e),
        }
        return;
    }
    if !cfg.demo {
        std::thread::Builder::new()
            .name("poll".into())
            .spawn(move || {
                // a mistake in there must not be the end of all news
                loop {
                    let _ = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| poll::run(cfg.clone(), store.clone())));
                    std::thread::sleep(Duration::from_secs(30));
                }
            })
            .expect("a thread");
    }
    let rt = tokio::runtime::Builder::new_current_thread().enable_all().build().expect("a runtime");
    if let Err(e) = rt.block_on(serve(site)) {
        fail(&e.to_string());
    }
}

fn fail(e: &str) -> ! {
    eprintln!("{e}");
    std::process::exit(1)
}

/// Whether the site at this address answers.
fn health(listen: &str) -> std::io::Result<()> {
    use std::io::{Read as _, Write as _};
    let port = listen.rsplit(':').next().unwrap_or("");
    let at = format!("127.0.0.1:{port}").parse().map_err(|_| std::io::Error::other("SITE_LISTEN has no port"))?;
    let mut s = std::net::TcpStream::connect_timeout(&at, Duration::from_secs(3))?;
    s.set_read_timeout(Some(Duration::from_secs(3)))?;
    s.write_all(b"GET /health HTTP/1.1\r\nhost: localhost\r\nconnection: close\r\n\r\n")?;
    let mut answer = String::new();
    s.take(8192).read_to_string(&mut answer)?;
    if answer.starts_with("HTTP/1.1 200 ") && answer.ends_with("ok\n") { Ok(()) } else { Err(std::io::Error::other("it does not answer as it should")) }
}

/// Every page in every language once, as a visitor would get it. How many, and which took longest.
fn check(site: &Site) -> Result<(usize, Duration, String), String> {
    let mut n = 0;
    let mut slowest = (Duration::ZERO, String::new());
    let mut one = |path: &str| {
        n += 1;
        let begin = std::time::Instant::now();
        let a = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| site.answer(Ask { method: "GET", path, host: site.cfg.host(), ..Ask::default() }))).map_err(|_| format!("{path}: broke down"))?;
        if begin.elapsed() > slowest.0 {
            slowest = (begin.elapsed(), path.to_string());
        }
        if a.status != 200 {
            return Err(format!("{path}: {}", a.status));
        }
        let body = String::from_utf8_lossy(a.body.bytes());
        if path.ends_with(".xml") || body.trim_end().ends_with("</html>") { Ok(()) } else { Err(format!("{path}: not whole")) }
    };
    for r in site.routes() {
        for l in words::ALL {
            one(&format!("/{}{}", l.tag(), r.path()))?;
        }
    }
    one("/en/news.xml")?;
    one("/sitemap.xml")?;
    // A trial, taken back with the next commit: a fault that shows only with the real data on the server.
    if site.store.now().0.releases.len() > 3 {
        return Err("/en/news: broke down (a trial: this version is bad on purpose)".into());
    }
    Ok((n, slowest.0, slowest.1))
}

async fn serve(site: Arc<Site>) -> std::io::Result<()> {
    // from systemd's socket, if there is one: then nobody waits while the program is exchanged
    let std_listener = match std::env::var("LISTEN_FDS").as_deref() {
        Ok("1") if std::env::var("LISTEN_PID").is_ok_and(|p| p == std::process::id().to_string()) => {
            use std::os::fd::FromRawFd as _;
            // SAFETY: systemd hands over exactly this descriptor to this process, and nobody else takes it
            unsafe { std::net::TcpListener::from_raw_fd(3) }
        }
        _ => std::net::TcpListener::bind(&site.cfg.listen)?,
    };
    std_listener.set_nonblocking(true)?;
    let listener = tokio::net::TcpListener::from_std(std_listener)?;
    eprintln!("{} {} at {} ({})", assets::VERSION, assets::COMMIT, site.cfg.url, site.cfg.listen);
    let mut stop = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())?;
    let graceful = hyper_util::server::graceful::GracefulShutdown::new();
    loop {
        let stream = tokio::select! {
            s = listener.accept() => match s { Ok((s, _)) => s, Err(_) => { tokio::time::sleep(Duration::from_millis(50)).await; continue } },
            _ = stop.recv() => break,
            _ = tokio::signal::ctrl_c() => break,
        };
        let _ = stream.set_nodelay(true);
        let site = site.clone();
        let service = hyper::service::service_fn(move |r: Request<Incoming>| {
            let site = site.clone();
            async move { Ok::<_, std::convert::Infallible>(respond(&site, &r)) }
        });
        let c = hyper::server::conn::http1::Builder::new().timer(hyper_util::rt::TokioTimer::new()).header_read_timeout(Duration::from_secs(20)).max_buf_size(32 << 10).serve_connection(hyper_util::rt::TokioIo::new(stream), service);
        let c = graceful.watch(c);
        tokio::spawn(async move {
            let _ = c.await;
        });
    }
    // what is under way is finished, but nobody holds the program up for long
    let _ = tokio::time::timeout(Duration::from_secs(5), graceful.shutdown()).await;
    Ok(())
}

fn respond(site: &Site, r: &Request<Incoming>) -> Response<Full<Bytes>> {
    let h = |n: header::HeaderName| r.headers().get(n).and_then(|v| v.to_str().ok()).unwrap_or("");
    let ask = Ask {
        method: r.method().as_str(),
        path: r.uri().path(),
        query: r.uri().query().unwrap_or(""),
        host: h(header::HOST),
        languages: h(header::ACCEPT_LANGUAGE),
        agent: h(header::USER_AGENT),
        encodings: h(header::ACCEPT_ENCODING),
        tag: h(header::IF_NONE_MATCH),
    };
    let a = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| site.answer(ask))).unwrap_or_else(|_| Site::broken());
    let mut out = Response::builder().status(a.status);
    for (k, v) in &a.headers {
        out = out.header(*k, v);
    }
    let body = match a.body {
        Body::Fixed(b) => Bytes::from_static(b),
        Body::Made(b) => Bytes::from_owner(Shared(b)),
    };
    // (hyper leaves the body of a HEAD away by itself and keeps its length)
    out.body(Full::new(body)).unwrap_or_else(|_| Response::new(Full::default()))
}

struct Shared(Arc<Vec<u8>>);

impl AsRef<[u8]> for Shared {
    fn as_ref(&self) -> &[u8] {
        &self.0
    }
}
