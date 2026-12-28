// run.test.mjs — a run is dealt from its seed: seven stops, cards chosen from real departments, three hearts, a boss that
// falls to the real joined score; the same acts replay the same run, and an act that cannot be made changes nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HEARTS, OFFER, mapOf, beginRun, placeOf, dealOf, offerOf, starsOf, advance, replayRun } from '../src/run.mjs';
import { dice, shuffled } from '../src/lane.mjs';

const BOSS = { set: 'toy', best: 800000, bar: 810000 }, pool = Array.from({ length: 60 }, (_, k) => ({ id: 'c' + k, domain: 'toy-' + 'abcd'[k % 4], gate: 600000 + k * 1000, cost: 1 + Math.floor(k / 10) }));
const win = { do: 'match', won: true, lanes: 2, margin: 52400, top: 700000 }, loss = { do: 'match', won: false, lanes: 1, margin: -9000, top: 0 };
const go = (run, ...acts) => acts.reduce((r, a) => { const x = advance(r, a, pool); assert.equal(x.ok, true, x.why); return x.run; }, run), why = (run, act) => { const r = advance(run, act, pool); assert.equal(r.ok, false); return r.why; };
/** play on to a phase, always the first way, winning every match and taking the first card */
const until = (run, phase) => { for (let k = 0; run.phase !== phase && k < 40; k++) run = go(run, { map: { do: 'go', to: 0 }, job: win, offer: { do: 'pick', card: run.offer && run.offer[0] }, forge: { do: 'forge' } }[run.phase]); assert.equal(run.phase, phase); return run; };

test('the map: seven stops, a rookie first, a sharp before the boss, and four forks dealt by the seed', () => {
  for (let s = 0; s < 30; s++) {
    const m = mapOf('m' + s); assert.equal(m.length, 7); assert.deepEqual([m[0], m[5], m[6]], [[{ kind: 'job', level: 'rookie' }], [{ kind: 'job', level: 'sharp' }], [{ kind: 'boss' }]]);
    const names = m.slice(1, 5).map((f) => f.map((p) => p.level || p.kind).sort().join('|')).sort(); assert.deepEqual(names, ['forge|gift', 'forge|regular', 'gift|regular', 'regular|sharp']);
  }
  assert.deepEqual(mapOf('a'), mapOf('a')); assert.ok(new Set(Array.from({ length: 12 }, (_, s) => JSON.stringify(mapOf('z' + s)))).size > 6);
});

test('a run begins before its first stop with three hearts and nothing held', () => {
  const r = beginRun(7, BOSS); assert.deepEqual([r.words, r.set, r.bar, r.best, r.at, r.path, r.phase, r.hearts, r.tries, r.score, r.stars, r.cards, r.offer, r.crowned], ['7', 'toy', 810000, 800000, -1, [], 'map', 3, 0, 0, [], [], null, false]);
  assert.equal(HEARTS, 3); assert.equal(placeOf(r), null); const one = go(r, { do: 'go', to: 0 }); assert.deepEqual(placeOf(one), { kind: 'job', level: 'rookie' }); assert.deepEqual([one.at, one.path, one.phase], [0, [0], 'job']);
  assert.equal(why(r, { do: 'go', to: 1 }), 'there is no such stop'); assert.equal(why(r, { do: 'go' }), 'there is no such stop'); assert.equal(why(one, { do: 'go', to: 0 }), 'finish this stop first'); assert.equal(why(r, win), 'there is no match to play here');
});

test('a won match scores the points held, in tenths, earns its stars, and offers a card from each of three departments', () => {
  const r = go(beginRun('w', BOSS), { do: 'go', to: 0 }, win); assert.deepEqual([r.phase, r.score, r.stars, r.hearts], ['offer', 52, [1], 3]); assert.equal(r.offer.length, OFFER);
  assert.equal(new Set(r.offer.map((c) => pool.find((x) => x.id === c).domain)).size, 3); assert.equal(why(r, { do: 'pick', card: 'c999' }), 'that card was not offered');
  const p = go(r, { do: 'pick', card: r.offer[1] }); assert.deepEqual([p.phase, p.cards, p.offer], ['map', [r.offer[1]], null]); assert.deepEqual(go(r, { do: 'pick', card: null }).cards, []); assert.equal(why(p, { do: 'pick', card: null }), 'there is no card to choose here');
  assert.deepEqual([[2, 0], [3, 0], [2, 810000], [3, 809999], [3, 900000]].map(([lanes, top]) => starsOf(r, { lanes, top })), [1, 2, 2, 2, 3]);
  assert.equal(go(beginRun('w', BOSS), { do: 'go', to: 0 }, { ...win, margin: -4000 }).score, 0, 'two lanes can win on fewer points; the score never goes down');
});

test('an offer holds no card you have, is dealt afresh at every stop and try, and gets stronger along the way', () => {
  const at = (n, over = {}) => ({ words: 'o', at: n, tries: 0, cards: [], ...over }); assert.deepEqual(offerOf(at(2), pool), offerOf(at(2), pool)); assert.notDeepEqual(offerOf(at(2), pool), offerOf(at(2, { tries: 1 }), pool)); assert.equal(dealOf(at(2, { tries: 1 })), 'o/2/1');
  const held = pool.filter((c) => c.domain === 'toy-a').map((c) => c.id); for (let s = 0; s < 20; s++) assert.ok(offerOf(at(1, { words: 'h' + s, cards: held }), pool).every((c) => !held.includes(c)));
  const mean = (n) => { let t = 0; for (let s = 0; s < 120; s++) for (const c of offerOf(at(n, { words: 's' + s }), pool)) t += pool.find((x) => x.id === c).gate; return t / 360; }; const [a, b, c, d] = [0, 1, 3, 5].map(mean); assert.ok(a < b && b < c && c < d, [a, b, c, d].join());
  assert.ok(Math.abs(a - 629500) < 2500, 'at the first stop it is any card of the department'); assert.equal(new Set(Array.from({ length: 40 }, (_, s) => offerOf(at(0, { words: 'q' + s }), pool).map((x) => pool.find((y) => y.id === x).domain).join())).size > 6, true);
  const twin = [{ id: 'x', domain: 'toy-a', gate: 5 }, { id: 'y', domain: 'toy-a', gate: 5 }], drawn = (words) => { const r = dice('kardlings/offer/' + words + '/5/0'); shuffled(['toy-a'], r); return shuffled(twin, r)[0].id; };
  const got = Array.from({ length: 30 }, (_, s) => offerOf(at(5, { words: 't' + s }), twin)[0]); assert.deepEqual(got, Array.from({ length: 30 }, (_, s) => drawn('t' + s)), 'level scores: the first drawn'); assert.equal(new Set(got).size, 2);
});

test('a loss costs a heart and deals the stop again; the third ends the run', () => {
  const r = go(beginRun('l', BOSS), { do: 'go', to: 0 }), a = go(r, loss); assert.deepEqual([a.phase, a.hearts, a.tries, a.score, a.stars], ['job', 2, 1, 0, []]); assert.notEqual(dealOf(r), dealOf(a));
  const c = go(a, loss, loss); assert.deepEqual([c.phase, c.hearts, c.tries], ['lost', 0, 3]); assert.equal(why(c, win), 'there is no match to play here'); assert.equal(why(c, { do: 'go', to: 0 }), 'finish this stop first');
  assert.equal(go(a, win, { do: 'pick', card: null }, { do: 'go', to: 0 }).tries, 0, 'a new stop starts its tries again');
});

test('a gift offers a card with no match; a forge is left when you are done', () => {
  let gift = 0, forge = 0;
  for (let s = 0; s < 12; s++) { let run = until(beginRun('g' + s, BOSS), 'map'); run = go(run, { do: 'go', to: 0 }, win, { do: 'pick', card: null });
    for (; run.at < 4;) { const kinds = run.map[run.at + 1].map((p) => p.kind), to = Math.max(0, kinds.indexOf('gift'), kinds.indexOf('forge')); run = go(run, { do: 'go', to }); if (run.phase === 'offer') { gift++; assert.equal(run.offer.length, 3); assert.equal(run.stars.length < 6, true); run = go(run, { do: 'pick', card: run.offer[0] }); } else if (run.phase === 'forge') { forge++; assert.equal(why(run, win), 'there is no match to play here'); run = go(run, { do: 'forge' }); } else run = go(run, win, { do: 'pick', card: null }); } }
  assert.ok(gift > 5 && forge > 5); assert.equal(why(beginRun('f', BOSS), { do: 'forge' }), 'there is no forge here');
});

test('the boss falls to a party that beats the best lone mind; clearing the world bar crowns it; falling short costs a heart', () => {
  const b = until(beginRun('b', BOSS), 'boss'); assert.equal(why(beginRun('b', BOSS), { do: 'strike', gate: 1e6 }), 'the boss is not here yet');
  const won = go(b, { do: 'strike', gate: 807000 }); assert.deepEqual([won.phase, won.crowned, won.score - b.score, won.hearts], ['won', false, 7, 3]); assert.equal(go(b, { do: 'strike', gate: 810000 }).crowned, true); assert.equal(go(b, { do: 'strike', gate: 809999 }).crowned, false);
  const short = go(b, { do: 'strike', gate: 800000 }); assert.deepEqual([short.phase, short.hearts], ['boss', 2], 'level with it is not past it'); assert.equal(go(short, { do: 'strike', gate: 1 }, { do: 'strike', gate: 1 }).phase, 'lost');
});

test('a run is its seed and its acts: replayed, it is the very same run, and the first impossible step is named', () => {
  const list = []; let run = beginRun('p', BOSS); const act = (a) => { list.push(a); run = go(run, a); };
  while (run.phase !== 'boss') act({ map: { do: 'go', to: 0 }, job: win, offer: { do: 'pick', card: run.offer && run.offer[0] }, forge: { do: 'forge' } }[run.phase]); act({ do: 'strike', gate: 900000 });
  assert.deepEqual(replayRun('p', BOSS, list, pool), { ok: true, run }); assert.match(replayRun('p', BOSS, [list[0], list[0]], pool).why, /^step 2: finish this stop first/); assert.notDeepEqual(replayRun('q', BOSS, list.slice(0, 2), pool).run.offer, replayRun('p', BOSS, list.slice(0, 2), pool).run.offer);
});

test('no act changes the run it was given; junk is refused in words', () => {
  const deep = (x) => { Object.values(x).forEach((v) => v && typeof v === 'object' && deep(v)); return Object.freeze(x); }, r = deep(go(beginRun('z', BOSS), { do: 'go', to: 0 })); assert.equal(advance(deep(advance(r, win, pool).run), { do: 'pick', card: null }, pool).ok, true); assert.equal(advance(r, loss, pool).ok, true);
  for (const a of [null, undefined, 3, [], {}, { do: 'constructor' }, { do: 'sleep' }]) assert.equal(advance(r, a, pool).why, 'that is not a step of a run'); for (const x of [null, [], 'run']) assert.equal(advance(x, win, pool).why, 'that is not a step of a run');
  assert.equal(advance({ phase: 'map' }, { do: 'go', to: 0 }, pool).why, 'this run cannot go on'); assert.equal(advance(r, win, null).why, 'this run cannot go on');
});
