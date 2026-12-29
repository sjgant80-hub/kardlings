// carry.test.mjs — a card grown on somebody's own sheet, saved as a picture: its mind and the way a sheet is read travel
// with it, signed by its maker; its rows only when the maker says so; and a file that lies is refused by name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KIND, LARGEST, TEXT, TICKS, pressed, opens, scaleOf, noteOk, signNote, withNote, checkNote, noteOf } from '../src/carry.mjs';
import { readSheet, drawRows, questionsOf, planOf, tableOf, scoreSheet, OUTCOME } from '../src/sheet.mjs';
import { ownGround, viewOf } from '../src/data.mjs';
import { organOf, searchOf, mindOf, scoreRow } from '../src/mind.mjs';
import { issue, verify } from '../src/dossier.mjs';
import { cardOf, readCard } from '../src/card.mjs';
import { read, embed } from '../vendor/fallkard-forge/card.mjs';
import { seal } from '../vendor/dex-frontier/vendor/living-seed/src/genome.mjs';
import { sign } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/keys.mjs';
import { canonical, utf8 } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';
import { key, SMALL } from './helpers.mjs';

// a sheet of 900 rows whose answer follows spend and visits, with a name column nobody should ever see travel
let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const lines = Array.from({ length: 900 }, (_, k) => { const spend = r() * 100, visits = r() * 10; return ['Person ' + k, spend.toFixed(2), visits.toFixed(2), (spend > 60 ? 1 : 0) + (visits < 3 ? 1 : 0) + r() * 0.9 > 1.1 ? 'yes' : 'no'].join(','); });
const csv = 'name,größe,visits,left\n' + lines.join('\n'), S = readSheet(csv), rows = drawRows(S.rows), plan = planOf(S.head, rows, questionsOf(S.head, rows)[0]), table = tableOf(plan, S.head, rows);
const ground = ownGround(table, { target: OUTCOME, positive: 'yes', name: 'mine' }); assert.equal(ground.ok, true, ground.why);
const me = await key('maker'), eve = await key('eve'), organ = organOf(searchOf('mine', 3, SMALL), viewOf(ground, 'mine'), 0.5), sealed = await seal({ name: 'mine-1', parents: [], gate: { auc: 0.5 }, organs: [organ.fixed] }, me);
const life = await issue(sealed.text, me, { serial: 1, to: me.pub, theme: 'synthwave-v1' }), v = await verify(life.dossier), paint = (f, theme, w, h) => ({ ok: true, px: new Uint8Array(w * h * 3).fill(9) }), plain = (await cardOf(life.dossier, paint)).png;
const x = mindOf(v, ground), mind = { organs: x.organs.map((o) => ({ domain: o.domain, state: o.state, body: o.body })), coupling: x.coupling, threshold: x.threshold }, scores = ground.ds.gateRows.map((i) => scoreRow(x, ground, i));
const note = { title: 'Größe · my sheet', plan, mind, scale: scaleOf(scores) }, it = { card: v.id, data: ground.id, gate: organ.gate, name: 'mine', note, table: null }, who = { id: v.id, held: [v.maker] };
const home = await withNote(plain, me, it), whole = await withNote(plain, me, { ...it, table });

test('the scale is a hundred evenly spaced scores, lowest to highest, whatever order they came in', () => {
  assert.equal(TICKS, 100); assert.deepEqual(scaleOf(Array.from({ length: 200 }, (_, k) => 199 - k)), Array.from({ length: 100 }, (_, k) => 2 * k + 1)); assert.deepEqual(scaleOf([5]), Array(100).fill(5));
  const mixed = [3, 1, 2]; scaleOf(mixed); assert.deepEqual(mixed, [3, 1, 2]);
});

test('saved without its rows, a card carries its mind and its reading, and nothing from any row', async () => {
  assert.equal(home.ok, true, home.why); const n = await noteOf(home.png, who); assert.deepEqual({ ...n, note: null }, { ok: true, has: true, by: me.pub, data: ground.id, gate: organ.gate, name: 'mine', note: null, table: null }); assert.deepEqual(n.note, JSON.parse(JSON.stringify(note)));
  const { manifest, payloadB64 } = read(home.png); assert.equal(manifest.kind, KIND); assert.equal(manifest.rows, 0); assert.equal(payloadB64, ''); const said = Buffer.from(manifest.note, 'base64').toString('utf8');
  for (const l of lines.slice(0, 50)) assert.ok(!said.includes(l.split(',')[0])); assert.ok(!said.includes(table.split('\n')[1]));
});

test('the picture is still the card: its face is drawn again from its life, with the note beside it', async () => {
  for (const p of [home, whole]) { const c = await readCard(p.png, paint); assert.equal(c.ok, true, c.why); assert.equal(c.id, v.id); }
  assert.deepEqual(await noteOf(plain, who), { ok: true, has: false });
});

test('anyone scores a new sheet with the mind in the picture, and gets what its maker gets', async () => {
  const n = (await noteOf(home.png, who)).note, fresh = readSheet('größe,visits,other\n70,1,a\n5,9,b\n61,2.5,c'), mine = scoreSheet(plan, mind, note.scale, fresh.head, fresh.rows), theirs = scoreSheet(n.plan, n.mind, n.scale, fresh.head, fresh.rows);
  assert.equal(theirs.ok, true, theirs.why); assert.deepEqual(theirs, mine); assert.ok(theirs.rows[0].rank > theirs.rows[1].rank);
});

test('saved with its rows, it opens as the very table it grew on; one changed cell is refused', async () => {
  assert.equal(whole.ok, true, whole.why); const n = await noteOf(whole.png, who); assert.equal(n.table, table); assert.equal(n.data, ground.id);
  const { manifest } = read(whole.png), other = Buffer.from(await pressed(utf8(table.replace(/\d/, (d) => String((Number(d) + 1) % 10))), new CompressionStream('deflate'), TEXT)).toString('base64');
  assert.equal((await noteOf(embed(plain, other, manifest), who)).why, 'the rows with this card are not the ones the note was signed for'); const junk = Buffer.from(await pressed(utf8('x'), new CompressionStream('deflate'), TEXT)).toString('base64');
  assert.equal((await noteOf(embed(plain, junk, manifest), who)).why, 'the rows with this card are not the ones the note was signed for'); assert.equal((await noteOf(embed(plain, 'AAAA', manifest), who)).why, 'the note with this card cannot be read');
});

test('the same note without a picture, as the player’s key file carries it: read back whole, and refused for the same reasons', async () => {
  const bare = await signNote(me, it), full = await signNote(me, { ...it, table }), b = await checkNote(bare, who), f = await checkNote(full, who);
  assert.deepEqual([bare.ok, bare.payloadB64, bare.manifest.rows, full.manifest.rows], [true, '', 0, full.payloadB64.length]); assert.deepEqual(b, await noteOf(home.png, who)); assert.deepEqual(f, await noteOf(whole.png, who)); assert.deepEqual([b.table, f.table], [null, table]);
  assert.equal((await checkNote({ manifest: full.manifest, payloadB64: '' }, who)).why, 'the note with this card cannot be read'); assert.equal((await checkNote({ ...bare, manifest: { ...bare.manifest, name: 'x' } }, who)).why, 'the note with this card was changed after it was signed');
  for (const bad of [undefined, null, 4, {}, { manifest: null }]) assert.equal((await checkNote(bad, who)).ok, false); assert.equal((await signNote(me, { ...it, note: {} })).why, 'this card has no mind to write down'); assert.equal((await signNote({ pub: me.pub }, it)).why, 'this card could not be written down');
});

test('rows past what a table may hold are left unread, and a picture past what the game opens is not made', async () => {
  const z = await pressed(new Uint8Array(1000), new CompressionStream('deflate'), 1000); assert.equal((await pressed(z, new DecompressionStream('deflate'), 1000)).length, 1000); assert.equal(await pressed(z, new DecompressionStream('deflate'), 999), null);
  const bomb = Buffer.from(await pressed(new Uint8Array(TEXT + 1), new CompressionStream('deflate'), TEXT)).toString('base64'); assert.equal((await noteOf(embed(plain, bomb, read(whole.png).manifest), who)).why, 'the rows with this card are more than a table may hold');
  assert.equal(opens(LARGEST), true); assert.equal(opens(LARGEST + 1), false); let s = 9; const noise = Buffer.from(Uint32Array.from({ length: 1e6 }, () => (s = (s * 16807) % 2147483647)).buffer).toString('latin1');
  assert.match((await withNote(plain, me, { ...it, table: noise })).why, /^its rows make a picture of \d+\.\d MB and the most the game opens is 4: save it without them$/);
});

test('only a key that has held the card can say what it grew on, and no one can change it after', async () => {
  const { manifest } = read(home.png), put = (m) => noteOf(embed(plain, '', m), who); assert.equal((await noteOf(home.png, { ...who, id: 'f'.repeat(16) })).why, 'the note with this card is about another card');
  const hers = await withNote(plain, eve, it); assert.equal((await noteOf(hers.png, who)).why, 'the note with this card was signed by a key that never held it'); assert.equal((await noteOf(hers.png, { ...who, held: [me.pub, eve.pub] })).by, eve.pub); assert.equal((await put({ ...manifest, gate: 999999 })).why, 'the note with this card was changed after it was signed');
  for (const bad of [{ ...manifest, more: 1 }, { ...manifest, kind: 'other' }, null, 4]) assert.equal((await put(bad)).ok, bad === null); assert.equal((await put({ ...manifest, kind: 'other' })).why, 'this card carries something the game did not write');
  const s = { ...manifest, note: Buffer.from('{}').toString('base64') }; delete s.sig; assert.equal((await put({ ...s, sig: await sign(me, utf8(canonical(s))) })).why, 'the note with this card holds no mind');
  const torn = home.png.slice(), at = Buffer.from(torn).indexOf('{"kind"'); torn[at] = 40; assert.equal((await noteOf(torn, who)).why, 'this card carries something the game did not write');
});

test('a note is a whole mind and a whole way to read a sheet, or it is not a note', async () => {
  assert.equal(noteOk(note), true); const m0 = plan.measures[0], o0 = mind.organs[0], r0 = o0.body.rules[0], rule = (r) => ({ ...note, mind: { ...mind, organs: [{ ...o0, body: { rules: [r] } }] } }), measure = (m) => ({ ...note, plan: { ...plan, measures: [m] } });
  for (const ok of [rule(r0), rule({ ...r0, op: '<=' }), rule({ ...r0, op: '>' }), measure(m0), measure({ ...m0, read: 'date' }), measure({ ...m0, read: 'is' })]) assert.equal(noteOk(ok), true);
  for (const bad of [null, 4, [], {}, { ...note, title: 4 }, { ...note, plan: null }, { ...note, plan: { ...plan, question: null } }, { ...note, plan: { ...plan, question: { column: 4 } } }, { ...note, plan: { ...plan, measures: 'x' } }, measure(null), measure({ ...m0, name: 4 }), measure({ ...m0, from: 4 }), measure({ ...m0, read: 'constructor' }),
    { ...note, mind: null }, { ...note, mind: { ...mind, threshold: 'x' } }, { ...note, mind: { ...mind, organs: 'x' } }, { ...note, mind: { ...mind, organs: [null] } }, { ...note, mind: { ...mind, organs: [{ body: null }] } }, { ...note, mind: { ...mind, organs: [{ body: { rules: 'x' } }] } },
    rule(null), rule({ ...r0, feat: 4 }), rule({ ...r0, op: '=' }), rule({ ...r0, v: 'x' }), rule({ ...r0, w: 'x' }), { ...note, scale: 'x' }, { ...note, scale: note.scale.slice(1) }, { ...note, scale: [...note.scale.slice(1), 'x'] }]) assert.equal(noteOk(bad), false, JSON.stringify(bad).slice(0, 90));
  assert.equal((await withNote(plain, me, { ...it, note: {} })).why, 'this card has no mind to write down');
});

test('junk is refused in words, never thrown', async () => {
  for (const bad of [null, undefined, 4, {}, new Uint8Array(9), 'x']) { assert.equal((await noteOf(bad, who)).ok, false); assert.equal((await withNote(bad, me, it)).ok, false); }
  for (const bad of [null, undefined, 4, {}]) { assert.equal((await noteOf(home.png, bad)).ok, false); assert.equal((await withNote(plain, bad, it)).ok, false); assert.equal((await withNote(plain, me, bad)).ok, false); }
});
