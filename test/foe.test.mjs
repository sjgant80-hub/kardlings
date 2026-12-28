// foe.test.mjs — three ways to play a turn, each from what its own seat can see, every play legal in the order it is given.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, DEAR, swaps, plan } from '../src/foe.mjs';

const view = (over = {}) => ({ turn: 3, energy: 5, hand: ['a', 'b', 'c', 'd'], theirs: 4, cost: { a: 1, b: 2, c: 3, d: 6, z: 1 }, lanes: [0, 1, 2].map(() => ({ mine: [], foe: [], power: [500, 500], room: 3 })), ...over });
/** the lanes' answer: a lane is worth its base, and each card adds what the table says it adds there */
const lanes = (adds, base = 500) => (lane, units, card) => base + [...units.map((u) => u.id), card].reduce((s, id) => s + (adds[id]?.[lane] ?? 0), 0);
const flat = lanes({}), legal = (v, plays) => { let e = v.energy; const room = v.lanes.map((l) => l.room), hand = new Set(v.hand); for (const p of plays) { assert.ok(hand.delete(p.card)); e -= v.cost[p.card]; assert.ok(e >= 0); assert.ok(room[p.lane]-- > 0); } return e; };

test('every level plays only what it holds, can afford and has room for', () => {
  assert.deepEqual(LEVELS, ['rookie', 'regular', 'sharp']);
  const adds = { a: [5, 1, 1], b: [1, 9, 1], c: [2, 2, 30], d: [9, 9, 9] };
  for (const level of LEVELS) for (let s = 0; s < 60; s++) { const v = view({ energy: s % 7, lanes: [{ mine: [], foe: [], power: [500, 500], room: s % 3 }, { mine: [], foe: [], power: [500, 520], room: 1 }, { mine: [], foe: [], power: [500, 480], room: 0 }] }); legal(v, plan(v, level, 's' + s, lanes(adds))); }
  assert.deepEqual(plan(view({ energy: 0 }), 'rookie', 'x', flat), []); assert.deepEqual(plan(view({ hand: [] }), 'sharp', 'x', flat), []);
});

test('a rookie spends what it can anywhere, by the seed of the match and the turn', () => {
  const v = view(), plays = Array.from({ length: 40 }, (_, s) => plan(v, 'rookie', 'r' + s, flat)); assert.ok(plays.every((p) => { const left = legal(v, p); return v.hand.filter((c) => !p.some((x) => x.card === c)).every((c) => v.cost[c] > left); }), 'it stops only when it can afford nothing more');
  assert.deepEqual([...new Set(plays.flat().map((p) => p.lane))].sort(), [0, 1, 2]); assert.deepEqual([...new Set(plays.flat().map((p) => p.card))].sort(), ['a', 'b', 'c']);
  assert.deepEqual(plan(v, 'rookie', 'r1', flat), plan(v, 'rookie', 'r1', flat)); assert.ok(new Set(Array.from({ length: 6 }, (_, t) => JSON.stringify(plan(view({ turn: t + 1 }), 'rookie', 'r', flat)))).size > 1, 'another turn, another draw');
  assert.deepEqual(plan(v, 'nobody', 'r1', flat), plan(v, 'rookie', 'r1', flat), 'a level nobody knows plays as a rookie'); assert.deepEqual(plan(v, undefined, 'r1', flat), plan(v, 'rookie', 'r1', flat));
});

test('a regular plays its dearest card first, where it is furthest behind', () => {
  const v = view({ lanes: [{ mine: [], foe: [], power: [500, 510], room: 3 }, { mine: [], foe: [], power: [500, 590], room: 3 }, { mine: [], foe: [], power: [500, 400], room: 3 }] });
  assert.deepEqual(plan(v, 'regular', 'x', lanes({ c: [0, 200, 0] })), [{ card: 'c', lane: 1 }, { card: 'b', lane: 0 }], 'once its card turns that lane, the next goes to the one now furthest behind');
  assert.deepEqual(plan(v, 'regular', 'x', flat).map((p) => p.lane), [1, 1]);
  const even = Array.from({ length: 30 }, (_, s) => plan(view({ energy: 3 }), 'regular', 'e' + s, flat)[0]); assert.ok(even.every((p) => p.card === 'c')); assert.equal(new Set(even.map((p) => p.lane)).size, 3, 'level lanes are chosen between by the seed');
});

test('a sharp plays the card that raises a lane the most, as the lanes would really read, and nothing that raises none', () => {
  const v = view({ energy: 6 });
  assert.deepEqual(plan(v, 'sharp', 'x', lanes({ a: [0, 0, 40], b: [10, 0, 0], c: [0, 30, 0], d: [35, 35, 35] })), [{ card: 'a', lane: 2 }, { card: 'c', lane: 1 }, { card: 'b', lane: 0 }]);
  assert.deepEqual(plan(v, 'sharp', 'x', lanes({ d: [90, 0, 0], a: [50, 0, 0] })), [{ card: 'd', lane: 0 }]); assert.deepEqual(plan(v, 'sharp', 'x', flat), [], 'a card that would add nothing is kept'); assert.deepEqual(plan(v, 'sharp', 'x', lanes({ a: [-1, -1, -1] })), []);
  const seen = [], peek = (lane, units, card) => { seen.push([lane, units.map((u) => u.id).join(), card]); return lanes({ a: [9, 0, 0], b: [5, 0, 0] })(lane, units, card); }; plan(view({ energy: 3, hand: ['a', 'b'] }), 'sharp', 'x', peek); assert.ok(seen.some(([l, u, c]) => l === 0 && u === 'a' && c === 'b'), 'the second card is weighed with the first already there');
});

test('swaps: cards that cost more than 4 go back, except from a rookie', () => {
  const v = view({ hand: ['a', 'e', 'f', 'd'], cost: { a: 1, e: 4, f: 5, d: 6 } }); assert.equal(DEAR, 4); assert.deepEqual(swaps(v, 'regular'), ['f', 'd']); assert.deepEqual(swaps(v, 'sharp'), ['f', 'd']); assert.deepEqual(swaps(v, 'rookie'), []);
});

test('a plan leaves the view it was given alone', () => {
  const v = view(), was = JSON.stringify(v); for (const l of LEVELS) plan(v, l, 'x', lanes({ a: [1, 2, 3], b: [3, 2, 1] })); assert.equal(JSON.stringify(v), was);
});
