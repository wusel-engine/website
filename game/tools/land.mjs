// SPDX-License-Identifier: GPL-3.0-or-later
// Makes the piece of land of the little game: node tools/land.mjs > land.js   (`ascii` to look at it, `json` for art/land.py)
const W = 20, H = 30, N = W * H, at = (x, y) => y * W + x;
let seed = 20251;
const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) / 0x1000000; };
const lattice = Array.from({ length: 32 * 32 }, rnd);
const l = (x, y) => lattice[((y & 31) << 5) + (x & 31)];
const f = t => t * t * (3 - 2 * t);
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = f(x - i), v = f(y - j);
  return (l(i, j) * (1 - u) + l(i + 1, j) * u) * (1 - v) + (l(i, j + 1) * (1 - u) + l(i + 1, j + 1) * u) * v;
}
// true distances: a row is .866 of a point high
const pos = (x, y) => [x + (y & 1) / 2, y * .866];
const bump = (x, y, cx, cy, r) => { const [a, b] = pos(x, y), [c, d] = pos(cx, cy); return Math.exp(-((a - c) ** 2 + (b - d) ** 2) / (r * r)); };

const STORAGE = at(13, 16), CUTTER = at(5, 10);
const POND = [[16, 25, 1.8], [15, 26, 1.3]], BROOK = [[15, 26], [16, 28], [15, 30]];
const WATER = 14;                                    // how high the water stands
const wet = (x, y) => {
  const [a, b] = pos(x, y);
  let d = 1e9;
  for (const [cx, cy, r] of POND) { const [c, e] = pos(cx, cy); d = Math.min(d, Math.hypot(a - c, (b - e) * 1.15) - r + noise(x * .5, y * .5) * 1.4 - .7); }
  for (let i = 1; i < BROOK.length; i++) {
    const [p, q] = pos(...BROOK[i - 1]), [r, s] = pos(...BROOK[i]), L = (r - p) ** 2 + (s - q) ** 2, t = Math.max(0, Math.min(1, ((a - p) * (r - p) + (b - q) * (s - q)) / L));
    d = Math.min(d, Math.hypot(a - p - (r - p) * t, b - q - (s - q) * t) - .75);
  }
  return d;                                          // how far from the shore, below 0 in the water
};
const height = [], closed = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let h = 22 + 14 * noise(x / 7 + 3, y / 7 + 7) + 5 * noise(x / 3 + 11, y / 3) + 16 * bump(x, y, 1, 1, 6) + 12 * bump(x, y, 18, 3, 6);
  for (const c of [STORAGE, CUTTER]) { const k = bump(x, y, c % W, c / W | 0, 5); h = h * (1 - k * .8) + 28 * k * .8; }
  const d = wet(x, y);
  h = d < 0 ? WATER : Math.min(h, WATER + 3 + d * 5);
  height.push(Math.round(h));
  const edge = x < 1 || y < 1 || x > W - 2 || y > H - 2;
  closed.push(d < 0 ? 1 : edge ? 3 : 0);
}
const NEXT = (x, y) => { const o = y & 1; return [[x + 1, y], [x + o, y + 1], [x + o - 1, y + 1], [x - 1, y], [x + o - 1, y - 1], [x + o, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H).map(p => at(...p)); };
// one block of stone here and there, never beside something else that is closed
const clear = c => !closed[c] && NEXT(c % W, c / W | 0).every(n => !closed[n]);
const far = (a, b) => { const [x, y] = pos(a % W, a / W | 0), [u, v] = pos(b % W, b / W | 0); return Math.hypot(x - u, y - v); };
const rocks = [];
for (const [x, y] of [[2, 16], [17, 20], [9, 27]]) { const c = at(x, y); if (clear(c)) { closed[c] = 2; rocks.push(c); } }
// the wood: thick behind the woodcutter, a copse in the lower left
const WOOD = [[3, 4, 3.8, 1], [8, 4, 4, 1], [13, 4, 4, 1], [16, 5, 3.6, 1], [18, 11, 1.7, .9], [2, 26, 2.4, .9]];
const trees = [];
for (let i = 0; i < 30000 && trees.length < 42; i++) {
  const x = 1 + Math.floor(rnd() * (W - 2)), y = 1 + Math.floor(rnd() * (H - 2)), c = at(x, y);
  const thick = Math.max(...WOOD.map(([a, b, r, k]) => far(c, at(a, b)) < r ? k : 0));
  if (rnd() > thick || !clear(c) || trees.some(t => far(t[0], c) < 1.2) || far(c, STORAGE) < 5.5 || far(c, CUTTER) < 3.4) continue;
  // firs higher up, birches near the water, otherwise as it comes
  const h = height[c], q = rnd(), kind = h > 36 ? (q < .75 ? 0 : 1) : h < 27 ? (q < .6 ? 2 : 3) : q < .3 ? 0 : q < .62 ? 1 : q < .8 ? 2 : 3;
  trees.push([c, kind, rnd() < .84 ? 4 : Math.floor(rnd() * 4)]);
}
trees.sort((a, b) => a[0] - b[0]);
// what nobody can reach, behind the pond, is closed as well
const seen = new Set([STORAGE]), todo = [STORAGE];
while (todo.length) { const c = todo.pop(); for (const n of NEXT(c % W, c / W | 0)) if (!closed[n] && !seen.has(n)) { seen.add(n); todo.push(n); } }
for (let c = 0; c < N; c++) if (!closed[c] && !seen.has(c)) closed[c] = 3;
if (process.argv[2] === 'ascii') {
  const t = new Map(trees.map(q => [q[0], q]));
  for (let y = 0; y < H; y++) console.log((y & 1 ? ' ' : '') + Array.from({ length: W }, (_, x) => { const c = at(x, y); return c === STORAGE ? 'S' : c === CUTTER ? 'C' : closed[c] === 1 ? '~' : closed[c] === 2 ? 'o' : closed[c] === 3 ? '#' : t.has(c) ? 'fobl'[t.get(c)[1]] : String.fromCharCode(48 + Math.min(9, height[c] / 9 | 0)); }).join(' '));
  console.log(trees.length, 'trees, heights', Math.min(...height), Math.max(...height));
} else if (process.argv[2] === 'json') console.log(JSON.stringify({ w: W, h: H, water: WATER, rocks, height, closed }));
else {
  console.log(`// Made by tools/land.mjs. Size, heights, what is closed (1 water, 2 stone, 3 edge), trees [point, kind, stage].
export const LAND = {
  w: ${W}, h: ${H}, water: ${WATER}, storage: ${STORAGE}, woodcutter: ${CUTTER}, rocks: ${JSON.stringify(rocks)},
  height: ${JSON.stringify(height)},
  closed: ${JSON.stringify(closed)},
  trees: ${JSON.stringify(trees)},
};`);
}
