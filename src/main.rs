fn main() {
    let _ = rustls::crypto::ring::default_provider().install_default();
    println!("{:?}", ureq::get("https://warpzone.gg/api/v1/info").call().map(|r| r.status()));
}
