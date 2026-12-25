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

// ---- pictures on the easel
for (const g of all("[data-gallery]")) {
  const canvas = document.querySelector("[data-canvas]"), img = canvas.querySelector("img"), caption = document.querySelector("[data-caption]"), links = all("a", g);
  g.addEventListener("click", e => {
    const a = e.target.closest("a");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (a.hasAttribute("aria-current")) { location.href = a.href; return; }
    links.forEach(x => x.removeAttribute("aria-current"));
    a.setAttribute("aria-current", "true");
    const alt = a.querySelector("img").alt;
    img.srcset = a.dataset.set; img.src = a.href; img.alt = alt;
    canvas.href = a.href; caption.textContent = alt;
  });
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
  show();
}

// ---- people on the road. Few, and only while somebody looks; whoever asked for calm sees them stand.
const land = document.querySelector("[data-walkers]");
if (land && !(navigator.deviceMemory < 2)) {
  const PEOPLE = JSON.parse('WALKERS');
  const PERIOD = 600, SWING = 46, SHIFT = 75, names = Object.keys(PEOPLE), steps = 12;
  const x = y => SWING * Math.sin(2 * Math.PI * (y - SHIFT) / PERIOD);
  let people = [], height = 0, running = 0, last = 0;
  const make = () => {
    height = land.offsetHeight;
    const n = Math.min(26, Math.round(height / 330));
    while (people.length > n) people.pop().e.remove();
    while (people.length < n) {
      const i = people.length, name = names[i % names.length], p = PEOPLE[name], e = document.createElement("i");
      e.style.cssText = `width:${p.w}px;height:${p.h}px;background:url(${p.u}) 0 0/${p.w * steps}px ${p.h * 2}px`;
      land.append(e);
      people.push({ e, p, y: (i + .3 + .4 * ((i * 7) % 5) / 5) * height / n, down: i % 2 == 0, v: name == "cart" ? 26 : 30 + (i * 5) % 9, t: i * 3 });
    }
    draw(0);
  };
  const draw = dt => {
    const top = -land.getBoundingClientRect().top - 200, end = top + innerHeight + 400;
    for (const w of people) {
      w.y += (w.down ? 1 : -1) * w.v * dt;
      w.t += dt * w.v / 5.2;
      if (w.y > height - 20) w.y = 10; else if (w.y < 10) w.y = height - 20;
      const seen = w.y > top && w.y < end;
      if (seen != w.seen) { w.seen = seen; w.e.style.visibility = seen ? "" : "hidden"; }
      if (!seen) continue;
      // on the right side of the road, as seen by those who walk
      const side = w.down ? -17 : 17;
      w.e.style.transform = `translate(${(x(w.y) + side - w.p.x).toFixed(1)}px,${(w.y - w.p.y).toFixed(1)}px)`;
      const f = Math.floor(w.t) % steps;
      if (f != w.f) { w.f = f; w.e.style.backgroundPosition = `${-f * w.p.w}px ${w.down ? 0 : -w.p.h}px`; }
    }
  };
  const go = now => {
    if (!running) return;
    // thirty pictures a second are enough
    if (now - last > 30) { draw(Math.min(.1, (now - last) / 1000)); last = now; }
    requestAnimationFrame(go);
  };
  const set = () => {
    const on = !document.hidden && !calm.matches && visible;
    if (on && !running) { running = 1; last = performance.now(); requestAnimationFrame(go); } else if (!on) running = 0;
  };
  let visible = false;
  new IntersectionObserver(l => { visible = l[l.length - 1].isIntersecting; set(); }).observe(land);
  new ResizeObserver(() => { if (Math.abs(land.offsetHeight - height) > 40) make(); }).observe(land);
  document.addEventListener("visibilitychange", set);
  calm.addEventListener("change", set);
  addEventListener("pageshow", make);
  make();
}
})();
