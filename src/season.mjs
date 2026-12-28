// src/season.mjs — THE SEASON: a ladder that starts again every month, and one deal a day that is the same for everyone.
//
// A season is a calendar month (UTC). Its fifteen rivals are dealt from its name, so everyone climbs the same ladder; each
// is the foe's rule at a level (src/foe.mjs) with a rating of its own, and says so. You start at 1000; when a month turns,
// half of what you gained or lost against 1000 is carried over. A ranked match moves you by the arena's own rule: K times
// your score less the score expected of you (src/arena.mjs expected). Your next rival is the nearest rating to yours that
// is not the one you have just played.
//
// Pure: the date is handed in as text. Total: a result that is not one is left out, and counted.
import { calm, dice, shuffled } from './lane.mjs';
import { expected, RATING, K } from './arena.mjs';
import { LEVELS } from './foe.mjs';

export const RIVALS = 15;
export const SETS = Object.freeze(['telco', 'shop', 'credit', 'adult', 'bank']);   // the businesses a match can be dealt from
const FIRST = Object.freeze(['Amber', 'Brass', 'Cedar', 'Delta', 'Ember', 'Flint', 'Garnet', 'Harbour', 'Indigo', 'Juniper', 'Kestrel', 'Lantern', 'Marble', 'Nettle', 'Onyx', 'Pewter', 'Quartz', 'Raven', 'Slate', 'Tundra']);
const LAST = Object.freeze(['Abacus', 'Beacon', 'Cipher', 'Dynamo', 'Engine', 'Fathom', 'Gambit', 'Hatch', 'Index', 'Ledger', 'Metric', 'Needle', 'Oracle', 'Piston', 'Quorum', 'Ratio', 'Sonar', 'Tally', 'Vector', 'Wager']);
const isObj = (x) => Object.prototype.toString.call(x) === '[object Object]';
const MONTH = /^\d{4}-\d{2}/, DAY = /^\d{4}-\d{2}-\d{2}/;

/** the season a moment falls in: '2026-12' (null for text that is no date) */
export const seasonOf = calm((iso) => { const m = MONTH.exec(String(iso)); return m ? m[0] : null; }, () => null);

/** the deal of a day, the same on every device: { words, set, level } (null for text that is no date) */
export const dailyOf = calm((iso) => {
  const m = DAY.exec(String(iso));
  if (!m) return null;
  const words = 'daily/' + m[0], r = dice(words);
  return { words, set: SETS[Math.floor(r() * SETS.length)], level: LEVELS[2] };
}, () => null);

/** a season's rivals, lowest rating first: [{ id, name, level, edge, set, rating }] */
export const rivalsOf = calm((season) => {
  const r = dice('kardlings/season/' + season), first = shuffled(FIRST, r), last = shuffled(LAST, r);
  return Array.from({ length: RIVALS }, (_, k) => ({ id: season + '/' + k, name: first[k] + ' ' + last[k], level: LEVELS[Math.floor((k * LEVELS.length) / RIVALS)], edge: k > 11,
    set: SETS[Math.floor(r() * SETS.length)], rating: 800 + k * 45 + Math.floor(r() * 40) }));
}, () => []);

/** what a season starts you on, from where the last one left you */
export const carried = calm((rating) => RATING + Math.round((rating - RATING) / 2), () => RATING);

/**
 * Your ladder from every ranked result so far, oldest first: [{ season, rival, won: true | false | null (a tie) }].
 * → { season, rating, played, won, streak, best, place, table: [{ name, rating, you }], next, skipped }
 */
export const ladderOf = calm((results, season) => {
  let rating = RATING, at = null, tally = {}, skipped = 0;
  const open = (s) => { rating = at === null ? RATING : carried(rating); at = s; tally = { played: 0, won: 0, streak: 0, best: rating, last: null }; };
  for (const x of Array.isArray(results) ? results : []) {
    const rival = isObj(x) && typeof x.season === 'string' ? rivalsOf(x.season).find((v) => v.id === x.rival) : null;
    if (!rival) { skipped++; continue; }
    if (x.season !== at) open(x.season);
    const score = { true: 1e6, false: 0 }[x.won] ?? 5e5;
    rating += Math.round((K * (score - expected(rating, rival.rating))) / 1e6);
    tally = { played: tally.played + 1, won: tally.won + Number(score === 1e6), streak: score === 1e6 ? tally.streak + 1 : 0, best: Math.max(tally.best, rating), last: rival.id };
  }
  if (season !== at) open(season);
  const rivals = rivalsOf(season), far = (v) => Math.abs(v.rating - rating);
  const [next] = rivals.filter((v) => v.id !== tally.last).sort((a, b) => far(a) - far(b));   // as near as each other: the lower rated of the two
  const table = [...rivals.map((v) => ({ name: v.name, rating: v.rating, you: false })), { name: 'You', rating, you: true }].sort((a, b) => b.rating - a.rating || Number(b.you) - Number(a.you));
  return { season, rating, played: tally.played, won: tally.won, streak: tally.streak, best: tally.best, place: table.findIndex((v) => v.you) + 1, table, next, skipped };
}, () => null);

export default { RIVALS, SETS, seasonOf, dailyOf, rivalsOf, carried, ladderOf };
