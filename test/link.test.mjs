// link.test.mjs — a signed match becomes a few hundred letters and the very same match again; a code that was cut,
// changed, made up or made too long is refused in words; and the letters every code is made against never change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { MARK, END, ROOM, SPOKEN, toCode, fromCode } from '../src/link.mjs';
import { sealMatch, shapeOk } from '../src/matchproof.mjs';
import { join } from '../src/guild.mjs';
import { encode, prime } from '../vendor/light/codec.mjs';
import { utf8 } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';
import { dice } from '../src/lane.mjs';
import { key } from './helpers.mjs';

const r = dice('link'), hex = (n) => Array.from({ length: n }, () => Math.floor(r() * 16).toString(16)).join(''), me = await key('linker');
const card = (dept) => ({ id: hex(16), recipes: ['◊ seed.v1 ' + dept + ' ' + Math.floor(r() * 1e9) + ' f:' + hex(20) + ' ' + hex(12)], bar: 600000 });
const setup = { set: 'telco', data: ['telco:06192f32214eccf4', null, null], words: 'quick/' + me.pub.slice(0, 8) + '/31', level: 'sharp', edge: false, mine: [card('telco-account')], guests: [null, null] };
const acts = [{ do: 'keep', swap: [hex(16)] }, ...Array.from({ length: 6 }, (_, k) => [{ do: 'play', card: hex(16), lane: k % 3 }, { do: 'end' }]).flat()];
const { receipt } = await sealMatch(me, setup, acts, { won: 1, lanes: [0, 1, 1], margin: -31740 }), { code } = toCode(receipt);
const CUT = 'this code was cut short or changed on its way here', NOT = 'this is not a code this version of the game can read', codeOf = (text) => MARK + Buffer.from(encode(utf8(text), prime(utf8(SPOKEN))).bytes).toString('base64url') + END;

test('a signed match is a few hundred letters, and the same match when it is opened', async () => {
  assert.match(code, /^K1[A-Za-z0-9_-]+K$/); assert.ok(code.length < 420, code.length + ' letters'); assert.ok(code.length * 2 < JSON.stringify(receipt).length);
  const back = fromCode(code); assert.deepEqual(back, { ok: true, value: receipt }); assert.deepEqual(await shapeOk(back.value), { ok: true });
  assert.equal(toCode(back.value).code, code);
});

test('a guild’s statements travel the same way', async () => {
  const cards = Array.from({ length: 5 }, () => ({ id: hex(16), dataset: 'telco', department: 'account', stage: 1, rarity: 'common', generation: 0, fresh: false })), { statement } = await join(me, 'the-regulars', { cards, wires: [], levels: 5, snapshot: false, items: [], swarms: [], districts: ['scorer', 'tools', 'swarm'], names: { swarm: 'KITTED' } }, 1);
  const c = toCode([statement]); assert.deepEqual(fromCode(c.code).value, [statement]); assert.ok(c.code.length * 3 < JSON.stringify([statement]).length, c.code.length + ' letters');
});

test('it opens as it comes out of a message: whole address, broken over lines, spaced, with a full stop or a bracket after it', () => {
  assert.deepEqual(fromCode(' ' + code.slice(0, 90) + '\r\n  ' + code.slice(90, 200) + ' ' + code.slice(200) + '\n').value, receipt);
  assert.deepEqual(fromCode(code + '.').value, receipt); assert.deepEqual(fromCode(code + ') and beat it').value, receipt); assert.deepEqual(fromCode(code + ' and beat it').value, receipt);
  for (const at of ['https://example.org/kardlings/#match=', '#match=', '#match%3D', 'Beat this: https://example.org/#guild=']) assert.deepEqual(fromCode(at + code).value, receipt, at);
  assert.equal(END, 'K'); for (let k = 0; k < 40; k++) assert.match(toCode({ k, words: hex(8) }).code, /^K1[\w-]+K$/, 'a link never ends in a dash');
});

test('cut short, or one letter changed, it is refused', () => {
  for (const n of [MARK.length, 3, 7, 40, code.length - 12, code.length - 1]) assert.deepEqual(fromCode(code.slice(0, n)), { ok: false, why: CUT }, n + ' letters of it');
  for (const at of [2, 4, 9, 60, 151, 240, code.length - 20, code.length - 1]) { const other = code[at] === 'A' ? 'B' : 'A'; assert.deepEqual(fromCode(code.slice(0, at) + other + code.slice(at + 1)), { ok: false, why: CUT }, 'letter ' + at); }
});

test('what is not a code says so, and nothing makes it throw', () => {
  for (const x of [undefined, null, 5, true, {}, [], [code], '', '  ', 'K', 'K2' + code.slice(2), 'k1' + code.slice(2), 'https://example.org', JSON.stringify(receipt)]) assert.deepEqual(fromCode(x), { ok: false, why: NOT }, String(x).slice(0, 30));
  for (const x of ['K1', 'K1K', 'K1!', 'K1====', 'K1é', 'K1A', 'K1AK', 'K1AAAAAAAAK', 'K1' + 'A'.repeat(500), 'K1' + 'A'.repeat(500) + 'K']) assert.deepEqual(fromCode(x), { ok: false, why: CUT }, x.slice(0, 12));
  for (let k = 0; k < 30; k++) { const x = fromCode(MARK + Array.from({ length: Math.floor(r() * 60) }, () => String.fromCharCode(33 + Math.floor(r() * 200))).join('')); assert.equal(x.ok, false); }
  assert.deepEqual(fromCode(codeOf('{"half":')), { ok: false, why: CUT });
});

test('only what the game signs is made into a code', () => {
  for (const x of [undefined, 0.5, NaN, () => 1, { a: undefined }, { a: 1.5 }, new Date(0), 10n]) assert.deepEqual(toCode(x), { ok: false, why: 'only what the game signs can be sent as a code' });
  for (const x of [null, [], {}, 'word', 7, { a: [null, true, 'é ◊'] }]) assert.deepEqual(fromCode(toCode(x).code), { ok: true, value: x });
});

test('the longest a code can hold is held, one letter more is not, and a code that claims more is not unpacked', () => {
  const most = 'a'.repeat(ROOM - 2); assert.equal(fromCode(toCode(most).code).value, most);
  assert.deepEqual(toCode(most + 'a'), { ok: false, why: 'this is too long to send as a code: save the file' });
  assert.deepEqual(fromCode(codeOf('"' + most + 'a"')), { ok: false, why: CUT });
});

test('the letters every code is made against are the ones they were when the first code was sent', () => {
  assert.equal(createHash('sha256').update(SPOKEN).digest('hex'), 'f01c03017a78f230711e8528f6f8784ddab975366a136c015c03c79f72238c1f');
  assert.deepEqual(fromCode('K1ZS_YdRYF3s0sZYJKzo93wNDBisQQowK').value, { kind: 'kardlings.match.v1', acts: [{ do: 'end' }], result: { won: 0, lanes: [0, 0, 1], margin: 84228 } });
});
