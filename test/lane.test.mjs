// lane.test.mjs — three separate crowds dealt from unseen rows, a team's real score on each, a join taught only on rows
// outside them, trades decided by pairs only one side gets right, and a guest who answers its own records.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANES, YES, NO, SCHOOL, PAIRS, COIN, FULL, GUEST, calm, dice, shuffled, gathered, dealLanes, joined, scoreOf, fighterOf, scoresOf, powerOf, placesOf, pairsOf, callsOf, hitsOf, judgeOf } from '../src/lane.mjs';
import { auc } from '../vendor/dex-frontier/vendor/living-seed/vendor/seed-library/seedlib.mjs';
import { coupleNonNegative, coupled } from '../vendor/dex-frontier/src/compose.mjs';
import { oof } from '../src/mesh.mjs';
import { toy } from './helpers.mjs';

const big = toy({ n: 6000, seed: 3 }), rule = (feat, w, v = 50, op = '>') => ({ feat, op, v, w });
const organ = (domain, ...rules) => ({ domain, state: 'live', body: { rules } });
const A = organ('toy-a', rule('a1', 1, 30), rule('a1', 2, 60), rule('a2', 0.1, 50)), B = organ('toy-b', rule('b1', 3, 40), rule('b1', 1, 70));
/** a ground of exactly these many unseen cases that happened and did not, the feature x telling them apart */
const exact = (yes, nay) => { const y = [...Array(yes).fill(1), ...Array(nay).fill(0)]; return { ok: true, id: 'toy:exact', ds: { y: Uint8Array.from(y), cols: { x: y.map((v, i) => v * 100 + (i % 7)) }, gateRows: y.map((_, i) => i) } }; };

test('dice and shuffled: the same words give the same stream, and a list keeps its members', () => {
  assert.deepEqual([1, 2, 3].map(dice('a')), [1, 2, 3].map(dice('a')));
  assert.notEqual(dice('a')(), dice('b')());
  const list = Object.freeze([5, 1, 4, 2, 3]), got = shuffled(list, dice('s'));
  assert.deepEqual([...got].sort(), [1, 2, 3, 4, 5]);
  assert.deepEqual(got, shuffled(list, dice('s')));
  assert.deepEqual(shuffled([1, 2, 3], (() => { const s = [0.9, 0.1, 0.5]; return () => s.shift(); })()), [2, 3, 1], 'lowest draw first');
});

test('a rule found twice is one line: its weights added up, and where each copy stood', () => {
  const r = (feat, op, v, w) => Object.freeze({ feat, op, v, w }), list = Object.freeze([r('a', '>', 1, 2), r('b', '>', 1, 1), r('a', '>', 1, -0.5), r('a', '<=', 1, 1), r('a', '>', 2, 1), r('a', '>', 1, 0.25)]);
  assert.deepEqual(gathered(list), [{ ...r('a', '>', 1, 1.75), at: [0, 2, 5] }, { ...r('b', '>', 1, 1), at: [1] }, { ...r('a', '<=', 1, 1), at: [3] }, { ...r('a', '>', 2, 1), at: [4] }]);
  assert.deepEqual(gathered([{ ...r('a', '>', 1, 1), say: 'one' }, { ...r('a', '>', 1, -1), say: 'two' }]), [{ feat: 'a', op: '>', v: 1, w: 0, say: 'one', at: [0, 1] }]); assert.deepEqual(gathered([]), []);
});

test('the deal: three separate crowds of 32 and 64 unseen cases, and a school with none of them in it', () => {
  const d = dealLanes(big, 'x'), gate = new Set(big.ds.gateRows);
  assert.equal(d.ok, true); assert.equal(d.id, big.id); assert.equal(d.lanes.length, LANES);
  const all = d.lanes.flatMap((l) => [...l.yes, ...l.no]);
  for (const l of d.lanes) { assert.equal(l.yes.length, YES); assert.equal(l.no.length, NO); assert.ok(l.yes.every((i) => big.ds.y[i] === 1) && l.no.every((i) => big.ds.y[i] === 0)); }
  assert.equal(new Set(all).size, LANES * (YES + NO), 'no case is in two lanes');
  assert.ok([...all, ...d.school].every((i) => gate.has(i)), 'only rows a mind is judged on');
  assert.equal(d.school.length, SCHOOL);
  assert.ok(d.school.every((i) => !all.includes(i)), 'the school holds none of the lanes’ cases');
  assert.deepEqual(d, dealLanes(big, 'x')); assert.notDeepEqual(d.lanes, dealLanes(big, 'y').lanes);
  assert.notDeepEqual(d.lanes, dealLanes({ ...big, id: 'toy:other' }, 'x').lanes, 'another ground, another deal');
  assert.notDeepEqual(d.school, d.school.slice().sort((a, b) => a - b), 'the school is dealt at random, never the first rows of a file');
});

test('the deal at its edges: exactly enough cases are three separate crowds; fewer give each lane its own draw; too few are refused', () => {
  const just = dealLanes(exact(96, 192), 's');
  assert.equal(new Set(just.lanes.flatMap((l) => [...l.yes, ...l.no])).size, 288); assert.deepEqual(just.school, []);
  const short = dealLanes(exact(95, 192), 's');
  assert.ok(short.lanes.every((l) => l.yes.length === 32 && new Set(l.yes).size === 32)); assert.ok(new Set(short.lanes.flatMap((l) => l.yes)).size < 96);
  const tiny = dealLanes(exact(2, 2), 's'); assert.equal(tiny.ok, true); assert.deepEqual(tiny.lanes.map((l) => [l.yes.length, l.no.length]), [[2, 2], [2, 2], [2, 2]]);
  assert.match(dealLanes(exact(1, 40), 's').why, /1 unseen cases that happened and 40 that did not/); assert.equal(dealLanes(exact(40, 1), 's').ok, false);
  for (const bad of [null, undefined, {}, { ds: null }, { ds: {} }, { ds: { gateRows: 4 } }, 7]) assert.deepEqual(dealLanes(bad, 's'), { ok: false, why: 'a match is dealt from the records of a business' });
});

test('a fighter: one department keeps its rules as they are, strongest first; several are joined on the school', () => {
  const d = dealLanes(big, 'x'), one = fighterOf([A], big, d.school);
  assert.deepEqual(one, { ok: true, depts: ['toy-a'], hearts: 3, rules: [rule('a1', 2, 60), rule('a1', 1, 30), rule('a2', 0.1, 50)] });
  const two = fighterOf([A, B], big, d.school), cols = [A, B].map((o) => d.school.map((i) => scoreOf(o.body.rules, big.ds.cols, i)));
  const c = coupleNonNegative(cols, d.school.map((i) => big.ds.y[i])), rows = [...d.lanes[0].yes, ...d.lanes[0].no];
  assert.deepEqual(two.depts, ['toy-a', 'toy-b']); assert.equal(two.hearts, 5);
  assert.deepEqual(two.rules.map((r) => Math.abs(r.w)), two.rules.map((r) => Math.abs(r.w)).sort((a, b) => b - a));
  const flat = rows.map((i) => scoreOf(two.rules, big.ds.cols, i)), join = rows.map((i) => coupled(c, [A, B].map((o) => scoreOf(o.body.rules, big.ds.cols, i)))), y = rows.map((i) => big.ds.y[i]);
  assert.ok(Math.abs(auc(flat, y) - auc(join, y)) < 1e-9, 'the flat list orders cases exactly as the joined mind does');
  assert.deepEqual(fighterOf([organ('toy-a', rule('a1', -1, 60), rule('a1', 3, 20))], big, d.school).rules.map((r) => r.w), [3, -1], 'strength is size, not sign');
});

test('a department that leads nothing is silent, and a card with no live mind does not play', () => {
  const d = dealLanes(big, 'x'), against = organ('toy-b', rule('b1', -5, 50));
  assert.deepEqual(fighterOf([A, against], big, d.school).depts, ['toy-a'], 'joined, a mind that points the wrong way is left out');
  assert.match(fighterOf([against, organ('toy-a', rule('a1', -5, 50))], big, d.school).why, /no department of this card leads a coin/);
  for (const none of [null, [], [null], [{}], [{ body: {} }], [{ body: { rules: [] } }], 'x']) assert.match(fighterOf(none, big, d.school).why, /does not guess, so it does not play/);
});

test('a lane’s number: an empty side is a coin toss, one card answers alone, two are joined on the school only', () => {
  const d = dealLanes(big, 'x'), [lane] = d.lanes, rows = [...lane.yes, ...lane.no], y = rows.map((i) => big.ds.y[i]);
  assert.equal(powerOf([], lane, d.school, big), COIN); assert.equal(COIN, 500000);
  const alone = powerOf([A.body.rules], lane, d.school, big);
  assert.equal(alone, Math.round(auc(rows.map((i) => scoreOf(A.body.rules, big.ds.cols, i)), y) * 1e6)); assert.ok(alone > 600000);
  assert.ok(powerOf([[rule('a1', -2, 60)]], lane, d.school, big) < 450000, 'a mind that points the wrong way reads below a coin toss');
  const team = [A.body.rules, B.body.rules], c = coupleNonNegative(team.map((r) => d.school.map((i) => scoreOf(r, big.ds.cols, i))), d.school.map((i) => big.ds.y[i]));
  assert.equal(powerOf(team, lane, d.school, big), Math.round(auc(rows.map((i) => coupled(c, team.map((r) => scoreOf(r, big.ds.cols, i)))), y) * 1e6));
  assert.ok(powerOf(team, lane, d.school, big) > alone, 'two departments that each know something beat one');
});

test('how a team puts a crowd in order: the lowest case at 1, the highest at the far end, level cases in the middle together', () => {
  assert.deepEqual(placesOf([5, 1, 9]), [3, 1, 5]); assert.deepEqual(placesOf([2, 2, 7, 2]), [3, 3, 7, 3]); assert.deepEqual(placesOf([4]), [1]); assert.deepEqual(placesOf([]), []);
  const d = dealLanes(big, 'x'), [lane] = d.lanes, s = scoresOf([A.body.rules, B.body.rules], lane, d.school, big), p = placesOf(s), sum = (xs) => xs.reduce((a, b) => a + b, 0); assert.equal(s.length, 96); assert.equal(sum(p), 96 * 96);
  assert.equal(Math.round((1e6 * (sum(p.slice(0, 32)) / 2 - (32 * 32) / 2)) / (32 * 64)), powerOf([A.body.rules, B.body.rules], lane, d.school, big), 'the places are the lane’s number, drawn out');
});

test('a trade: eight pairs from the lane’s crowd; a hit is a pair only one side puts the right way round; a tie is not right', () => {
  const g = exact(40, 80), lane = { yes: [0, 1, 2], no: [40, 41] }, pairs = pairsOf(lane, 'w');
  assert.equal(pairs.length, PAIRS); assert.equal(PAIRS, 8);
  assert.ok(pairs.every(([p, q]) => lane.yes.includes(p) && lane.no.includes(q))); assert.deepEqual(pairs, pairsOf(lane, 'w')); assert.notDeepEqual(pairs, pairsOf(lane, 'v'));
  assert.deepEqual(callsOf([rule('x', 1)], pairs, g), Array(8).fill(true)); assert.deepEqual(callsOf([rule('x', -1)], pairs, g), Array(8).fill(false));
  assert.deepEqual(callsOf([rule('x', 1, 900)], pairs, g), Array(8).fill(false), 'a rule that never fires ties every pair');
  assert.deepEqual(hitsOf([true, true, false, false], [true, false, true, false]), [1, 1]); assert.deepEqual(hitsOf([true, true, true], [false, true, false]), [2, 0]); assert.deepEqual(hitsOf([false, false], [true, false]), [0, 1]);
});

test('the judge: a side’s number from its team with the rules it has left, a quarter of a guest’s points, never past full', () => {
  const own = exact(40, 80), seats = [{ ground: big, deal: dealLanes(big, 'j') }, { ground: own, deal: dealLanes(own, 'j') }], F = (o, s) => fighterOf([o], s.ground, s.deal.school);
  const a = F(A, seats[0]), b = F(B, seats[0]), sure = F(organ('mine', rule('x', 1)), seats[1]), wrong = F(organ('mine2', rule('x', -1)), seats[1]);
  const J = judgeOf(seats, { a: { f: a, on: 0 }, b: { f: b, on: 0 }, g: { f: sure, on: 1 }, h: { f: wrong, on: 1 } }, 'j'), u = (id, kept) => ({ id, kept }), lane = seats[0].deal.lanes[1], school = seats[0].deal.school;
  assert.equal(J.hearts('a'), 3); assert.equal(J.hearts('b'), 2); assert.equal(J.power(1, []), COIN);
  assert.equal(J.power(1, [u('a', 3)]), powerOf([a.rules], lane, school, big)); assert.equal(J.power(1, [u('a', 1)]), powerOf([a.rules.slice(0, 1)], lane, school, big), 'a broken rule is really gone');
  assert.equal(J.power(1, [u('a', 3), u('b', 2)]), powerOf([a.rules, b.rules], lane, school, big)); assert.notEqual(J.power(0, [u('a', 3)]), J.power(1, [u('a', 3)]));
  assert.equal(GUEST, 4); assert.equal(J.power(1, [u('g', 1)]), COIN + 125000, 'a perfect guest on an empty side adds a quarter of fifty points');
  assert.equal(J.power(1, [u('a', 3), u('g', 1)]), J.power(1, [u('a', 3)]) + 125000); assert.equal(J.power(1, [u('h', 1)]), COIN - 125000);
  assert.deepEqual(J.crowd(1, [u('a', 1), u('b', 2), u('g', 1)]), placesOf(scoresOf([a.rules.slice(0, 1), b.rules], lane, school, big)), 'the crowd is ordered by the team that reads it, not by a guest'); assert.equal(J.crowd(1, []), null); assert.equal(J.crowd(1, [u('g', 1)]), null);
  const best = Math.max(...[0, 1, 2].map((l) => J.power(l, [u('a', 3), u('b', 2), u('g', 1)]))); assert.ok(best <= FULL); assert.equal(FULL, 1e6);
  const full = judgeOf([seats[1], seats[1]], { z: { f: sure, on: 0 }, g: { f: sure, on: 1 } }, 'j'); assert.equal(full.power(0, [u('z', 1), u('g', 1)]), FULL, 'a lane never reads past every pair right');
});

test('minds joined are judged as a raid’s party is, out of fold; what cannot be put in order has no number', () => {
  const rows = big.ds.gateRows, y = rows.map((i) => big.ds.y[i]), cols = [A, B].map((o) => rows.map((i) => scoreOf(o.body.rules, big.ds.cols, i)));
  assert.equal(joined(cols, y), Math.round(oof(cols, y) * FULL)); assert.equal(joined(cols.slice(0, 1), y), Math.round(oof(cols.slice(0, 1), y) * FULL)); assert.ok(joined(cols, y) > COIN);
  const holed = cols[0].map((s, k) => (k === 5 ? NaN : s)); for (const bad of [[holed, cols[1]], [cols[0].map(() => Infinity)], [cols[0].slice(1)], []]) assert.equal(joined(bad, y), null); assert.equal(joined(cols, y.map(() => 'x')), null); assert.equal(joined(cols, y.map(() => 1)), null);
});

test('calm answers in its own words only when a rule could not', () => {
  const half = calm((n) => { if (n > 2) throw new Error('too many'); return n / 2; }, () => 'none'); assert.deepEqual([half(1), half(2), half(3)], [0.5, 1, 'none']); assert.equal(calm(() => undefined, () => 1)(), undefined);
});

test('the judge answers the same question once, whatever order it is asked in, and its trades follow the seed', () => {
  const seat = { ground: big, deal: dealLanes(big, 'k') }, a = fighterOf([A], big, seat.deal.school), b = fighterOf([B], big, seat.deal.school), cards = { a: { f: a, on: 0 }, b: { f: b, on: 0 } };
  let read = 0; const cols = new Proxy(big.ds.cols, { get: (t, k) => { read++; return t[k]; } }), J = judgeOf([{ ground: { ...big, ds: { ...big.ds, cols } }, deal: seat.deal }], cards, 'k');
  const one = J.power(0, [{ id: 'a', kept: 3 }, { id: 'b', kept: 2 }]), after = read; assert.equal(J.power(0, [{ id: 'b', kept: 2 }, { id: 'a', kept: 3 }]), one); assert.equal(read, after, 'the second answer is remembered');
  const t = J.trade(2, 4, 1, { id: 'a', kept: 3 }, { id: 'b', kept: 2 }), pairs = pairsOf(seat.deal.lanes[2], 'kardlings/trade/k/2/4/1'), ca = callsOf(a.rules, pairs, big), cb = callsOf(b.rules, pairs, big);
  assert.deepEqual(t, { calls: ca.map((x, k) => [x, cb[k]]), hits: hitsOf(ca, cb) });
  const less = J.trade(2, 4, 1, { id: 'a', kept: 1 }, { id: 'b', kept: 2 }); assert.deepEqual(less.calls.map((c) => c[0]), callsOf(a.rules.slice(0, 1), pairs, big));
});
