// SPDX-License-Identifier: GPL-3.0-or-later
// The rules without a picture: node game/test.mjs [part of a name …]; `list` names them
import assert from 'node:assert/strict';
import * as S from './sim.js';
import { LAND } from './land.js';
import { WORDS } from './words.js';
import { place, player, BEGINNER, QUICK, at } from './tools/bot.mjs';

const tests = [], test = (name, f) => tests.push([name, f]);
const run = (s, seconds, each) => { for (let i = 0; i < seconds * S.PER_SECOND; i++) { each?.(i); S.tick(s); } };

/** What must hold at every moment. */
function sound(s, start) {
  assert.equal(S.worth(s), start + 2 * s.felled, `goods at ${s.tick}`);
  for (const h of s.houses) for (const p of h.piles) {
    assert(p.n >= 0 && p.in >= 0 && p.out >= 0 && p.n + p.in <= S.FULL && p.out <= p.n, `pile of ${h.kind} at ${s.tick}: ${JSON.stringify(p)}`);
  }
  const into = new Map(), from = new Map(), key = q => q.join();
  for (const p of s.people) {
    if (p.into) into.set(key(p.into), (into.get(key(p.into)) || 0) + 1);
    if (p.from) from.set(key(p.from), (from.get(key(p.from)) || 0) + 1);
    if (p.home && p.role !== 'builder') assert.equal(S.houseOf(s, p.home).worker, p.id);
  }
  for (const h of s.houses) h.piles.forEach((p, i) => {
    assert.equal(p.in, into.get(key([h.id, i])) || 0, `on the way to ${h.kind} at ${s.tick}`);
    assert.equal(p.out, from.get(key([h.id, i])) || 0, `fetched from ${h.kind} at ${s.tick}`);
  });
  assert(s.houses.length <= S.MOST && s.people.length < 6 + S.MOST);
}
/** All free points are one piece of land. */
function whole(s) {
  const seen = new Uint8Array(S.N), { block } = s.$;
  const first = S.off(s.$.store.c, ...S.HOUSES.storage.door), todo = [first];
  seen[first] = 1;
  while (todo.length) for (const n of S.around(todo.pop())) if (!block[n] && !seen[n]) { seen[n] = 1; todo.push(n); }
  for (let c = 0; c < S.N; c++) if (!block[c]) assert(seen[c], `point ${c} is cut off at ${s.tick}`);
}

test('the land: everything can be reached, houses fit in many places', () => {
  const s = S.newGame(1);
  whole(s); sound(s, S.worth(s));
  assert(s.trees.length > 30 && s.people.length === 6);
  for (const kind of ['woodcutter', 'forester', 'sawmill']) {
    const n = Array.from({ length: S.N }, (_, c) => c).filter(c => S.fits(s, kind, c)).length;
    console.log('   ', kind, 'fits at', n, 'points');
    assert(n > 40);
  }
});

for (const [name, plan, low, high] of [['a beginner', BEGINNER, 180, 330], ['somebody quick', QUICK, 150, 300]])
  test(`the goal: ${name} needs ${low / 60} to ${high / 60} minutes`, () => {
    const all = [];
    for (let seed = 1; seed <= 8; seed++) {
      const s = S.newGame(seed), start = S.worth(s), play = player(s, plan);
      run(s, 900, i => { if (!s.won) play(); if (i % 50 === 0) sound(s, start); });
      assert(s.won, 'never reached');
      all.push(s.won / S.PER_SECOND | 0);
    }
    console.log('    seconds:', all.join(' '));
    for (const t of all) assert(t >= low && t <= high, `${t} s`);
  });

for (const pairs of [1, 2]) test(`an hour: ${pairs} woodcutter(s) with as many foresters never run out of wood`, () => {
  const s = S.newGame(3), wood = [[at(9, 11), 0], [at(5, 23), at(13, 11)]];
  let start = S.worth(s), before = 0, least = 1e9;
  const plan = [[5, 'sawmill', at(6, 18)], [10, 'forester', wood[0][0]]];
  for (let i = 1; i < pairs; i++) plan.push([40 * i, 'woodcutter', wood[i][1]], [40 * i + 10, 'forester', wood[i][0]]);
  const play = player(s, plan), last = new Map();
  run(s, 3600, i => {
    play();
    if (i % 100 === 0) sound(s, start);
    if (i % 3000 === 0) whole(s);
    if (i % 600 === 0) for (const p of s.$.store.piles) if (i > 3000 && p.k === S.BOARD && !p.out && p.n > 4) { start -= p.n - 4; p.n = 4; }   // somebody uses the boards
    if (i % 6000 === 0) {
      if (i > 12000) least = Math.min(least, s.felled - before);
      before = s.felled;
      if (process.env.LOUD) console.log(`    ${i / 600} min: felled ${s.felled}, planted ${s.planted}, sawn ${s.sawn}, trees ${s.trees.length}`);
    }
    for (const p of s.people) {                        // nobody stands about for two minutes who has something to do
      const now = `${p.at} ${p.st}`, was = last.get(p.id);
      if (!was || was[0] !== now || ['in', 'idle', 'stand', 'look'].includes(p.st)) last.set(p.id, [now, i]);
      else assert(i - was[1] < 300, `${p.role} ${p.id} stands at ${p.at} for ${(i - was[1]) / 10} s: ${JSON.stringify(p)}`);
    }
  });
  console.log(`    felled ${s.felled}, planted ${s.planted}, at least ${least} in ten minutes, trees ${s.trees.length}`);
  assert(least > 10 * pairs && s.trees.length > 15);
});

test('without a forester the wood is gone and everything stands still; a forester brings it back', () => {
  const s = S.newGame(5), play = player(s, [[5, 'sawmill', at(6, 18)], [8, 'woodcutter', at(13, 11)], [60, 'woodcutter', at(10, 22)]]);
  run(s, 1800, play);
  const n = s.felled;
  run(s, 300);
  assert.equal(s.felled, n);
  assert(s.houses.some(h => h.why === 'trees'));
  assert(S.build(s, 'forester', place(s, 'forester', at(9, 11))));
  run(s, 600);
  assert(s.felled > n);
});

test('the first house of one\'s own stands within a minute', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const s = S.newGame(seed);
    run(s, 5);
    const h = S.build(s, ['sawmill', 'forester', 'woodcutter'][seed % 3], place(s, 'sawmill', at(6, 18)));
    run(s, 55);
    assert(h.st === 'ready' && h.worker, `seed ${seed}: ${h.kind} ${h.st}`);
  }
});

test('the same seed gives the same game', () => {
  const text = s => JSON.stringify(s, (k, v) => k === '$' ? undefined : v), a = S.newGame(7), b = S.newGame(7), pa = player(a, QUICK), pb = player(b, QUICK);
  for (let k = 0; k < 10; k++) { run(a, 40, pa); run(b, 40, pb); assert.equal(text(a), text(b)); }
  assert.notEqual(text(a), text(S.newGame(8)));
});

test('wild play: houses anywhere for an hour, as many as there may be, lose no good and nobody', () => {
  for (let seed = 1; seed <= 4; seed++) {
    let x = seed * 7919;
    const rnd = n => (x = (Math.imul(x, 48271) >>> 0) % 0x7fffffff) % n;
    const s = S.newGame(seed), start = S.worth(s);
    run(s, 3600, i => {
      if (i % 197 === 0) { const kind = ['woodcutter', 'forester', 'sawmill'][rnd(3)], q = place(s, kind, rnd(S.N)); if (q >= 0) S.build(s, kind, q); }
      if (i % 20 === 0) sound(s, start);
      if (i % 2000 === 0) whole(s);
    });
    assert(!S.build(s, 'storage', at(5, 22)), 'there is one storage');
    assert.equal(s.people.filter(p => p.home && p.role !== 'builder').length, s.houses.filter(h => h.worker).length);
    if (process.env.LOUD) console.log('   ', s.houses.length, 'houses, felled', s.felled);
    for (const p of s.people) if (p.role === 'carrier') assert(!p.carry || p.st !== 'idle', 'a carrier stands about with a good');
  }
});

test('words: every language says everything, with the same gaps and strong parts', () => {
  const flat = (o, at = '') => Object.entries(o).flatMap(([k, v]) => typeof v === 'string' ? [[at + k, v]] : flat(v, at + k + '.'));
  const en = new Map(flat(WORDS.en)), gaps = t => [...t.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join();
  assert.deepEqual(Object.keys(WORDS), ['en', 'de', 'es', 'fr', 'ru', 'zh-Hans', 'pl']);
  for (const lang in WORDS) {
    const own = new Map(flat(WORDS[lang]));
    assert.deepEqual([...own.keys()].sort(), [...en.keys()].sort(), lang);
    for (const [k, v] of own) {
      assert.equal(gaps(v), gaps(en.get(k)), `${lang} ${k}`);
      assert.equal(v.split('**').length, en.get(k).split('**').length, `${lang} ${k}`);
      if (lang !== 'en' && k !== 'name') assert(v !== en.get(k) || v.length < 7, `${lang} ${k} is not translated: ${v}`);
    }
    assert(!/settler|siedler|colon|поселенц|osadni/i.test(WORDS[lang].name), `the name in ${lang}`);
  }
});

let bad = 0;
for (const [name, f] of tests) {
  if (process.argv[2] === 'list') { console.log(name); continue; }
  if (process.argv[2] && !process.argv.slice(2).some(part => name.includes(part))) continue;
  const t = Date.now();
  try { f(); console.log(`ok   ${name} (${Date.now() - t} ms)`); } catch (e) { bad++; console.log(`FAIL ${name}\n     ${e.stack.split('\n').slice(0, 4).join('\n     ')}`); }
}
process.exit(bad ? 1 : 0);
