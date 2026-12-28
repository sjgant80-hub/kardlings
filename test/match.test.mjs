// match.test.mjs — the turn machine: a mulligan once a side, a card for its cost into a lane with room, trades that break
// the weaker side's rules, six turns, two lanes to win; every refusal in words, and no state ever changed in place.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TURNS, SLOTS, OPEN, HAND, begin, step, resultOf, better, viewOf, open } from '../src/match.mjs';
import { COIN } from '../src/lane.mjs';

const ids = (p, n = 12) => Array.from({ length: n }, (_, k) => p + k), decks = [ids('a'), ids('b')], each = (v) => Object.fromEntries(decks.flat().map((id) => [id, v]));
/** a judge that counts rules: a lane is worth a thousand a rule left, and trades go as the test says */
const judge = (hits = () => [0, 0]) => ({ power: (lane, units) => COIN + units.reduce((s, u) => s + u.kept * 1000, 0), trade: (...at) => ({ calls: [[true, false]], hits: hits(...at) }) });
const J = judge(), go = (s, ...list) => list.reduce((x, a) => { const r = step(x, a, J); assert.equal(r.ok, true, r.why); return r.state; }, s);
const fresh = (over = {}) => begin({ decks, cost: each(1), hearts: each(3), ...over }).state, keep = [{ do: 'keep', by: 0, swap: [] }, { do: 'keep', by: 1, swap: [] }];
const freeze = (x) => { Object.values(x).forEach((v) => v && typeof v === 'object' && freeze(v)); return Object.freeze(x); };

test('a match begins with four cards a side, empty lanes at a coin toss, and nobody’s turn yet', () => {
  assert.deepEqual([TURNS, SLOTS, OPEN, HAND], [6, 3, 4, 7]);
  const s = fresh();
  assert.deepEqual(s.hands, [['a0', 'a1', 'a2', 'a3'], ['b0', 'b1', 'b2', 'b3']]); assert.deepEqual(s.decks.map((d) => d.length), [8, 8]);
  assert.deepEqual(s.lanes, Array(3).fill({ sides: [[], []], power: [COIN, COIN] })); assert.deepEqual([s.phase, s.turn, s.energy, s.kept, s.fallen, s.result], ['keep', 0, [0, 0], [false, false], [], null]);
});

test('a match that cannot be is refused by name', () => {
  const ok = { decks, cost: each(1), hearts: each(1) }, why = (x) => { const r = begin(x); assert.equal(r.ok, false); return r.why; };
  assert.equal(begin(ok).ok, true);
  for (const bad of [null, undefined, 3, [], {}, { ...ok, decks: [ids('a')] }, { ...ok, decks: [ids('a'), 'b'] }, { ...ok, decks: 'ab' }]) assert.equal(why(bad), 'a match has two decks');
  assert.equal(why({ ...ok, decks: [ids('a'), ids('a')] }), 'a card is in one deck, once');
  assert.match(why({ ...ok, cost: null }), /every card’s cost and hearts/); assert.match(why({ ...ok, hearts: 4 }), /every card’s cost and hearts/);
  assert.equal(begin({ ...ok, decks: [ids('a', 10), ids('b', 10)] }).ok, true); assert.equal(why({ ...ok, decks: [ids('a', 9), ids('b')] }), 'a deck holds at least 10 cards');
  for (const [k, v] of [['cost', 0], ['cost', 1.5], ['cost', undefined], ['hearts', 0], ['hearts', '2']]) assert.match(why({ ...ok, [k]: { ...ok[k], b11: v } }), /a cost and hearts of at least 1/);
});

test('the mulligan: swapped cards go under the deck, the next ones take their places, once a side; then turn 1 begins', () => {
  const s = fresh(), r = step(s, { do: 'keep', by: 0, swap: ['a1', 'a3'] }, J);
  assert.deepEqual(r.state.hands[0], ['a0', 'a4', 'a2', 'a5']); assert.deepEqual(r.state.decks[0], ['a6', 'a7', 'a8', 'a9', 'a10', 'a11', 'a1', 'a3']); assert.deepEqual(r.events, [{ e: 'keep', by: 0, out: ['a1', 'a3'], in: ['a4', 'a5'] }]);
  assert.deepEqual([r.state.phase, r.state.turn], ['keep', 0]);
  assert.equal(step(r.state, { do: 'keep', by: 0, swap: [] }, J).why, 'the opening hand is looked at once');
  for (const swap of [['a1', 'a1'], ['b1'], ['a9'], [null]]) assert.equal(step(s, { do: 'keep', by: 0, swap }, J).why, 'only cards in the hand can be swapped');
  const t = step(r.state, { do: 'keep', by: 1 }, J); assert.deepEqual(t.events.slice(1), [{ e: 'turn', turn: 1 }, { e: 'draw', by: 0, card: 'a6' }, { e: 'draw', by: 1, card: 'b4' }]);
  assert.deepEqual([t.state.phase, t.state.turn, t.state.energy], ['play', 1, [1, 1]]); assert.equal(step(t.state, { do: 'keep', by: 1, swap: [] }, J).ok, false);
});

test('a play costs its energy, takes the next place in its lane, and the lane is measured there and then', () => {
  let s = go(fresh({ cost: { ...each(1), a1: 2 } }), ...keep);
  assert.equal(step(s, { do: 'play', by: 0, card: 'a1', lane: 0 }, J).why, 'it costs 2 and 1 energy is left');
  const r = step(s, { do: 'play', by: 0, card: 'a2', lane: 2 }, J);
  assert.deepEqual(r.events, [{ e: 'play', by: 0, card: 'a2', lane: 2, slot: 0, was: COIN, power: COIN + 3000 }]); assert.deepEqual(r.state.lanes[2], { sides: [[{ id: 'a2', kept: 3 }], []], power: [COIN + 3000, COIN] });
  assert.deepEqual(r.state.hands[0], ['a0', 'a1', 'a3', 'a4']); assert.deepEqual(r.state.energy, [0, 1]);
  assert.equal(step(r.state, { do: 'play', by: 0, card: 'a2', lane: 1 }, J).why, 'that card is not in the hand'); assert.equal(step(s, { do: 'play', by: 0, card: 'b0', lane: 1 }, J).why, 'that card is not in the hand');
  assert.equal(step(s, { do: 'play', by: 0, card: 'a0', lane: 3 }, J).why, 'there are 3 lanes'); assert.equal(step(fresh(), { do: 'play', by: 0, card: 'a0', lane: 0 }, J).why, 'cards are played in a turn');
  s = go(s, { do: 'play', by: 1, card: 'b0', lane: 1 }); assert.deepEqual(s.lanes[1].sides, [[], [{ id: 'b0', kept: 3 }]]);
});

test('a lane takes three cards a side, and a turn gives as much energy as its number', () => {
  let s = go(fresh(), ...keep, { do: 'clash' }, { do: 'clash' }, { do: 'clash' }); assert.deepEqual([s.turn, s.energy], [4, [4, 4]]);
  s = go(s, ...['a0', 'a1', 'a2'].map((card) => ({ do: 'play', by: 0, card, lane: 0 })));
  assert.equal(step(s, { do: 'play', by: 0, card: 'a3', lane: 0 }, J).why, 'this lane is full: 3 cards a side'); assert.equal(step(s, { do: 'play', by: 0, card: 'a3', lane: 1 }, J).ok, true, 'the last of the energy can be spent');
});

test('the hand holds seven: a card is drawn only when there is room, and only while the deck has one', () => {
  let s = go(fresh(), ...keep), sizes = [s.hands[0].length];
  for (let k = 0; k < 4; k++) { s = go(s, { do: 'clash' }); sizes.push(s.hands[0].length); }
  assert.deepEqual(sizes, [5, 6, 7, 7, 7]); assert.equal(s.decks[0].length, 5, 'a full hand leaves its card on the deck');
  const dry = go({ ...go(fresh(), ...keep), decks: [[], ['b9']] }, { do: 'clash' }); assert.deepEqual([dry.hands[0].length, dry.hands[1].length], [5, 6]);
});

test('a trade breaks as many rules as the pairs a side fell short by, and a card with none left falls', () => {
  const at = [], T = judge((lane, turn, slot, a, b) => { at.push([lane, turn, slot, a.id, b.id]); return slot ? [1, 1] : [4, 2]; });
  let s = go(fresh(), ...keep, { do: 'clash' }); s = go(s, { do: 'play', by: 0, card: 'a0', lane: 1 }, { do: 'play', by: 0, card: 'a1', lane: 1 }, { do: 'play', by: 1, card: 'b0', lane: 1 }, { do: 'play', by: 1, card: 'b1', lane: 1 });
  const r = step(s, { do: 'clash' }, T); assert.deepEqual(at, [[1, 2, 0, 'a0', 'b0'], [1, 2, 1, 'a1', 'b1']]);
  assert.deepEqual(r.events.slice(0, 3), [{ e: 'trade', lane: 1, slot: 0, cards: ['a0', 'b0'], hits: [4, 2], calls: [[true, false]], broke: [0, 2] }, { e: 'trade', lane: 1, slot: 1, cards: ['a1', 'b1'], hits: [1, 1], calls: [[true, false]], broke: [0, 0] }, { e: 'power', by: 1, lane: 1, was: COIN + 6000, power: COIN + 4000 }]);
  assert.deepEqual(r.state.lanes[1].sides, [[{ id: 'a0', kept: 3 }, { id: 'a1', kept: 3 }], [{ id: 'b0', kept: 1 }, { id: 'b1', kept: 3 }]]);
  const q = step(r.state, { do: 'clash' }, judge(() => [0, 8])), fell = q.events.filter((e) => e.e === 'fall'); assert.deepEqual(q.events.find((e) => e.e === 'trade').broke, [3, 0], 'never more rules than it has');
  assert.deepEqual(fell, [{ e: 'fall', by: 0, card: 'a0', lane: 1 }, { e: 'fall', by: 0, card: 'a1', lane: 1 }]); assert.deepEqual(q.state.lanes[1].sides[0], []); assert.equal(q.state.lanes[1].power[0], COIN);
  assert.deepEqual(q.state.fallen, [{ id: 'a0', by: 0, lane: 1, turn: 3 }, { id: 'a1', by: 0, lane: 1, turn: 3 }]);
});

test('a card nobody faces is not hit, on either side', () => {
  let s = go(fresh(), ...keep, { do: 'clash' }); s = go(s, { do: 'play', by: 0, card: 'a0', lane: 0 }, { do: 'play', by: 0, card: 'a1', lane: 0 }, { do: 'play', by: 1, card: 'b0', lane: 0 }, { do: 'play', by: 1, card: 'b1', lane: 2 });
  const r = step(s, { do: 'clash' }, judge(() => [0, 1])); assert.deepEqual(r.events.filter((e) => e.e === 'trade').map((e) => e.cards), [['a0', 'b0']]);
  assert.deepEqual(r.state.lanes[0].sides[0], [{ id: 'a0', kept: 2 }, { id: 'a1', kept: 3 }]); assert.deepEqual(r.state.lanes[2].sides[1], [{ id: 'b1', kept: 3 }]);
});

test('after the sixth turn the match is over: two lanes win it, level lanes go to the points, and level points are a tie', () => {
  let s = go(fresh(), ...keep); s = go(s, { do: 'play', by: 0, card: 'a0', lane: 0 }); for (let k = 0; k < 5; k++) { s = go(s, { do: 'clash' }); assert.equal(s.result, null); }
  const r = step(s, { do: 'clash' }, J); assert.equal(r.state.phase, 'over'); assert.deepEqual(r.state.result, { won: 0, lanes: [0, null, null], margin: 3000 }); assert.deepEqual(r.events.at(-1), { e: 'over', won: 0, lanes: [0, null, null], margin: 3000 });
  assert.equal(r.state.turn, 6); assert.equal(step(r.state, { do: 'clash' }, J).why, 'a turn ends once it has begun'); assert.equal(step(fresh(), { do: 'clash' }, J).ok, false);
  const L = (...p) => p.map((power) => ({ power }));
  assert.deepEqual(resultOf(L([9, 1], [1, 2], [1, 2])), { won: 1, lanes: [0, 1, 1], margin: 6 }, 'two lanes beat a bigger total'); assert.deepEqual(resultOf(L([9, 1], [1, 2], [2, 2])), { won: 0, lanes: [0, 1, null], margin: 7 });
  assert.deepEqual(resultOf(L([1, 9], [2, 1], [2, 2])).won, 1); assert.deepEqual(resultOf(L([2, 1], [1, 2], [2, 2])), { won: null, lanes: [0, 1, null], margin: 0 });
});

test('a seat sees its own hand and both boards, and only how many cards the other holds', () => {
  let s = go(fresh(), ...keep, { do: 'play', by: 1, card: 'b0', lane: 2 }); const v = viewOf(s, 1);
  assert.deepEqual([v.turn, v.energy, v.hand, v.theirs], [1, 0, ['b1', 'b2', 'b3', 'b4'], 5]); assert.deepEqual(v.lanes[2], { mine: [{ id: 'b0', kept: 3 }], foe: [], power: [COIN + 3000, COIN], room: 2 });
  assert.ok(!JSON.stringify({ ...v, cost: 0 }).includes('a0'), 'the other hand is not in what a seat sees'); assert.deepEqual(viewOf(s, 0).lanes[2], { mine: [], foe: [{ id: 'b0', kept: 3 }], power: [COIN, COIN + 3000], room: 3 });
  assert.deepEqual(open(v), []); const w = { hand: ['x', 'y'], cost: { x: 2, y: 3 }, energy: 2, lanes: [{ room: 1 }, { room: 0 }, { room: 2 }] }; assert.deepEqual(open(w), [{ card: 'x', lane: 0 }, { card: 'x', lane: 2 }]);
});

test('no act changes the state it was given, and junk is refused in words, never thrown', () => {
  const s = freeze(go(fresh(), ...keep)); for (const a of [{ do: 'play', by: 0, card: 'a0', lane: 0 }, { do: 'clash' }]) assert.equal(step(s, a, J).ok, true); assert.equal(step(freeze(fresh()), { do: 'keep', by: 0, swap: ['a0'] }, J).ok, true);
  const junk = [null, undefined, 0, 'clash', [], {}, { do: 'toString' }, { do: 'fly' }, { do: '__proto__' }]; for (const a of junk) assert.equal(step(s, a, J).why, 'that is not a move');
  for (const x of [null, undefined, [], 7]) assert.equal(step(x, { do: 'clash' }, J).why, 'that is not a move');
  for (const by of [2, -1, undefined, '0']) for (const what of ['keep', 'play']) assert.equal(step(s, { do: what, by, card: 'a0', lane: 0 }, J).why, 'a move is made by side 0 or side 1');
  assert.equal(step({ phase: 'play' }, { do: 'clash' }, J).why, 'that state cannot be played'); assert.equal(step(s, { do: 'play', by: 0, card: 'a0', lane: 0 }, null).why, 'that state cannot be played');
});

test('two results of one deal: a win beats a level match beats a loss, and then the wider margin counts', () => {
  const r = (won, margin) => ({ won, lanes: [], margin }); assert.equal(better(r(0, -5), r(null, 0)), 1); assert.equal(better(r(null, 0), r(1, 9000)), 1); assert.equal(better(r(1, 9000), r(0, 1)), -1);
  assert.equal(better(r(0, 7), r(0, 6)), 1); assert.equal(better(r(1, -7), r(1, -6)), -1); assert.equal(better(r(0, 6), r(0, 6)), 0); assert.equal(better({}, {}), 0); assert.equal(better(null, r(0, 1)), 0);
});
