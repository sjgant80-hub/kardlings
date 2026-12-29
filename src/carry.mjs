// src/carry.mjs — WHAT A SAVED CARD CARRIES BESIDES ITSELF, when it grew on its owner's own sheet.
//
// A card of the drop regrows anywhere, because every copy of the game holds the published records it grew on. A card
// grown on your own sheet grew on records nobody else holds. So its picture carries a note, signed by its maker or by
// someone who has held it since: the mind in full, how a sheet is read into what it measures, the scale it is ranked on. With it anyone can
// score a sheet of their own by the identical mind, offline. The note holds rules and a scale, and not one row.
//
// Whoever signs may choose to send the rows too. Then the card can be measured again and played anywhere: the rows are bound
// to the note by the hash that names the table, so changing one cell is refused.
//
// The note travels where the estate's card forge keeps a payload (vendor/fallkard-forge/card.mjs), beside the picture:
// src/card.mjs still draws the face again from the card's own life and refuses one pixel that differs. The player's key file
// carries the same signed note without a picture, so a card grown on a sheet of theirs comes back whole on another device.
//
// Pure apart from the signature and the platform's own deflate. Total: a file that lies is refused in words, not thrown.
import { embed, read } from '../vendor/fallkard-forge/card.mjs';
import { calm } from './lane.mjs';
import { ownGround } from './data.mjs';
import { OUTCOME } from './sheet.mjs';
import { sign, verify as verifySig } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/keys.mjs';
import { canonical, utf8 } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';

export const KIND = 'kardlings.note.v1';
export const FIELDS = ['by', 'card', 'data', 'gate', 'kind', 'name', 'note', 'rows', 'sig'];
export const LARGEST = 4000000;        // the largest picture the game opens (src/card.mjs reads 4 MB)
export const TEXT = 8000000;           // the longest table that can be opened (src/data.mjs)
export const TICKS = 100;              // the scale a score is ranked on
const no = (why) => ({ ok: false, why });
const isObj = (x) => Object.prototype.toString.call(x) === '[object Object]';
const exactly = (x, keys) => isObj(x) && Object.keys(x).sort().join() === keys.join();
const unsigned = (r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'sig'));
const b64 = (u8) => { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s); };
const raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
/** bytes through a platform stream to its end; null at the first byte past the most it may give */
async function press(bytes, stream, most) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = [];
  let size = 0;
  for (let r = await reader.read(); !r.done; r = await reader.read()) { size += r.value.length; if (size > most) { await reader.cancel(); return null; } parts.push(r.value); }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
/** the same for whoever asks: null as well for bytes the stream cannot read */
export const pressed = (bytes, stream, most) => press(bytes, stream, most).catch(() => null);
/** can the game open a picture of so many bytes? */
export const opens = calm((bytes) => bytes <= LARGEST, () => false);

/** the scale a card's scores are ranked on: a hundred evenly spaced scores of the cases it was judged on */
export const scaleOf = calm((scores) => {
  const s = scores.slice().sort((a, b) => a - b);
  return Array.from({ length: TICKS }, (_, k) => s[Math.floor(((k + 0.5) * s.length) / TICKS)]);
}, () => []);

const text = (x) => typeof x === 'string', number = Number.isFinite;
const RULE = (r) => isObj(r) && text(r.feat) && ['>', '<='].includes(r.op) && number(r.v) && number(r.w);
const MEASURE = (m) => isObj(m) && text(m.name) && text(m.from) && ['number', 'date', 'is'].includes(m.read);
/** is this a mind that can answer, and a way to read a sheet for it? */
export const noteOk = (n) => Boolean(isObj(n) && text(n.title) && isObj(n.plan) && isObj(n.plan.question) && text(n.plan.question.column) && Array.isArray(n.plan.measures) && n.plan.measures.every(MEASURE)
  && isObj(n.mind) && number(n.mind.threshold) && Array.isArray(n.mind.organs) && n.mind.organs.every((o) => isObj(o) && isObj(o.body) && Array.isArray(o.body.rules) && o.body.rules.every(RULE))
  && Array.isArray(n.scale) && n.scale.length === TICKS && n.scale.every(number));

/**
 * Write a card's note down and sign it. it: { card, data (the table's id), gate (millionths), name, note: { title, plan,
 * mind, scale }, table: the rows as text, or null to leave every row at home }. → { ok, manifest, payloadB64 } | a refusal
 */
export async function signNote(keys, it) {
  try {
    if (!noteOk(it.note)) return no('this card has no mind to write down');
    const payloadB64 = it.table === null ? '' : b64(await press(utf8(it.table), new CompressionStream('deflate'), TEXT));
    const s = { kind: KIND, card: it.card, data: it.data, gate: it.gate, name: it.name, note: b64(utf8(JSON.stringify(it.note))), rows: payloadB64.length, by: keys.pub };
    return { ok: true, manifest: { ...s, sig: await sign(keys, utf8(canonical(s))) }, payloadB64 };
  } catch { return no('this card could not be written down'); }
}
/** put a signed note into a saved card → { ok, png } | a refusal */
export async function withNote(png, keys, it) {
  const s = await signNote(keys, it);
  if (!s.ok) return s;
  try {
    const out = embed(png, s.payloadB64, s.manifest);
    return opens(out.length) ? { ok: true, png: out } : no('its rows make a picture of ' + (out.length / 1e6).toFixed(1) + ' MB and the most the game opens is 4: save it without them');
  } catch { return no('this card could not be written down'); }
}

/**
 * Read a signed note, { manifest, payloadB64 }. card: the checked card it came with, { id, held: every key that has held it }.
 * → { ok, has: true, by, data, gate, name, note, table: text | null } | a refusal
 */
export async function checkNote(it, card) {
  try {
    const { manifest, payloadB64 } = it;
    if (!exactly(manifest, FIELDS) || manifest.kind !== KIND) return no('this card carries something the game did not write');
    if (manifest.card !== card.id) return no('the note with this card is about another card');
    if (!card.held.includes(manifest.by)) return no('the note with this card was signed by a key that never held it');
    if (!(await verifySig(manifest.by, manifest.sig, utf8(canonical(unsigned(manifest)))))) return no('the note with this card was changed after it was signed');
    const note = JSON.parse(new TextDecoder().decode(raw(manifest.note)));
    if (!noteOk(note)) return no('the note with this card holds no mind');
    const { by, data, gate, name } = manifest, kept = { ok: true, has: true, by, data, gate, name, note, table: null };
    if (manifest.rows === 0) return kept;
    const bytes = await press(raw(payloadB64), new DecompressionStream('deflate'), TEXT);
    if (bytes === null) return no('the rows with this card are more than a table may hold');
    const table = new TextDecoder().decode(bytes), g = ownGround(table, { target: OUTCOME, positive: 'yes', name });
    return g.ok && g.id === data ? { ...kept, table } : no('the rows with this card are not the ones the note was signed for');
  } catch { return no('the note with this card cannot be read'); }
}
/** read the note in a saved card: as checkNote, and { ok, has: false } for a card with none */
export async function noteOf(png, card) {
  try {
    const it = read(png);
    return it.manifest === null && !it.malformedManifest ? { ok: true, has: false } : await checkNote(it, card);
  } catch { return no('the note with this card cannot be read'); }
}

export default { KIND, FIELDS, LARGEST, TEXT, TICKS, pressed, opens, scaleOf, noteOk, signNote, withNote, checkNote, noteOf };
