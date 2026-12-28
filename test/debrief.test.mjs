// debrief.test.mjs — each card's shortfall against its printed number, split into what the crowd did and what the trades
// did, and the rule that misled it named with the count of cases it pushed the wrong way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playedBy, misledBy, debrief, carriedBy } from '../src/debrief.mjs';
import { powerOf, COIN } from '../src/lane.mjs';

// a ground small enough to read by hand: x tells the cases apart, z points the wrong way for half of them
const y = [1, 1, 1, 1, 0, 0, 0, 0], ground = { id: 'g', ds: { y: Uint8Array.from(y), cols: { x: [9, 9, 9, 9, 1, 1, 1, 1], z: [0, 0, 1, 1, 1, 1, 1, 0] }, gateRows: y.map((_, i) => i) } }, lane = { yes: [0, 1, 2, 3], no: [4, 5, 6, 7] }, seat = { ground, deal: { lanes: [lane, lane, lane], school: [] } };
const X = { feat: 'x', op: '>', v: 5, w: 3 }, Z = { feat: 'z', op: '>', v: 0, w: 4 }, N = { feat: 'z', op: '<=', v: 0, w: -4 }, p = (...r) => powerOf([r], lane, [], ground);
const card = (rules, gate) => ({ gate, rules, hearts: rules.length, on: 0 });
const state = { lanes: [{ sides: [[{ id: 'whole', kept: 2 }, { id: 'hurt', kept: 1 }], [{ id: 'foe', kept: 1 }]] }, { sides: [[], []] }, { sides: [[{ id: 'sure', kept: 1 }], []] }], fallen: [{ id: 'gone', by: 0, lane: 1, turn: 3 }, { id: 'theirs', by: 1, lane: 1, turn: 2 }] };
const table = { state, grounds: [seat], cards: { whole: card([X, Z], 900000), hurt: card([Z, X], 700000), sure: card([X], 800000), gone: card([X, Z], 850000), foe: card([X], 1), theirs: card([X], 1) } };

test('where every card of a side ended: on its lane with what it kept, or fallen with nothing', () => {
  assert.deepEqual(playedBy(state, 0), [{ id: 'whole', lane: 0, kept: 2 }, { id: 'hurt', lane: 0, kept: 1 }, { id: 'sure', lane: 2, kept: 1 }, { id: 'gone', lane: 1, kept: 0 }]); assert.deepEqual(playedBy(state, 1), [{ id: 'foe', lane: 0, kept: 1 }, { id: 'theirs', lane: 1, kept: 0 }]);
});

test('the rule that misled a mind is the one it would have been better without, with the cases it pushed the wrong way', () => {
  const m = misledBy([X, Z], lane, seat); assert.equal(m.rule, Z); assert.equal(m.gain, p(X) - p(X, Z)); assert.deepEqual([m.wrong, m.of], [3, 4], 'it adds to the score, and three of the four that did not happen had it');
  const n = misledBy([X, N], lane, seat); assert.equal(n.rule, N); assert.deepEqual([n.wrong, n.of], [2, 4], 'it takes away from the score, and two of the four that happened had it'); assert.equal(misledBy([X], lane, seat), null, 'a mind with only a good rule was not misled');
  const alone = misledBy([Z], lane, seat); assert.equal(alone.rule, Z); assert.equal(alone.gain, COIN - p(Z), 'without its only rule a mind is a coin toss'); assert.equal(misledBy([X, { ...X }], lane, seat), null, 'a rule that costs nothing misled nobody');
  const S = { ...Z, w: 2 }; assert.equal(misledBy([X, S, { ...S }], lane, seat).rule, S, 'level with another, the first is named');
});

test('the shortfall adds up: the crowd’s part and the trades’ part; the worst comes first; the bigger part is the reason', () => {
  const d = debrief(table, 0), by = Object.fromEntries(d.map((r) => [r.id, r])); assert.deepEqual(d.map((r) => r.short), d.map((r) => r.short).sort((a, b) => b - a)); assert.equal(d.length, 4);
  for (const r of d) assert.equal(r.crowd + r.trades, r.short); assert.deepEqual([by.whole.printed, by.whole.landed, by.whole.ended, by.whole.trades, by.whole.why], [900000, p(X, Z), p(X, Z), 0, 'crowd']);
  assert.deepEqual([by.hurt.landed, by.hurt.ended, by.hurt.kept, by.hurt.hearts], [p(Z, X), p(Z), 1, 2]); assert.deepEqual([by.gone.ended, by.gone.trades], [COIN, p(X, Z) - COIN]); assert.equal(by.gone.why, by.gone.trades > by.gone.crowd ? 'trades' : 'crowd'); assert.equal(by.sure.misled, null); assert.deepEqual([by.sure.short, by.sure.why], [-200000, null], 'a card that beat its number has no reason to give'); const level = { ...table, cards: { ...table.cards, sure: card([X], 1000000) } }; assert.deepEqual([debrief(level, 0).find((r) => r.id === 'sure').short, debrief(level, 0).find((r) => r.id === 'sure').why], [0, null]); assert.equal(by.whole.misled.rule, Z); assert.equal(by.gone.lane, 1);
  const even = { ...table, cards: { ...table.cards, gone: { ...table.cards.gone, gate: 2 * p(X, Z) - COIN } } }; assert.equal(debrief(even, 0).find((r) => r.id === 'gone').why, 'crowd', 'level parts are laid on the crowd'); const lost = { ...table, cards: { ...table.cards, gone: { ...table.cards.gone, gate: p(X, Z) } } }; assert.equal(debrief(lost, 0).find((r) => r.id === 'gone').why, 'trades');
});

test('a guest is read on its own records, and the card that carried is the one that ended strongest', () => {
  const far = { ground: { ...ground, ds: { ...ground.ds, cols: { q: [1, 1, 1, 1, 0, 0, 0, 0] } } }, deal: seat.deal }, Q = { feat: 'q', op: '>', v: 0, w: 1 }, t = { state: { lanes: [{ sides: [[{ id: 'guest', kept: 1 }], []] }], fallen: [] }, grounds: [seat, far], cards: { guest: { gate: 700000, rules: [Q], hearts: 1, on: 1 } } }; const [g] = debrief(t, 0); assert.deepEqual([g.landed, g.short, g.misled], [1000000, -300000, null]);
  const rows = [{ id: 'a', ended: 5 }, { id: 'b', ended: 9 }, { id: 'c', ended: 9 }]; assert.equal(carriedBy(rows).id, 'b', 'level, the first'); assert.equal(carriedBy([]), null); assert.equal(carriedBy(rows.slice(0, 1)).id, 'a'); assert.deepEqual(debrief({ ...table, state: { lanes: [], fallen: [] } }, 0), []);
});
