// runproof.test.mjs — a whole campaign run as one signed file: made again step by step it ends on the same score, and a
// step that did not happen, a match that is not that stop's, or a strike that scores something else is named.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KIND, FIELDS, STEPS, matchAct, sealRun, runOk, rerunRun } from '../src/runproof.mjs';
import { beginRun, advance, placeOf, dealOf, levelOf } from '../src/run.mjs';
import { key } from './helpers.mjs';

const BOSS = { set: 'toy', best: 800000, bar: 810000 }, pool = Array.from({ length: 60 }, (_, k) => ({ id: 'c' + k, domain: 'toy-' + 'abcd'[k % 4], gate: 600000 + k * 1000, cost: 1 + Math.floor(k / 10) })), me = await key('player'), eve = await key('eve');
const WON = { won: 0, lanes: [0, 1, 0], margin: 52400 }, LOST = { won: 1, lanes: [1, 1, 0], margin: -9000 }, LEVEL = { won: null, lanes: [0, 1, null], margin: 0 };
/** a run played through on made-up matches: each proof names its stop, and the book below hands back what it held */
/** loses: which of its matches it loses, counted from the first; strikes: what its party scores at the boss. → { story, END, book } */
function tell(words, loses, strikes) {
  const kept = new Map(), story = { words, set: 'toy', out: ['x1'], acts: [], proofs: [], strikes: [] }; let at = beginRun(words, BOSS), n = 0;
  const step = (act) => { const r = advance(at, act, pool); assert.equal(r.ok, true, r.why); story.acts.push(act); at = r.run; };
  const fight = (result, top = 700000) => { const deal = dealOf(at); kept.set(deal, { ok: true, result, top }); story.proofs.push({ by: me.pub, setup: { words: deal, set: 'toy', edge: false, level: levelOf(placeOf(at).level, at.tries) } }); step(matchAct(result, top)); };
  while (at.phase !== 'boss') { if (at.phase === 'map') step({ do: 'go', to: 0 }); else if (at.phase === 'forge') step({ do: 'forge' }); else if (at.phase === 'offer') step({ do: 'pick', card: at.offer[0] }); else fight(loses.includes(n++) ? LOST : WON); }
  for (const gate of strikes) { story.strikes.push({ clear: { gate } }); step({ do: 'strike', gate }); }
  return { story, END: at, book: { boss: BOSS, pool, match: async (p) => kept.get(p.setup.words) || { ok: false, why: 'nobody played that' }, strike: async (s) => ({ ok: true, gate: s.clear.gate }) } };
}
const { story, END, book } = tell('p', [0], [790000, 812000]);
const { file } = await sealRun(me, story), copy = (over = {}) => ({ ...JSON.parse(JSON.stringify(file)), ...over }), reseal = async (over) => (await sealRun(me, copy(over))).file, why = async (over, b = book) => { const r = await rerunRun(await reseal(over), b); assert.equal(r.ok, false); return r.why; };
const N = story.acts.findIndex((a) => a.do === 'match'), S = story.acts.findIndex((a) => a.do === 'strike');

test('what a match is to a run: won only when it is yours, and the lanes you held', () => {
  assert.deepEqual(matchAct(WON, 5), { do: 'match', won: true, lanes: 2, margin: 52400, top: 5 }); assert.deepEqual(matchAct(LOST, 6), { do: 'match', won: false, lanes: 1, margin: -9000, top: 6 }); assert.equal(matchAct(LEVEL, 7).won, false); assert.equal(matchAct(LEVEL, 7).lanes, 1);
});

test('played again from its file, a run ends exactly where it ended, and says how much was played', async () => {
  const r = await rerunRun(copy(), book); assert.equal(r.ok, true, r.why); assert.deepEqual(r.run, END); assert.deepEqual([r.run.phase, r.run.crowned, r.run.hearts], ['won', true, 1]); assert.deepEqual([r.matches, r.strikes], [story.proofs.length, 2]); assert.ok(r.matches >= 4);
  const part = await rerunRun(await reseal({ acts: story.acts.slice(0, N + 1), proofs: story.proofs.slice(0, 1), strikes: [] }), book); assert.equal(part.ok, true, part.why); assert.deepEqual([part.matches, part.strikes, part.run.hearts, part.run.phase], [1, 0, 2, 'job'], 'a run saved half way is a run so far');
});

test('the file is signed by its player, and holds only what a run is', async () => {
  assert.deepEqual(Object.keys(file).sort(), FIELDS); assert.equal(file.kind, KIND); assert.equal(file.by, me.pub); assert.deepEqual(await runOk(file), { ok: true });
  assert.equal((await sealRun(null, story)).why, 'a run is signed by the player who played it'); assert.equal((await sealRun({ pub: 4 }, story)).why, 'a run is signed by the player who played it'); for (const bad of [null, [], 'run', { words: 0.5 }]) assert.equal((await sealRun(me, bad)).why, 'there is no run to save');
  assert.deepEqual(Object.keys((await sealRun(me, { ...story, more: 1 })).file).sort(), FIELDS, 'nothing else goes in');
  assert.match((await runOk(copy({ words: 'q' }))).why, /changed after it was signed/); assert.match((await runOk(copy({ by: eve.pub }))).why, /changed after it was signed/); assert.match((await rerunRun(copy({ out: [] }), book)).why, /changed after it was signed/);
});

test('a file that is not a run is refused by name, never thrown', async () => {
  for (const bad of [null, undefined, 3, [], {}, copy({ kind: 'kardlings.match.v1' }), copy({ more: 1 })]) assert.equal((await runOk(bad)).why, 'this file is not a Kardlings run');
  for (const f of ['out', 'acts', 'proofs', 'strikes']) assert.equal((await runOk(copy({ [f]: 'x' }))).why, 'this run does not say how it went'); assert.equal((await runOk(copy({ acts: Array(STEPS + 1).fill({ do: 'forge' }) }))).why, 'this run does not say how it went');
  assert.deepEqual(await runOk(await reseal({ acts: Array(STEPS).fill({ do: 'forge' }) })), { ok: true }, 'exactly the most is a run'); assert.equal((await runOk(copy({ by: 5 }))).ok, false); assert.equal((await rerunRun(copy(), null)).why, 'this run cannot be played again here'); assert.equal((await rerunRun(copy(), {})).ok, false);
});

test('a step that cannot be made is named, and so is one whose match is missing, borrowed or from another stop', async () => {
  assert.equal(await why({ acts: [{ do: 'forge' }] }), 'step 1: there is no forge here'); assert.equal(await why({ proofs: [] }), 'step ' + (N + 1) + ': its match is not in the file');
  const other = (over, setup = {}) => ({ proofs: [{ ...story.proofs[0], ...over, setup: { ...story.proofs[0].setup, ...setup } }, ...story.proofs.slice(1)] });
  assert.equal(await why(other({ by: eve.pub })), 'step ' + (N + 1) + ': its match was signed by somebody else');
  for (const s of [{ words: 'p/0/1' }, { set: 'shop' }, { edge: true }, { level: 'sharp' }]) assert.equal(await why(other({}, s)), 'step ' + (N + 1) + ': its match is not the one this stop deals', JSON.stringify(s));
  assert.equal(await why({}, { ...book, match: async () => ({ ok: false, why: 'the records are not open here' }) }), 'step ' + (N + 1) + ': the records are not open here');
  assert.equal(await why({ proofs: [...story.proofs, story.proofs[0]] }), 'it holds a match or a strike that no step of the run played'); assert.equal(await why({ strikes: [...story.strikes, story.strikes[0]] }), 'it holds a match or a strike that no step of the run played');
});

test('a stop lost and dealt again is played against the easier rival it deals, and no other', async () => {
  // the last match before the boss is the sharp one: lose it once, then twice
  const last = tell('p', [], [812000]).story.proofs.length - 1, once = tell('p', [last], [812000]), twice = tell('p', [last, last + 1], [812000]), levels = (t) => t.story.proofs.slice(last).map((p) => p.setup.level);
  assert.deepEqual([levels(once), levels(twice)], [['sharp', 'regular'], ['sharp', 'regular', 'rookie']]);
  for (const t of [once, twice]) { const r = await rerunRun((await sealRun(me, t.story)).file, t.book); assert.equal(r.ok, true, r.why); assert.deepEqual(r.run, t.END); }
  const proofs = once.story.proofs.map((p, k) => (k === last + 1 ? { ...p, setup: { ...p.setup, level: 'sharp' } } : p)); assert.match((await rerunRun((await sealRun(me, { ...once.story, proofs })).file, once.book)).why, /its match is not the one this stop deals$/);
});

test('a step that says more than its match or its strike gave is caught when it is played', async () => {
  const lie = (k, over) => ({ acts: story.acts.map((a, n) => (n === k ? { ...a, ...over } : a)) }), last = story.acts.map((a, n) => (a.do === 'match' ? n : -1)).filter((n) => n >= 0).pop();
  for (const over of [{ margin: 99999 }, { top: 1 }, { lanes: 3 }, { extra: 1 }]) assert.equal(await why(lie(last, over)), 'step ' + (last + 1) + ': played again, its match does not end as the step says', JSON.stringify(over));
  assert.equal(await why(lie(S, { gate: 790001 })), 'step ' + (S + 1) + ': struck again, the party does not score what the step says'); assert.equal(await why({ strikes: [] }), 'step ' + (S + 1) + ': its strike is not in the file');
  assert.equal(await why({}, { ...book, strike: async () => ({ ok: false, why: 'a card did not consent' }) }), 'step ' + (S + 1) + ': a card did not consent');
});
