// SPDX-License-Identifier: GPL-3.0-or-later
// The little game on its page: three buttons, one goal, fingers, mouse and keys. <div data-game data-land="play-land.avif"
// data-land2="play-land.webp" data-atlas="play-atlas.avif" data-atlas2="play-atlas.webp" data-get="/download">: what is in it at first
// (a picture) is shown until the game is there.
import * as S from './sim.js';
import { View } from './view.js';
import { FRAMES, META } from './atlas.js';
import { words } from './words.js';

const KINDS = ['sawmill', 'forester', 'woodcutter'];

/** make('button.wg-x', {title: …}, child, …) */
function make(what, more = {}, ...children) {
  const [tag, ...classes] = what.split('.'), e = document.createElement(tag);
  if (classes.length) e.className = classes.join(' ');
  for (const [k, v] of Object.entries(more)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : v !== undefined && v !== false && e.setAttribute(k, v === true ? '' : v);
  e.append(...children);
  return e;
}
const PATHS = { pause: 'M8 5v14M16 5v14', go: 'M8 5l11 7-11 7z' };
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); p.setAttribute('d', PATHS[name]); svg.append(p);
  return svg;
}
/** Words with **strong** parts. */
const rich = text => text.split('**').map((t, i) => i % 2 ? make('strong', {}, t) : t);
const picture = src => new Promise((yes, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => yes(i)); i.onerror = () => no(new Error('no picture ' + src)); i.src = src; });

async function start(root) {
  const say = words(document.documentElement.lang), get = root.dataset.get || '/download';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  // AVIF first; browsers without it take the WebP files beside it
  const either = name => picture(root.dataset[name]).catch(() => picture(root.dataset[name + '2']));
  const [land, image] = await Promise.all([either('land'), either('atlas')]);
  const art = { image, frames: FRAMES, scale: META.scale, folk: META.folk, places: META.places, land: { image: land, ...META.land } };
  const s = S.newGame(1 + Math.floor(Math.random() * 1e9));
  let paused = false, lastHint = '', flashUntil = 0, goalSince = 0;

  // ---- the page ----
  function thumb(name, w, h) {
    const f = art.frames[name], c = make('canvas', { width: w * 2, height: h * 2, 'aria-hidden': 'true' }), k = Math.min(w * 2 / f[2], h * 2 / f[3]);
    c.style.width = w + 'px'; c.style.height = h + 'px';
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.drawImage(art.image, f[0], f[1], f[2], f[3], (w * 2 - f[2] * k) / 2, h * 2 - f[3] * k, f[2] * k, f[3] * k);
    return c;
  }
  const canvas = make('canvas.wg-land', { tabindex: 0, role: 'application', 'aria-label': say('land') });
  const count = make('b'), bar = make('i'), goal = make('div.wg-goal', { role: 'img' }, thumb('pile/board/8', 34, 24), make('div', {}, count, make('div.wg-bar', {}, bar)));
  const pauseButton = make('button.wg-round', { type: 'button', onclick: () => setPaused(!paused) });
  const hint = make('p.wg-hint', { role: 'status', 'aria-live': 'polite' }), told = make('p.wg-told', { 'aria-live': 'polite' });
  const picks = new Map(), houses = make('div.wg-houses', { role: 'toolbar', 'aria-label': say('build') });
  for (const kind of KINDS) {
    const cost = S.HOUSES[kind].cost;
    const b = make('button.wg-pick', { type: 'button', 'aria-pressed': 'false', title: say('does.' + kind), 'aria-label': `${say(kind)}, ${say('cost', { n: cost })}. ${say('does.' + kind)}`, onclick: () => choose(view.choice === kind ? null : kind) },
      thumb(`house/${kind}/3`, 84, 58), make('span.wg-name', {}, say(kind)), make('span.wg-cost', {}, String(cost), thumb('pile/board/2', 20, 14)));
    picks.set(kind, b); houses.append(b);
  }
  const end = make('div.wg-end', { role: 'status' }), top = make('div.wg-top', {}, goal, pauseButton), foot = make('div.wg-foot', {}, hint, end, houses);
  // on a phone held upright the buttons are below the land, else beside it
  let below = 0, fitted = 0;                           // how high the last message between land and buttons is, and for which width
  const beside = () => top.getBoundingClientRect().left > root.getBoundingClientRect().left + 40;
  const view = new View(canvas, art, calm, () => {
    const r = root.getBoundingClientRect(), t = top.getBoundingClientRect(), h = houses.getBoundingClientRect();
    return beside() ? [8, r.right - t.left + 8, 8, r.right - t.right] : [t.bottom - r.top + 4, 0, r.bottom - h.top + 4 + below, 0];
  });
  /** The last message covers nothing: the frame gets as much higher as it needs, and the land stays as large as it is. */
  function makeRoom() {
    if (!s.won || fitted === root.clientWidth) return;
    fitted = root.clientWidth; below = 0; root.style.minHeight = '';
    view.resize();
    if (beside()) return;
    const was = end.hidden; end.hidden = false;
    const high = end.offsetHeight + 8, more = Math.max(0, high - view.spare);
    end.hidden = was; below = high;
    root.style.minHeight = Math.ceil(root.getBoundingClientRect().height + more) + 'px';
    view.resize();
  }

  // ---- what the player does ----
  function setPaused(on) { paused = on; pauseButton.replaceChildren(icon(on ? 'go' : 'pause')); pauseButton.title = say(on ? 'go' : 'pause'); pauseButton.setAttribute('aria-label', pauseButton.title); }
  function choose(kind) {
    if (kind && !S.affords(s, kind)) { flash(S.affords(s, 'sawmill') ? say('hint.saw') : say('hint.boards', { n: S.HOUSES[kind].cost })); kind = null; }
    view.choice = kind; view.cursor = -1; view.spots = null;
    for (const [k, b] of picks) b.setAttribute('aria-pressed', String(k === kind));
    refresh();
  }
  function set(c) {
    const at = c < 0 ? -1 : view.nearest(s, c);
    if (at < 0) flash(say('hint.not')); else if (S.build(s, view.choice, at)) choose(null);
  }
  function flash(text) { hint.replaceChildren(...rich(text)); hint.classList.remove('wg-off'); hint.classList.add('wg-now'); setTimeout(() => hint.classList.remove('wg-now'), 700); lastHint = text; flashUntil = performance.now() + 3500; }
  /** Only what helps now: which hint, and which house to build next. */
  function advice() {
    const has = kind => s.houses.filter(h => h.kind === kind);
    if (view.choice) return [touch ? 'put' : 'putMouse'];
    if (!has('sawmill').length) return ['saw', 'sawmill'];
    if (!has('forester').length) return has('sawmill')[0].st === 'ready' ? ['plant', 'forester'] : ['wait'];
    if (has('woodcutter').length < 2) return ['more', 'woodcutter'];
    if (has('woodcutter').some(h => h.why === 'trees')) return ['trees', 'forester'];
    return s.tick - (goalSince ||= s.tick) < 200 ? ['goal'] : [];
  }
  function refresh() {
    hint.hidden = !!s.won && !view.choice && performance.now() > flashUntil;
    end.hidden = !hint.hidden;
    const n = S.stored(s, S.BOARD), text = `${n} / ${S.GOAL}`;
    if (count.textContent !== text) { count.textContent = text; bar.style.width = Math.min(100, n / S.GOAL * 100) + '%'; goal.title = say('goal', { n, goal: S.GOAL }); goal.setAttribute('aria-label', goal.title); }
    const [what, which] = advice();
    for (const [kind, b] of picks) { b.classList.toggle('wg-dear', !S.affords(s, kind)); b.classList.toggle('wg-next', kind === which && !view.choice); }
    if (performance.now() < flashUntil) return;
    const now = what ? say('hint.' + what, { goal: S.GOAL }) : '';
    if (now !== lastHint) { lastHint = now; if (now) hint.replaceChildren(...rich(now)); }
    hint.classList.toggle('wg-off', !now);
  }
  /** One sentence and the way to the real thing; the game goes on. */
  function won() {
    end.replaceChildren(make('p', {}, ...rich(say('won', { goal: S.GOAL }))), make('a.wg-get', { href: get }, say('get')));
    flashUntil = 0; choose(null); makeRoom();
    end.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }

  // ---- fingers, mouse and keys ----
  const point = e => { const r = canvas.getBoundingClientRect(); return view.point(s, e.clientX - r.left, e.clientY - r.top); };
  canvas.addEventListener('click', e => { if (view.choice) set(point(e)); });
  canvas.addEventListener('pointermove', e => { if (view.choice && e.pointerType === 'mouse') { const c = point(e), at = c < 0 ? -1 : view.nearest(s, c); view.cursor = at >= 0 ? at : c; } });
  canvas.addEventListener('pointerleave', () => { view.cursor = -1; });
  root.addEventListener('keydown', e => {
    const k = e.key;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k.startsWith('Arrow') && view.choice) {   // the building place walks over the points
      e.preventDefault();
      const c = view.cursor, odd = c / S.W & 1;
      const to = c < 0 ? view.nearest(s, s.$.store.c, 9) : S.next(c, { ArrowRight: S.E, ArrowLeft: S.Wt, ArrowUp: odd ? S.NW : S.NE, ArrowDown: odd ? S.SW : S.SE }[k]);
      if (to >= 0) view.cursor = to;
    } else if (k === 'Enter' && e.target === canvas && view.choice) { e.preventDefault(); set(view.cursor); }
    else if (k >= '1' && k <= '3') { choose(view.choice === KINDS[k - 1] ? null : KINDS[k - 1]); canvas.focus({ preventScroll: true }); }
    else if (k === 'p') setPaused(!paused);
    else if (k === 'Escape') choose(null);
  });

  // ---- the clock ----
  let last = 0, rest = 0, seconds = 0, frame = 0, seen = true;
  function picture_(t) {
    frame = requestAnimationFrame(picture_);
    const dt = Math.min(.1, (t - last) / 1000 || 0); last = t;
    if (!paused) {
      for (rest += dt * S.PER_SECOND; rest >= 1; rest--) S.tick(s);
      for (const e of s.$.events.splice(0)) {
        if (e.what === 'ready') told.textContent = say('ready', { house: say(S.houseOf(s, e.house).kind) });
        else if (e.what === 'won') won();
      }
    }
    view.draw(s, rest, dt, !paused);
    if ((seconds += dt) > .25) { seconds = 0; refresh(); }
  }
  // nothing is drawn, and no time goes by, where nobody looks
  const run = () => { cancelAnimationFrame(frame); if (!document.hidden && seen) { last = performance.now(); frame = requestAnimationFrame(picture_); } };
  root.setAttribute('role', 'region'); root.setAttribute('aria-label', say('name'));
  root.replaceChildren(canvas, top, foot, told);
  new IntersectionObserver(all => { const now = all[all.length - 1].isIntersecting; if (now !== seen) { seen = now; run(); } }).observe(root);
  addEventListener('resize', makeRoom);
  new ResizeObserver(() => { view.resize(); view.draw(s, rest, 0, false); }).observe(root);
  setPaused(false); refresh(); view.resize(); run();
  globalThis.wuselGame = { get state() { return s; }, view, S, refresh };   // for the tests and the curious
}

const root = document.querySelector('[data-game]');
if (root) {
  root.classList.add('wg', 'wg-loading');
  start(root).catch(e => { console.error(e); root.append(make('p.wg-hint.wg-alone', { role: 'alert' }, words(document.documentElement.lang)('failed'))); }).finally(() => root.classList.remove('wg-loading'));
}
