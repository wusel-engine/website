// SPDX-License-Identifier: GPL-3.0-or-later
// Everything here is only comfort: the pages are whole without it.
"use strict";
(() => {
const root = document.documentElement, all = (s, e = document) => [...e.querySelectorAll(s)];
const dark = matchMedia("(prefers-color-scheme: dark)"), calm = matchMedia("(prefers-reduced-motion: reduce)");

// ---- day and night: chosen by hand it is kept, in this browser only
const isNight = () => root.dataset.time ? root.dataset.time == "night" : dark.matches;
for (const b of all("[data-time-switch]")) b.addEventListener("click", () => {
  const to = isNight() ? "day" : "night";
  root.dataset.time = to;
  try {
    // as the device has it anyway: nothing to remember
    if ((to == "night") == dark.matches) { delete localStorage.time; delete root.dataset.time; } else localStorage.time = to;
  } catch {}
  dispatchEvent(new Event("time"));
});

// ---- menus close by themselves
document.addEventListener("click", e => { for (const d of all("details.drop[open]")) if (!d.contains(e.target)) d.open = false; });
document.addEventListener("keydown", e => { if (e.key == "Escape") for (const d of all("details.drop[open]")) { d.open = false; d.querySelector("summary").focus(); } });

// ---- a link to something folded opens it
const unfold = () => {
  const d = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (d && d.matches("details:not([open])")) { d.open = true; d.scrollIntoView(); }
};
unfold();
addEventListener("hashchange", unfold);

// ---- "3 minutes ago"
const ago = new Intl.RelativeTimeFormat(root.lang, { numeric: "auto" });
const times = (e = document) => {
  for (const t of all("time[data-at]", e)) t.textContent = new Date(t.dateTime).toLocaleString(root.lang, { dateStyle: "long", timeStyle: "short" });
  for (const t of all("time[data-ago]", e)) {
    const s = (new Date(t.dateTime) - Date.now()) / 1000, a = Math.abs(s);
    if (!t.title) t.title = new Date(t.dateTime).toLocaleString(root.lang);
    if (a < 172800) t.textContent = a < 60 ? ago.format(0, "minute") : a < 3600 ? ago.format(Math.round(s / 60), "minute") : a < 86400 ? ago.format(Math.round(s / 3600), "hour") : ago.format(Math.round(s / 86400), "day");
  }
};
times();
setInterval(times, 30000);

// ---- parts that renew themselves while they are looked at
const live = all("[data-live]"), tags = new Map();
const renew = async e => {
  try {
    const r = await fetch(`/live/${root.lang}/${e.dataset.live}`, { headers: tags.has(e) ? { "if-none-match": tags.get(e) } : {}, cache: "no-store" });
    if (r.status != 200) return;
    tags.set(e, r.headers.get("etag"));
    const text = await r.text();
    if (text == e.seen) return;
    const first = e.seen === undefined;
    e.seen = text;
    // whoever is on a link in there is not thrown out of it
    if (first && !e.querySelector(".looking") || e.contains(document.activeElement)) { if (!first) e.seen = ""; return; }
    e.innerHTML = text;
    times(e);
  } catch {}
};
if (live.length) {
  const seen = new Set(), look = new IntersectionObserver(l => { for (const x of l) x.isIntersecting ? seen.add(x.target) : seen.delete(x.target); }, { rootMargin: "200px" });
  live.forEach(e => look.observe(e));
  const every = () => { if (!document.hidden) seen.forEach(renew); };
  setInterval(every, 15000);
  document.addEventListener("visibilitychange", every);
  // somebody nobody has asked for before is there after a moment
  if (document.querySelector("[data-live] .looking")) for (const s of [1200, 3000, 6000, 10000]) setTimeout(() => { if (document.querySelector("[data-live] .looking")) live.forEach(renew); }, s);
}

// ---- pictures: large, in the page. Arrows, Escape, a finger to the side.
const shots = all("a[data-view]");
if (shots.length && window.HTMLDialogElement) {
  const [prev, next, close] = document.querySelector("[data-words]").dataset.words.split("|");
  const d = document.createElement("dialog"), img = new Image(), said = document.createElement("p");
  let at = 0, from = null;
  const show = i => {
    at = (i + shots.length) % shots.length;
    const small = shots[at].querySelector("img");
    img.src = shots[at].href; img.alt = said.textContent = small.alt;
  };
  const key = (name, sign, does) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = name; b.textContent = sign; b.addEventListener("click", does);
    b.setAttribute("aria-label", { prev, next, close }[name]);
    return b;
  };
  d.className = "large";
  said.setAttribute("aria-live", "polite");
  d.append(img, said, key("prev", "‹", () => show(at - 1)), key("next", "›", () => show(at + 1)), key("close", "×", () => d.close()));
  document.body.append(d);
  shots.forEach((a, i) => a.addEventListener("click", e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    show(i);
    d.showModal();
  }));
  d.addEventListener("keydown", e => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { e.preventDefault(); show(at + by); } });
  d.addEventListener("click", e => { if (e.target == d) d.close(); });
  d.addEventListener("touchstart", e => { from = e.touches.length == 1 ? e.touches[0].clientX : null; }, { passive: true });
  d.addEventListener("touchend", e => { const by = from === null || visualViewport?.scale > 1.05 ? 0 : e.changedTouches[0].clientX - from; from = null; if (Math.abs(by) > 45) show(at + (by < 0 ? 1 : -1)); });
}

// ---- checksums
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-copy]");
  if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); const t = b.textContent; b.textContent = b.dataset.done; setTimeout(() => b.textContent = t, 1600); } catch {}
});

// ---- the market says it when nothing is left
const market = document.querySelector(".market");
if (market) {
  const show = () => market.querySelector(".nothing").style.display = all(".good", market).some(g => g.offsetParent) ? "none" : "block";
  market.addEventListener("change", show);
  // a link to the things for one game: /content#g-s2
  const pick = document.getElementById(location.hash.slice(1));
  if (pick?.type == "radio") { pick.checked = true; market.scrollIntoView(); }
  show();
}

})();
