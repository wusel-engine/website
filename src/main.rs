// SPDX-License-Identifier: GPL-3.0-or-later
//! The players' site of Wusel Engine: one program with everything in it.
//!
//!     wusel-site                 serves the site (settings: site.toml, SITE_… in the environment)
//!     wusel-site --demo          with made-up players and tournaments, for tests and pictures; never at the public address
//!     wusel-site --check         reads its data, makes every page once and says whether all is well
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
            Ok(n) => println!("{} {}: {n} pages are well", assets::VERSION, assets::COMMIT),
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

/// Every page in every language once, as a visitor would get it.
fn check(site: &Site) -> Result<usize, String> {
    let mut n = 0;
    let mut one = |path: &str| {
        n += 1;
        let a = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| site.answer(Ask { method: "GET", path, host: site.cfg.host(), ..Ask::default() }))).map_err(|_| format!("{path}: broke down"))?;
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
    Ok(n)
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
        let c = hyper::server::conn::http1::Builder::new()
            .timer(hyper_util::rt::TokioTimer::new())
            .header_read_timeout(Duration::from_secs(20))
            .max_buf_size(32 << 10)
            .serve_connection(hyper_util::rt::TokioIo::new(stream), service);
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
