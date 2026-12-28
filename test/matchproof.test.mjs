// matchproof.test.mjs — a finished match as a short signed file: played again from its setup and moves it ends the same, a
// changed file fails its signature, and a false result signed by its own player fails when it is played.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KIND, MOST, MINDS, playThrough, sealMatch, shapeOk, needs, rerunMatch } from '../src/matchproof.mjs';
import { canonical } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';
import { key, toy, toyDrop, memory } from './helpers.mjs';

const ground = toy({ n: 1200, departments: ['a', 'b', 'c'], seed: 5 }), drop = toyDrop(ground, { n: 30 }), book = { grow: memory(), drop, bar: 500000, grounds: { [ground.id]: ground } }, me = await key('player');
const setup = { set: 'toy', data: [ground.id, null, null], words: 'proof', level: 'regular', edge: false, mine: [{ id: '00000000000000a1', recipes: [drop[0].recipe, drop[1].recipe], bar: 500000 }], guests: [null, null] }, end = { do: 'end' }, acts = [{ do: 'keep', swap: [] }, end, end, end, end, end, end];
const P = playThrough(setup, acts, book); assert.equal(P.ok, true, P.why); const { receipt } = await sealMatch(me, setup, acts, P.result), copy = (over = {}) => ({ ...JSON.parse(JSON.stringify(receipt)), ...over });
const reseal = async (over) => { const r = copy(over); return (await sealMatch(me, r.setup, r.acts, r.result)).receipt; };

test('played through, a match ends with a result; the first move that cannot be made is named', () => {
  assert.equal(P.table.state.phase, 'over'); assert.ok(P.events.some((e) => e.e === 'over')); assert.deepEqual(Object.keys(P.result).sort(), ['lanes', 'margin', 'won']);
  assert.match(playThrough(setup, [acts[0], { do: 'play', card: 'nobody', lane: 0 }], book).why, /^move 2 cannot be made: that card is not in the hand/); assert.equal(playThrough({ ...setup, set: 'shop' }, acts, book).why, 'the records of this business are not open here');
});

test('a receipt is short, signed, and holds the setup, the moves and the result, and no row of anybody’s records', async () => {
  assert.deepEqual(Object.keys(receipt).sort(), ['acts', 'by', 'kind', 'result', 'setup', 'sig']); assert.equal(receipt.kind, KIND); assert.equal(receipt.by, me.pub); assert.deepEqual(await shapeOk(receipt), { ok: true }); assert.ok(canonical(receipt).length < 2000); assert.deepEqual(needs(receipt), [ground.id]);
  assert.equal((await sealMatch(null, setup, acts, P.result)).why, 'a match is signed by the player who played it'); assert.equal((await sealMatch({}, setup, acts, P.result)).ok, false);
  for (const bad of [[{ ...setup, extra: 1 }, acts, P.result], [setup, 'x', P.result], [setup, acts, null], [null, acts, P.result]]) assert.equal((await sealMatch(me, ...bad)).why, 'only a finished match has a receipt');
});

test('a card in a receipt is known by its sixteen letters, and a deal brings no more minds than cards can hold', async () => {
  const card = setup.mine[0], dealt = async (mine, guests = [null, null]) => shapeOk(await reseal({ setup: { ...setup, mine, guests } })), NOT = 'this match was dealt with something that is not a card';
  for (const id of ['mine', '00000000000000A1', '00000000000000a', '00000000000000a1a', '\x22]', 1234567890123456, null]) { assert.equal((await dealt([{ ...card, id }])).why, NOT, String(id)); assert.equal((await dealt([], [null, { ...card, id }])).why, NOT, String(id)); }
  assert.equal(MINDS, 280); const many = (n) => ({ ...card, recipes: Array(n).fill('x') }); assert.deepEqual(await dealt([many(200)], [many(80), null]), { ok: true }); assert.equal((await dealt([many(200)], [many(80), many(1)])).why, NOT); assert.deepEqual(await dealt([]), { ok: true });
});

test('re-run anywhere, the very same match comes out', async () => {
  const r = await rerunMatch(copy(), book); assert.equal(r.ok, true, r.why); assert.deepEqual(r.result, receipt.result); assert.deepEqual(r.events, P.events);
});

test('a changed file fails its signature; a false result, signed, fails when it is played', async () => {
  assert.match((await rerunMatch(copy({ result: { ...receipt.result, margin: 1 } }), book)).why, /changed after it was signed/); assert.match((await shapeOk(copy({ by: (await key('eve')).pub }))).why, /changed after it was signed/); assert.match((await shapeOk(copy({ sig: 'ab'.repeat(64) }))).why, /changed after it was signed/);
  const lie = await reseal({ result: { ...receipt.result, margin: 1 } }); assert.deepEqual(await shapeOk(lie), { ok: true }); assert.equal((await rerunMatch(lie, book)).why, 'played again here, it does not end as the receipt says');
  const cut = await reseal({ acts: acts.slice(0, 5) }); assert.equal((await rerunMatch(cut, book)).why, 'played again here, it does not end as the receipt says'); assert.match((await rerunMatch(await reseal({ acts: [end] }), book)).why, /^it does not play again here: move 1 cannot be made/); assert.match((await rerunMatch(copy(), { ...book, grounds: {} })).why, /not open here/);
});

test('a file that is not a match is refused by name, never thrown', async () => {
  for (const bad of [null, undefined, 4, [], {}, copy({ kind: 'duel' }), copy({ more: 1 })]) assert.equal((await shapeOk(bad)).why, 'this file is not a Kardlings match'); assert.equal((await rerunMatch(null, book)).ok, false);
  assert.equal((await shapeOk(copy({ setup: { ...setup, level: 'god' } }))).why, 'this match does not say how it was laid out'); assert.equal((await shapeOk(copy({ setup: { level: 'regular' } }))).why, 'this match does not say how it was laid out'); assert.equal((await shapeOk(copy({ setup: null }))).ok, false);
  assert.match((await shapeOk(copy({ acts: Array(MOST + 1).fill(end) }))).why, /at most 80 moves/); assert.match((await shapeOk(copy({ acts: 'x' }))).why, /at most 80 moves/); assert.deepEqual(await shapeOk(await reseal({ acts: Array(MOST).fill(end) })), { ok: true }, 'exactly the most is a match'); assert.equal((await shapeOk(copy({ by: 5 }))).ok, false);
});
