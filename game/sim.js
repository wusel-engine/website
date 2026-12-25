// SPDX-License-Identifier: GPL-3.0-or-later
// The rules of the little game: whole numbers, ten ticks a second, no DOM; the same seed gives the same game. The state is a plain
// object; what can be worked out from it lies in `s.$`.
import { LAND } from './land.js';

export const W = LAND.w, H = LAND.h, N = W * H, PER_SECOND = 10, GOAL = 30, MOST = 9;   // houses at most: the land is small
export const LOG = 1, BOARD = 2, FULL = 8, REACH = 7, GROWN = 4;
/** Headings, clockwise on the screen from the right: E, SE, SW, W, NW, NE. */
export const E = 0, SE = 1, SW = 2, Wt = 3, NW = 4, NE = 5;

// ---- points ----------------------------------------------------------------------------------------------------------
/** The six neighbours of every point, -1 beyond the land. Odd rows are shifted right by half a point. */
export const NEXT = new Int16Array(N * 6).fill(-1);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const o = y & 1;
  [[x + 1, y], [x + o, y + 1], [x + o - 1, y + 1], [x - 1, y], [x + o - 1, y - 1], [x + o, y - 1]].forEach(([a, b], d) => {
    if (a >= 0 && b >= 0 && a < W && b < H) NEXT[(y * W + x) * 6 + d] = b * W + a;
  });
}
export const next = (c, d) => NEXT[c * 6 + d];
export const around = c => [0, 1, 2, 3, 4, 5].map(d => next(c, d)).filter(n => n >= 0);
/** The point `right` half points and `down` rows away (both odd or both even), or -1. */
export function off(c, right, down) {
  const y = (c / W | 0) + down, x2 = (c % W) * 2 + ((c / W | 0) & 1) + right;
  const x = (x2 - (y & 1)) / 2;
  return y < 0 || y >= H || x < 0 || x >= W ? -1 : y * W + x;
}
export function dist(a, b) {
  const ya = a / W | 0, yb = b / W | 0, qa = a % W - (ya >> 1), qb = b % W - (yb >> 1);
  const q = qa - qb, r = ya - yb;
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
}
const heading = (a, b) => { for (let d = 0; d < 6; d++) if (next(a, d) === b) return d; return -1; };

// ---- houses ----------------------------------------------------------------------------------------------------------
// Places are [half points to the right, rows down] from the middle. `piles`: [place, where one stands to reach it, good].
const row = (y, from, to) => { const r = []; for (let x = from; x <= to; x += 2) r.push([x, y]); return r; };
const HUT = [...row(-2, -2, 2), ...row(-1, -3, 3), ...row(0, -2, 2)];
export const HOUSES = {
  woodcutter: { cost: 3, block: HUT, door: [1, 1], piles: [[[-4, 0], [-3, 1], LOG]] },
  forester: { cost: 2, block: [...HUT, [4, 0]], door: [1, 1], piles: [] },
  sawmill: { cost: 4, block: [...row(-2, -2, 2), ...row(-1, -3, 3), [0, 0], [2, 0]], door: [-1, 1], piles: [[[-4, 0], [-5, 1], LOG], [[4, 0], [5, 1], BOARD]], work: [-2, 0] },
  storage: {
    cost: 4, block: [...row(-2, -4, 4), ...row(-1, -5, 5), ...row(0, -4, 4)], door: [-1, 1],
    piles: [[-5, 1, -6, 2], [5, 1, 6, 2], [-3, 1, -4, 2], [3, 1, 4, 2], [-6, 0, -7, 1], [6, 0, 7, 1], [-7, -1, -8, 0], [7, -1, 8, 0]].map(([a, b, x, y]) => [[a, b], [x, y], 0]),
  },
};
/** Where the boards for a new house are laid. */
const SITE = { woodcutter: [[-4, 0], [-3, 1]], forester: [[-4, 0], [-3, 1]], sawmill: [[-4, 0], [-5, 1]] };
const SAW = 22;                                     // ticks for each of the two boards of a log
const STEEP = 9;                                    // a house does not stand where the land differs more than this

/** The points a house takes, with its piles, and the free ones round it; null at the edge of the land. */
const shapes = new Map();
export function shape(kind, c) {
  const key = kind + c;
  if (!shapes.has(key)) shapes.set(key, make());
  return shapes.get(key);
  function make() {
    const h = HOUSES[kind], site = SITE[kind]?.[0];
    const block = [...h.block, ...h.piles.map(p => p[0])];
    if (site && !block.some(b => b[0] === site[0] && b[1] === site[1])) block.push(site);
    const cells = block.map(([x, y]) => off(c, x, y));
    if (cells.includes(-1)) return null;
    const ring = new Set();
    for (const b of cells) for (let d = 0; d < 6; d++) {
      const n = next(b, d);
      if (n < 0) return null;
      if (!cells.includes(n)) ring.add(n);
    }
    return { cells, ring: [...ring] };
  }
}

// ---- chance ----------------------------------------------------------------------------------------------------------
function chance(s, n) {                              // 0 … n-1 (xorshift)
  let x = s.seed;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  s.seed = x | 0;
  return (x >>> 0) % n;
}

// ---- a new game ------------------------------------------------------------------------------------------------------
export function newGame(seed = 1) {
  const s = {
    seed: (seed | 0) || 1, tick: 0, won: 0, ids: 1,
    height: [...LAND.height], wear: Array(N).fill(0), trees: [], stumps: [], houses: [], people: [], occ: Array(N).fill(0),
    felled: 0, planted: 0, sawn: 0,
  };
  for (const [c, kind, stage] of LAND.trees) s.trees.push({ c, kind, stage, left: 100 + chance(s, 300), by: 0, fall: 0 });
  derive(s);
  const store = found(s, 'storage', LAND.storage);
  store.piles[0].k = store.piles[1].k = BOARD;
  store.piles[0].n = 6; store.piles[1].n = 4;
  const hut = found(s, 'woodcutter', LAND.woodcutter);
  hut.piles[0].n = FULL;                               // so that carriers set out at once
  for (let i = 0; i < 5; i++) {
    const p = person(s, i ? 'carrier' : 'builder', restingPlace(s));
    p.dir = chance(s, 6);
  }
  const cutter = person(s, 'woodcutter', off(hut.c, ...HOUSES.woodcutter.door));
  cutter.home = hut.id; hut.worker = cutter.id;
  s.occ[cutter.at] = 0; cutter.st = 'in'; cutter.left = 5;
  return s;
}

/** A house that stands already. */
function found(s, kind, c) {
  const h = house(s, kind, c);
  for (const b of shape(kind, c).cells) s.height[b] = level(s, kind, c);
  h.st = 'ready'; h.used = h.built = HOUSES[kind].cost; h.dug = h.dig;
  h.piles = pilesOf(kind, c);
  derive(s);
  return h;
}
const pilesOf = (kind, c) => HOUSES[kind].piles.map(([at, stand, k]) => ({ c: off(c, ...at), stand: off(c, ...stand), k, n: 0, in: 0, out: 0 }));

function house(s, kind, c) {
  const h = { id: s.ids++, kind, c, st: 'dig', dig: 0, dug: 0, used: 0, built: 0, hit: 0, piles: [], worker: 0, why: '', bench: 0 };
  s.houses.push(h);
  return h;
}

function person(s, role, at) {
  const p = { id: s.ids++, role, at, to: -1, t: 0, T: 0, dir: 2, path: [], goal: -1, wait: 0, swap: 0, carry: 0, two: 0, st: 'idle', left: 20 + chance(s, 100), home: 0, from: null, into: null, tree: -1, turn: 0 };
  s.people.push(p);
  if (!s.occ[at]) s.occ[at] = p.id;
  return p;
}

/** What can be worked out: who has which number, what blocks the way, which points houses need. */
export function derive(s) {
  const block = new Uint8Array(N), keep = new Uint8Array(N), tree = new Int16Array(N).fill(-1);
  for (let c = 0; c < N; c++) if (LAND.closed[c]) block[c] = 1;
  s.trees.forEach((t, i) => { block[t.c] = 2; tree[t.c] = i; });
  for (const h of s.houses) {
    const { cells, ring } = shape(h.kind, h.c);
    for (const c of cells) block[c] = 3;
    for (const c of ring) keep[c] = 1;
    if (HOUSES[h.kind].work) keep[off(h.c, ...HOUSES[h.kind].work)] = 2;   // only who works there goes there
  }
  s.$ = { block, keep, tree, store: s.houses[0], house: new Map(s.houses.map(h => [h.id, h])), who: new Map(s.people.map(p => [p.id, p])), events: s.$?.events || [] };
}
export const houseOf = (s, id) => s.$.house.get(id);
export const personOf = (s, id) => s.$.who.get(id);
const tell = (s, what, more) => { if (s.$.events.length < 64) s.$.events.push({ what, ...more }); };

// ---- where a house fits ----------------------------------------------------------------------------------------------
function level(s, kind, c) {
  const { cells } = shape(kind, c);
  return Math.round(cells.reduce((a, b) => a + s.height[b], 0) / cells.length);
}
/** Does a house fit at a point? */
export function fits(s, kind, c) {
  const p = shape(kind, c), { block } = s.$;
  if (!p || !SITE[kind] || s.houses.length >= MOST) return false;
  let low = 1e9, high = -1e9;
  for (const b of p.cells) {
    if (block[b] || s.$.keep[b]) return false;
    low = Math.min(low, s.height[b]); high = Math.max(high, s.height[b]);
  }
  return high - low <= STEEP && !p.ring.some(b => block[b]);
}

// ---- what the player does --------------------------------------------------------------------------------------------
/** Are there boards for a house that no other site needs? Those for the first sawmill are kept: without it there are never more. */
export function affords(s, kind) {
  let n = stored(s, BOARD);
  for (const h of s.houses) if (h.st !== 'ready') n -= HOUSES[h.kind].cost - h.used - h.piles[0].n;
  if (kind !== 'sawmill' && !s.houses.some(h => h.kind === 'sawmill')) n -= HOUSES.sawmill.cost;
  return n >= HOUSES[kind].cost;
}
export function build(s, kind, c) {
  if (!fits(s, kind, c)) return null;
  const h = house(s, kind, c), to = level(s, kind, c), { cells } = shape(kind, c);
  h.dig = Math.max(4, Math.ceil(cells.reduce((a, b) => a + Math.abs(s.height[b] - to), 0) / 6));
  h.piles = [{ c: off(c, ...SITE[kind][0]), stand: off(c, ...SITE[kind][1]), k: BOARD, n: 0, in: 0, out: 0 }];
  derive(s);
  return h;
}
const pileAt = (s, [id, i]) => houseOf(s, id).piles[i];
/** Nothing to do any more; what he has in his hands he takes along. */
function free(s, p) {
  p.st = 'idle'; p.left = 1; p.from = p.into = null; p.path = []; p.goal = -1;
}

// ---- ways ------------------------------------------------------------------------------------------------------------
const best = new Int32Array(N), mark = new Int32Array(N), came = new Int8Array(N), heapF = new Int32Array(N * 8), heapC = new Int16Array(N * 8);
let round = 0;
/** The way from a to b as a list with the next point last; null if there is none. Worn ground is easier to walk on. */
export function way(s, a, b, people = false) {
  if (a === b) return [];
  const { block, keep } = s.$, inside = block[a] !== 0;
  if (block[b] && !inside) return null;
  round++;
  let n = 0;
  const push = (f, c) => {
    let i = n++;
    while (i && heapF[(i - 1) >> 1] > f) { heapF[i] = heapF[(i - 1) >> 1]; heapC[i] = heapC[(i - 1) >> 1]; i = (i - 1) >> 1; }
    heapF[i] = f; heapC[i] = c;
  };
  const pop = () => {
    const top = heapC[0], f = heapF[--n], c = heapC[n];
    let i = 0;
    for (;;) {
      let k = 2 * i + 1;
      if (k >= n) break;
      if (k + 1 < n && heapF[k + 1] < heapF[k]) k++;
      if (heapF[k] >= f) break;
      heapF[i] = heapF[k]; heapC[i] = heapC[k]; i = k;
    }
    heapF[i] = f; heapC[i] = c;
    return top;
  };
  best[a] = 0; mark[a] = round; came[a] = -1;
  push(dist(a, b) * 8, a);
  while (n) {
    const c = pop();
    if (c === b) {
      const path = [];
      for (let q = b; q !== a; q = next(q, (came[q] + 3) % 6)) path.push(q);
      return path;
    }
    for (let d = 0; d < 6; d++) {
      const q = next(c, d);
      if (q < 0 || (block[q] && !(inside && block[c]) && q !== b)) continue;   // who stands where something was built may leave
      let g = best[c] + 10 + Math.min(12, Math.abs(s.height[q] - s.height[c]) * 2) - (s.wear[q] > 90 ? 2 : 0);
      if (block[q]) g += 60;
      if (keep[q] === 2 && q !== b) g += 60;
      if (people && s.occ[q]) g += 45;
      if (mark[q] === round && best[q] <= g) continue;
      mark[q] = round; best[q] = g; came[q] = d;
      if (n < heapF.length - 1) push(g + dist(q, b) * 8, q);
    }
  }
  return null;
}
function go(s, p, c, st) {
  const path = way(s, p.at, c);
  if (!path) return false;
  p.path = path; p.goal = c; p.st = st; p.wait = 0;
  return true;
}
function begin(s, p, c, swap) {
  if (s.occ[p.at] === p.id) s.occ[p.at] = 0;
  s.occ[c] = p.id;
  p.dir = heading(p.at, c);
  p.to = c; p.t = 0; p.swap = swap; p.wait = 0;
  p.T = 5 + (s.height[c] - s.height[p.at] > 2 ? 1 : 0);
}
const still = p => p.to < 0 && !p.path.length;
function step(s, p) {
  const c = p.path[p.path.length - 1];
  if (s.$.block[c] && !s.$.block[p.at]) {            // something has grown or been built here
    const path = way(s, p.at, p.goal);
    if (!path) { lost(s, p); return; }
    p.path = path;
    if (!path.length) return;
    return step(s, p);
  }
  const q = s.occ[c] && s.occ[c] !== p.id ? personOf(s, s.occ[c]) : null;
  if (q) {
    p.wait++;
    if (q.to < 0 && q.path.length && q.path[q.path.length - 1] === p.at) {      // head-on: they change places
      p.path.pop(); q.path.pop();
      begin(s, p, c, 1); begin(s, q, p.at, 1);
      return;
    }
    if (still(q) && q.st === 'idle') {                 // step aside, please
      const free = around(c).filter(n => !s.$.block[n] && !s.occ[n] && s.$.keep[n] !== 2 && !p.path.includes(n));
      if (free.length) { q.path = [free[chance(s, free.length)]]; q.goal = q.path[0]; begin(s, q, q.path.pop(), 0); q.left = 60 + chance(s, 100); }
    } else if (p.wait === 5) {
      const path = way(s, p.at, p.goal, true);
      if (path) p.path = path;
    }
    if (p.wait < 14) return;
  }
  p.path.pop();
  begin(s, p, c, q ? 1 : 0);
}
/** The place somebody wanted to go to cannot be reached any more. */
function lost(s, p) {
  p.path = []; p.goal = -1;
  if (p.tree >= 0) { const t = s.trees[s.$.tree[p.tree]]; if (t?.by === p.id) t.by = 0; p.tree = -1; }
  if (p.role === 'carrier') {
    if (p.from) pileAt(s, p.from).out--;
    if (p.into) pileAt(s, p.into).in--;
    free(s, p);
  } else p.st = 'home';
}

// ---- a tick ----------------------------------------------------------------------------------------------------------
export function tick(s) {
  s.tick++;
  for (let i = s.tick % 40; i < N; i += 40) if (s.wear[i]) s.wear[i]--;
  if (s.tick % 5 === 0) { grow(s); share(s); }
  for (const p of [...s.people]) {
    if (p.to >= 0) {
      if (++p.t < p.T) continue;
      p.at = p.to; p.to = -1;
      s.wear[p.at] = Math.min(255, s.wear[p.at] + 7);
    }
    if (p.path.length) step(s, p);
    else if (p.left > 0) p.left--;
    else DOES[p.role](s, p);
  }
  if (!s.won && stored(s, BOARD) >= GOAL) { s.won = s.tick; tell(s, 'won'); }
}
export const stored = (s, k) => s.$.store.piles.reduce((n, p) => n + (p.k === k ? p.n : 0), 0);

function grow(s) {
  for (const t of s.trees) if (t.stage < GROWN && (t.left -= 5) <= 0) { t.stage++; t.left = 180 + chance(s, 90); }
  for (let i = s.stumps.length; i--;) if ((s.stumps[i].left -= 5) <= 0) s.stumps.splice(i, 1);
}

// ---- who carries what where ------------------------------------------------------------------------------------------
const room = p => FULL - p.n - p.in;
/** The pile of the storage that takes one more of a good, or -1. Logs may take two piles, so that boards find room. */
function slot(s, k) {
  const h = s.$.store;
  let empty = -1, logs = 0;
  for (let i = 0; i < h.piles.length; i++) {
    const p = h.piles[i];
    if (p.k === k && p.n + p.in > 0 && room(p) > 0) return i;
    if (p.k === LOG && p.n + p.in > 0) logs++;
    if (empty < 0 && p.n + p.in + p.out === 0) empty = i;
  }
  return empty >= 0 && k === LOG && logs >= 2 ? -1 : empty;
}
/** Who wants a good, the most urgent first: [house, pile, urgency]. */
function wants(s, k) {
  const list = [];
  for (const h of s.houses) {
    if (h.st === 'build' && k === BOARD) {
      const p = h.piles[0];
      if (h.used + p.n + p.in < HOUSES[h.kind].cost) list.push([h, 0, 0]);
    } else if (h.kind === 'sawmill' && h.st === 'ready' && k === LOG && h.worker) {
      const p = h.piles[0];
      if (p.n + p.in < 6) list.push([h, 0, 10 + p.n + p.in]);
    }
  }
  return list.sort((a, b) => a[2] - b[2] || a[0].id - b[0].id);
}
/** Where a good lies that nobody has spoken for, near a point. */
function lies(s, k, c) {
  let found = null, far = 1e9;
  for (const h of s.houses) {
    if (h.st !== 'ready' || (h.kind === 'sawmill' && k === LOG)) continue;
    h.piles.forEach((p, i) => {
      if (p.k !== k || p.n - p.out <= 0) return;
      const d = dist(p.c, c) * 4 - (h.kind === 'storage' ? 0 : p.n);
      if (d < far) { far = d; found = [h, i]; }
    });
  }
  return found;
}
const idle = p => p.role === 'carrier' && p.st === 'idle' && !p.carry;
function nearestCarrier(s, c) {
  let found = null, far = 1e9;
  for (const p of s.people) if (idle(p)) { const d = dist(p.at, c); if (d < far) { far = d; found = p; } }
  return found;
}
function send(s, k, [h, i], [to, j]) {
  const p = nearestCarrier(s, h.piles[i].c);
  if (!p) return false;
  if (p.to < 0) p.path = [];
  const was = [p.st, p.path, p.goal];
  const path = way(s, p.to >= 0 ? p.to : p.at, h.piles[i].stand);
  if (!path) { [p.st, p.path, p.goal] = was; return false; }
  p.path = path; p.goal = h.piles[i].stand; p.st = 'fetch'; p.left = 0; p.wait = 0;
  p.from = [h.id, i]; p.into = [to.id, j];
  h.piles[i].out++; to.piles[j].in++; to.piles[j].k = k;
  return true;
}
function share(s) {
  // to a house that is ready somebody comes out of the storage who works there from now on
  const door = off(s.$.store.c, ...HOUSES.storage.door);
  for (const h of s.houses) if (h.st === 'ready' && h.kind !== 'storage' && !h.worker && !s.occ[door]) {
    const p = person(s, 'new', door);
    p.st = 'move'; p.left = 2; p.home = h.id; h.worker = p.id;
    s.$.who.set(p.id, p);
  }
  for (const k of [BOARD, LOG]) for (const [h, i] of wants(s, k)) {
    const from = lies(s, k, h.piles[i].c);
    if (from && !send(s, k, from, [h, i])) return;
  }
  // what is left over goes to the storage; a woodcutter keeps a few logs for the sawmill
  for (const k of [BOARD, LOG]) for (const h of s.houses) {
    if (h.st !== 'ready' || h.kind === 'storage' || (h.kind === 'sawmill' && k === LOG)) continue;
    for (let i = 0; i < h.piles.length; i++) {
      const p = h.piles[i];
      if (p.k !== k || p.n - p.out <= (h.kind === 'woodcutter' ? 5 : 0)) continue;
      const j = slot(s, k);
      if (j >= 0 && !send(s, k, [h, i], [s.$.store, j])) return;
    }
  }
}

// ---- what people do --------------------------------------------------------------------------------------------------
function restingPlace(s) {
  const h = s.$.store;
  for (let i = 0; i < 40; i++) {
    const c = off(h.c, ...(o => o)([(chance(s, 13) - 6) * 2, (2 + chance(s, 3)) * 2]));
    if (c >= 0 && !s.$.block[c] && !s.$.keep[c] && !s.occ[c]) return c;
  }
  return off(h.c, ...HOUSES.storage.door);
}
const facing = (p, c) => { const d = heading(p.at, c); if (d >= 0) p.dir = d; };
const free_ = (s, c) => s.occ[c] === 0;

const DOES = {
  carrier(s, p) {
    switch (p.st) {
      case 'fetch': facing(p, pileAt(s, p.from).c); p.st = 'take'; p.left = 4; break;
      case 'take': {
        const f = pileAt(s, p.from);
        f.n--; f.out--; p.carry = f.k; p.from = null;
        if (f.n + f.in + f.out === 0 && s.$.store.piles.includes(f)) f.k = 0;
        if (!go(s, p, pileAt(s, p.into).stand, 'bring')) lost(s, p);
        break;
      }
      case 'bring': facing(p, pileAt(s, p.into).c); p.st = 'lay'; p.left = 4; break;
      case 'lay': {
        const t = pileAt(s, p.into);
        t.n++; t.in--; p.carry = 0; p.into = null;
        p.st = 'idle'; p.left = 3 + chance(s, 8); p.turn = 1;
        break;
      }
      default:
        if (p.carry) {                                 // he found no way: once more
          const j = slot(s, p.carry), [h, i] = wants(s, p.carry)[0] || [s.$.store, j];
          if (i >= 0 && go(s, p, h.piles[i].stand, 'bring')) { h.piles[i].in++; h.piles[i].k = p.carry; p.into = [h.id, i]; } else p.left = 20;
        } else {                                       // near the storage, now and then a few steps
          const some = around(p.at).filter(c => !s.$.block[c] && !s.$.keep[c] && !s.occ[c]);
          const c = dist(p.at, s.$.store.c) > 8 || p.turn || s.$.keep[p.at] || !some.length ? restingPlace(s) : some[chance(s, some.length)];
          p.turn = 0; p.left = 60 + chance(s, 200);
          go(s, p, c, 'idle');
        }
    }
  },

  new(s, p) {                                          // walks to a house to work there
    const h = houseOf(s, p.home);
    if (p.at !== off(h.c, ...HOUSES[h.kind].door)) { if (!go(s, p, off(h.c, ...HOUSES[h.kind].door), 'move')) p.left = 10; return; }
    if (p.st === 'move') { enter(s, p, 12); return; }
    p.role = h.kind === 'woodcutter' ? 'woodcutter' : h.kind === 'forester' ? 'forester' : 'sawyer';
    p.st = 'in'; p.left = 5;
  },

  builder(s, p) {
    const h = houseOf(s, p.home);
    if (!h || (h.st !== 'dig' && h.st !== 'build')) {
      p.home = 0;
      let site = null, few = 1e9;
      for (const q of s.houses) if (q.st === 'dig' || q.st === 'build') {
        const n = s.people.filter(b => b.role === 'builder' && b.home === q.id).length;
        const ready = q.st === 'build' && !q.piles[0].n ? 1 : 0;
        const f = n * 4 + ready * 2;
        if (f < few) { few = f; site = q; }
      }
      if (site) { p.home = site.id; workplace(s, p, site); return; }
      p.st = 'idle'; p.left = 10;
      if (dist(p.at, s.$.store.c) > 8 || s.$.keep[p.at]) go(s, p, restingPlace(s), 'idle');
      return;
    }
    if (h.st === 'dig') {
      if (p.st !== 'dig') { facing(p, near(s, p, h)); p.st = 'dig'; p.left = 13; return; }
      h.dug++;
      if (h.dug >= h.dig) {
        const to = level(s, h.kind, h.c);
        for (const c of shape(h.kind, h.c).cells) s.height[c] = to;
        h.st = 'build'; p.st = 'look';
        return;
      }
      if (h.dug % 2 === 0) workplace(s, p, h); else p.st = 'look';
      return;
    }
    if (p.st === 'hammer') {
      h.built++;
      if (h.built >= HOUSES[h.kind].cost) { ready(s, h); p.st = 'look'; p.home = 0; return; }
      p.st = 'look';
      if (h.built % 2 === 0) { workplace(s, p, h); return; }
    }
    if (h.piles[0].n) { h.piles[0].n--; h.used++; facing(p, near(s, p, h)); p.st = 'hammer'; p.left = 26; } else { p.st = 'look'; p.left = 6; if (h.used >= HOUSES[h.kind].cost) p.home = 0; }
  },

  woodcutter(s, p) {
    const h = houseOf(s, p.home), pile = h.piles[0];
    switch (p.st) {
      case 'in': {
        if (pile.n >= FULL) { h.why = 'full'; p.left = 10; return; }
        const t = grownTree(s, h, p);
        if (!t) { h.why = 'trees'; p.left = 25; return; }
        h.why = ''; t.by = p.id; p.tree = t.c; leave(s, p);
        if (!go(s, p, next(t.c, sideOf(s, p, t.c)), 'out')) lost(s, p);
        break;
      }
      case 'out': facing(p, p.tree); p.st = 'chop'; p.left = 55; break;
      case 'chop': { const t = s.trees[s.$.tree[p.tree]]; t.fall = 1; p.st = 'fall'; p.left = 14; break; }
      case 'fall': p.st = 'trim'; p.left = 22; break;
      case 'trim': {
        const i = s.$.tree[p.tree];
        s.trees.splice(i, 1); s.stumps.push({ c: p.tree, left: 300 });
        s.felled++; p.tree = -1; p.carry = LOG;
        derive(s);
        p.st = 'lift'; p.left = 4;
        break;
      }
      case 'lift': if (!go(s, p, pile.stand, 'back')) lost(s, p); break;
      case 'back': facing(p, pile.c); p.st = 'lay'; p.left = 5; break;
      case 'lay': pile.n++; p.carry = 0; home(s, p, h); break;
      case 'home': if (p.carry) { if (!go(s, p, pile.stand, 'back')) p.left = 10; } else if (p.at === off(h.c, ...HOUSES[h.kind].door)) enter(s, p, 15 + chance(s, 10), 'in'); else home(s, p, h); break;
    }
  },

  forester(s, p) {
    const h = houseOf(s, p.home);
    switch (p.st) {
      case 'in': {
        const c = plantingPlace(s, h);
        if (c < 0) { h.why = 'ground'; p.left = 25; return; }
        h.why = ''; p.tree = c; leave(s, p);
        if (!go(s, p, next(c, sideOf(s, p, c)), 'out')) lost(s, p);
        break;
      }
      case 'out': facing(p, p.tree); p.st = 'spade'; p.left = 26; if (!mayPlant(s, p.tree)) { p.tree = -1; home(s, p, h); } break;
      case 'spade':
        if (!mayPlant(s, p.tree)) { p.tree = -1; home(s, p, h); return; }
        if (!free_(s, p.tree)) {                       // somebody stands there: wait a moment, then try elsewhere
          p.left = 3;
          if (++p.wait > 9) { p.tree = -1; home(s, p, h); }
          return;
        }
        s.trees.push({ c: p.tree, kind: chance(s, 4), stage: 0, left: 160 + chance(s, 60), by: 0, fall: 0 });
        s.planted++; p.tree = -1; derive(s);
        p.st = 'pat'; p.left = 12;
        break;
      case 'pat': home(s, p, h); break;
      case 'home': if (p.at === off(h.c, ...HOUSES[h.kind].door)) enter(s, p, 12 + chance(s, 10), 'in'); else home(s, p, h); break;
    }
  },

  sawyer(s, p) {
    const h = houseOf(s, p.home), [logs, boards] = h.piles, work = off(h.c, ...HOUSES.sawmill.work);
    switch (p.st) {
      case 'in': leave(s, p); if (!go(s, p, work, 'stand')) p.left = 10; break;
      case 'home': case 'stand':
        if (p.at !== work) { if (!go(s, p, work, 'stand')) p.left = 10; return; }
        p.dir = E; p.left = 5;
        if (boards.n > FULL - 2) { h.why = 'full'; return; }
        if (h.bench) { h.why = ''; p.st = 'saw'; p.left = SAW; return; }
        if (!logs.n) { h.why = 'logs'; return; }
        h.why = ''; p.dir = Wt; p.st = 'take'; p.left = 5;
        break;
      case 'take': logs.n--; p.carry = LOG; p.dir = E; p.st = 'put'; p.left = 6; break;
      case 'put': p.carry = 0; h.bench = 2; p.st = 'saw'; p.left = SAW; break;
      case 'saw':
        if (--h.bench) { p.left = SAW; return; }        // one board is off, the other half is still to do
        s.sawn += 2; p.carry = BOARD; p.two = 1;
        if (!go(s, p, off(h.c, 3, 1), 'bring')) lost(s, p);
        break;
      case 'bring': facing(p, boards.c); p.st = 'lay'; p.left = 4; break;
      case 'lay': if (p.carry) { boards.n += 1 + p.two; p.carry = p.two = 0; } if (!go(s, p, work, 'stand')) p.left = 10; break;
    }
    if (p.st === 'home' && p.carry === BOARD && !go(s, p, off(h.c, 3, 1), 'bring')) p.left = 10;
  },
};

function home(s, p, h) { if (!go(s, p, off(h.c, ...HOUSES[h.kind].door), 'home')) { p.st = 'home'; p.left = 10; } }
/** Through the door: whoever is inside stands in nobody's way. */
function enter(s, p, time, st = 'enter') { if (s.occ[p.at] === p.id) s.occ[p.at] = 0; p.st = st; p.left = time; }
function leave(s, p) { if (!s.occ[p.at]) s.occ[p.at] = p.id; }
function ready(s, h) {
  h.st = 'ready'; h.piles = pilesOf(h.kind, h.c);
  tell(s, 'ready', { house: h.id });
}
/** Somewhere at the edge of a site, to the left or right of what is built. */
function workplace(s, p, h) {
  const { ring } = shape(h.kind, h.c);
  const some = ring.filter(c => !s.occ[c] && c !== h.piles[0].stand && sideways(s, h, c) >= 0);
  if (!some.length || !go(s, p, some[chance(s, some.length)], 'look')) { p.st = 'look'; p.left = 5; }
}
function sideways(s, h, c) { for (const d of [E, Wt]) if (shape(h.kind, h.c).cells.includes(next(c, d))) return d; return -1; }
const near = (s, p, h) => { const d = sideways(s, h, p.at); return d < 0 ? h.c : next(p.at, d); };
/** Where to stand beside a tree: left or right of it, whichever is nearer. */
const sideOf = (s, p, c) => dist(p.at, next(c, E)) < dist(p.at, next(c, Wt)) ? E : Wt;

function grownTree(s, h, p) {
  const some = s.trees.filter(t => t.stage === GROWN && !t.by);
  if (!some.length) return null;
  some.sort((a, b) => dist(a.c, h.c) - dist(b.c, h.c) || a.c - b.c);
  return some[chance(s, Math.min(4, some.length))];
}
const mayPlant = (s, c) => !s.$.block[c] && !s.$.keep[c] && [0, 1, 2, 3, 4, 5].every(d => next(c, d) >= 0 && !s.$.block[next(c, d)]);
function plantingPlace(s, h) {
  const taken = s.people.filter(p => p.role === 'forester' && p.tree >= 0).map(p => p.tree);
  for (let i = 0; i < 60; i++) {
    const c = off(h.c, chance(s, REACH * 4 + 1) - REACH * 2, chance(s, REACH * 2 + 1) - REACH);
    if (c >= 0 && Number.isInteger(c) && dist(c, h.c) <= REACH && mayPlant(s, c) && s.wear[c] < 120 && !taken.some(t => dist(t, c) < 2)) return c;
  }
  return -1;
}
// ---- for the tests and the curious -----------------------------------------------------------------------------------
/** Everything there is, counted in boards: a log is two. */
export function worth(s) {
  let n = 0;
  for (const h of s.houses) { n += h.used + (h.bench ? 2 : 0); for (const p of h.piles) n += p.n * (p.k === LOG ? 2 : 1); }
  for (const p of s.people) n += p.carry === LOG ? 2 : p.carry === BOARD ? 1 + p.two : 0;
  return n;
}
