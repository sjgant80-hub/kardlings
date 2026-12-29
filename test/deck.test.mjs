// deck.test.mjs — a cost is where a measured score stands among its business; both sides are dealt the same shape by the
// seed, no card twice; your own cards and a guest take the place of the dealt card nearest their cost.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COSTS, EACH, SIZE, OWN, FIRST, costOf, poolOf, takePlace, ownOf, dealDecks } from '../src/deck.mjs';

const id = (k) => String(k).padStart(16, '0'), drop = [...Array.from({ length: 48 }, (_, k) => ({ card: id(k), domain: 'toy-' + 'abc'[k % 3], gate: 600000 + ((k * 37) % 48) * 1000 })), { card: 'f'.repeat(16), domain: 'toys-a', gate: 1 }];
const pool = poolOf(drop, 'toy'), costs = (d) => d.map((c) => c.cost).sort();

test('a cost is the sixth of its business a score stands in: 1 for the lowest, 6 for the highest', () => {
  const gates = [10, 20, 30, 40, 50, 60];
  assert.deepEqual(gates.map((g) => costOf(g, gates)), [1, 2, 3, 4, 5, 6]); assert.equal(costOf(5, gates), 1); assert.equal(costOf(99, gates), 6, 'above every card still costs 6'); assert.equal(costOf(20, gates), 2, 'level with a card, not above it');
  assert.deepEqual([COSTS, EACH, SIZE, OWN, FIRST], [6, 2, 12, 5, 4]);
});

test('the pool: every card of the business, lowest first, eight of each cost here, and none of another business', () => {
  assert.equal(pool.length, 48); assert.deepEqual(pool.map((c) => c.gate), pool.map((c) => c.gate).sort((a, b) => a - b));
  for (let c = 1; c <= 6; c++) assert.equal(pool.filter((x) => x.cost === c).length, 8);
  assert.deepEqual(Object.keys(pool[0]).sort(), ['cost', 'domain', 'gate', 'id']);
  assert.deepEqual(poolOf([{ card: 'b', domain: 'toy-a', gate: 5 }, { card: 'a', domain: 'toy-a', gate: 5 }], 'toy').map((c) => [c.id, c.cost]), [['a', 1], ['b', 4]], 'level scores are read in the order of their ids');
});

test('the deal: two cards of every cost a side, twelve each, no card twice, and one that costs 1 in the first four', () => {
  for (let s = 0; s < 40; s++) {
    const d = dealDecks('s' + s, pool); assert.equal(d.ok, true); assert.equal(new Set(d.decks.flat().map((c) => c.id)).size, 24);
    for (const deck of d.decks) { assert.deepEqual(costs(deck), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]); assert.ok(deck.slice(0, FIRST).some((c) => c.cost === 1), 'a play on turn 1'); }
  }
  assert.deepEqual(dealDecks('x', pool), dealDecks('x', pool)); assert.notDeepEqual(dealDecks('x', pool), dealDecks('y', pool));
  const at = Array.from({ length: 40 }, (_, s) => dealDecks('s' + s, pool).decks[0].findIndex((c) => c.cost === 1)); assert.ok(at.includes(3) && at.includes(0) && at.filter((k) => k === 0).length < 34, 'it is moved up only when it has to be');
});

test('a card moved to the front leaves the others in the order they were dealt', () => {
  let moved = 0;
  for (let s = 0; s < 60; s++) { const [deck] = dealDecks('m' + s, pool).decks, rest = deck.slice(1); assert.equal(new Set(deck.map((c) => c.id)).size, 12); if (deck[0].cost === 1 && rest.slice(0, 4).every((c) => c.cost !== 1)) moved++; }
  assert.ok(moved > 0);
});

test('your own cards of the business take the places of the dealt cards nearest their cost, the strongest five at most', () => {
  const mine = [1, 1, 3, 5, 6, 6].map((cost, k) => ({ id: 'mine' + k, gate: 700000 + k, cost })), d = dealDecks('o', pool, { mine }).decks;
  assert.equal(d[0].length, 12); const own = d[0].filter((c) => c.id.startsWith('mine')).map((c) => c.id).sort(); assert.deepEqual(own, ['mine1', 'mine2', 'mine3', 'mine4', 'mine5'], 'the weakest of six stays home');
  assert.deepEqual(costs(d[0]), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]); assert.ok(d[0].filter((c) => c.id.startsWith('mine')).every((c) => c.held)); assert.ok(d[1].every((c) => !c.id.startsWith('mine')));
  const three = dealDecks('o', pool, { mine: [6, 6, 6].map((cost, k) => ({ id: 'm' + k, gate: 9, cost })) }).decks[0]; assert.deepEqual(costs(three), [1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 6, 6], 'a third six takes the place of a five, never of your own');
  const tied = dealDecks('o', pool, { mine: ['c', 'a', 'e', 'b', 'f', 'd'].map((x) => ({ id: x, gate: 5, cost: 2 })) }).decks[0].filter((c) => c.held).map((c) => c.id).sort(); assert.deepEqual(tied, ['a', 'b', 'c', 'd', 'e'], 'level scores: the first ids');
});

test('which of your own come: the strongest, two of a cost at most, so the deck keeps its shape', () => {
  const c = (id, cost, gate) => ({ id, cost, gate }), ids = (l) => l.map((x) => x.id).join(' '), held = [c('p', 1, 610), c('six1', 6, 900), c('six2', 6, 890), c('six3', 6, 880), c('six4', 6, 870), c('five1', 5, 800), c('five2', 5, 790), c('five3', 5, 780), c('four1', 4, 700), c('three1', 3, 650)], was = JSON.stringify(held);
  assert.equal(ids(ownOf([], held)), 'six1 six2 five1 five2 four1', 'the third six and the third five stay home'); assert.equal(JSON.stringify(held), was, 'what is handed in is left as it was');
  assert.equal(ids(ownOf([], held.slice(1, 5))), 'six1 six2', 'four that cost 6: two of them, and the deal fills the rest');
  assert.equal(ids(ownOf([], [c('b', 2, 5), c('a', 2, 5), c('d', 2, 5), c('e', 3, 5)])), 'a b e', 'level scores are read in the order of their ids');
  assert.deepEqual(ownOf([], []), []);
  const mine = ownOf([], held), [deck] = dealDecks('shape', pool, { mine }).decks; assert.deepEqual(costs(deck), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]); assert.equal(deck.filter((x) => x.held).length, 5);
});

test('a card you asked for or pinned always comes, before any other and in the order you gave; a guest counts among its cost', () => {
  const c = (id, cost, gate) => ({ id, cost, gate }), ids = (l) => l.map((x) => x.id).join(' '), rest = [c('six', 6, 900), c('five', 5, 800), c('five2', 5, 790), c('five3', 5, 785), c('four', 4, 700), c('three', 3, 650), c('three2', 3, 640)];
  assert.equal(ids(ownOf([c('low', 1, 510), c('pin', 6, 870)], rest)), 'low pin six five five2'); assert.equal(ids(ownOf([c('x', 6, 1), c('y', 6, 2), c('z', 6, 3)], rest)), 'x y z five five2', 'three pinned sixes all come, and no fourth');
  assert.equal(ids(ownOf(['a', 'b', 'd', 'e', 'f', 'g'].map((id, k) => c(id, 6, k)), rest)), 'a b d e f', 'five at most, pinned or not');
  assert.equal(ids(ownOf([], rest, c('guest', 5, 1))), 'six five four three three2', 'with a guest that costs 5, one five of your own'); assert.equal(ids(ownOf([], rest, null)), 'six five five2 four three');
  assert.equal(ids(ownOf([c('p1', 4, 1), c('p2', 4, 2)], [c('q', 4, 9), c('r', 2, 1)])), 'p1 p2 r', 'the two you pinned are the two of that cost');
});

test('the place a card takes: the nearest cost, the first of two as near, never one already taken', () => {
  const d = [2, 3, 3, 5].map((cost, k) => ({ id: 'd' + k, cost })), ids = (x) => x.map((c) => c.id).join(' ');
  assert.equal(ids(takePlace(d, { id: 'n', cost: 3 })), 'd0 n d2 d3'); assert.equal(ids(takePlace(d, { id: 'n', cost: 4 })), 'd0 n d2 d3', 'a three and a five are as near: the first'); assert.equal(ids(takePlace(takePlace(d, { id: 'n', cost: 3 }), { id: 'm', cost: 3 })), 'd0 n m d3'); assert.equal(ids(takePlace(d, { id: 'n', cost: 9 })), 'd0 d1 d2 n');
});

test('a card of the drop you hold is never dealt as well', () => {
  const six = pool.filter((c) => c.cost === 6).slice(0, 4); for (let s = 0; s < 20; s++) { const d = dealDecks('h' + s, pool, { mine: six }).decks; assert.equal(new Set(d.flat().map((c) => c.id)).size, 24); assert.ok(d[1].every((c) => !six.some((m) => m.id === c.id))); }
});

test('a guest a side takes a place the same way, and the edge deals the other side the strongest of each cost', () => {
  const g = (id, cost) => ({ id, gate: 1, cost }), d = dealDecks('g', pool, { guests: [g('you', 3), g('foe', 6)] }).decks;
  assert.deepEqual(d.map((x) => x.filter((c) => c.guest).map((c) => c.id)), [['you'], ['foe']]); assert.deepEqual(d.map((x) => x.length), [12, 12]); assert.deepEqual(costs(d[0]), costs(d[1]));
  assert.equal(dealDecks('g', pool, { guests: [null, g('foe', 6)] }).decks[0].filter((c) => c.guest).length, 0);
  const plain = dealDecks('g', pool).decks, edge = dealDecks('g', pool, { edge: true }).decks, sum = (x) => x.reduce((s, c) => s + c.gate, 0);
  assert.deepEqual(edge[0], plain[0], 'your side is dealt the same'); assert.ok(sum(edge[1]) > sum(plain[1]));
  for (let c = 1; c <= 6; c++) { const left = pool.filter((x) => x.cost === c && !edge[0].some((y) => y.id === x.id)).sort((a, b) => b.gate - a.gate).slice(0, 2).map((x) => x.id); assert.deepEqual(edge[1].filter((x) => x.cost === c).map((x) => x.id).sort(), left.sort()); }
  const flat = Array.from({ length: 48 }, (_, k) => ({ id: id(47 - k), domain: 'toy-a', gate: 5, cost: Math.floor(k / 8) + 1 })), tie = dealDecks('g', flat, { edge: true }).decks;
  for (let c = 1; c <= 6; c++) { const left = flat.filter((x) => x.cost === c && !tie[0].some((y) => y.id === x.id)).map((x) => x.id).sort().slice(0, 2); assert.deepEqual(tie[1].filter((x) => x.cost === c).map((x) => x.id).sort(), left); }
});

test('a business with too few cards of a cost deals no match, and says which', () => {
  const thin = pool.filter((c) => c.cost !== 4 || c.id === pool.find((x) => x.cost === 4).id); assert.equal(dealDecks('t', thin).why, 'this business has only 1 cards that cost 4: a match deals 4');
  const four = pool.filter((c) => c.cost !== 2).concat(pool.filter((c) => c.cost === 2).slice(0, 4)); assert.equal(dealDecks('t', four).ok, true, 'four of a cost are enough');
  for (const bad of [null, undefined, 4, {}]) assert.equal(dealDecks('t', bad).why, 'decks are dealt from a business’s cards'); assert.equal(dealDecks('t', []).ok, false);
});
