// src/sheet.mjs — YOUR SPREADSHEET: a file as people really save one, read as measurements a mind can grow on.
//
// The ground a card grows on takes numbers only (src/data.mjs ownGround). A real sales sheet or churn file has commas
// inside quotes, thousands separators, percent and currency signs, dates, blanks, yes and no, and columns of words. This
// reads all of those the same way every time:
//
//   a number      as it is, signs and separators taken off; a blank takes the column's middle value
//   a date        days since 1970 (2026-12-28, or 28/12/2026; a sheet whose first part never passes 12 while its second
//                 does is month first)
//   two words     1 for one of them, 0 for the other
//   a few words   one yes/no column for each of its commonest values
//
// Left out, each with its reason: columns mostly blank, all the same, row numbers and references, free text, and any
// column that alone puts almost every case in order, because it is the answer written another way. A mind reads sixteen
// measurements; a sheet with more keeps the sixteen that say the most on their own. Both are judged on the rows a mind
// grows on and no others, so the rows it is scored on stay unseen.
//
// The column to predict is guessed (a yes/no column by its name, or the last one; failing that, whether the last number
// is in its top half) and can always be changed. The same plan reads new rows later, so a card grown on last year's file
// scores this year's: every row gets its rank among the cases the card was judged on, the call its mind makes, and the
// rules it met, for and against. Each cell written here starts with a word of ours, so none can open as a formula.
//
// Pure and total: text in, text out, refusals in plain words. Nothing here can send a row anywhere.
import { auc, splitRows, MAXFEATS } from '../vendor/dex-frontier/vendor/living-seed/vendor/seed-library/seedlib.mjs';
import { FRESH_SPLIT } from '../vendor/dex-frontier/src/fresh.mjs';
import { calm, dice, shuffled, gathered } from './lane.mjs';
import { answer, seedsFor } from './mind.mjs';

export const FEW = 8;               // a column of words may take this many values
export const LEAST = 12;            // the fewest rows of each answer: two of them are then among the rows a card is judged on, and a lane needs two
export const TELL = 0.995;          // a column that alone orders the cases this well gives the answer away
export const OUTCOME = 'outcome';   // what the predicted column is called in the ground
export const MOST = 8000;           // the most rows a card grows on and is judged on; a longer sheet is dealt this many at random
/** the searches a card grows from, each [minds, the ones kept, generations]: quick ones first, so there is a number to look at */
export const ROUNDS = Object.freeze([[16, 4, 8], [16, 4, 8], [16, 4, 8], [24, 6, 12], [24, 6, 12], [32, 8, 24], [32, 8, 24], [40, 8, 30]]);
/** the same searches for one sheet and one question, with their seeds: the same rows always grow the same card */
export const searchesOf = calm((ground) => { const seeds = seedsFor('kardlings/sheet/' + ground, ROUNDS.length); return ROUNDS.map(([population, elites, generations], n) => ({ seed: seeds[n], grow: { population, elites, generations } })); }, () => []);
const no = (why) => ({ ok: false, why });
const QUOTE = '\x22', DAY = 86400000;
const YES = /^(1|y|yes|true|t|churn(ed)?|left|won|bought|converted|default(ed)?|late|cancell?ed|fraud|returned|renewed|accepted|approved)$/i;
const ASKED = /churn|left|leave|cancel|bought|purchas|convert|default|paid|won|lost|fraud|return|renew|respon|subscri|outcome|target|label|result|status|closed|accept|approv/i;
const REFERENCE = /(^|[^a-z])(id|ref|reference|number|no|code|phone|zip|postcode|sku)$/i;

/** the cells of a file, a row a line; quotes keep separators and line breaks inside a cell, two quotes are one */
export const cut = calm((body, sep) => {
  const rows = [[]];
  let cell = '', inside = false;
  const end = () => { rows.at(-1).push(cell.trim()); cell = ''; };
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (inside) { if (c !== QUOTE) cell += c; else if (body[i + 1] === QUOTE) { cell += QUOTE; i++; } else inside = false; }
    else if (c === QUOTE) inside = true;
    else if (c === sep) end();
    else if (c === '\n') { end(); rows.push([]); }
    else cell += c;
  }
  end();
  return rows.filter((r) => r.some(Boolean));
}, () => []);

/** read a file's text: the separator is whichever the first line uses most. → { ok, head, rows } | a refusal */
export function readSheet(text) {
  if (typeof text !== 'string' || !text.trim()) return no('the file is empty');
  const body = text.replace(/^\uFEFF/, ''), first = body.split('\n', 1)[0], count = (s) => first.split(s).length;
  const [names, ...rows] = cut(body, [',', ';', '\t', '|'].reduce((a, b) => (count(b) > count(a) ? b : a)));
  if (!rows.length) return no('the file has a first line and nothing under it');
  const head = [];
  names.forEach((n, k) => { const base = n || 'column ' + (k + 1); let name = base; for (let t = 2; head.includes(name); t++) name = base + ' ' + t; head.push(name); });
  const odd = rows.findIndex((r) => r.length > head.length);
  if (odd !== -1) return no('row ' + (odd + 1) + ' has ' + rows[odd].length + ' cells and the first line has ' + head.length);
  return { ok: true, head, rows: rows.map((r) => head.map((_, k) => r[k] ?? '')) };
}

/** the number in a cell, or null: 1,234.5 · 12% · -3 · 4,5 (a decimal comma) */
export const numberIn = calm((cell) => {
  const s = cell.replace(/[\s%\u00A3$\u20AC]/g, ''), t = /^-?\d+,\d{1,2}$/.test(s) ? s.replace(',', '.') : s.replace(/,(?=\d{3})/g, '');
  return /^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? Number(t) : null;
}, () => null);

/** the day in a cell, or null; `american` reads 12/28/2026 */
export const dayIn = calm((cell, american) => {
  const a = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(cell), b = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})/.exec(cell);
  if (a) return Date.UTC(a[1], a[2] - 1, a[3]) / DAY;
  return b ? Date.UTC(b[3], b[american ? 1 : 2] - 1, b[american ? 2 : 1]) / DAY : null;
}, () => null);

const middle = (xs) => { const s = xs.slice().sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };
const tally = (cells) => { const n = new Map(cells.map((c) => [c, 0])); for (const c of cells) n.set(c, n.get(c) + 1); return [...n].sort((p, q) => q[1] - p[1]).map(([value]) => value); };

/** how a column reads: { kind: 'number' | 'date' | 'two' | 'few', … } or { kind: 'out', why } */
export const kindOf = calm((name, cells) => {
  const full = cells.filter(Boolean), values = tally(full);
  if (full.length * 2 < cells.length) return { kind: 'out', why: 'more than half of it is blank' };
  if (values.length === 1) return { kind: 'out', why: 'every row is the same' };
  if (values.length === 2) { const yes = values.find((v) => YES.test(v)) || values[1]; return { kind: 'two', yes, no: values.find((v) => v !== yes) }; }
  const nums = full.map(numberIn);
  if (!nums.includes(null)) {
    const all = values.length === full.length;
    if (all && (REFERENCE.test(name) || nums.slice(1).every((x, k) => x - nums[k] === 1))) return { kind: 'out', why: 'it is a row number or a reference' };
    return { kind: 'number', fill: middle(nums) };
  }
  const american = full.some((c) => dayIn(c, true) !== null && Number(c.split(/[/.]/)[1]) > 12), days = full.map((c) => dayIn(c, american));
  if (!days.includes(null)) return { kind: 'date', american, fill: middle(days) };
  return values.length <= FEW ? { kind: 'few', values } : { kind: 'out', why: 'it is free text' };
}, () => ({ kind: 'out', why: 'it cannot be read' }));

/** is this cell the case a question asks about? */
export const isYes = calm((q, cell) => ('over' in q ? numberIn(cell) > q.over : cell === q.yes), () => false);

/** the questions a sheet can answer: [{ column, yes, no }] or, for a number, [{ column, over }]; the best guess first */
export const questionsOf = calm((head, rows) => {
  const kinds = head.map((column, k) => ({ column, ...kindOf(column, rows.map((r) => r[k])) }));
  const enough = (q) => { const yes = rows.filter((r) => isYes(q, r[head.indexOf(q.column)])).length; return Math.min(yes, rows.length - yes) >= LEAST; };
  const asked = (list) => [...list.filter((q) => ASKED.test(q.column)), ...list.filter((q) => !ASKED.test(q.column))];
  const ask = (kind, of) => asked(kinds.filter((c) => c.kind === kind).map(of).filter(enough).reverse());
  return [...ask('two', (c) => ({ column: c.column, yes: c.yes, no: c.no })), ...ask('number', (c) => ({ column: c.column, over: c.fill }))];
}, () => []);
/** a question in words: Churn is Yes · Sales over 420 */
export const sayQuestion = calm((q) => ('over' in q ? q.column + ' over ' + q.over : q.column + ' is ' + q.yes), () => '');

/** a sheet's rows, or MOST of them drawn at random when it is longer: the same sheet always gives the same draw */
export const drawRows = calm((rows) => (rows.length > MOST ? shuffled(rows, dice('kardlings/sheet/' + rows.length)).slice(0, MOST) : rows), () => []);
/** the rows a mind will grow on: the same cut src/data.mjs ownGround makes, which looks at nothing but the answers */
export const growOn = calm((y) => {
  const seen = splitRows({ y }, y.map((_, i) => i), FRESH_SPLIT.test, FRESH_SPLIT.testSeed).rest;
  return splitRows({ y }, seen, FRESH_SPLIT.gate, FRESH_SPLIT.gateSeed).rest;
}, () => []);

const clean = (s) => s.replace(/[,\x22\s]+/g, ' ').trim();
/** one measurement read from a row's cell */
const read = { number: (m, c) => numberIn(c) ?? m.fill, date: (m, c) => dayIn(c, m.american) ?? m.fill, is: (m, c) => Number(c === m.value) };

/**
 * How to read a sheet as measurements for one question. → { ok, question, measures: [{ name, from, read, … }], out:
 * [{ name, why }] } | a refusal. At most sixteen measures, the most a mind can read.
 */
export const planOf = calm((head, rows, question) => {
  const at = question ? head.indexOf(question.column) : -1;
  if (at === -1) return no('no column of this sheet has two answers with at least ' + LEAST + ' rows each, so there is nothing to predict');
  const y = rows.map((r) => Number(isYes(question, r[at]))), grown = growOn(y), told = grown.map((i) => y[i]), found = [], out = [];
  head.forEach((name, k) => {
    if (k === at) return;
    const cells = rows.map((r) => r[k]), c = kindOf(name, cells);
    if (c.kind === 'out') { out.push({ name, why: c.why }); return; }
    const made = c.kind === 'two' ? [{ name: clean(name + ' is ' + c.yes), from: name, read: 'is', value: c.yes }]
      : c.kind === 'few' ? c.values.map((v) => ({ name: clean(name + ' is ' + v), from: name, read: 'is', value: v })) : [{ ...c, name: clean(name), from: name, read: c.kind }];
    const sized = made.map((m) => ({ m, says: Math.abs(auc(grown.map((i) => read[m.read](m, cells[i])), told) - 0.5) }));
    if (sized.some((x) => x.says >= TELL - 0.5)) out.push({ name, why: 'it gives the answer away' }); else found.push(...sized);
  });
  if (!found.length) return no('no column besides the answer can be read as a measurement');
  const kept = found.slice().sort((a, b) => b.says - a.says).slice(0, MAXFEATS);
  return { ok: true, question, measures: found.filter((x) => kept.includes(x)).map((x) => x.m), out: [...out, ...found.filter((x) => !kept.includes(x)).map((x) => ({ name: x.m.name, why: 'sixteen others say more' }))] };
}, () => no('this sheet cannot be read'));

/** the measurements of one row, by name; what a row lacks is left out, so the mind can say what it is missing */
const measured = (plan, head, row) => Object.fromEntries(plan.measures.filter((m) => head.includes(m.from)).map((m) => [m.name, read[m.read](m, row[head.indexOf(m.from)])]));
/** the same for whoever asks: junk has no measurements */
export const caseOf = calm(measured, () => ({}));

/** the sheet as the plain table a ground is opened from: the plan's measurements, then the outcome */
export const tableOf = calm((plan, head, rows) => {
  const names = plan.measures.map((m) => m.name), at = head.indexOf(plan.question.column);
  const lines = rows.map((r) => { const x = measured(plan, head, r); return [...names.map((n) => x[n]), isYes(plan.question, r[at]) ? 'yes' : 'no'].join(','); });
  return [[...names, OUTCOME].join(','), ...lines].join('\n');
}, () => '');

const quoted = (c) => (/[,\x22\n]/.test(c) ? QUOTE + c.replaceAll(QUOTE, QUOTE + QUOTE) + QUOTE : c);

const plain = (r) => r.feat + ' ' + r.op + ' ' + r.v;
/** the rules of one sign that a row met, in words, the strongest first (a sheet's mind has one department: one scale) */
const side = (met, sign, word, say) => { const found = met.filter((r) => Math.sign(r.w) === sign).sort((a, b) => Math.abs(b.w) - Math.abs(a.w)).map((r) => say(r)).filter(Boolean); return found.length ? word + found.join(', ') : null; };
/** a rule the mind holds twice is one reason, for or against by what its weights come to */
const whyOf = (fired, say) => { const met = gathered(fired); return [side(met, 1, 'for: ', say), side(met, -1, 'against: ', say)].filter(Boolean).join('. ') || 'it meets none of the rules'; };

/**
 * Score new rows with a grown mind. judged — the scores its mind gave the cases it was judged on; a row's rank is the
 * share of those it scores above. say — a rule in words, or nothing for one that says nothing.
 * → { ok, csv, rows: [{ rank, call, why }], yes } | a refusal naming what is missing
 */
export const scoreSheet = calm((plan, mind, judged, head, rows, say) => {
  const missing = plan.measures.filter((m) => !head.includes(m.from)).map((m) => m.from);
  if (missing.length) return no('this sheet has no column called ' + [...new Set(missing)].join(', '));
  const words = typeof say === 'function' ? say : plain;
  const got = rows.map((r) => { const a = answer(mind, measured(plan, head, r)); return { rank: Math.round((100 * judged.filter((s) => s < a.score).length) / judged.length), call: a.label ? 'yes' : 'no', why: whyOf(a.fired, words) }; });
  const title = [...head, 'kardling rank', 'kardling says ' + sayQuestion(plan.question), 'kardling why'].map(quoted).join(',');
  return { ok: true, rows: got, yes: got.filter((x) => x.call === 'yes').length, csv: [title, ...rows.map((r, k) => [...r.map(quoted), got[k].rank, got[k].call, quoted(got[k].why)].join(','))].join('\n') + '\n' };
}, () => no('this sheet cannot be scored by that card'));

export default { FEW, TELL, OUTCOME, MOST, ROUNDS, searchesOf, readSheet, numberIn, dayIn, kindOf, questionsOf, isYes, sayQuestion, drawRows, growOn, planOf, caseOf, tableOf, scoreSheet };
