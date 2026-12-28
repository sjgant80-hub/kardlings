// table.test.mjs — a short setup lays out the same table anywhere: every number measured, every cost read off the drop;
// you move, the foe answers by its level's rule, and it settled its turn before you played yours.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { YOU, FOE, mindsOf, numberOf, layOut, peek, move } from '../src/table.mjs';
import { dealLanes, fighterOf, judgeOf } from '../src/lane.mjs';
import { viewOf as seat } from '../src/match.mjs';
import { poolOf, costOf } from '../src/deck.mjs';
import { plan, swaps } from '../src/foe.mjs';
import { organOf } from '../src/mind.mjs';
import { viewOf } from '../src/data.mjs';
import { oof } from '../src/mesh.mjs';
import { toy, toyDrop, memory } from './helpers.mjs';

const ground = toy({ n: 1200, departments: ['a', 'b', 'c'], seed: 5 }), mineOwn = { ...toy({ n: 400, departments: ['a'], seed: 8 }), id: 'own:1' }, drop = toyDrop(ground, { n: 36 }), other = { ...toy({ n: 400, departments: ['a', 'b'], seed: 9 }), id: 'toy:other' };
const card = (line, id = line.card) => ({ id, recipes: [line.recipe], bar: 500000 }), pool = poolOf(drop, 'toy'), line = (dept, k = 0) => drop.filter((c) => c.domain === 'toy-' + dept)[k];
const grow = memory(), book = (over = {}) => ({ grow, drop, bar: 500000, grounds: { [ground.id]: ground, [mineOwn.id]: mineOwn, [other.id]: other }, ...over });
const setup = (over = {}) => ({ set: 'toy', data: [ground.id, null, null], words: 'w1', level: 'sharp', edge: false, mine: [], guests: [null, null], ...over });
const T = layOut(setup(), { ...book(), grow: undefined }); assert.equal(T.ok, true, T.why);
const go = (t, ...acts) => acts.reduce((x, a) => { const r = move(x, a); assert.equal(r.ok, true, r.why); return r.table; }, t);

test('laid out: twelve cards a side, each with its measured number, its cost and its rules; the same setup, the same table', () => {
  const ids = [...T.state.hands, ...T.state.decks].flat(); assert.equal(new Set(ids).size, 24); assert.deepEqual(Object.keys(T.cards).sort(), [...ids].sort());
  for (const id of ids) { const c = T.cards[id], d = drop.find((x) => x.card === id), o = organOf(d.recipe, viewOf(ground, d.domain), 0.5); assert.equal(c.gate, d.gate); assert.equal(c.cost, pool.find((x) => x.id === id).cost); assert.equal(c.hearts, o.body.rules.length); assert.deepEqual(c.depts, [d.domain]); assert.equal(c.on, 0); assert.equal(c.rules, c.f.rules); }
  const again = layOut(setup(), book()); assert.deepEqual([again.state, again.cards], [T.state, T.cards]); assert.notDeepEqual(layOut(setup({ words: 'w2' }), book()).state.hands, T.state.hands);
  assert.deepEqual(T.grounds[0].deal, dealLanes(ground, 'w1')); assert.deepEqual(T.grounds.slice(1), [null, null]); assert.deepEqual(T.plan, []); assert.deepEqual([YOU, FOE], [0, 1]); assert.deepEqual(T.state.cost[ids[0]], T.cards[ids[0]].cost); assert.deepEqual(T.state.hearts[ids[0]], T.cards[ids[0]].hearts);
});

test('a card’s minds: the recipes that clear its bar here; several departments are measured joined, out of fold', () => {
  const two = { recipes: [line('a').recipe, line('b').recipe], bar: 500000 }, organs = mindsOf(two, ground); assert.deepEqual(organs.map((o) => o.domain), ['toy-a', 'toy-b']); assert.equal(numberOf(organs.slice(0, 1), ground), line('a').gate);
  const rows = [1, 0].flatMap((v) => ground.ds.gateRows.filter((i) => ground.ds.y[i] === v)), col = (o) => rows.map((i) => o.body.rules.reduce((s, r) => s + ((r.op === '>' ? ground.ds.cols[r.feat][i] > r.v : ground.ds.cols[r.feat][i] <= r.v) ? r.w : 0), 0));
  assert.equal(numberOf(organs, ground), Math.round(oof(organs.map(col), rows.map((i) => ground.ds.y[i])) * 1e6)); assert.ok(numberOf(organs, ground) > line('a').gate);
  assert.deepEqual(mindsOf({ ...two, bar: 990000 }, ground), [], 'a mind under its own bar does not answer'); assert.equal(mindsOf({ recipes: ['nonsense', line('a').recipe], bar: 500000 }, ground).length, 1); assert.deepEqual(mindsOf({ recipes: ['x'], bar: 1 }, ground), []);
  for (const bad of [null, {}, { recipes: 'x' }, 4]) assert.deepEqual(mindsOf(bad, ground), []); let asked = null; mindsOf({ recipes: [line('a').recipe], bar: 612345 }, ground, (r, v, bar) => { asked = [r, v.name, bar]; return { ok: false }; }); assert.deepEqual(asked, [line('a').recipe, 'toy-a', 0.612345]);
});

test('however rare one answer is, a card of two minds has a number: each fold holds some of both', () => {
  const minds = mindsOf({ recipes: [line('a').recipe, line('b').recipe], bar: 1 }, ground), yes = ground.ds.gateRows.filter((i) => ground.ds.y[i]), no = ground.ds.gateRows.filter((i) => !ground.ds.y[i]);
  for (const at of [[0, 4], [1, 9], [2, 3], [0, 40]]) { const rows = no.slice(0, 41); at.forEach((k, n) => rows.splice(k, 0, yes[n])); const n = numberOf(minds, { ...ground, ds: { ...ground.ds, gateRows: rows } }); assert.ok(Number.isInteger(n) && n >= 0 && n <= 1000000, 'two of forty-three, at ' + at + ': ' + n); }
  assert.equal(numberOf(minds, { ...ground, ds: { ...ground.ds, gateRows: [...yes.slice(0, 30), ...no.slice(0, 30)] } }), numberOf(minds, { ...ground, ds: { ...ground.ds, gateRows: yes.slice(0, 30).flatMap((i, k) => [no[k], i]) } }), 'the order the rows came in changes nothing');
  assert.equal(numberOf([], ground), null, 'no mind, no number'); assert.equal(numberOf(minds, { ...ground, ds: { ...ground.ds, gateRows: no } }), null, 'one answer only, no number');
  const lost = { ...ground, ds: { ...ground.ds, gateRows: no } }; assert.equal(layOut(setup({ data: [ground.id, mineOwn.id, null], guests: [{ id: 'pair', recipes: [line('a').recipe, line('b').recipe], bar: 1 }, null] }), book({ grounds: { [ground.id]: ground, [mineOwn.id]: lost }, grow: (r, v, b) => organOf(r, viewOf(ground, v.name), b) })).why, 'pair cannot be measured on these records');
});

test('your card is measured, costed among the drop and dealt to you; its table gives it every rule of its whole mind', () => {
  const mine = [{ id: 'fused', recipes: [line('a', 1).recipe, line('b', 1).recipe, line('c', 1).recipe], bar: 500000 }], t = layOut(setup({ mine }), book()); assert.equal(t.ok, true, t.why); const c = t.cards.fused; assert.deepEqual(c.depts, ['toy-a', 'toy-b', 'toy-c']); assert.equal(c.cost, costOf(c.gate, pool.map((x) => x.gate)));
  assert.ok([...t.state.hands[0], ...t.state.decks[0]].includes('fused')); const f = fighterOf(mindsOf(mine[0], ground), ground, t.grounds[0].deal.school); assert.deepEqual(c.rules, f.rules); assert.equal(c.hearts, f.hearts); assert.equal(c.gate, numberOf(mindsOf(mine[0], ground), ground));
});

test('a guest a side answers its own records, costed among the whole drop', () => {
  const own = toyDrop(mineOwn, { n: 1 })[0], theirs = toyDrop(other, { n: 1 })[0], t = layOut(setup({ data: [ground.id, mineOwn.id, other.id], guests: [card(own, 'mine'), card(theirs, 'theirs')] }), book()); assert.equal(t.ok, true, t.why);
  assert.deepEqual([t.cards.mine.on, t.cards.theirs.on], [1, 2]); assert.equal(t.cards.mine.gate, own.gate); assert.equal(t.cards.mine.cost, costOf(own.gate, drop.map((c) => c.gate))); assert.ok([...t.state.hands[0], ...t.state.decks[0]].includes('mine') && [...t.state.hands[1], ...t.state.decks[1]].includes('theirs'));
  assert.deepEqual(t.grounds[1].deal, dealLanes(mineOwn, 'w1')); assert.deepEqual(t.cards.mine.rules, fighterOf(mindsOf(card(own), mineOwn), mineOwn, t.grounds[1].deal.school).rules);
  assert.match(layOut(setup({ guests: [card(own, 'mine'), null] }), book()).why, /a guest’s own records are not open here/); assert.match(layOut(setup({ data: [ground.id, null, 'own:gone'], guests: [null, card(own, 'mine')] }), book()).why, /a guest’s own records are not open here/); assert.equal(layOut(setup({ data: [ground.id, mineOwn.id, null], guests: [card(own, 'mine'), null] }), book()).ok, true);
});

test('a match that cannot be laid out is refused in words', () => {
  assert.equal(layOut(setup({ data: ['toy:gone', null, null] }), book()).why, 'the records of this business are not open here'); assert.equal(layOut(setup({ set: 'shop' }), book()).why, 'the records of this business are not open here');
  assert.equal(layOut(setup({ mine: [{ id: 'dud', recipes: [line('a').recipe], bar: 999999 }] }), book()).why, 'dud has no live mind on these records'); assert.match(layOut(setup(), book({ drop: drop.slice(0, 5) })).why, /a match deals 4/);
  const thin = { ...ground, ds: { ...ground.ds, gateRows: ground.ds.gateRows.filter((i) => !ground.ds.y[i]) } }; assert.match(layOut(setup(), book({ grounds: { [ground.id]: thin }, grow: (r, v, b) => organOf(r, viewOf(ground, v.name), b) })).why, /a lane needs at least 2 of each/);
  for (const bad of [null, undefined, {}, 5, { data: 3 }]) assert.equal(layOut(bad, book()).why, 'that is not a match that can be laid out'); assert.equal(layOut(setup(), null).ok, false);
  const flat = layOut(setup(), book({ grow: (r, v, b) => { const o = organOf(r, v, b); return { ...o, body: { rules: [] } }; } })); assert.match(flat.why, /does not play/);
});

test('it is grown by whoever is asked to: the book’s own grower is used for every mind', () => {
  let n = 0; const t = layOut(setup(), book({ grow: (...a) => { n++; return organOf(...a); } })); assert.equal(t.ok, true); assert.equal(n, 24);
});

test('your keep is answered by the foe’s, turn 1 begins, and the foe has settled its turn from its own seat', () => {
  const r = move(T, { do: 'keep', swap: [T.state.hands[0][0]] }); assert.equal(r.ok, true, r.why); const keeps = r.events.filter((e) => e.e === 'keep'); assert.deepEqual(keeps.map((e) => e.by), [0, 1]); assert.deepEqual(keeps[1].out, swaps(seat(T.state, 1), 'sharp')); assert.equal(r.table.state.turn, 1);
  const J = judgeOf(r.table.grounds, r.table.cards, 'w1'), want = plan(seat(r.table.state, 1), 'sharp', 'w1', (lane, units, c) => J.power(lane, [...units.map((u) => ({ id: u.id, kept: Math.min(u.kept, r.table.cards[u.id].hearts) })), { id: c, kept: r.table.cards[c].hearts }])); assert.deepEqual(r.table.plan, want);
  assert.equal(move(r.table, { do: 'keep', swap: [] }).ok, false); assert.equal(T.state.phase, 'keep', 'the table it was given is as it was');
});

test('the preview under a card is the number the lane reads when it lands', () => {
  let t = go(T, { do: 'keep', swap: [] }, { do: 'end' }, { do: 'end' }); let seen = 0;
  for (const c of t.state.hands[0].filter((x) => t.cards[x].cost <= 3)) for (const lane of [0, 1, 2]) { const says = peek(t, YOU, lane, c), r = move(t, { do: 'play', card: c, lane }); assert.equal(r.ok, true); assert.equal(r.events[0].power, says); seen++; } assert.ok(seen >= 3);
});

test('you end the turn: the foe’s settled cards land first, then the lanes clash, then it settles the next', () => {
  let t = go(T, { do: 'keep', swap: [] }); for (let k = 1; k <= 6; k++) {
    const planned = t.plan, r = move(t, { do: 'end' }); assert.equal(r.ok, true, r.why); const plays = r.events.filter((e) => e.e === 'play'); assert.deepEqual(plays.map((e) => ({ card: e.card, lane: e.lane })), planned); assert.ok(plays.every((e) => e.by === FOE));
    const last = r.events.findLastIndex((e) => e.e === 'play'), clash = r.events.findIndex((e) => ['trade', 'turn', 'over'].includes(e.e)); assert.ok(last < clash); t = r.table; }
  assert.equal(t.state.phase, 'over'); assert.deepEqual(t.plan, []); assert.equal(move(t, { do: 'end' }).ok, false); assert.ok(t.state.lanes.some((l) => l.sides[1].length));
});

test('what you play cannot change what the foe already settled', () => {
  const t = go(T, { do: 'keep', swap: [] }), c = t.state.hands[0].find((x) => t.cards[x].cost === 1), p = move(t, { do: 'play', card: c, lane: 0 }); assert.equal(p.ok, true); assert.equal(p.table.plan, t.plan);
});

test('a hurt card is weighed with the rules it has left when the foe settles', () => {
  let t = go(T, { do: 'keep', swap: [] }, { do: 'end' }); const l = t.state.lanes.findIndex((x) => x.sides[1].length); assert.ok(l >= 0); const u = t.state.lanes[l].sides[1][0]; const hurt = structuredClone(t.state); hurt.lanes[l].sides[1][0].kept = 1; hurt.lanes[l].power[1] = 0;
  const asked = [], spy = { ...t, state: hurt, judge: { ...t.judge, power: (lane, units) => { asked.push([lane, units.map((x) => ({ ...x }))]); return t.judge.power(lane, units); } } }; move(spy, { do: 'end' }); assert.ok(asked.some(([lane, units]) => lane === l && units.some((x) => x.id === u.id && x.kept === 1)));
  assert.ok(asked.every(([, units]) => units.every((x) => Number.isInteger(x.kept) && x.kept >= 1 && x.kept <= t.cards[x.id].hearts)));
});

test('junk is refused in words, never thrown', () => {
  for (const a of [null, undefined, 4, {}, { do: 'valueOf' }, { do: 'clash' }]) assert.equal(move(T, a).why, 'that is not a move'); for (const t of [null, undefined, 7]) assert.equal(move(t, { do: 'end' }).why, 'that is not a move'); assert.equal(move({}, { do: 'end' }).why, 'that table cannot be played'); assert.equal(move(T, { do: 'play', card: 'x', lane: 0 }).ok, false);
});
