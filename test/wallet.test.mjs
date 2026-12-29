// wallet.test.mjs — a player moved whole: which life of a card stands when two meet, how two records of play become one,
// how much room a life keeps, and a key file read part by part.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KIND, GIFT, LEVEL, FREE, room, grows, ownerOf, keeper, gameOf, joined, laterOf, playerOf } from '../src/wallet.mjs';
import { give, reskin, addReceipt, encode, verify, MAX_EVENTS, MAX_BYTES } from '../src/dossier.mjs';
import { searchOf } from '../src/mind.mjs';
import { utf8 } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';
import { key, cardOn, SMALL } from './helpers.mjs';

const [drop, me, phone, friend, other] = await Promise.all(['maker', 'me', 'phone', 'friend', 'other'].map(key)), of = async (r) => { const x = await r; assert.equal(x.ok, true, x.why); return x.dossier; };
const { d: born } = await cardOn([searchOf('toy-a', 1, SMALL)], { maker: drop, owner: drop }), mine = await of(give(born, drop, me.pub)), LOOKS = ['blockcraft-v1', 'synthwave-v1'], looks = async (life, by, n) => { let x = life; for (let k = 0; k < n; k++) x = await of(reskin(x, by, LOOKS[k % 2])); return x; };
const level = (life, by, say = 'x') => of(addReceipt(life, by, { kind: 'level', say })), size = (life) => utf8(encode(life)).length;

test('of two lives of one card, the longer stands when one is the other’s beginning, whoever has it', async () => {
  const later = await level(mine, me), given = await of(give(later, me, friend.pub)), hers = await looks(given, friend, 1), keys = [me.pub];
  for (const [a, b] of [[mine, later], [mine, given], [later, given], [given, hers]]) { assert.equal(keeper(a, b, keys), b); assert.equal(keeper(b, a, keys), b); }
  const same = structuredClone(mine); assert.equal(keeper(mine, same, keys), mine);
  assert.deepEqual([born, mine, later, given, hers].map(ownerOf), [drop.pub, me.pub, me.pub, friend.pub, friend.pub]); assert.equal(ownerOf({ events: [] }), '');
});

test('where they part, a card you gave away stays given away, however far the other copy has come', async () => {
  const given = await of(give(mine, me, friend.pub)), grown = await looks(await level(mine, me), me, 2), keys = [phone.pub, me.pub];
  assert.equal(keeper(grown, given, keys), given); assert.equal(keeper(given, grown, keys), given);
  const twice = await of(give(await level(mine, me), me, other.pub)); assert.equal(keeper(given, twice, keys), given, 'signed to two people: the one recorded here first'); assert.equal(keeper(twice, given, keys), twice);
});

test('where both are still yours: more levels, then the longer, then the one that was here', async () => {
  const keys = [me.pub], one = await level(mine, me), two = await level(await level(mine, me, 'y'), me, 'z'), long = await looks(mine, me, 5), plain = await looks(mine, me, 1), otherwise = await of(reskin(mine, me, 'synthwave-v1'));
  assert.equal(keeper(one, two, keys), two); assert.equal(keeper(two, one, keys), two); assert.equal(keeper(long, one, keys), one); assert.equal(keeper(one, long, keys), one);
  const pair = await looks(otherwise, me, 1); assert.equal(keeper(plain, pair, keys), pair); assert.equal(keeper(pair, plain, keys), pair); assert.equal(keeper(plain, otherwise, keys), plain); assert.equal(keeper(otherwise, plain, keys), otherwise);
});

test('one card given by the drop to two keys of yours: the one you still hold stands, then the one further on', async () => {
  const hers = await of(give(born, drop, phone.pub)), keys = [me.pub, phone.pub], gone = await of(give(hers, phone, friend.pub)), best = await level(hers, phone);
  assert.equal(keeper(mine, gone, keys), mine); assert.equal(keeper(gone, mine, keys), mine); assert.equal(keeper(mine, best, keys), best); assert.equal(keeper(best, mine, keys), best); assert.equal(keeper(mine, hers, keys), mine);
});

test('a life keeps room for a gift after every change, and a new look leaves room to grow', async () => {
  const full = await looks(mine, me, MAX_EVENTS - 1 - FREE - 2); assert.equal(full.events.length, MAX_EVENTS - FREE - 1); assert.equal(room(full, 'skin'), true); const past = await looks(full, me, 1); assert.equal(room(past, 'skin'), true); assert.equal(room(await looks(past, me, 1), 'skin'), false);
  const last = await looks(past, me, FREE - 1); assert.equal(last.events.length, MAX_EVENTS - 1); assert.equal(room(last, 'level'), true); assert.equal(room(last, 'skin'), false); const over = await looks(last, me, 1); assert.equal(room(over, 'level'), false);
  const handed = await of(give(last, me, friend.pub)); assert.equal(handed.events.length, MAX_EVENTS); assert.equal((await verify(handed)).owner, friend.pub); assert.equal(grows(past), true); assert.equal(grows(last), false); assert.equal(grows(await looks(past, me, FREE - 2)), true);
});

test('and room in bytes: a gift is the size it is said to be, and still fits when the life is as long as may be', async () => {
  assert.equal(size(await of(give(await looks(mine, me, 8), me, friend.pub))) - size(await looks(mine, me, 8)), GIFT); const base = await level(mine, me, ''), pad = (n) => level(mine, me, 'x'.repeat(n)), most = MAX_BYTES - GIFT - size(base);
  const brim = await pad(most); assert.equal(size(brim), MAX_BYTES - GIFT); assert.equal(room(brim, 'level'), true); assert.equal((await give(brim, me, friend.pub)).ok, true); const past = await pad(most + 1); assert.equal(room(past, 'level'), false);
  assert.equal(grows(brim), false); assert.equal(grows(await pad(most - LEVEL)), true); assert.equal(grows(await pad(most - LEVEL + 1)), false);
});

const sig = (s, more = {}) => ({ sig: s, ...more }), at = (day, more = {}) => ({ at: '2026-12-' + day + 'T00:00:00.000Z', ...more });
test('a record of play is read part by part: each the kind of thing it is, or as a new player has it', () => {
  const fresh = gameOf(); assert.deepEqual(gameOf({}), fresh); assert.deepEqual(gameOf('x'), fresh); assert.deepEqual(gameOf(fresh), fresh); assert.equal(fresh.play.sound && fresh.play.rope, true); assert.deepEqual(fresh.births, { kept: 0, refused: 0 }); assert.deepEqual(fresh.guild, { name: '', statements: [], n: 0 });
  const LISTS = ['clears', 'duels', 'items', 'strikes'], PLAYED = ['cups', 'receipts', 'results', 'runs'], run = { set: 'telco', words: 'w', acts: [], out: [], proofs: [], strikes: [], more: 1 };
  const good = { v: 1, ...Object.fromEntries(LISTS.map((k) => [k, [{ k }]])), births: { kept: 2, refused: 3 }, guild: { name: 'g', statements: [{ n: 1 }], n: 4 }, heroActs: { a: { asked: 1, keyed: 2 } }, homes: { a: 'own:1' }, loadouts: { a: { nodes: [{ card: 'b' }], tools: ['t'] } }, parties: { h: ['a'] }, talks: { a: ['why'] }, tries: { a: 5 }, record: { log: [1] },
    play: { grew: 1, played: 9, won: 4, ...Object.fromEntries(PLAYED.map((k) => [k, [{ k }]])), pins: ['a'], days: { d: { won: true } }, seen: { x: true }, run, last: { set: 'telco' }, sound: false, rope: false, saved: 'when' }, later: 'kept' };
  assert.deepEqual(gameOf(good), good);
  const bad = gameOf({ ...Object.fromEntries(LISTS.map((k) => [k, 'x'])), births: { kept: -1, refused: 1.5 }, guild: { name: 4, statements: {}, n: 'x' }, heroActs: { a: 7 }, homes: { a: 1, b: 'own:2' }, loadouts: { a: null, b: { nodes: 'x', tools: [] }, c: { nodes: [null], tools: [] }, d: { nodes: [], tools: 'x' } }, parties: { a: 'x', b: ['c', 4] }, talks: [], tries: { a: 'x' }, record: { log: 'x' },
    play: { grew: 'x', played: Infinity, won: null, ...Object.fromEntries(PLAYED.map((k) => [k, [null, 4]])), pins: [4, 'a'], days: [], seen: 1, run: { ...run, acts: null }, last: 'x' } });
  assert.deepEqual(bad, { ...fresh, heroActs: { a: { asked: 0, keyed: 0 } }, homes: { b: 'own:2' }, parties: { b: ['c'] }, tries: { a: 0 }, play: { ...fresh.play, pins: ['a'] } }); assert.equal(gameOf({ record: [] }).record, null); assert.deepEqual(gameOf({ play: { pins: 'ab' } }).play.pins, []);
  for (const [k, x] of [['set', 4], ['set', 'nowhere'], ['set', 'toString'], ['set', ['telco']], ['words', 4]]) assert.equal(gameOf({ play: { run: { ...run, [k]: x } } }).play.run, null, k + ' ' + x); for (const k of ['acts', 'out', 'proofs', 'strikes']) assert.equal(gameOf({ play: { run: { ...run, [k]: 'x' } } }).play.run, null, k); assert.equal(gameOf({ play: { run: 'x' } }).play.run, null);
});

test('two records of one player: the one that has played more, and from the other all that stands on its own', () => {
  const far = { strikes: [sig('s1'), sig('s2')], clears: [sig('c1')], duels: [sig('d1')], items: [{ events: [1] }], loadouts: { a: { nodes: [1], tools: [] } }, homes: { a: 'own:1' }, parties: { h: ['a'] }, talks: { a: ['far'] }, tries: { a: 5, b: 1 }, heroActs: { a: { asked: 3, keyed: 0 }, z: { asked: 1, keyed: 1 } }, births: { kept: 5, refused: 5 },
    play: { played: 40, won: 20, grew: 2, results: [{ rival: 1 }], runs: [at('10', { set: 'telco' }), at('14', { words: 'over' })], cups: [at('09')], receipts: [sig('m3'), sig('m4')], pins: ['a'], days: { 1: { won: true } }, seen: { x: true }, sound: false, rope: false, last: { set: 'telco' } } };
  const near = { strikes: [sig('s2'), sig('s3')], clears: [sig('c2')], duels: [sig('d2')], items: [{ events: [1] }, { events: [2] }], loadouts: { a: { nodes: [2], tools: [] }, b: { nodes: [3], tools: [] } }, homes: { a: 'own:9', b: 'own:2' }, parties: { h: ['z'], i: ['b'] }, talks: { a: ['near'], b: ['near'] }, tries: { a: 2, b: 7, c: 1 }, heroActs: { a: { asked: 1, keyed: 4 } }, births: { kept: 9, refused: 9 }, guild: { name: 'g', statements: [{ n: 1 }], n: 1 }, record: { log: [1] }, only: 'here',
    play: { played: 12, won: 11, grew: 9, results: [{ rival: 2 }], runs: [at('14', { words: 'over' }), at('12')], cups: [at('20'), at('01')], receipts: [sig('m1'), sig('m3')], pins: ['b'], days: { 1: { won: false }, 2: { won: true } }, seen: { y: true }, run: { set: 'shop', words: 'over', acts: [], out: [], proofs: [], strikes: [] } } };
  for (const [a, b, sound] of [[near, far, true], [far, near, false]]) {
    const j = joined(a, b); assert.deepEqual(j.strikes.map((x) => x.sig).sort(), ['s1', 's2', 's3']); assert.deepEqual(j.clears.map((x) => x.sig), ['c2', 'c1']); assert.deepEqual(j.duels.map((x) => x.sig), ['d2', 'd1']); assert.deepEqual(j.items, [{ events: [1] }, { events: [2] }]);
    assert.deepEqual(j.loadouts, { a: { nodes: [1], tools: [] }, b: { nodes: [3], tools: [] } }); assert.deepEqual(j.homes, { a: 'own:1', b: 'own:2' }); assert.deepEqual(j.parties, { h: ['a'], i: ['b'] }); assert.deepEqual(j.talks, { a: ['far'], b: ['near'] }); assert.deepEqual(j.tries, { a: 5, b: 7, c: 1 }); assert.deepEqual(j.heroActs, { a: { asked: 3, keyed: 4 }, z: { asked: 1, keyed: 1 } });
    assert.deepEqual(j.births, { kept: 5, refused: 5 }); assert.equal(j.guild.name, 'g'); assert.deepEqual(j.record, { log: [1] }); assert.equal(j.only, 'here');
    const p = j.play; assert.deepEqual([p.played, p.won, p.grew], [40, 20, 2]); assert.deepEqual(p.results, [{ rival: 1 }]); assert.deepEqual(p.runs.map((x) => x.at.slice(8, 10)), ['10', '12', '14']); assert.deepEqual(p.cups.map((x) => x.at.slice(8, 10)), ['01', '09', '20']); assert.deepEqual(p.receipts.map((x) => x.sig), ['m1', 'm3', 'm4']);
    assert.deepEqual(p.pins, ['a']); assert.deepEqual(p.days, { 1: { won: true }, 2: { won: true } }); assert.deepEqual(p.seen, { x: true, y: true }); assert.equal(p.run, null, 'a run finished in one of the two is over'); assert.deepEqual(p.last, { set: 'telco' }); assert.equal(p.sound, sound); assert.equal(p.rope, sound);
  }
});

test('as many matches in both: the file’s; and what only one of them has is never lost', () => {
  const a = { guild: { name: 'mine', statements: [], n: 1 }, record: { log: [1] }, play: { played: 3, pins: ['a'] } }, b = { guild: { name: 'theirs', statements: [], n: 1 }, record: { log: [2] }, play: { played: 3, pins: ['b'] } };
  assert.deepEqual(joined(a, b).play.pins, ['b']); assert.equal(joined(a, b).guild.name, 'theirs'); assert.deepEqual(joined(a, b).record, { log: [2] }); assert.equal(joined({ ...a, play: { played: 4 } }, b).guild.name, 'mine'); assert.deepEqual(joined(a, {}).record, { log: [1] }); assert.deepEqual(joined({}, {}), gameOf({}));
  const going = (words, played) => ({ play: { played, run: { set: 'shop', words, acts: [], out: [], proofs: [], strikes: [] } } }), words = (x, y) => (joined(x, y).play.run || {}).words;
  assert.deepEqual([words(going('one', 1), going('two', 2)), words(going('two', 2), going('one', 1)), words(going('one', 1), { play: { played: 5 } }), words({ play: { played: 5 } }, going('one', 1)), words({}, {})], ['two', 'two', 'one', 'one', undefined], 'a run half way goes on, whichever of the two it was begun in');
  const ended = (...all) => ({ play: { played: 5, runs: all.map((words, k) => ({ words, at: '2026-12-1' + k })) } }); assert.deepEqual([words(ended('x', 'y'), going('one', 1)), words(ended('x', 'one', 'y'), going('one', 1)), words(going('one', 1), ended('one'))], ['one', undefined, undefined], 'unless it was finished in the other');
  const f = { heroActs: { a: { asked: 1, keyed: 0 } } }; assert.deepEqual(joined(f, {}).heroActs, f.heroActs); assert.deepEqual(joined({}, f).heroActs, f.heroActs); const before = structuredClone(a); joined(a, b); assert.deepEqual(a, before);
});

test('of two passes for a hero, the one signed later', () => {
  const a = { createdAt: '2026-12-28T10:00:00.000Z' }, b = { createdAt: '2026-12-29T10:00:00.000Z' }, same = { ...b };
  assert.equal(laterOf(a, b), b); assert.equal(laterOf(b, a), b); assert.equal(laterOf(b, same), b); assert.equal(laterOf(null, a), a); assert.equal(laterOf(a, null), a); assert.equal(laterOf(null, null), null); assert.equal(laterOf({}, a), a); assert.equal(laterOf(a, {}), a); assert.equal(laterOf(a, { createdAt: Symbol('x') }), null);
});

test('a key file is the player in it, or a refusal in words', () => {
  const k = { pub: 'p', pkcs8: 'q' }, before = { pub: 'r', pkcs8: 's' }, whole = { kind: KIND, key: k, old: [before, { pub: 'r' }, { pkcs8: 's' }, 4], cards: [{ v: 1 }], gone: [{ v: 2 }], notes: { a: { manifest: {} }, b: 4 }, hero: { by: 'x' }, game: { play: { played: 2 } } };
  assert.deepEqual(playerOf(whole), { ok: true, key: k, old: [before], cards: [{ v: 1 }], gone: [{ v: 2 }], notes: { a: { manifest: {} } }, hero: { by: 'x' }, game: gameOf({ play: { played: 2 } }) });
  assert.deepEqual(playerOf({ kind: KIND, key: k, cards: 'x', hero: 4, game: [] }), { ok: true, key: k, old: [], cards: [], gone: [], notes: {}, hero: null, game: null });
  for (const bad of [null, 4, 'x', [], {}, { kind: 'other', key: k }]) assert.equal(playerOf(bad).why, 'this file is not a Kardlings key file'); for (const key of [null, {}, { pub: 'p' }, { pkcs8: 'q' }, { pub: 4, pkcs8: 'q' }]) assert.equal(playerOf({ kind: KIND, key }).why, 'there is no key in this file');
});

test('junk is answered, never thrown', () => {
  for (const bad of [undefined, null, 4, 'x', [], {}]) { assert.equal(room(bad, 'level'), false); assert.equal(grows(bad), false); assert.equal(ownerOf(bad), ''); assert.equal(keeper(bad, mine, []), null); assert.equal(keeper(mine, bad, []), null); assert.equal(gameOf(bad).play.played, 0); assert.equal(joined(bad, bad).play.played, 0); }
  assert.equal(keeper(mine, { events: [null] }, 4), null);
});
