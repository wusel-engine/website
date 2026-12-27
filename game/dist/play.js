// SPDX-License-Identifier: GPL-3.0-or-later
// Made by game/tools/bundle.mjs from the modules in game/.
const $land = (() => {
const LAND = {
w: 20, h: 30, water: 14, storage: 333, woodcutter: 205, rocks: [322,417,549],
height: [45,45,45,44,42,40,38,36,35,34,35,38,40,42,45,46,47,46,45,45,45,45,45,43,42,40,38,36,35,35,36,38,41,43,45,46,47,47,47,45,45,45,44,43,42,41,40,38,37,36,37,38,40,42,43,44,45,46,47,46,44,43,42,40,39,39,38,37,36,36,37,38,40,41,42,42,44,46,46,45,41,41,40,39,38,37,36,35,34,34,35,36,37,39,39,40,42,43,44,43,40,39,38,36,35,34,33,33,32,32,33,34,35,37,39,40,41,41,40,40,38,37,36,35,33,32,32,31,31,31,31,32,33,35,37,38,39,38,38,38,35,34,33,32,31,31,30,30,30,30,31,32,33,34,36,38,38,37,36,35,32,32,31,30,30,30,30,30,29,29,30,31,33,34,36,37,37,35,34,34,30,30,30,29,29,29,29,29,29,29,30,32,33,34,36,37,36,35,33,33,30,30,29,29,29,29,29,29,28,28,29,31,32,33,34,35,35,34,33,33,30,30,29,29,28,28,28,28,28,29,29,30,31,32,34,35,35,34,33,33,31,30,29,28,28,28,28,28,28,29,29,29,30,31,33,34,34,34,33,34,30,30,29,28,28,28,28,28,28,29,29,29,30,30,32,33,33,33,33,34,30,29,29,29,28,29,29,28,28,29,29,29,29,30,30,31,32,32,32,33,29,29,29,29,29,29,29,29,28,29,29,29,29,29,30,30,31,32,32,33,29,29,29,29,29,29,30,29,29,29,29,29,29,29,29,30,31,31,32,33,30,29,29,29,29,30,30,30,30,30,30,29,29,29,29,30,31,32,33,34,30,30,29,29,29,31,31,31,31,31,30,30,29,29,29,30,31,32,34,34,29,29,29,29,30,31,32,32,32,32,31,30,29,30,30,31,32,33,35,35,29,29,29,29,30,31,32,32,33,33,32,31,30,30,30,31,32,33,35,36,29,29,29,30,31,31,32,33,33,34,32,31,30,31,29,29,29,29,29,32,30,30,30,30,31,31,32,32,33,34,33,32,31,30,25,25,26,23,22,26,32,32,31,31,32,31,31,32,32,32,32,33,31,27,22,19,18,18,19,24,34,34,33,33,33,32,31,32,32,32,33,34,31,26,23,14,14,14,14,19,36,36,35,34,34,33,33,33,32,32,32,28,25,20,17,14,14,14,18,23,37,37,36,35,35,35,35,34,33,33,33,29,24,20,14,14,14,14,19,24,38,38,37,36,36,36,36,35,34,33,32,27,22,18,14,14,14,20,24,27,38,38,37,36,36,35,35,35,34,34,34,31,26,22,20,18,14,18,23,28,37,37,36,36,35,34,33,33,34,35,35,31,26,22,18,14,18,22,26,31],
closed: [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,3,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,3,3,3,0,0,0,0,0,0,0,0,2,0,0,0,0,1,1,1,3,3,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,1,3,3,3,3],
trees: [[44,0,4],[47,0,2],[51,0,4],[53,0,4],[56,0,4],[62,1,2],[69,0,4],[74,0,4],[77,1,4],[85,1,4],[88,0,4],[91,1,1],[96,0,4],[106,0,4],[109,1,4],[113,1,4],[117,0,4],[123,2,4],[125,0,4],[128,1,4],[131,2,4],[135,1,4],[149,1,4],[152,2,4],[156,1,4],[162,3,4],[168,3,3],[171,1,4],[174,1,4],[196,1,4],[237,1,0],[482,1,4],[503,2,4],[522,1,4],[543,3,4]],
};
return { LAND };
})();
const $sim = (() => {
const { LAND } = $land;
const W = LAND.w, H = LAND.h, N = W * H, PER_SECOND = 10, GOAL = 30, MOST = 9;   // houses at most: the land is small
const LOG = 1, BOARD = 2, FULL = 8, REACH = 7, GROWN = 4;
const E = 0, SE = 1, SW = 2, Wt = 3, NW = 4, NE = 5;
const NEXT = new Int16Array(N * 6).fill(-1);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
const o = y & 1;
[[x + 1, y], [x + o, y + 1], [x + o - 1, y + 1], [x - 1, y], [x + o - 1, y - 1], [x + o, y - 1]].forEach(([a, b], d) => {
if (a >= 0 && b >= 0 && a < W && b < H) NEXT[(y * W + x) * 6 + d] = b * W + a;
});
}
const next = (c, d) => NEXT[c * 6 + d];
const around = c => [0, 1, 2, 3, 4, 5].map(d => next(c, d)).filter(n => n >= 0);
function off(c, right, down) {
const y = (c / W | 0) + down, x2 = (c % W) * 2 + ((c / W | 0) & 1) + right;
const x = (x2 - (y & 1)) / 2;
return y < 0 || y >= H || x < 0 || x >= W ? -1 : y * W + x;
}
function dist(a, b) {
const ya = a / W | 0, yb = b / W | 0, qa = a % W - (ya >> 1), qb = b % W - (yb >> 1);
const q = qa - qb, r = ya - yb;
return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
}
const heading = (a, b) => { for (let d = 0; d < 6; d++) if (next(a, d) === b) return d; return -1; };
const row = (y, from, to) => { const r = []; for (let x = from; x <= to; x += 2) r.push([x, y]); return r; };
const HUT = [...row(-2, -2, 2), ...row(-1, -3, 3), ...row(0, -2, 2)];
const HOUSES = {
woodcutter: { cost: 3, block: HUT, door: [1, 1], piles: [[[-4, 0], [-3, 1], LOG]] },
forester: { cost: 2, block: [...HUT, [4, 0]], door: [1, 1], piles: [] },
sawmill: { cost: 4, block: [...row(-2, -2, 2), ...row(-1, -3, 3), [0, 0], [2, 0]], door: [-1, 1], piles: [[[-4, 0], [-5, 1], LOG], [[4, 0], [5, 1], BOARD]], work: [-2, 0] },
storage: {
cost: 4, block: [...row(-2, -4, 4), ...row(-1, -5, 5), ...row(0, -4, 4)], door: [-1, 1],
piles: [[-5, 1, -6, 2], [5, 1, 6, 2], [-3, 1, -4, 2], [3, 1, 4, 2], [-6, 0, -7, 1], [6, 0, 7, 1], [-7, -1, -8, 0], [7, -1, 8, 0]].map(([a, b, x, y]) => [[a, b], [x, y], 0]),
},
};
const SITE = { woodcutter: [[-4, 0], [-3, 1]], forester: [[-4, 0], [-3, 1]], sawmill: [[-4, 0], [-5, 1]] };
const SAW = 22;                                     // ticks for each of the two boards of a log
const STEEP = 9;                                    // a house does not stand where the land differs more than this
const shapes = new Map();
function shape(kind, c) {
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
function chance(s, n) {                              // 0 … n-1 (xorshift)
let x = s.seed;
x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
s.seed = x | 0;
return (x >>> 0) % n;
}
function newGame(seed = 1) {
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
function derive(s) {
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
const houseOf = (s, id) => s.$.house.get(id);
const personOf = (s, id) => s.$.who.get(id);
const tell = (s, what, more) => { if (s.$.events.length < 64) s.$.events.push({ what, ...more }); };
function level(s, kind, c) {
const { cells } = shape(kind, c);
return Math.round(cells.reduce((a, b) => a + s.height[b], 0) / cells.length);
}
function fits(s, kind, c) {
const p = shape(kind, c), { block } = s.$;
if (!p || !SITE[kind] || s.houses.length >= MOST) return false;
let low = 1e9, high = -1e9;
for (const b of p.cells) {
if (block[b] || s.$.keep[b]) return false;
low = Math.min(low, s.height[b]); high = Math.max(high, s.height[b]);
}
return high - low <= STEEP && !p.ring.some(b => block[b]);
}
function affords(s, kind) {
let n = stored(s, BOARD);
for (const h of s.houses) if (h.st !== 'ready') n -= HOUSES[h.kind].cost - h.used - h.piles[0].n;
if (kind !== 'sawmill' && !s.houses.some(h => h.kind === 'sawmill')) n -= HOUSES.sawmill.cost;
return n >= HOUSES[kind].cost;
}
function build(s, kind, c) {
if (!fits(s, kind, c)) return null;
const h = house(s, kind, c), to = level(s, kind, c), { cells } = shape(kind, c);
h.dig = Math.max(4, Math.ceil(cells.reduce((a, b) => a + Math.abs(s.height[b] - to), 0) / 6));
h.piles = [{ c: off(c, ...SITE[kind][0]), stand: off(c, ...SITE[kind][1]), k: BOARD, n: 0, in: 0, out: 0 }];
derive(s);
return h;
}
const pileAt = (s, [id, i]) => houseOf(s, id).piles[i];
function free(s, p) {
p.st = 'idle'; p.left = 1; p.from = p.into = null; p.path = []; p.goal = -1;
}
const best = new Int32Array(N), mark = new Int32Array(N), came = new Int8Array(N), heapF = new Int32Array(N * 8), heapC = new Int16Array(N * 8);
let round = 0;
function way(s, a, b, people = false) {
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
function lost(s, p) {
p.path = []; p.goal = -1;
if (p.tree >= 0) { const t = s.trees[s.$.tree[p.tree]]; if (t?.by === p.id) t.by = 0; p.tree = -1; }
if (p.role === 'carrier') {
if (p.from) pileAt(s, p.from).out--;
if (p.into) pileAt(s, p.into).in--;
free(s, p);
} else p.st = 'home';
}
function tick(s) {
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
const stored = (s, k) => s.$.store.piles.reduce((n, p) => n + (p.k === k ? p.n : 0), 0);
function grow(s) {
for (const t of s.trees) if (t.stage < GROWN && (t.left -= 5) <= 0) { t.stage++; t.left = 180 + chance(s, 90); }
for (let i = s.stumps.length; i--;) if ((s.stumps[i].left -= 5) <= 0) s.stumps.splice(i, 1);
}
const room = p => FULL - p.n - p.in;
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
function enter(s, p, time, st = 'enter') { if (s.occ[p.at] === p.id) s.occ[p.at] = 0; p.st = st; p.left = time; }
function leave(s, p) { if (!s.occ[p.at]) s.occ[p.at] = p.id; }
function ready(s, h) {
h.st = 'ready'; h.piles = pilesOf(h.kind, h.c);
tell(s, 'ready', { house: h.id });
}
function workplace(s, p, h) {
const { ring } = shape(h.kind, h.c);
const some = ring.filter(c => !s.occ[c] && c !== h.piles[0].stand && sideways(s, h, c) >= 0);
if (!some.length || !go(s, p, some[chance(s, some.length)], 'look')) { p.st = 'look'; p.left = 5; }
}
function sideways(s, h, c) { for (const d of [E, Wt]) if (shape(h.kind, h.c).cells.includes(next(c, d))) return d; return -1; }
const near = (s, p, h) => { const d = sideways(s, h, p.at); return d < 0 ? h.c : next(p.at, d); };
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
function worth(s) {
let n = 0;
for (const h of s.houses) { n += h.used + (h.bench ? 2 : 0); for (const p of h.piles) n += p.n * (p.k === LOG ? 2 : 1); }
for (const p of s.people) n += p.carry === LOG ? 2 : p.carry === BOARD ? 1 + p.two : 0;
return n;
}
return { W, H, N, PER_SECOND, GOAL, MOST, LOG, BOARD, FULL, REACH, GROWN, E, SE, SW, Wt, NW, NE, NEXT, next, around, off, dist, HOUSES, shape, newGame, derive, houseOf, personOf, fits, affords, build, way, tick, stored, worth };
})();
const $view = (() => {
const S = $sim;
const { LAND } = $land;
const POINT = 30, ROW = POINT * .8660254 * Math.sin(Math.PI * 42 / 180), RISE = Math.cos(Math.PI * 42 / 180);
const X = new Float32Array(S.N), Y = new Float32Array(S.N);
for (let c = 0; c < S.N; c++) { X[c] = (c % S.W + ((c / S.W | 0) & 1) / 2) * POINT; Y[c] = (c / S.W | 0) * ROW; }
const WIDE = S.W * POINT, HIGH = S.H * ROW, TAU = Math.PI * 2, SKY = 78;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t);
class View {
/** art: { image, frames: {name: [x, y, w, h, ax, ay, 1 = people]}, scale, folk, land: {image, x, y, w, h}, places }; edges: how many
pixels are covered above, on the right, below and on the left. */
constructor(canvas, art, calm, edges) {
this.canvas = canvas; this.g = canvas.getContext('2d');
this.art = art; this.calm = calm; this.edges = edges;
this.trail = document.createElement('canvas'); this.trail.width = WIDE; this.trail.height = HIGH + 80;
this.choice = null; this.cursor = -1; this.spots = null; this.spotsAt = 0;
this.mark = document.createElement('canvas'); this.mark.width = 64; this.mark.height = 48;   // a green point: a house fits here
const m = this.mark.getContext('2d');
m.setTransform(4, 0, 0, 4, 32, 24);
m.fillStyle = 'rgba(20,28,12,.6)'; m.beginPath(); m.ellipse(0, .6, 6.6, 4.9, 0, 0, TAU); m.fill();
m.fillStyle = '#d8f56a'; m.beginPath(); m.ellipse(0, 0, 5.2, 3.7, 0, 0, TAU); m.fill();
this.forget();
}
forget() { this.items = []; this.bits = []; this.birds = []; this.strokes = new Map(); this.trailAt = -1e9; }
resize() {
const r = this.canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2.5), [top, right, bottom, left] = this.edges();
this.w = Math.max(1, r.width); this.h = Math.max(1, r.height); this.dpr = dpr;
this.canvas.width = Math.round(this.w * dpr); this.canvas.height = Math.round(this.h * dpr);
const high = HIGH + SKY + 58;                      // trees reach over the far edge, the near one is as thick as the ground
const z = this.zoom = Math.max(.2, Math.min(1.5, (this.w - left - right) / (WIDE + 50), (this.h - top - bottom) / high));
this.spare = this.h - top - bottom - high * z;     // so much is left over
this.x = WIDE / 2 - 8 - (left - right) / 2 / z; this.y = this.h / 2 / z - SKY - top / z;
this.back = getComputedStyle(this.canvas).getPropertyValue('--wg-back').trim() || '#b7c8b4'; this.spots = null;
}
world(px, py) { return [this.x + (px - this.w / 2) / this.zoom, this.y + (py - this.h / 2) / this.zoom]; }
screen(c, s) { return [(X[c] - this.x) * this.zoom + this.w / 2, (Y[c] - s.height[c] * RISE - this.y) * this.zoom + this.h / 2]; }
point(s, px, py) {
const [x, y] = this.world(px, py);
let best = -1, far = 900;
for (let c = 0; c < S.N; c++) {
const dx = X[c] - x, dy = (Y[c] - s.height[c] * RISE - y) / .6, d = dx * dx + dy * dy;
if (d < far) { far = d; best = c; }
}
return best;
}
draw(s, part, dt, running) {
const { g, art } = this, now = s.tick + (running ? part : 0);
this.now = now;
const hw = this.w / 2 / this.zoom, hh = this.h / 2 / this.zoom;
const z = this.zoom * this.dpr, ox = Math.round(this.canvas.width / 2 - this.x * z), oy = Math.round(this.canvas.height / 2 - this.y * z);
this.z = z; this.ox = ox; this.oy = oy;
this.box = [this.x - hw - 90, this.y - hh - 40, this.x + hw + 90, this.y + hh + 130];
g.setTransform(1, 0, 0, 1, 0, 0);
g.imageSmoothingEnabled = true; g.imageSmoothingQuality = z < 1.2 ? 'medium' : 'low';
if (this.back === 'transparent') g.clearRect(0, 0, this.canvas.width, this.canvas.height); else { g.fillStyle = this.back; g.fillRect(0, 0, this.canvas.width, this.canvas.height); }
const l = art.land;
g.setTransform(z, 0, 0, z, ox, oy);
g.drawImage(l.image, l.x, l.y, l.w, l.h);
if (Math.abs(now - this.trailAt) > 20) this.tread(s);
g.drawImage(this.trail, 0, -80);
this.water(s, now);
this.items.length = 0;
this.houses(s, now); this.trees(s, now); this.people(s, part, running);
if (this.choice) this.fits(s);
this.items.sort((a, b) => a.y - b.y);
for (const i of this.items) i.f ? this.put(i.f, i.x, i.at, i.a, i.turn, i.flip, i.size) : i.draw();
this.dust(dt, running);
if (!this.calm) this.sky(dt);
this.signs(s, now);
}
put(name, x, y, a = 1, turn = 0, flip = false, size = 1) {
const f = this.art.frames[name];
if (!f || x < this.box[0] || x > this.box[2] || y < this.box[1] || y > this.box[3]) return;
const { g, z, ox, oy } = this, k = z * size / (f[6] ? this.art.folk : this.art.scale);   // people have a scale of their own
if (a !== 1) g.globalAlpha = a;
if (turn || flip) {
g.setTransform(k * (flip ? -1 : 1), 0, 0, k, ox + x * z, oy + y * z); g.rotate(flip ? -turn : turn);
g.drawImage(this.art.image, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]);
} else {
g.setTransform(1, 0, 0, 1, 0, 0);
g.drawImage(this.art.image, f[0], f[1], f[2], f[3], ox + x * z - f[4] * k, oy + y * z - f[5] * k, f[2] * k, f[3] * k);
}
if (a !== 1) g.globalAlpha = 1;
}
add(f, x, at, y, a = 1, turn = 0, flip = false, size = 1) { this.items.push({ f, x, at, y, a, turn, flip, size }); }
tread(s) {
this.trailAt = this.now;
const t = this.trail.getContext('2d'), k = 1 / this.art.scale;
t.clearRect(0, 0, WIDE, HIGH + 80);
for (let c = 0; c < S.N; c++) {
const w = s.wear[c];
if (w < 18) continue;
const f = this.art.frames[`worn/${(c * 7 + (c >> 4)) % 4}`];
t.globalAlpha = Math.min(.9, (w - 10) / 110);
t.drawImage(this.art.image, f[0], f[1], f[2], f[3], X[c] - f[4] * k, Y[c] - s.height[c] * RISE + 80 - f[5] * k, f[2] * k, f[3] * k);
}
}
houses(s, now) {
for (const h of s.houses) {
const x = X[h.c], y0 = Y[h.c], at = y0 - s.height[h.c] * RISE;
this.put(`ground/${h.kind}`, x, at, .25 + .75 * (h.st === 'dig' ? h.dug / h.dig : 1));
if (h.st === 'dig') for (const d of [-1, 1]) this.add('peg', x + d * 58, at + 14, y0 + 14);
else {
const stage = h.st === 'ready' ? 3 : Math.min(2, Math.floor(h.built / S.HOUSES[h.kind].cost * 3));
this.add(`house/${h.kind}/${stage}`, x, at, y0 + ROW * (h.kind === 'sawmill' ? -.5 : .45));   // the sawyer works in front of the mill
if (h.st === 'ready') this.living(s, h, x, at, y0, now);
}
for (const p of h.piles) if (p.n) this.add(`pile/${p.k === S.LOG ? 'log' : 'board'}/${p.n}`, X[p.c], Y[p.c] - s.height[p.c] * RISE, Y[p.c]);
}
}
living(s, h, x, at, y0, now) {
const p = this.art.places[h.kind];
if (p?.flag) this.add(`flag/${Math.floor(now * .8 + h.id * 3) % 8}`, x + p.flag[0], at + p.flag[1], y0 + ROW * (p.flag[2] ?? .5));
if (h.kind === 'sawmill') {
const w = h.worker && S.personOf(s, h.worker), saws = w?.st === 'saw';
if (h.bench) this.add(`bench/${h.bench}`, x + p.bench[0], at + p.bench[1], y0 - 1);
if (saws && Math.random() < .3) this.bit('dust', x + p.bench[0], at + p.bench[1] - 14, 0);
}
if (p?.smoke && h.worker && !this.calm && this.smokes(h, now)) this.bit('smoke', x + p.smoke[0], at + p.smoke[1], 0);
}
smokes(h, now) { const k = Math.floor(now / 7 + h.id * .37), was = this.strokes.get(-h.id); this.strokes.set(-h.id, k); return was !== undefined && was !== k; }
trees(s, now) {
for (const t of s.stumps) this.put('stump', X[t.c], Y[t.c] - s.height[t.c] * RISE, Math.min(1, t.left / 60));
for (const t of s.trees) {
const x = X[t.c], y = Y[t.c], at = y - s.height[t.c] * RISE;
if (x < this.box[0] || x > this.box[2] || at < this.box[1] || at > this.box[3]) continue;
const one = Math.imul(t.c + 7, 2654435761) >>> 8, size = .84 + one % 97 / 97 * .28, lean = (one % 31 / 31 - .5) * .1;   // no two are alike
if (t.stage < S.GROWN) { this.put('shade/0', x, at, .5 + t.stage * .1, 0, false, .5 + t.stage * .35); this.add(`tree/${t.kind}/${t.stage}`, x, at, y, 1, lean, false, size); continue; }
const p = t.by ? S.personOf(s, t.by) : null;
if (t.fall && p) {
const right = p.dir === S.E || p.dir === S.NE || p.dir === S.SE;
if (p.st === 'fall') {
const u = clamp(1 - (p.left - (now - s.tick)) / 14, 0, 1), turn = lean + (u * u * 1.45 - lean * u) * (right ? 1 : -1);
this.put(`shade/${t.kind + 1}`, x, at, 1 - u, 0, false, size);
this.add(`tree/${t.kind}/4`, x, at, y, 1, turn, false, size);
if (u > .9 && !t.dust) { t.dust = 1; for (let i = 0; i < 9; i++) this.bit('leaf', x + (right ? 1 : -1) * (20 + i * 7), at - 6, t.kind); }
} else { this.add('lying', x, at, y, 1, 0, !right); this.add(`crown/${t.kind}`, x, at, y - 1, clamp(p.left / 22, 0, 1), 0, !right); }
continue;
}
this.put(`shade/${t.kind + 1}`, x, at, 1, 0, false, size);
const hit = p?.st === 'chop' && this.strokes.get(p.id + .5) > now - 2 ? Math.sin(now * 9) * .012 : 0;
this.add(`tree/${t.kind}/4`, x, at, y, 1, lean + (this.calm ? 0 : Math.sin(now * .09 + x * .013 + y * .02) * .008 + hit), false, size);
}
}
people(s, part, running) {
for (const p of s.people) {
if (p.st === 'in' || p.st === 'enter') {
const total = 6, gone = this.since(p.id + .25);
if (gone >= total) continue;
const [x, y, at] = [X[p.at], Y[p.at], Y[p.at] - s.height[p.at] * RISE];
this.add(this.frame(p, 'walk', S.NW, Math.floor(gone) % 8), x - gone * 1.2, at - gone * 1.6, y - 1, 1 - gone / total);
continue;
}
this.strokes.delete(p.id + .25);
const u = running ? part : 0;
let x = X[p.at], y = Y[p.at], h = s.height[p.at], f = 0, walks = false;
if (p.to >= 0) {
const t = Math.min(1, (p.t + u) / p.T), dx = X[p.to] - x, dy = Y[p.to] - y;
x += dx * t; y += dy * t; h += (s.height[p.to] - h) * t;
if (p.swap) { const b = Math.sin(t * Math.PI) * 6; x -= dy / 30 * b; y += dx / 30 * b * .6; }   // they pass each other on the right
f = Math.floor(t * 8 + (p.id * 3)) % 8; walks = true;
}
const at = y - h * RISE;
const come = p.role === 'new' ? Math.min(1, (this.since(p.id + .125) + 1) / 8) : 1;     // he steps out of the storage
this.put('shade/9', x, at, .8 * come);
const [move, dir, frame] = this.doing(s, p, u, f, walks);
this.add(this.frame(p, move, dir, frame), x, at, y + .5, come);
}
}
since(k) { if (!this.strokes.has(k)) this.strokes.set(k, this.now); return this.now - this.strokes.get(k); }
frame(p, move, dir, i) {
const { frames } = this.art, role = p.role === 'new' ? 'carrier' : p.role;
for (const n of [`${role}/${move}/${dir}/${i}`, `${role}/${move}/${dir}/0`, `${role}/walk/${dir}/${i}`]) if (frames[n]) return n;
return `carrier/walk/${dir}/${i}`;
}
doing(s, p, u, f, walks) {
const load = p.carry === S.LOG ? 'log' : p.carry === S.BOARD ? 'board' : p.role === 'forester' && p.st === 'out' ? 'out' : 'walk';
if (walks) return [load, p.dir, f];
const side = p.dir === S.E || p.dir === S.NE || p.dir === S.SE ? S.E : S.Wt;
const beat = (move, long, bits) => {         // a movement of `long` ticks; the stroke is at frame 5
const t = ((s.tick + u + p.id * 3) % long) / long * 8, i = Math.floor(t);
const was = this.strokes.get(p.id); this.strokes.set(p.id, i);
if (i === 5 && was !== 5) {
this.strokes.set(p.id + .5, this.now);
const x = X[p.at] + (side === S.E ? 1 : -1) * 21, y = Y[p.at] - s.height[p.at] * RISE;
if (bits) for (let n = 0; n < 4; n++) this.bit(bits, x, y - 12, side === S.E ? -1 : 1);
}
return [move, side, i];
};
switch (p.st) {
case 'chop': return beat('chop', 9, 'chip');
case 'trim': return beat('chop', 7, 'chip');
case 'spade': case 'dig': return beat('dig', 11, 'earth');
case 'hammer': return beat('hammer', 6);
case 'pat': return ['pat', side, Math.floor(this.now * .7) % 8];
case 'saw': return beat('saw', 8);
case 'take': case 'lay': case 'lift': return p.role === 'sawyer' ? [load, side, 'stand'] : ['bend', p.dir, 0];
}
return [load, load === 'log' && p.role === 'sawyer' ? side : p.dir, 'stand'];
}
bit(kind, x, y, k) {
if (this.bits.length > 160 || (this.calm && kind !== 'chip')) return;
const r = Math.random, b = { kind, x, y, k, z: 0, age: 0 };
if (kind === 'chip') Object.assign(b, { vx: k * (15 + r() * 40), vy: r() * 14 - 4, vz: 40 + r() * 50, long: .7 });
else if (kind === 'earth') Object.assign(b, { vx: k * (r() * 30 - 5), vy: r() * 10, vz: 25 + r() * 40, long: .6 });
else if (kind === 'leaf') Object.assign(b, { vx: r() * 50 - 25, vy: r() * 20 - 10, vz: 30 + r() * 40, long: 1.4 });
else if (kind === 'dust') Object.assign(b, { vx: r() * 16 - 8, vy: 4 + r() * 6, vz: 4, long: .8 });
else Object.assign(b, { vx: 5 + r() * 4, vy: 0, vz: 17 + r() * 5, long: 4.5 });
this.bits.push(b);
}
dust(dt, running) {
const { g, z, ox, oy } = this;
g.setTransform(z, 0, 0, z, ox, oy);
for (let i = this.bits.length; i--;) {
const b = this.bits[i];
if (running) {
b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
if (b.kind === 'chip' || b.kind === 'earth') { b.vz -= 260 * dt; if (b.z < -10) { b.vx = b.vy = b.vz = 0; } } else if (b.kind === 'leaf' || b.kind === 'dust') b.vz -= 60 * dt;
}
if (b.age > b.long) { this.bits[i] = this.bits[this.bits.length - 1]; this.bits.pop(); continue; }
const t = b.age / b.long;
if (b.kind === 'smoke') { this.put('puff', b.x, b.y - b.z, .5 * Math.min(1, t * 5) * (1 - t)); g.setTransform(z, 0, 0, z, ox, oy); continue; }
g.globalAlpha = 1 - t * t;
g.fillStyle = b.kind === 'chip' ? '#f0d09a' : b.kind === 'earth' ? '#6b4a2b' : b.kind === 'dust' ? '#e8c88c' : ['#3f6b35', '#5f8a34', '#8fa53a', '#7ba048'][b.k];
const q = b.kind === 'leaf' ? 2.6 : b.kind === 'dust' ? 1.1 : 1.9;
g.fillRect(b.x - q / 2, b.y - b.z - q / 2, q, q);
}
g.globalAlpha = 1;
}
sky(dt) {
const t = performance.now() / 1000;
if (this.birds.length === 0 && Math.random() < dt / 14) {
const left = Math.random() < .5, y = 100 + Math.random() * (HIGH - 300);
for (let i = 0; i < 3 + Math.random() * 3; i++) this.birds.push({ x: (left ? -60 : WIDE + 60) - (left ? 1 : -1) * i * 17, y: y + (i % 2 ? i : -i) * 9, v: (left ? 1 : -1) * 78, f: Math.random() * 6 });
}
const { g, z, ox, oy } = this;
g.setTransform(z, 0, 0, z, ox, oy); g.lineCap = 'round';
for (const b of this.birds) {
b.x += b.v * dt; b.y += Math.sin(t + b.f) * 4 * dt;
const wing = Math.sin(t * 11 + b.f) * (Math.sin(t * .9 + b.f) > -.3 ? 3.6 : .8);
for (const [dy, c, a] of [[70, '#1c2a18', .16], [0, '#31323a', .9]]) {
g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = 1.7;
g.beginPath(); g.moveTo(b.x - 5.5, b.y + dy - wing); g.quadraticCurveTo(b.x - 2, b.y + dy - 1.5, b.x, b.y + dy); g.quadraticCurveTo(b.x + 2, b.y + dy - 1.5, b.x + 5.5, b.y + dy - wing); g.stroke();
}
}
g.globalAlpha = 1;
this.birds = this.birds.filter(b => b.x > -160 && b.x < WIDE + 160);
}
water() {
if (this.calm) return;
const { g, z, ox, oy } = this, t = performance.now() / 1000;
g.setTransform(z, 0, 0, z, ox, oy); g.strokeStyle = '#eaf6f4'; g.lineWidth = 1;
for (let i = 0; i < 9; i++) {
const c = this.ripples()[i * 11 % this.ripples().length], u = (t * .28 + i * .37) % 1;
g.globalAlpha = .3 * Math.sin(u * Math.PI);
const x = X[c] + Math.sin(i * 5 + Math.floor(t * .28 + i * .37) * 3) * 12, y = Y[c] - LAND.water * RISE;
g.beginPath(); g.moveTo(x - 9 * u - 3, y); g.quadraticCurveTo(x, y - 2.4, x + 9 * u + 3, y); g.stroke();
}
g.globalAlpha = 1;
}
ripples() {
return this.wet ||= Array.from({ length: S.N }, (_, c) => c).filter(c => LAND.closed[c] === 1 && S.around(c).every(n => LAND.closed[n] === 1));
}
fits(s) {
if (!this.spots || this.spots.kind !== this.choice || s.tick - this.spotsAt > 15 || s.tick < this.spotsAt) {
this.spots = { kind: this.choice, at: Array.from({ length: S.N }, (_, c) => S.fits(s, this.choice, c)) }; this.spotsAt = s.tick;
}
const { g, z, ox, oy } = this;
g.setTransform(z, 0, 0, z, ox, oy);
for (let c = 0; c < S.N; c++) {
if (this.spots.at[c]) g.drawImage(this.mark, X[c] - 8, Y[c] - s.height[c] * RISE - 6, 16, 12);
}
const c = this.cursor;
if (c >= 0) {
const q = this.spots.at[c], y = Y[c] - s.height[c] * RISE;
if (q) { this.put(`ground/${this.choice}`, X[c], y, .5); this.add(`house/${this.choice}/3`, X[c], y, Y[c] + ROW * .45, .72); }
g.setTransform(z, 0, 0, z, ox, oy);
g.strokeStyle = q ? '#fffbe8' : '#d8402c'; g.lineWidth = 2; g.beginPath(); g.ellipse(X[c], y, 13, 9, 0, 0, TAU); g.stroke();
}
}
nearest(s, c, far = 2) {
let best = -1;
for (let q = 0; q < S.N; q++) if (S.dist(c, q) <= far && S.fits(s, this.choice, q)) { best = q; far = S.dist(c, q) - 1; }
return best;
}
signs(s) {
const { g, z, ox, oy } = this;
for (const h of s.houses) if (h.why === 'trees') {
g.setTransform(z, 0, 0, z, ox + X[h.c] * z, oy + (Y[h.c] - s.height[h.c] * RISE - this.art.frames['house/woodcutter/3'][5] / this.art.scale - 6) * z);
g.fillStyle = '#f3e3c0'; g.strokeStyle = '#4a3218'; g.lineWidth = 1.6; g.lineCap = 'round';
g.beginPath(); g.roundRect(-12, -24, 24, 22, 4); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-4, -2); g.lineTo(4, -2); g.lineTo(0, 4); g.closePath(); g.fill();
g.fillStyle = '#4a3218'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -20); g.lineTo(5.5, -10); g.lineTo(-5.5, -10); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, -10); g.lineTo(0, -6.5); g.stroke();
g.strokeStyle = '#c03a22'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-8, -20); g.lineTo(8, -6); g.stroke();
}
}
}
return { POINT, ROW, RISE, X, Y, View };
})();
const $atlas = (() => {
const FRAMES = {"house/woodcutter/3":[1,1,305,288,118.3,234.6],"house/storage/3":[308,1,399,281,165.0,234.6],"house/forester/3":[709,1,295,273,107.7,234.6],"house/woodcutter/0":[1006,1,226,270,153.0,234.6],"house/sawmill/3":[1234,1,322,261,135.3,234.6],"house/forester/0":[1558,1,210,254,153.0,234.6],"house/sawmill/0":[1770,1,246,250,153.0,234.6],"house/woodcutter/2":[1,291,217,193,104.1,150.3],"house/sawmill/2":[220,291,302,166,116.9,144.6],"ground/storage":[524,291,394,163,197.2,102.0],"house/sawmill/1":[920,291,267,156,113.3,140.4],"ground/sawmill":[1189,291,316,142,158.1,95.2],"house/woodcutter/1":[1507,291,199,142,97.0,107.1],"house/forester/2":[1708,291,173,137,85.0,114.2],"ground/forester":[1,486,278,132,125.8,81.6],"tree/0/4":[281,486,114,132,56.8,115.6],"ground/woodcutter":[397,486,265,129,136.0,85.0],"tree/1/4":[664,486,103,128,49.7,117.0],"tree/2/4":[769,486,69,122,32.0,112.8],"house/forester/1":[840,486,152,113,80.0,92.9],"shade/2":[994,486,176,102,40.8,71.4],"shade/1":[1172,486,176,98,40.8,68.0],"tree/3/4":[1350,486,75,98,39.1,89.4],"shade/3":[1427,486,176,95,34.0,71.4],"tree/0/3":[1605,486,81,88,40.7,74.5],"tree/1/3":[1688,486,72,86,34.3,78.1],"shade/4":[1762,486,153,85,34.0,61.2],"tree/2/3":[1917,486,47,84,22.9,76.6],"flag/0":[1,620,101,76,20.4,68.0],"tree/3/3":[104,620,55,74,26.5,66.7],"forester/walk/2/2":[161,620,35,73,16.8,60.0,1],"forester/out/2/2":[198,620,33,72,16.8,59.4,1],"forester/out/2/6":[233,620,32,71,18.0,60.0,1],"forester/walk/2/6":[267,620,32,71,18.0,60.0,1],"forester/out/2/1":[301,620,33,70,18.0,60.0,1],"forester/out/2/stand":[336,620,34,70,17.4,60.0,1],"forester/walk/2/1":[372,620,36,70,18.0,60.6,1],"forester/walk/2/stand":[410,620,34,70,17.4,60.0,1],"forester/out/2/0":[446,620,32,69,18.0,59.4,1],"forester/out/2/3":[480,620,33,69,16.8,58.8,1],"forester/walk/2/0":[515,620,34,69,18.0,59.4,1],"forester/walk/2/3":[551,620,34,69,17.4,58.8,1],"tree/0/0":[587,620,37,69,30.6,64.6],"forester/out/2/5":[626,620,32,68,17.4,60.0,1],"forester/walk/2/5":[660,620,32,68,17.4,60.0,1],"pile/log/1":[694,620,55,68,37.4,54.4],"forester/out/1/6":[751,620,38,67,21.8,53.8,1],"forester/walk/1/6":[791,620,39,67,21.8,53.8,1],"forester/walk/2/7":[832,620,32,67,18.0,59.4,1],"forester/out/2/4":[866,620,32,66,16.8,58.8,1],"forester/out/2/7":[900,620,32,66,18.0,58.8,1],"forester/walk/2/4":[934,620,33,66,16.8,59.4,1],"woodcutter/chop/3/3":[969,620,46,66,18.0,55.6,1],"crown/0":[1017,620,106,65,-35.8,54.4],"forester/out/1/5":[1125,620,37,65,20.5,55.0,1],"forester/walk/1/5":[1164,620,38,65,20.5,55.0,1],"crown/3":[1204,620,112,64,-30.2,36.0],"forester/out/1/2":[1318,620,39,64,21.8,53.1,1],"forester/out/1/4":[1359,620,38,64,20.5,53.8,1],"forester/walk/1/2":[1399,620,39,64,21.8,53.1,1],"forester/walk/1/4":[1440,620,38,64,20.5,54.4,1],"woodcutter/chop/3/0":[1480,620,52,64,17.4,54.4,1],"woodcutter/chop/3/1":[1534,620,53,64,17.4,54.4,1],"woodcutter/chop/3/2":[1589,620,52,64,17.4,54.4,1],"forester/out/1/stand":[1643,620,40,63,23.6,53.8,1],"builder/hammer/3/0":[1685,620,34,62,16.8,54.4,1],"builder/hammer/3/1":[1721,620,33,62,16.1,54.4,1],"builder/hammer/3/2":[1756,620,34,62,16.8,54.4,1],"forester/out/1/7":[1792,620,38,62,23.0,51.9,1],"forester/walk/1/7":[1832,620,38,62,23.0,51.9,1],"forester/walk/1/stand":[1872,620,39,62,23.6,53.8,1],"woodcutter/walk/2/2":[1913,620,35,62,16.8,48.8,1],"builder/hammer/3/3":[1950,620,33,61,16.8,53.1,1],"flag/1":[1,698,90,61,10.5,53.1],"flag/2":[93,698,91,61,10.5,53.1],"flag/3":[186,698,91,61,10.5,53.1],"flag/4":[279,698,92,61,10.5,53.1],"flag/5":[373,698,92,61,10.5,53.1],"flag/6":[467,698,92,61,10.5,53.1],"flag/7":[561,698,89,61,10.5,53.1],"forester/out/1/1":[652,698,39,61,22.4,52.5,1],"forester/out/1/3":[693,698,38,61,20.5,52.5,1],"forester/walk/1/1":[733,698,39,61,22.4,53.1,1],"forester/walk/1/3":[774,698,38,61,20.5,53.1,1],"woodcutter/chop/0/7":[814,698,31,60,13.6,50.0,1],"woodcutter/chop/3/7":[847,698,31,60,17.4,50.0,1],"forester/dig/3/2":[880,698,47,59,34.2,44.4,1],"forester/dig/3/5":[929,698,58,59,44.2,50.0,1],"forester/dig/3/6":[989,698,58,59,44.2,50.0,1],"forester/out/1/0":[1049,698,39,59,23.0,51.9,1],"forester/out/3/stand":[1090,698,46,59,18.6,50.0,1],"forester/walk/1/0":[1138,698,39,59,23.0,51.9,1],"forester/walk/3/2":[1179,698,42,59,20.5,52.5,1],"woodcutter/walk/2/6":[1223,698,32,59,18.0,48.8,1],"builder/hammer/3/7":[1257,698,32,58,18.0,48.8,1],"builder/walk/2/2":[1291,698,34,58,16.8,44.4,1],"forester/dig/3/1":[1327,698,47,58,33.0,45.6,1],"forester/dig/3/4":[1376,698,62,58,48.0,49.4,1],"forester/out/3/2":[1440,698,42,58,20.5,51.9,1],"forester/walk/3/1":[1484,698,44,58,22.4,53.8,1],"forester/walk/3/3":[1530,698,39,58,16.8,50.6,1],"forester/walk/3/4":[1571,698,41,58,18.6,50.6,1],"forester/walk/3/stand":[1614,698,42,58,14.9,50.0,1],"tree/0/2":[1658,698,57,58,28.5,47.6],"woodcutter/walk/2/0":[1717,698,34,58,18.0,48.1,1],"woodcutter/walk/2/1":[1753,698,36,58,18.0,48.8,1],"woodcutter/walk/2/3":[1791,698,32,58,16.8,47.5,1],"woodcutter/walk/2/stand":[1825,698,31,58,16.8,48.1,1],"builder/walk/1/6":[1858,698,34,57,18.0,43.8,1],"carrier/log/2/2":[1894,698,37,57,20.5,43.8,1],"crown/1":[1933,698,108,57,-28.1,36.7],"forester/dig/3/0":[1,761,48,57,33.0,46.3,1],"forester/out/3/1":[51,761,44,57,22.4,53.1,1],"forester/out/3/3":[97,761,41,57,19.2,50.0,1],"forester/out/3/4":[140,761,42,57,19.2,50.0,1],"forester/out/4/5":[184,761,38,57,16.8,48.1,1],"forester/out/5/1":[224,761,33,57,15.5,48.1,1],"forester/walk/4/5":[259,761,38,57,17.4,48.8,1],"forester/walk/5/1":[299,761,36,57,18.6,48.8,1],"tree/1/2":[337,761,46,57,22.1,49.7],"woodcutter/log/2/2":[385,761,36,57,19.9,43.8,1],"woodcutter/walk/1/6":[423,761,36,57,18.6,43.8,1],"builder/walk/1/2":[461,761,31,56,14.9,45.0,1],"builder/walk/2/6":[494,761,31,56,16.8,45.0,1],"builder/walk/2/stand":[527,761,30,56,14.9,45.6,1],"builder/walk/4/5":[559,761,36,56,18.0,48.1,1],"builder/walk/4/6":[597,761,34,56,16.8,48.1,1],"builder/walk/5/1":[633,761,36,56,18.6,48.1,1],"carrier/board/2/2":[671,761,37,56,20.5,43.1,1],"forester/dig/0/1":[710,761,48,56,14.2,41.9,1],"forester/dig/0/2":[760,761,47,56,12.4,41.9,1],"forester/dig/0/4":[809,761,61,56,13.0,46.3,1],"forester/dig/0/5":[872,761,58,56,13.6,46.3,1],"forester/dig/0/6":[932,761,58,56,14.2,46.3,1],"forester/dig/0/7":[992,761,59,56,14.2,46.3,1],"forester/dig/3/3":[1053,761,59,56,46.8,46.9,1],"forester/dig/3/7":[1114,761,59,56,44.9,47.5,1],"forester/out/3/0":[1175,761,41,56,18.6,52.5,1],"forester/out/3/5":[1218,761,45,56,21.8,51.3,1],"forester/out/3/7":[1265,761,41,56,19.2,51.9,1],"forester/out/4/6":[1308,761,38,56,16.1,48.1,1],"forester/out/5/2":[1348,761,33,56,16.1,48.1,1],"forester/walk/3/0":[1383,761,41,56,18.6,52.5,1],"forester/walk/3/5":[1426,761,45,56,21.8,51.9,1],"forester/walk/4/6":[1473,761,38,56,16.8,48.1,1],"forester/walk/5/2":[1513,761,35,56,18.0,48.1,1],"sawyer/board/2/2":[1550,761,38,56,21.1,43.1,1],"sawyer/board/4/5":[1590,761,37,56,16.8,46.9,1],"woodcutter/log/1/6":[1629,761,37,56,20.5,43.1,1],"woodcutter/walk/2/5":[1668,761,32,56,17.4,48.8,1],"woodcutter/walk/2/7":[1702,761,32,56,18.0,48.1,1],"builder/dig/0/1":[1736,761,48,55,14.9,40.6,1],"builder/dig/0/2":[1786,761,48,55,13.0,40.6,1],"builder/dig/0/5":[1836,761,59,55,14.2,45.6,1],"builder/dig/0/6":[1897,761,58,55,14.2,45.6,1],"builder/dig/0/7":[1957,761,60,55,14.9,45.6,1],"builder/walk/1/5":[1,820,36,55,18.0,45.0,1],"builder/walk/5/2":[39,820,34,55,18.0,47.5,1],"carrier/board/1/6":[75,820,38,55,21.1,41.9,1],"carrier/log/1/6":[115,820,37,55,20.5,41.9,1],"carrier/walk/1/6":[154,820,35,55,18.0,41.9,1],"carrier/walk/2/2":[191,820,34,55,16.8,41.9,1],"crown/2":[227,820,113,55,-26.6,33.9],"forester/walk/3/7":[342,820,39,55,17.4,51.9,1],"pile/log/8":[383,820,67,55,31.0,38.1],"woodcutter/log/2/stand":[452,820,35,55,20.5,45.0,1],"woodcutter/log/4/5":[489,820,37,55,16.8,46.3,1],"woodcutter/log/5/1":[528,820,38,55,16.8,46.3,1],"woodcutter/walk/2/4":[568,820,32,55,16.8,48.1,1],"builder/dig/0/0":[602,820,48,54,15.5,41.9,1],"builder/dig/0/4":[652,820,62,54,13.6,45.0,1],"builder/dig/3/2":[716,820,48,54,34.9,38.8,1],"builder/dig/3/4":[766,820,62,54,48.0,45.0,1],"builder/hammer/0/0":[830,820,34,54,17.4,45.6,1],"builder/hammer/0/1":[866,820,34,54,17.4,45.0,1],"builder/hammer/0/2":[902,820,34,54,17.4,45.6,1],"builder/hammer/0/5":[938,820,44,54,14.2,45.0,1],"builder/hammer/0/7":[984,820,32,54,14.2,45.0,1],"builder/hammer/3/4":[1018,820,42,54,28.6,45.0,1],"builder/walk/0/stand":[1062,820,30,54,16.1,45.6,1],"builder/walk/1/4":[1094,820,34,54,16.1,44.4,1],"builder/walk/1/stand":[1130,820,31,54,15.5,45.6,1],"builder/walk/2/0":[1163,820,34,54,18.0,44.4,1],"builder/walk/2/1":[1199,820,36,54,18.0,45.0,1],"builder/walk/3/stand":[1237,820,30,54,14.2,45.6,1],"builder/walk/4/1":[1269,820,32,54,17.4,48.1,1],"builder/walk/5/5":[1303,820,31,54,14.2,48.1,1],"carrier/board/2/stand":[1336,820,35,54,21.1,44.4,1],"carrier/board/4/5":[1373,820,37,54,16.8,45.0,1],"carrier/board/5/1":[1412,820,38,54,16.8,45.0,1],"carrier/log/2/1":[1452,820,38,54,21.1,44.4,1],"carrier/log/2/6":[1492,820,37,54,23.0,43.8,1],"carrier/log/2/stand":[1531,820,34,54,20.5,43.8,1],"carrier/log/4/5":[1567,820,37,54,16.8,45.6,1],"carrier/log/5/1":[1606,820,38,54,16.8,45.6,1],"carrier/walk/2/stand":[1646,820,29,54,14.9,43.8,1],"carrier/walk/4/5":[1677,820,36,54,17.4,45.6,1],"carrier/walk/5/1":[1715,820,36,54,18.6,45.6,1],"forester/dig/0/0":[1753,820,48,54,14.9,42.5,1],"forester/dig/0/3":[1803,820,59,54,13.0,44.4,1],"forester/out/0/stand":[1864,820,46,54,26.8,45.6,1],"forester/out/3/6":[1912,820,43,54,20.5,51.9,1],"forester/out/4/1":[1957,820,39,54,17.4,48.1,1],"forester/out/5/5":[1998,820,32,54,14.9,48.1,1],"forester/out/5/stand":[1,877,34,54,16.1,46.9,1],"forester/walk/0/stand":[37,877,41,54,26.8,45.6,1],"forester/walk/3/6":[80,877,43,54,20.5,51.9,1],"forester/walk/4/1":[125,877,39,54,17.4,48.1,1],"forester/walk/5/0":[166,877,34,54,15.5,47.5,1],"forester/walk/5/5":[202,877,32,54,14.9,48.1,1],"forester/walk/5/stand":[236,877,34,54,16.1,46.9,1],"sawyer/board/1/6":[272,877,38,54,21.1,40.6,1],"sawyer/board/2/1":[312,877,38,54,21.8,43.8,1],"sawyer/board/2/6":[352,877,38,54,24.2,43.1,1],"sawyer/board/4/6":[392,877,38,54,16.8,46.3,1],"sawyer/board/5/1":[432,877,38,54,16.8,45.0,1],"sawyer/walk/1/6":[472,877,35,54,18.0,41.3,1],"sawyer/walk/2/2":[509,877,35,54,16.8,41.3,1],"woodcutter/chop/0/0":[546,877,53,54,35.5,44.4,1],"woodcutter/chop/0/1":[601,877,53,54,36.1,44.4,1],"woodcutter/chop/0/2":[656,877,53,54,35.5,44.4,1],"woodcutter/chop/0/3":[711,877,45,54,28.0,43.8,1],"woodcutter/log/1/2":[758,877,36,54,21.1,43.8,1],"woodcutter/log/1/5":[796,877,37,54,19.9,43.8,1],"woodcutter/log/1/stand":[835,877,38,54,21.8,45.0,1],"woodcutter/log/2/0":[875,877,37,54,21.8,43.8,1],"woodcutter/log/2/1":[914,877,38,54,21.1,44.4,1],"woodcutter/log/2/6":[954,877,37,54,23.0,43.8,1],"woodcutter/walk/1/2":[993,877,34,54,19.2,43.8,1],"woodcutter/walk/1/4":[1029,877,35,54,17.4,43.8,1],"woodcutter/walk/1/5":[1066,877,35,54,17.4,44.4,1],"woodcutter/walk/1/stand":[1103,877,36,54,19.9,45.0,1],"woodcutter/walk/4/5":[1141,877,35,54,17.4,46.3,1],"woodcutter/walk/4/6":[1178,877,35,54,16.8,46.3,1],"woodcutter/walk/5/1":[1215,877,36,54,18.6,46.3,1],"woodcutter/walk/5/2":[1253,877,35,54,18.0,46.3,1],"builder/dig/0/3":[1290,877,60,53,13.6,43.8,1],"builder/dig/3/0":[1352,877,48,53,33.0,41.9,1],"builder/dig/3/1":[1402,877,48,53,33.0,40.6,1],"builder/hammer/0/3":[1452,877,33,53,16.1,45.0,1],"builder/hammer/0/4":[1487,877,42,53,13.6,45.0,1],"builder/hammer/0/6":[1531,877,44,53,13.6,45.0,1],"builder/hammer/3/5":[1577,877,44,53,30.5,44.4,1],"builder/hammer/3/6":[1623,877,44,53,29.9,44.4,1],"builder/walk/1/7":[1669,877,31,53,15.5,43.1,1],"builder/walk/2/3":[1702,877,31,53,15.5,43.1,1],"builder/walk/4/4":[1735,877,34,53,18.0,46.9,1],"builder/walk/5/0":[1771,877,34,53,15.5,46.9,1],"builder/walk/5/stand":[1807,877,30,53,15.5,46.3,1],"carrier/board/1/2":[1839,877,38,53,22.4,42.5,1],"carrier/board/2/1":[1879,877,38,53,21.1,43.8,1],"carrier/board/2/6":[1919,877,37,53,23.0,43.1,1],"carrier/log/1/2":[1958,877,36,53,21.1,42.5,1],"carrier/log/1/stand":[1996,877,38,53,21.8,43.8,1],"carrier/log/2/0":[1,933,37,53,21.8,43.8,1],"carrier/log/4/6":[40,933,37,53,16.8,45.6,1],"carrier/walk/1/2":[79,933,29,53,14.2,42.5,1],"carrier/walk/2/6":[110,933,29,53,15.5,42.5,1],"carrier/walk/4/6":[141,933,34,53,16.8,45.6,1],"carrier/walk/5/2":[177,933,34,53,18.0,45.6,1],"forester/out/4/2":[213,933,39,53,17.4,47.5,1],"forester/out/4/4":[254,933,38,53,16.8,46.9,1],"forester/out/4/stand":[294,933,40,53,16.1,46.9,1],"forester/out/5/0":[336,933,32,53,14.2,46.9,1],"forester/out/5/6":[370,933,32,53,14.2,47.5,1],"forester/walk/4/4":[404,933,38,53,17.4,47.5,1],"forester/walk/4/stand":[444,933,39,53,15.5,46.9,1],"sawyer/board/4/1":[485,933,39,53,16.8,46.9,1],"sawyer/board/4/stand":[526,933,38,53,15.5,46.9,1],"sawyer/walk/2/stand":[566,933,29,53,14.9,43.1,1],"sawyer/walk/4/5":[597,933,36,53,17.4,45.0,1],"sawyer/walk/5/1":[635,933,36,53,18.6,45.0,1],"woodcutter/chop/0/5":[673,933,52,53,13.6,43.1,1],"woodcutter/chop/0/6":[727,933,52,53,13.6,43.1,1],"woodcutter/log/1/4":[781,933,38,53,19.9,43.1,1],"woodcutter/log/4/6":[821,933,38,53,16.8,45.6,1],"woodcutter/log/5/2":[861,933,37,53,16.8,45.6,1],"builder/dig/3/5":[900,933,58,52,44.2,43.8,1],"builder/dig/3/6":[960,933,59,52,44.2,43.8,1],"builder/walk/1/1":[1021,933,31,52,14.2,45.0,1],"builder/walk/2/5":[1054,933,31,52,16.8,45.0,1],"builder/walk/4/2":[1087,933,31,52,16.1,46.9,1],"builder/walk/4/stand":[1120,933,31,52,15.5,46.3,1],"builder/walk/5/6":[1153,933,31,52,14.2,47.5,1],"carrier/board/0/stand":[1186,933,44,52,24.9,43.8,1],"carrier/board/1/5":[1232,933,37,52,19.9,43.1,1],"carrier/board/1/stand":[1271,933,38,52,21.8,43.8,1],"carrier/board/2/0":[1311,933,37,52,21.8,42.5,1],"carrier/board/2/3":[1350,933,35,52,20.5,41.9,1],"carrier/board/3/stand":[1387,933,44,52,19.2,44.4,1],"carrier/board/4/6":[1433,933,38,52,16.8,45.0,1],"carrier/board/5/2":[1473,933,37,52,16.8,45.0,1],"carrier/log/0/stand":[1512,933,42,52,23.6,43.8,1],"carrier/log/1/4":[1556,933,37,52,19.9,41.9,1],"carrier/log/1/5":[1595,933,37,52,19.9,42.5,1],"carrier/log/2/3":[1634,933,35,52,20.5,42.5,1],"carrier/log/2/5":[1671,933,37,52,22.4,44.4,1],"carrier/log/3/stand":[1710,933,41,52,18.0,43.8,1],"carrier/log/5/2":[1753,933,37,52,16.8,45.0,1],"carrier/walk/0/stand":[1792,933,27,52,13.6,43.8,1],"carrier/walk/1/5":[1821,933,36,52,18.0,42.5,1],"carrier/walk/1/stand":[1859,933,29,52,13.6,43.8,1],"carrier/walk/2/0":[1890,933,34,52,18.0,42.5,1],"carrier/walk/2/1":[1926,933,36,52,17.4,43.1,1],"carrier/walk/3/stand":[1964,933,27,52,13.6,44.4,1],"forester/out/0/0":[1993,933,41,52,21.8,44.4,1],"forester/out/4/0":[1,988,39,52,16.1,47.5,1],"forester/out/5/4":[42,988,33,52,16.1,47.5,1],"forester/walk/0/0":[77,988,40,52,21.8,45.0,1],"forester/walk/4/2":[119,988,39,52,17.4,47.5,1],"forester/walk/5/6":[160,988,32,52,14.2,47.5,1],"sawyer/board/1/2":[194,988,38,52,22.4,41.9,1],"sawyer/board/1/5":[234,988,37,52,19.9,41.9,1],"sawyer/board/1/stand":[273,988,38,52,22.4,42.5,1],"sawyer/board/2/0":[313,988,38,52,23.0,42.5,1],"sawyer/board/2/3":[353,988,37,52,21.8,41.9,1],"sawyer/board/2/stand":[392,988,36,52,21.8,42.5,1],"sawyer/board/4/4":[430,988,38,52,16.8,45.6,1],"sawyer/board/5/2":[470,988,38,52,16.8,44.4,1],"sawyer/walk/1/2":[510,988,30,52,14.9,41.9,1],"sawyer/walk/1/5":[542,988,36,52,18.0,41.9,1],"sawyer/walk/1/stand":[580,988,30,52,14.2,43.1,1],"sawyer/walk/2/6":[612,988,30,52,16.1,41.9,1],"sawyer/walk/4/6":[644,988,34,52,16.8,45.0,1],"sawyer/walk/5/2":[680,988,34,52,18.0,45.0,1],"tree/2/2":[716,988,30,52,15.0,45.5],"woodcutter/chop/0/4":[748,988,51,52,13.6,42.5,1],"woodcutter/chop/3/4":[801,988,50,52,36.1,41.9,1],"woodcutter/log/0/stand":[853,988,42,52,23.6,43.1,1],"woodcutter/log/1/1":[897,988,38,52,21.8,43.8,1],"woodcutter/log/1/7":[937,988,37,52,21.8,41.9,1],"woodcutter/log/2/3":[976,988,36,52,20.5,42.5,1],"woodcutter/log/2/5":[1014,988,37,52,22.4,44.4,1],"woodcutter/log/3/stand":[1053,988,41,52,18.0,43.1,1],"woodcutter/log/4/1":[1096,988,38,52,16.8,46.3,1],"woodcutter/log/4/stand":[1136,988,37,52,15.5,45.6,1],"woodcutter/log/5/5":[1175,988,37,52,14.2,46.3,1],"woodcutter/log/5/stand":[1214,988,36,52,14.9,44.4,1],"woodcutter/walk/0/stand":[1252,988,38,52,23.6,43.8,1],"woodcutter/walk/1/7":[1292,988,35,52,19.9,41.9,1],"woodcutter/walk/3/stand":[1329,988,38,52,14.2,43.8,1],"woodcutter/walk/4/1":[1369,988,36,52,16.8,46.3,1],"woodcutter/walk/5/5":[1407,988,32,52,14.2,46.3,1],"worn/0":[1441,988,81,52,40.5,26.0],"worn/1":[1524,988,81,52,40.5,26.0],"worn/2":[1607,988,81,52,40.5,26.0],"worn/3":[1690,988,81,52,40.5,26.0],"builder/dig/3/3":[1773,988,60,51,46.8,42.5,1],"builder/dig/3/7":[1835,988,59,51,44.9,41.9,1],"builder/walk/0/0":[1896,988,33,51,14.2,44.4,1],"builder/walk/0/1":[1931,988,39,51,16.8,46.3,1],"builder/walk/0/6":[1972,988,35,51,14.9,45.0,1],"builder/walk/0/7":[2009,988,29,51,13.6,43.8,1],"builder/walk/1/0":[1,1042,30,51,14.9,43.8,1],"builder/walk/1/3":[33,1042,31,51,13.6,43.8,1],"builder/walk/2/4":[66,1042,30,51,14.9,43.8,1],"builder/walk/2/7":[98,1042,31,51,16.8,43.8,1],"builder/walk/3/2":[131,1042,35,51,20.5,45.0,1],"builder/walk/3/3":[168,1042,30,51,15.5,43.8,1],"builder/walk/3/4":[200,1042,32,51,18.6,44.4,1],"builder/walk/3/5":[234,1042,39,51,21.8,46.3,1],"builder/walk/4/0":[275,1042,30,51,14.9,47.5,1],"builder/walk/4/3":[307,1042,31,51,16.8,46.3,1],"builder/walk/5/4":[340,1042,30,51,14.9,47.5,1],"builder/walk/5/7":[372,1042,31,51,14.2,46.3,1],"carrier/board/1/1":[405,1042,39,51,22.4,43.1,1],"carrier/board/1/4":[446,1042,38,51,20.5,41.9,1],"carrier/board/1/7":[486,1042,38,51,22.4,41.3,1],"carrier/board/2/5":[526,1042,37,51,22.4,43.8,1],"carrier/board/4/1":[565,1042,39,51,16.8,45.0,1],"carrier/board/5/5":[606,1042,37,51,14.2,45.0,1],"carrier/board/5/stand":[645,1042,34,51,13.6,43.1,1],"carrier/log/1/7":[681,1042,37,51,21.8,40.6,1],"carrier/log/2/7":[720,1042,36,51,22.4,43.1,1],"carrier/log/4/1":[758,1042,38,51,16.8,45.6,1],"carrier/log/4/4":[798,1042,38,51,17.4,45.0,1],"carrier/log/4/stand":[838,1042,37,51,15.5,45.0,1],"carrier/log/5/0":[877,1042,37,51,14.9,44.4,1],"carrier/log/5/5":[916,1042,36,51,13.6,45.6,1],"carrier/log/5/stand":[954,1042,34,51,13.6,43.1,1],"carrier/walk/1/1":[990,1042,31,51,14.2,43.1,1],"carrier/walk/1/4":[1023,1042,34,51,16.1,41.9,1],"carrier/walk/1/7":[1059,1042,30,51,14.9,40.6,1],"carrier/walk/2/3":[1091,1042,31,51,16.1,41.3,1],"carrier/walk/2/5":[1124,1042,31,51,16.1,43.1,1],"carrier/walk/4/1":[1157,1042,31,51,16.8,45.6,1],"carrier/walk/5/5":[1190,1042,31,51,14.2,45.6,1],"carrier/walk/5/stand":[1223,1042,28,51,13.6,43.8,1],"forester/out/0/1":[1253,1042,44,51,21.8,46.3,1],"forester/out/0/6":[1299,1042,43,51,23.0,45.0,1],"forester/out/0/7":[1344,1042,42,51,22.4,43.8,1],"forester/out/4/3":[1388,1042,39,51,18.0,46.3,1],"forester/out/5/7":[1429,1042,32,51,14.2,46.3,1],"forester/walk/0/1":[1463,1042,44,51,21.8,46.3,1],"forester/walk/0/6":[1509,1042,43,51,23.0,45.0,1],"forester/walk/0/7":[1554,1042,39,51,22.4,43.8,1],"forester/walk/4/0":[1595,1042,39,51,16.1,47.5,1],"forester/walk/4/3":[1636,1042,39,51,18.0,46.9,1],"forester/walk/5/4":[1677,1042,33,51,16.1,47.5,1],"forester/walk/5/7":[1712,1042,32,51,14.2,46.9,1],"sawyer/board/0/stand":[1746,1042,46,51,25.5,42.5,1],"sawyer/board/1/4":[1794,1042,38,51,20.5,41.3,1],"sawyer/board/2/5":[1834,1042,38,51,23.6,43.1,1],"sawyer/board/3/stand":[1874,1042,45,51,19.9,42.5,1],"sawyer/board/4/2":[1921,1042,38,51,15.5,46.3,1],"sawyer/board/5/5":[1961,1042,38,51,14.2,44.4,1],"sawyer/log/0/stand":[2001,1042,42,51,23.6,43.1,1],"sawyer/log/3/stand":[1,1095,42,51,18.6,43.1,1],"sawyer/walk/0/stand":[45,1095,28,51,14.2,42.5,1],"sawyer/walk/1/4":[75,1095,34,51,16.1,41.3,1],"sawyer/walk/2/0":[111,1095,34,51,18.0,41.3,1],"sawyer/walk/2/1":[147,1095,36,51,17.4,41.9,1],"sawyer/walk/2/3":[185,1095,31,51,16.1,40.6,1],"sawyer/walk/3/stand":[218,1095,28,51,14.2,43.1,1],"sawyer/walk/4/1":[248,1095,31,51,16.8,45.0,1],"sawyer/walk/5/5":[281,1095,31,51,14.2,45.0,1],"woodcutter/log/1/3":[314,1095,36,51,19.9,42.5,1],"woodcutter/log/2/4":[352,1095,36,51,21.1,43.1,1],"woodcutter/log/2/7":[390,1095,37,51,22.4,43.1,1],"woodcutter/log/4/2":[429,1095,37,51,15.5,45.0,1],"woodcutter/log/4/4":[468,1095,37,51,16.8,45.0,1],"woodcutter/log/5/0":[507,1095,37,51,14.9,45.0,1],"woodcutter/log/5/6":[546,1095,38,51,14.2,45.0,1],"woodcutter/walk/1/1":[586,1095,36,51,19.9,43.8,1],"woodcutter/walk/1/3":[624,1095,32,51,17.4,43.1,1],"woodcutter/walk/4/2":[658,1095,34,51,15.5,45.6,1],"woodcutter/walk/4/4":[694,1095,35,51,17.4,45.0,1],"woodcutter/walk/4/stand":[731,1095,36,51,15.5,44.4,1],"woodcutter/walk/5/0":[769,1095,34,51,15.5,45.0,1],"woodcutter/walk/5/6":[805,1095,32,51,14.2,45.6,1],"woodcutter/walk/5/stand":[839,1095,32,51,14.9,44.4,1],"carrier/board/0/0":[873,1095,45,50,23.0,43.1,1],"carrier/board/4/2":[920,1095,38,50,15.5,44.4,1],"carrier/board/4/4":[960,1095,38,50,16.8,43.8,1],"carrier/board/4/stand":[1000,1095,38,50,15.5,43.8,1],"carrier/board/5/0":[1040,1095,37,50,14.9,43.8,1],"carrier/board/5/6":[1079,1095,38,50,14.2,44.4,1],"carrier/log/1/1":[1119,1095,38,50,21.8,42.5,1],"carrier/log/2/4":[1159,1095,36,50,21.1,43.1,1],"carrier/log/3/4":[1197,1095,42,50,19.9,43.1,1],"carrier/log/4/2":[1241,1095,37,50,15.5,45.0,1],"carrier/walk/3/2":[1280,1095,35,50,20.5,43.8,1],"carrier/walk/4/2":[1317,1095,30,50,15.5,45.0,1],"carrier/walk/4/4":[1349,1095,34,50,17.4,44.4,1],"carrier/walk/5/0":[1385,1095,34,50,15.5,44.4,1],"carrier/walk/5/6":[1421,1095,30,50,14.2,45.0,1],"forester/out/0/5":[1453,1095,45,50,23.0,46.3,1],"forester/out/4/7":[1500,1095,39,50,15.5,46.9,1],"forester/out/5/3":[1541,1095,33,50,16.1,46.9,1],"forester/walk/0/5":[1576,1095,45,50,23.0,46.3,1],"forester/walk/4/7":[1623,1095,39,50,15.5,47.5,1],"forester/walk/5/3":[1664,1095,33,50,16.1,47.5,1],"sawyer/board/1/7":[1699,1095,38,50,22.4,40.0,1],"sawyer/board/2/4":[1739,1095,38,50,22.4,42.5,1],"sawyer/board/2/7":[1779,1095,38,50,23.6,42.5,1],"sawyer/board/5/0":[1819,1095,38,50,14.9,43.8,1],"sawyer/board/5/stand":[1859,1095,36,50,14.2,43.1,1],"sawyer/saw/0/0":[1897,1095,64,50,15.5,40.6,1],"sawyer/saw/0/1":[1,1148,96,50,48.0,40.6,1],"sawyer/saw/0/2":[99,1148,96,50,48.0,40.6,1],"sawyer/saw/0/6":[197,1148,96,50,48.0,40.6,1],"sawyer/saw/0/7":[295,1148,96,50,48.0,40.6,1],"sawyer/saw/3/0":[393,1148,96,50,48.0,41.3,1],"sawyer/walk/1/7":[491,1148,31,50,15.5,40.0,1],"sawyer/walk/2/5":[524,1148,31,50,16.1,42.5,1],"sawyer/walk/5/stand":[557,1148,29,50,14.2,43.1,1],"woodcutter/chop/3/5":[588,1148,52,50,38.6,40.0,1],"woodcutter/chop/3/6":[642,1148,52,50,38.0,40.0,1],"woodcutter/log/0/0":[696,1148,42,50,21.1,42.5,1],"woodcutter/log/1/0":[740,1148,37,50,21.8,42.5,1],"woodcutter/log/4/0":[779,1148,37,50,14.9,45.6,1],"woodcutter/walk/1/0":[818,1148,35,50,19.9,42.5,1],"woodcutter/walk/3/2":[855,1148,41,50,20.5,43.8,1],"woodcutter/walk/3/4":[898,1148,39,50,18.6,43.1,1],"builder/walk/0/4":[939,1148,32,49,13.6,45.6,1],"builder/walk/0/5":[973,1148,39,49,16.8,45.6,1],"builder/walk/3/0":[1014,1148,33,49,18.6,45.6,1],"builder/walk/3/1":[1049,1148,39,49,22.4,45.6,1],"builder/walk/3/7":[1090,1148,30,49,16.1,45.6,1],"builder/walk/4/7":[1122,1148,31,49,15.5,46.9,1],"builder/walk/5/3":[1155,1148,31,49,15.5,46.9,1],"carrier/bend/5/0":[1188,1148,32,49,16.1,41.3,1],"carrier/board/0/6":[1222,1148,46,49,24.9,43.1,1],"carrier/board/1/0":[1270,1148,38,49,22.4,41.9,1],"carrier/board/1/3":[1310,1148,36,49,21.1,41.9,1],"carrier/board/2/4":[1348,1148,36,49,21.1,42.5,1],"carrier/board/2/7":[1386,1148,36,49,22.4,41.9,1],"carrier/board/3/2":[1424,1148,45,49,22.4,43.8,1],"carrier/board/3/3":[1471,1148,46,49,21.8,42.5,1],"carrier/board/3/4":[1519,1148,45,49,21.1,43.1,1],"carrier/board/3/5":[1566,1148,46,49,21.8,45.0,1],"carrier/board/4/0":[1614,1148,38,49,14.9,44.4,1],"carrier/board/5/4":[1654,1148,36,49,14.2,44.4,1],"carrier/log/0/0":[1692,1148,42,49,21.1,42.5,1],"carrier/log/0/1":[1736,1148,43,49,21.1,44.4,1],"carrier/log/0/6":[1781,1148,42,49,22.4,43.1,1],"carrier/log/0/7":[1825,1148,42,49,21.8,41.9,1],"carrier/log/1/0":[1869,1148,37,49,21.8,41.3,1],"carrier/log/1/3":[1908,1148,35,49,20.5,41.3,1],"carrier/log/3/2":[1945,1148,42,49,21.1,43.1,1],"carrier/log/3/3":[1989,1148,42,49,20.5,42.5,1],"carrier/log/3/5":[1,1200,44,49,21.8,44.4,1],"carrier/log/4/0":[47,1200,37,49,14.9,45.0,1],"carrier/log/4/3":[86,1200,35,49,14.9,44.4,1],"carrier/log/5/4":[123,1200,36,49,14.2,44.4,1],"carrier/log/5/6":[161,1200,38,49,14.2,44.4,1],"carrier/walk/0/0":[201,1200,32,49,13.6,42.5,1],"carrier/walk/0/6":[235,1200,35,49,14.9,43.1,1],"carrier/walk/0/7":[272,1200,28,49,13.0,41.9,1],"carrier/walk/1/0":[302,1200,29,49,13.6,41.9,1],"carrier/walk/1/3":[333,1200,28,49,13.0,41.9,1],"carrier/walk/2/4":[363,1200,29,49,14.2,41.9,1],"carrier/walk/2/7":[394,1200,28,49,14.2,41.9,1],"carrier/walk/3/3":[424,1200,28,49,14.2,42.5,1],"carrier/walk/3/4":[454,1200,32,49,18.6,43.1,1],"carrier/walk/3/5":[488,1200,39,49,21.8,45.0,1],"carrier/walk/4/0":[529,1200,29,49,14.9,45.0,1],"carrier/walk/4/stand":[560,1200,29,49,15.5,43.8,1],"carrier/walk/5/4":[591,1200,29,49,14.2,45.0,1],"forester/out/0/2":[622,1200,42,49,21.8,46.3,1],"forester/out/0/3":[666,1200,41,49,22.4,45.6,1],"forester/out/0/4":[709,1200,42,49,22.4,45.6,1],"forester/walk/0/3":[753,1200,39,49,22.4,45.6,1],"forester/walk/0/4":[794,1200,41,49,22.4,45.6,1],"sawyer/board/0/0":[837,1200,46,49,23.0,41.9,1],"sawyer/board/1/1":[885,1200,39,49,22.4,41.9,1],"sawyer/board/3/4":[926,1200,46,49,21.8,41.9,1],"sawyer/board/4/0":[974,1200,38,49,14.9,45.6,1],"sawyer/board/4/3":[1014,1200,36,49,15.5,45.0,1],"sawyer/board/5/6":[1052,1200,39,49,14.2,43.8,1],"sawyer/saw/0/3":[1093,1200,96,49,48.0,40.0,1],"sawyer/saw/0/4":[1191,1200,96,49,48.0,40.0,1],"sawyer/saw/0/5":[1289,1200,96,49,48.0,40.0,1],"sawyer/saw/3/1":[1387,1200,96,49,48.0,40.6,1],"sawyer/saw/3/2":[1485,1200,96,49,48.0,40.6,1],"sawyer/saw/3/3":[1583,1200,96,49,48.0,40.0,1],"sawyer/saw/3/5":[1681,1200,96,49,48.0,40.0,1],"sawyer/saw/3/6":[1779,1200,96,49,48.0,40.6,1],"sawyer/saw/3/7":[1877,1200,64,49,48.0,40.6,1],"sawyer/walk/0/0":[1943,1200,32,49,14.2,41.9,1],"sawyer/walk/1/1":[1977,1200,31,49,14.2,41.9,1],"sawyer/walk/2/7":[2010,1200,29,49,14.9,41.3,1],"sawyer/walk/3/2":[1,1251,35,49,20.5,42.5,1],"sawyer/walk/3/4":[38,1251,32,49,18.6,41.9,1],"sawyer/walk/4/2":[72,1251,30,49,15.5,44.4,1],"sawyer/walk/4/4":[104,1251,34,49,17.4,43.8,1],"sawyer/walk/4/stand":[140,1251,30,49,15.5,43.1,1],"sawyer/walk/5/0":[172,1251,34,49,16.1,43.8,1],"sawyer/walk/5/6":[208,1251,30,49,14.2,44.4,1],"tree/3/2":[240,1251,38,49,20.0,42.6],"woodcutter/bend/5/0":[280,1251,34,49,16.8,41.9,1],"woodcutter/log/0/6":[316,1251,42,49,22.4,42.5,1],"woodcutter/log/0/7":[360,1251,42,49,21.8,41.9,1],"woodcutter/log/3/2":[404,1251,42,49,21.1,42.5,1],"woodcutter/log/3/3":[448,1251,42,49,20.5,41.9,1],"woodcutter/log/3/4":[492,1251,42,49,19.9,42.5,1],"woodcutter/log/3/5":[536,1251,44,49,21.8,44.4,1],"woodcutter/log/4/3":[582,1251,36,49,15.5,44.4,1],"woodcutter/log/5/4":[620,1251,36,49,14.9,45.0,1],"woodcutter/log/5/7":[658,1251,37,49,14.2,44.4,1],"woodcutter/walk/0/0":[697,1251,39,49,20.5,42.5,1],"woodcutter/walk/0/1":[738,1251,42,49,20.5,44.4,1],"woodcutter/walk/0/6":[782,1251,42,49,21.8,43.1,1],"woodcutter/walk/0/7":[826,1251,36,49,21.1,41.9,1],"woodcutter/walk/3/1":[864,1251,42,49,22.4,45.0,1],"woodcutter/walk/3/3":[908,1251,35,49,14.2,42.5,1],"woodcutter/walk/3/5":[945,1251,43,49,21.8,44.4,1],"woodcutter/walk/4/0":[990,1251,35,49,14.9,45.6,1],"woodcutter/walk/4/3":[1027,1251,33,49,15.5,44.4,1],"woodcutter/walk/5/4":[1062,1251,32,49,14.9,45.6,1],"woodcutter/walk/5/7":[1096,1251,32,49,14.2,44.4,1],"builder/walk/0/2":[1130,1251,34,48,14.2,46.3,1],"builder/walk/0/3":[1166,1251,30,48,14.2,45.0,1],"builder/walk/3/6":[1198,1251,35,48,20.5,46.3,1],"carrier/bend/4/0":[1235,1251,32,48,16.1,41.3,1],"carrier/board/0/1":[1269,1251,45,48,23.0,44.4,1],"carrier/board/0/5":[1316,1251,46,48,24.2,44.4,1],"carrier/board/0/7":[1364,1251,45,48,23.6,41.9,1],"carrier/board/3/0":[1411,1251,45,48,21.8,44.4,1],"carrier/board/3/1":[1458,1251,44,48,21.8,44.4,1],"carrier/board/3/7":[1504,1251,45,48,21.8,44.4,1],"carrier/board/4/3":[1551,1251,36,48,14.9,43.1,1],"carrier/board/4/7":[1589,1251,38,48,15.5,44.4,1],"carrier/board/5/3":[1629,1251,36,48,14.9,44.4,1],"carrier/board/5/7":[1667,1251,36,48,13.6,43.1,1],"carrier/log/0/4":[1705,1251,42,48,21.8,43.8,1],"carrier/log/0/5":[1749,1251,44,48,22.4,43.8,1],"carrier/log/3/0":[1795,1251,42,48,20.5,44.4,1],"carrier/log/3/1":[1839,1251,42,48,21.8,44.4,1],"carrier/log/5/7":[1883,1251,36,48,13.6,43.8,1],"carrier/walk/0/1":[1921,1251,38,48,16.8,44.4,1],"carrier/walk/0/5":[1961,1251,39,48,16.8,44.4,1],"carrier/walk/3/0":[2002,1251,32,48,18.0,44.4,1],"carrier/walk/3/1":[1,1302,38,48,21.8,44.4,1],"carrier/walk/4/3":[41,1302,28,48,14.2,43.8,1],"carrier/walk/5/7":[71,1302,28,48,13.6,43.8,1],"forester/pat/3/0":[101,1302,42,48,22.4,39.4,1],"forester/pat/3/1":[145,1302,42,48,22.4,38.8,1],"forester/pat/3/2":[189,1302,42,48,22.4,39.4,1],"forester/pat/3/3":[233,1302,42,48,22.4,39.4,1],"forester/pat/3/4":[277,1302,42,48,22.4,39.4,1],"forester/pat/3/5":[321,1302,42,48,22.4,39.4,1],"forester/pat/3/6":[365,1302,42,48,22.4,39.4,1],"forester/pat/3/7":[409,1302,42,48,22.4,39.4,1],"forester/walk/0/2":[453,1302,42,48,21.8,46.3,1],"sawyer/board/0/1":[497,1302,46,48,23.6,43.1,1],"sawyer/board/0/6":[545,1302,46,48,24.9,41.9,1],"sawyer/board/0/7":[593,1302,46,48,23.6,40.6,1],"sawyer/board/1/0":[641,1302,38,48,22.4,40.6,1],"sawyer/board/1/3":[681,1302,36,48,20.5,40.6,1],"sawyer/board/3/2":[719,1302,46,48,23.0,41.9,1],"sawyer/board/3/3":[767,1302,46,48,22.4,40.6,1],"sawyer/board/3/5":[815,1302,46,48,21.8,43.1,1],"sawyer/board/4/7":[863,1302,38,48,15.5,45.6,1],"sawyer/board/5/4":[903,1302,38,48,14.9,43.8,1],"sawyer/board/5/7":[943,1302,38,48,14.2,43.1,1],"sawyer/saw/3/4":[983,1302,96,48,48.0,39.4,1],"sawyer/walk/0/6":[1081,1302,34,48,14.9,41.9,1],"sawyer/walk/0/7":[1117,1302,29,48,13.6,41.3,1],"sawyer/walk/1/0":[1148,1302,30,48,14.9,40.6,1],"sawyer/walk/1/3":[1180,1302,29,48,14.2,40.6,1],"sawyer/walk/2/4":[1211,1302,30,48,14.9,41.3,1],"sawyer/walk/3/3":[1243,1302,30,48,15.5,41.3,1],"sawyer/walk/3/5":[1275,1302,39,48,21.8,43.8,1],"sawyer/walk/4/0":[1316,1302,30,48,14.9,44.4,1],"sawyer/walk/4/3":[1348,1302,29,48,15.5,43.1,1],"sawyer/walk/5/4":[1379,1302,29,48,14.9,44.4,1],"sawyer/walk/5/7":[1410,1302,29,48,14.2,43.1,1],"woodcutter/bend/4/0":[1441,1302,34,48,16.8,41.9,1],"woodcutter/log/0/1":[1477,1302,43,48,21.1,43.8,1],"woodcutter/log/0/5":[1522,1302,44,48,22.4,43.8,1],"woodcutter/log/3/0":[1568,1302,42,48,20.5,43.8,1],"woodcutter/log/3/1":[1612,1302,43,48,22.4,43.8,1],"woodcutter/log/4/7":[1657,1302,37,48,15.5,45.0,1],"woodcutter/log/5/3":[1696,1302,36,48,15.5,45.0,1],"woodcutter/walk/0/4":[1734,1302,40,48,21.1,43.8,1],"woodcutter/walk/0/5":[1776,1302,43,48,21.1,43.8,1],"woodcutter/walk/3/0":[1821,1302,39,48,18.6,44.4,1],"woodcutter/walk/4/7":[1862,1302,35,48,15.5,45.0,1],"woodcutter/walk/5/3":[1899,1302,32,48,15.5,45.0,1],"carrier/board/0/3":[1933,1302,45,47,23.6,43.8,1],"carrier/board/0/4":[1980,1302,45,47,23.6,43.8,1],"carrier/board/3/6":[1,1352,46,47,21.1,45.0,1],"carrier/log/0/2":[49,1352,41,47,20.5,44.4,1],"carrier/log/3/7":[92,1352,42,47,20.5,43.8,1],"carrier/log/4/7":[136,1352,38,47,15.5,44.4,1],"carrier/log/5/3":[176,1352,35,47,14.2,44.4,1],"carrier/walk/0/3":[213,1352,28,47,13.6,43.8,1],"carrier/walk/0/4":[243,1352,32,47,13.0,43.8,1],"carrier/walk/3/6":[277,1352,34,47,19.9,45.0,1],"carrier/walk/3/7":[313,1352,28,47,14.2,43.8,1],"carrier/walk/4/7":[343,1352,31,47,15.5,44.4,1],"carrier/walk/5/3":[376,1352,31,47,14.9,44.4,1],"pile/log/6":[409,1352,64,47,30.3,31.0],"pile/log/7":[475,1352,66,47,30.3,31.0],"sawyer/board/0/5":[543,1352,46,47,24.2,43.1,1],"sawyer/board/3/1":[591,1352,46,47,23.0,43.1,1],"sawyer/walk/0/1":[639,1352,39,47,16.8,43.1,1],"woodcutter/log/0/3":[680,1352,42,47,21.8,43.1,1],"woodcutter/log/0/4":[724,1352,42,47,21.8,43.1,1],"woodcutter/log/3/6":[768,1352,42,47,20.5,44.4,1],"woodcutter/log/3/7":[812,1352,42,47,20.5,43.1,1],"woodcutter/walk/3/7":[856,1352,36,47,14.9,43.8,1],"carrier/board/0/2":[894,1352,45,46,23.0,44.4,1],"carrier/log/0/3":[941,1352,42,46,21.8,43.1,1],"carrier/log/3/6":[985,1352,42,46,19.9,44.4,1],"carrier/walk/0/2":[1029,1352,34,46,14.2,44.4,1],"pile/log/5":[1065,1352,64,46,30.3,31.0],"sawyer/board/0/3":[1131,1352,46,46,23.6,42.5,1],"sawyer/board/0/4":[1179,1352,46,46,23.6,42.5,1],"sawyer/board/3/0":[1227,1352,46,46,22.4,42.5,1],"sawyer/board/3/7":[1275,1352,46,46,22.4,42.5,1],"sawyer/board/5/3":[1323,1352,37,46,14.9,43.8,1],"sawyer/walk/0/3":[1362,1352,30,46,14.2,42.5,1],"sawyer/walk/0/4":[1394,1352,32,46,13.6,42.5,1],"sawyer/walk/0/5":[1428,1352,39,46,16.8,43.1,1],"sawyer/walk/3/0":[1469,1352,32,46,18.0,43.1,1],"sawyer/walk/3/1":[1503,1352,39,46,21.8,43.1,1],"sawyer/walk/3/6":[1544,1352,34,46,19.9,43.8,1],"sawyer/walk/3/7":[1580,1352,30,46,16.1,42.5,1],"sawyer/walk/4/7":[1612,1352,31,46,15.5,43.8,1],"sawyer/walk/5/3":[1645,1352,31,46,15.5,43.8,1],"woodcutter/log/0/2":[1678,1352,42,46,21.1,43.8,1],"woodcutter/walk/0/2":[1722,1352,40,46,19.9,44.4,1],"woodcutter/walk/0/3":[1764,1352,36,46,21.1,43.1,1],"woodcutter/walk/3/6":[1802,1352,42,46,20.5,44.4,1],"forester/pat/0/0":[1846,1352,42,45,20.5,35.0,1],"pile/log/3":[1890,1352,43,45,19.0,31.0],"sawyer/board/0/2":[1935,1352,46,45,23.0,43.1,1],"sawyer/board/3/6":[1983,1352,46,45,21.1,43.1,1],"sawyer/walk/0/2":[1,1401,34,45,14.2,43.1,1],"carrier/bend/0/0":[37,1401,40,44,17.4,35.0,1],"carrier/bend/3/0":[79,1401,41,44,23.0,35.0,1],"forester/pat/0/1":[122,1401,42,44,19.9,35.0,1],"forester/pat/0/2":[166,1401,42,44,19.9,35.0,1],"forester/pat/0/3":[210,1401,42,44,20.5,35.0,1],"forester/pat/0/4":[254,1401,42,44,19.9,35.0,1],"forester/pat/0/5":[298,1401,42,44,19.9,35.0,1],"forester/pat/0/6":[342,1401,42,44,19.9,35.0,1],"forester/pat/0/7":[386,1401,42,44,19.9,35.0,1],"woodcutter/bend/0/0":[430,1401,41,44,18.6,35.0,1],"woodcutter/bend/3/0":[473,1401,41,44,23.0,35.0,1],"bench/2":[516,1401,114,40,42.9,28.2],"pile/board/8":[632,1401,76,40,33.0,23.8],"shade/9":[710,1401,68,40,18.7,27.2],"carrier/bend/2/0":[780,1401,31,39,15.5,28.8,1],"woodcutter/bend/2/0":[813,1401,34,39,16.8,29.4,1],"bench/1":[849,1401,110,38,42.9,26.8],"carrier/bend/1/0":[961,1401,32,38,16.1,28.1,1],"pile/board/7":[995,1401,72,38,32.3,21.0],"pile/log/2":[1069,1401,41,38,19.0,23.9],"pile/log/4":[1112,1401,64,38,30.3,23.9],"woodcutter/bend/1/0":[1178,1401,34,38,16.8,29.4,1],"tree/2/1":[1214,1401,25,37,10.8,32.7],"pile/board/6":[1241,1401,72,36,31.6,21.0],"puff":[1315,1401,37,34,18.5,17.0],"pile/board/4":[1354,1401,68,33,31.6,18.1],"pile/board/5":[1424,1401,71,33,30.9,18.1],"tree/3/1":[1497,1401,28,33,15.0,28.5],"tree/0/1":[1527,1401,23,31,11.5,25.6],"shade/0":[1552,1401,51,30,15.3,18.7],"tree/1/1":[1605,1401,28,30,12.9,25.6],"pile/board/3":[1635,1401,67,29,30.9,14.6],"lying":[1704,1401,121,28,-2.4,18.0],"pile/board/2":[1827,1401,65,26,31.6,14.6],"peg":[1894,1401,28,25,4.7,21.4],"stump":[1924,1401,31,24,14.3,13.5],"tree/2/0":[1957,1401,16,21,9.3,16.4],"tree/3/0":[1975,1401,18,21,8.6,17.1],"tree/1/0":[1995,1401,18,20,7.2,15.7],"pile/board/1":[1,1448,59,17,25.2,5.4]};
const META = {"scale":1.7,"folk":1.5,"land":{"x":-58,"y":-65.01,"w":701.0,"h":667.16},"places":{"woodcutter":{"flag":[50,3,0.7],"smoke":[-24,-95]},"forester":{"flag":[-46,2,0.5],"smoke":[14,-92]},"sawmill":{"flag":[62,-20,-1.2],"bench":[-6,0]},"storage":{"flag":[70,6,0.6]}}};
return { FRAMES, META };
})();
const $words = (() => {
const WORDS = {
en: {
name: 'Wusel in the Woods',
land: 'The land. With a house chosen, the arrow keys move the building place and Enter builds.',
build: 'Build', goal: 'Boards in the storage: {n} of {goal}', pause: 'Pause', go: 'Go on',
woodcutter: 'Woodcutter', forester: 'Forester', sawmill: 'Sawmill',
does: { woodcutter: 'Fells grown trees nearby.', forester: 'Plants young trees nearby.', sawmill: 'Makes two boards of each log.' },
cost: '{n} boards',
hint: {
saw: 'The woodcutter is already at work. Build a **sawmill** to turn the logs into boards.',
put: 'Tap a green point.', putMouse: 'Click a green point.',
not: 'It does not fit there. Take a green point.',
boards: 'Not enough boards: {n} are needed.',
wait: 'Builders level the ground, carriers bring the boards.',
plant: 'Now a **forester**. Without one the wood will soon be gone.',
more: 'A second **woodcutter** brings more logs. Best close to the wood.',
goal: 'The goal: **{goal} boards** in the storage. More woodcutters and foresters make it quicker.',
trees: 'A woodcutter finds no grown tree. Another **forester** helps.',
},
won: '**{goal} boards!** The Settlers I to IV have more than 200 houses, and Wusel Engine brings those games to the computers and phones of today, with your own copies.',
get: 'Get Wusel Engine',
ready: '{house} is ready.', failed: 'The little game did not load. Reload the page to try again.',
},
de: {
name: 'Waldwusel',
land: 'Das Land. Ist ein Haus gewählt, verschieben die Pfeiltasten den Bauplatz, und Eingabe baut.',
build: 'Bauen', goal: 'Bretter im Lager: {n} von {goal}', pause: 'Pause', go: 'Weiter',
woodcutter: 'Holzfäller', forester: 'Förster', sawmill: 'Sägewerk',
does: { woodcutter: 'Fällt ausgewachsene Bäume in der Nähe.', forester: 'Pflanzt junge Bäume in der Nähe.', sawmill: 'Macht aus jedem Stamm zwei Bretter.' },
cost: '{n} Bretter',
hint: {
saw: 'Der Holzfäller ist schon bei der Arbeit. Bau ein **Sägewerk**, das aus seinen Stämmen Bretter macht.',
put: 'Tippe auf einen grünen Punkt.', putMouse: 'Klicke auf einen grünen Punkt.',
not: 'Da passt es nicht hin. Nimm einen grünen Punkt.',
boards: 'Zu wenig Bretter: {n} werden gebraucht.',
wait: 'Bauleute ebnen den Boden, Träger bringen die Bretter.',
plant: 'Jetzt ein **Förster**. Ohne ihn ist der Wald bald weg.',
more: 'Ein zweiter **Holzfäller** bringt mehr Stämme. Am besten nah am Wald.',
goal: 'Das Ziel: **{goal} Bretter** im Lager. Mit mehr Holzfällern und Förstern geht es schneller.',
trees: 'Ein Holzfäller findet keinen ausgewachsenen Baum. Ein weiterer **Förster** hilft.',
},
won: '**{goal} Bretter!** In Die Siedler I bis IV gibt es mehr als 200 Häuser, und Wusel Engine bringt diese Spiele auf heutige Rechner und Handys, mit deinen eigenen Exemplaren.',
get: 'Wusel Engine holen',
ready: '{house} ist fertig.', failed: 'Das kleine Spiel wurde nicht geladen. Lade die Seite neu, um es noch einmal zu versuchen.',
},
es: {
name: 'Wusel en el bosque',
land: 'El terreno. Con un edificio elegido, las flechas mueven el solar e Intro construye.',
build: 'Construir', goal: 'Tablas en el almacén: {n} de {goal}', pause: 'Pausa', go: 'Seguir',
woodcutter: 'Leñador', forester: 'Silvicultor', sawmill: 'Aserradero',
does: { woodcutter: 'Tala árboles adultos cercanos.', forester: 'Planta árboles jóvenes cerca.', sawmill: 'Saca dos tablas de cada tronco.' },
cost: '{n} tablas',
hint: {
saw: 'El leñador ya está trabajando. Construye un **aserradero** para convertir sus troncos en tablas.',
put: 'Toca un punto verde.', putMouse: 'Haz clic en un punto verde.',
not: 'Ahí no cabe. Elige un punto verde.',
boards: 'Faltan tablas: se necesitan {n}.',
wait: 'Los constructores allanan el suelo y los porteadores traen las tablas.',
plant: 'Ahora un **silvicultor**. Sin él, el bosque desaparecerá pronto.',
more: 'Un segundo **leñador** trae más troncos. Mejor cerca del bosque.',
goal: 'El objetivo: **{goal} tablas** en el almacén. Con más leñadores y silvicultores se tarda menos.',
trees: 'Un leñador no encuentra árboles adultos. Otro **silvicultor** ayuda.',
},
won: '**¡{goal} tablas!** The Settlers I a IV tienen más de 200 edificios, y Wusel Engine lleva esos juegos a los ordenadores y móviles de hoy, con tus propias copias.',
get: 'Conseguir Wusel Engine',
ready: '{house}: terminado.', failed: 'El pequeño juego no se ha cargado. Recarga la página para intentarlo otra vez.',
},
fr: {
name: 'Wusel dans les bois',
land: 'Le terrain. Avec un bâtiment choisi, les flèches déplacent l’emplacement et Entrée construit.',
build: 'Construire', goal: 'Planches dans l’entrepôt : {n} sur {goal}', pause: 'Pause', go: 'Reprendre',
woodcutter: 'Bûcheron', forester: 'Forestier', sawmill: 'Scierie',
does: { woodcutter: 'Abat les arbres adultes des environs.', forester: 'Plante de jeunes arbres aux environs.', sawmill: 'Tire deux planches de chaque tronc.' },
cost: '{n} planches',
hint: {
saw: 'Le bûcheron est déjà au travail. Construis une **scierie** pour faire des planches de ses troncs.',
put: 'Touche un point vert.', putMouse: 'Clique sur un point vert.',
not: 'Ça ne tient pas là. Prends un point vert.',
boards: 'Pas assez de planches : il en faut {n}.',
wait: 'Les bâtisseurs aplanissent le sol, les porteurs apportent les planches.',
plant: 'Maintenant un **forestier**. Sans lui, le bois aura bientôt disparu.',
more: 'Un deuxième **bûcheron** rapporte plus de troncs. De préférence près du bois.',
goal: 'Le but : **{goal} planches** dans l’entrepôt. Avec plus de bûcherons et de forestiers, ça va plus vite.',
trees: 'Un bûcheron ne trouve plus d’arbre adulte. Un autre **forestier** aide.',
},
won: '**{goal} planches !** The Settlers I à IV comptent plus de 200 bâtiments, et Wusel Engine fait tourner ces jeux sur les ordinateurs et téléphones d’aujourd’hui, avec tes propres exemplaires.',
get: 'Obtenir Wusel Engine',
ready: '{house} : terminé.', failed: 'Le petit jeu ne s’est pas chargé. Recharge la page pour réessayer.',
},
ru: {
name: 'Лесной Wusel',
land: 'Местность. Если выбрано здание, стрелки двигают место стройки, а Enter строит.',
build: 'Строить', goal: 'Досок на складе: {n} из {goal}', pause: 'Пауза', go: 'Дальше',
woodcutter: 'Лесоруб', forester: 'Лесник', sawmill: 'Лесопилка',
does: { woodcutter: 'Рубит взрослые деревья поблизости.', forester: 'Сажает молодые деревья поблизости.', sawmill: 'Делает из каждого бревна две доски.' },
cost: 'доски: {n}',
hint: {
saw: 'Лесоруб уже работает. Постройте **лесопилку**, чтобы делать из его брёвен доски.',
put: 'Коснитесь зелёной точки.', putMouse: 'Щёлкните по зелёной точке.',
not: 'Сюда не поместится. Выберите зелёную точку.',
boards: 'Не хватает досок: нужно {n}.',
wait: 'Строители ровняют землю, носильщики несут доски.',
plant: 'Теперь **лесник**. Без него лес скоро кончится.',
more: 'Второй **лесоруб** принесёт больше брёвен. Лучше поближе к лесу.',
goal: 'Цель: **{goal} досок** на складе. Чем больше лесорубов и лесников, тем быстрее.',
trees: 'Лесоруб не находит взрослых деревьев. Поможет ещё один **лесник**.',
},
won: '**Досок: {goal}!** В The Settlers I–IV больше 200 зданий, и Wusel Engine запускает эти игры на современных компьютерах и телефонах, с вашими собственными копиями.',
get: 'Скачать Wusel Engine',
ready: '{house}: готово.', failed: 'Маленькая игра не загрузилась. Обновите страницу, чтобы попробовать ещё раз.',
},
'zh-Hans': {
name: '林中 Wusel',
land: '地图。选好建筑后，用方向键移动建造位置，按回车建造。',
build: '建造', goal: '仓库里的木板：{n} / {goal}', pause: '暂停', go: '继续',
woodcutter: '伐木工', forester: '护林员', sawmill: '锯木厂',
does: { woodcutter: '砍伐附近长成的树。', forester: '在附近种小树。', sawmill: '每根原木锯成两块木板。' },
cost: '{n} 块木板',
hint: {
saw: '伐木工已经开工了。建一座**锯木厂**，把他的原木锯成木板。',
put: '点一个绿点。', putMouse: '点击一个绿点。',
not: '这里放不下。请选绿色的点。',
boards: '木板不够：需要 {n} 块。',
wait: '建筑工平整土地，搬运工送来木板。',
plant: '现在建**护林员**小屋。没有他，树林很快就会砍光。',
more: '再来一个**伐木工**，原木会更多。最好靠近树林。',
goal: '目标：仓库里有 **{goal} 块木板**。伐木工和护林员越多，完成得越快。',
trees: '有伐木工找不到长成的树。再来一个**护林员**会有帮助。',
},
won: '**{goal} 块木板！**《工人物语》一至四代有 200 多种建筑，Wusel Engine 让这些游戏在今天的电脑和手机上运行，用你自己的正版游戏。',
get: '获取 Wusel Engine',
ready: '{house}建好了。', failed: '小游戏没有加载成功。请刷新页面再试一次。',
},
pl: {
name: 'Leśny Wusel',
land: 'Teren. Gdy dom jest wybrany, strzałki przesuwają plac budowy, a Enter buduje.',
build: 'Buduj', goal: 'Deski w magazynie: {n} z {goal}', pause: 'Pauza', go: 'Dalej',
woodcutter: 'Drwal', forester: 'Leśnik', sawmill: 'Tartak',
does: { woodcutter: 'Ścina wyrośnięte drzewa w pobliżu.', forester: 'Sadzi młode drzewa w pobliżu.', sawmill: 'Robi dwie deski z każdej kłody.' },
cost: 'deski: {n}',
hint: {
saw: 'Drwal już pracuje. Zbuduj **tartak**, żeby z kłód powstawały deski.',
put: 'Dotknij zielonego punktu.', putMouse: 'Kliknij zielony punkt.',
not: 'Tutaj się nie zmieści. Wybierz zielony punkt.',
boards: 'Za mało desek, potrzeba: {n}.',
wait: 'Budowniczowie wyrównują teren, tragarze przynoszą deski.',
plant: 'Teraz **leśnik**. Bez niego las wkrótce się skończy.',
more: 'Drugi **drwal** przyniesie więcej kłód. Najlepiej blisko lasu.',
goal: 'Cel: **{goal} desek** w magazynie. Im więcej drwali i leśników, tym szybciej.',
trees: 'Drwal nie znajduje wyrośniętego drzewa. Pomoże kolejny **leśnik**.',
},
won: '**{goal} desek!** W The Settlers od I do IV jest ponad 200 budynków, a Wusel Engine przenosi te gry na dzisiejsze komputery i telefony, z twoimi własnymi kopiami.',
get: 'Pobierz Wusel Engine',
ready: '{house}: gotowe.', failed: 'Mała gra się nie wczytała. Odśwież stronę, żeby spróbować ponownie.',
},
};
function words(lang) {
const w = WORDS[lang] || WORDS[lang?.startsWith('zh') ? 'zh-Hans' : lang?.slice(0, 2)] || WORDS.en;
const at = (from, key) => key.split('.').reduce((o, k) => o?.[k], from);
return (key, more = {}) => (at(w, key) ?? at(WORDS.en, key) ?? key).replace(/\{(\w+)\}/g, (_, k) => more[k] ?? '');
}
return { WORDS, words };
})();
const $play = (() => {
const S = $sim;
const { View } = $view;
const { FRAMES, META } = $atlas;
const { words } = $words;
const KINDS = ['sawmill', 'forester', 'woodcutter'];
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
const rich = text => text.split('**').map((t, i) => i % 2 ? make('strong', {}, t) : t);
const picture = src => new Promise((yes, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => yes(i)); i.onerror = () => no(new Error('no picture ' + src)); i.src = src; });
async function start(root) {
const say = words(document.documentElement.lang), get = root.dataset.get || '/download';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const either = name => picture(root.dataset[name]).catch(() => picture(root.dataset[name + '2']));
const [land, image] = await Promise.all([either('land'), either('atlas')]);
const art = { image, frames: FRAMES, scale: META.scale, folk: META.folk, places: META.places, land: { image: land, ...META.land } };
const s = S.newGame(1 + Math.floor(Math.random() * 1e9));
let paused = false, lastHint = '', flashUntil = 0, goalSince = 0;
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
let below = 0, fitted = 0;                           // how high the last message between land and buttons is, and for which width
const beside = () => top.getBoundingClientRect().left > root.getBoundingClientRect().left + 40;
const view = new View(canvas, art, calm, () => {
const r = root.getBoundingClientRect(), t = top.getBoundingClientRect(), h = houses.getBoundingClientRect();
return beside() ? [8, r.right - t.left + 8, 8, r.right - t.right] : [t.bottom - r.top + 4, 0, r.bottom - h.top + 4 + below, 0];
});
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
function won() {
end.replaceChildren(make('p', {}, ...rich(say('won', { goal: S.GOAL }))), make('a.wg-get', { href: get }, say('get')));
flashUntil = 0; choose(null); makeRoom();
end.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
}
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
return {  };
})();
