// src/wallet.mjs — THE KEY FILE: one player, moved whole, and nothing dropped on the way.
//
// A key file holds a player: the key, the life of every card, what is written about the cards grown on sheets of their own,
// the hero, and the record of what was played. It may be opened where somebody has played already, and one key may be used on
// two devices. So two of a thing can meet, and this file says what stands:
//
//   room      a life holds 40 entries and 18,000 bytes. A change is signed into it only while a gift would still fit after
//             it, so a card can always be handed on; a new look stops ten entries short, so it can always grow
//   keeper    of two lives of one card, the longer if one is the other's beginning. Where they part, a card you gave away
//             stays given away; then the one with more levels, then the longer, then the one that was here
//   joined    of two records of one player, the one with more matches played, and from the other all that stands on its
//             own: runs, cups, strikes, party strikes, duels, apps and kits, each of them once
//   laterOf   of two passes for a hero, the one signed later
//   playerOf  a file as the player in it: every part the kind of thing the game reads, or as a new player has it
//
// Facts in, an answer out: no clock, no storage, and no signature is made or checked here. Total: junk is refused in words
// or left out, never thrown.
import { MAX_EVENTS, MAX_BYTES, encode } from './dossier.mjs';
import { SETS } from './data.mjs';
import { calm } from './lane.mjs';
import { canonical, utf8 } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';

export const KIND = 'digi-card.wallet';
export const GIFT = 404;         // the most bytes a signed gift adds to a life
export const LEVEL = 1200;       // more than a signed level adds, so none is searched for that could not be signed
export const FREE = 10;          // the entries a new look leaves for levels and a gift
const no = (why) => ({ ok: false, why });
const isObj = (x) => Object.prototype.toString.call(x) === '[object Object]', text = (x) => typeof x === 'string';

// ── a card's life ─────────────────────────────────────────────────────────────────────────────────────────────────────
const left = (life) => MAX_EVENTS - life.events.length, spare = (life) => MAX_BYTES - utf8(encode(life)).length;
/** may this change be signed into a card's life? life: as it would stand after it; what: 'level' or 'skin' */
export const room = calm((life, what) => left(life) >= (what === 'skin' ? FREE : 1) && spare(life) >= GIFT, () => false);
/** can this card take one more level? Asked before a search is run for one */
export const grows = calm((life) => left(life) > 1 && spare(life) >= LEVEL + GIFT, () => false);

/** who holds the card of this life: whoever it was last signed to */
export const ownerOf = calm((life) => life.events.reduce((o, e) => e.to || o, ''), () => '');
const levels = (life) => life.events.filter((e) => e.type === 'receipt').length;
/** of two lives of one card, the one that stands. mine: the player's keys. The one here is handed back as it came, and so is the other */
export const keeper = calm((here, there, mine) => {
  const a = here.events, b = there.events; let k = 0; while (k < a.length && k < b.length && canonical(a[k]) === canonical(b[k])) k++;
  if (k === b.length) return here;
  if (k === a.length) return there;
  // they part. If the card was yours when they did, what was signed to somebody else stands. If not, two of your keys were each given it by the drop, and one of them still has it
  const gone = (life) => !mine.includes(ownerOf(life)), yours = mine.includes(ownerOf({ events: a.slice(0, k) }));
  if (gone(here) !== gone(there)) return gone(here) === yours ? here : there;
  if (gone(here)) return here;
  return (levels(there) - levels(here) || b.length - a.length) > 0 ? there : here;
}, () => null);

// ── the record of play ────────────────────────────────────────────────────────────────────────────────────────────────
const list = (x) => (Array.isArray(x) ? x.filter(isObj) : []), texts = (x) => (Array.isArray(x) ? x.filter(text) : []), map = (x) => (isObj(x) ? x : {}), count = (x) => (Number.isSafeInteger(x) ? Math.max(0, x) : 0);
/** a map with each of its values read as one kind of thing; what reads as null is left out */
const each = (x, as) => Object.fromEntries(Object.entries(map(x)).map(([k, v]) => [k, as(v)]).filter(([, v]) => v !== null));
const of = (names, as, from) => Object.fromEntries(names.map((k) => [k, as(from[k])])), acts = (x) => of(['asked', 'keyed'], count, map(x));
const kit = (x) => (isObj(x) && Array.isArray(x.nodes) && x.nodes.every(Boolean) && Array.isArray(x.tools) ? x : null), party = (x) => (Array.isArray(x) ? texts(x) : null), line = (x) => (text(x) ? x : null);
const LISTS = ['clears', 'duels', 'items', 'strikes'], COUNTS = ['grew', 'played', 'won'], PLAYED = ['cups', 'receipts', 'results', 'runs'], RUN = ['acts', 'out', 'proofs', 'strikes'];
const run = (x) => (isObj(x) && text(x.set) && Object.hasOwn(SETS, x.set) && text(x.words) && RUN.every((k) => Array.isArray(x[k])) ? x : null);

/** a record of play as the game reads one: every part the kind of thing it is, or as a player has it who has just begun. What it does not know it leaves alone */
export function gameOf(x) {
  const g = map(x), p = map(g.play), guild = map(g.guild);
  return { ...g, v: 1, ...of(LISTS, list, g), births: of(['kept', 'refused'], count, map(g.births)), guild: { name: text(guild.name) ? guild.name : '', statements: list(guild.statements), n: count(guild.n) },
    heroActs: each(g.heroActs, acts), homes: each(g.homes, line), loadouts: each(g.loadouts, kit), parties: each(g.parties, party), talks: each(g.talks, party), tries: each(g.tries, count), record: isObj(g.record) && Array.isArray(g.record.log) ? g.record : null,
    play: { ...p, ...of(COUNTS, count, p), ...of(PLAYED, list, p), pins: texts(p.pins), days: map(p.days), seen: map(p.seen), run: run(p.run), last: isObj(p.last) ? p.last : null, sound: p.sound !== false, rope: p.rope !== false } };
}

const nameOf = (x) => x.sig || JSON.stringify(x);
/** two lists as one, each thing in it once; the first list's last, where the newest are kept */
const all = (a, b) => [...new Map([...b, ...a].map((x) => [nameOf(x), x])).values()];
const inTime = (l) => l.sort((x, y) => String(x.at).localeCompare(String(y.at))), most = (a, b) => Object.fromEntries(Object.keys({ ...a, ...b }).map((k) => [k, Math.max(a[k] || 0, b[k] || 0)]));
/** a run half way goes on, unless it was finished where more was played */
const goesOn = (a, b, runs) => a || (b && !runs.some((r) => r.words === b.words) ? b : null);
/** two records of one player as one. here: this browser's, whose sound and timer stay as they are set; there: the other */
export function joined(here, there) {
  const h = gameOf(here), t = gameOf(there), [a, b] = t.play.played >= h.play.played ? [t, h] : [h, t], both = (k) => all(a[k], b[k]), under = (k) => ({ ...b[k], ...a[k] }), times = (k) => inTime(all(a.play[k], b.play[k])), runs = times('runs');
  return { ...b, ...a, clears: both('clears'), duels: both('duels'), items: both('items'), strikes: both('strikes'), guild: a.guild.name ? a.guild : b.guild, record: a.record || b.record,
    heroActs: Object.fromEntries(Object.keys(under('heroActs')).map((k) => [k, most(map(a.heroActs[k]), map(b.heroActs[k]))])), homes: under('homes'), loadouts: under('loadouts'), parties: under('parties'), talks: under('talks'), tries: most(a.tries, b.tries),
    play: { ...b.play, ...a.play, cups: times('cups'), runs, run: goesOn(a.play.run, b.play.run, runs), receipts: all(a.play.receipts, b.play.receipts), days: { ...b.play.days, ...a.play.days }, seen: { ...b.play.seen, ...a.play.seen }, sound: h.play.sound, rope: h.play.rope } };
}

/** of two passes for a hero, the one signed later */
export const laterOf = calm((here, there) => (map(there).createdAt > (map(here).createdAt || '') ? there : here || null), () => null);

// ── the file ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const isKey = (k) => isObj(k) && text(k.pub) && text(k.pkcs8);
/**
 * The player in a key file → { ok, key: { pub, pkcs8 }, old: the keys they had before it, cards: the lives of the cards they
 * hold, gone: of those they gave away, notes, hero, game } | a refusal. A file saved before the record of play went along has game: null.
 */
export function playerOf(file) {
  const f = map(file);
  if (f.kind !== KIND) return no('this file is not a Kardlings key file');
  if (!isKey(f.key)) return no('there is no key in this file');
  return { ok: true, key: f.key, old: list(f.old).filter(isKey), cards: list(f.cards), gone: list(f.gone), notes: each(f.notes, (n) => (isObj(n) ? n : null)), hero: isObj(f.hero) ? f.hero : null, game: isObj(f.game) ? gameOf(f.game) : null };
}

export default { KIND, GIFT, LEVEL, FREE, room, grows, ownerOf, keeper, gameOf, joined, laterOf, playerOf };
