// tools/papers/facts.mjs — EVERY NUMBER THE PAPERS QUOTE, read from the record it was measured into or worked out here by
// the kernel that decides it. A paper that needs a number nobody measured cannot be written: a missing record is an error.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { SETS, openSet, viewOf, ownGround } from '../../src/data.mjs';
import { organOf, searchOf, scoreRow } from '../../src/mind.mjs';
import { readSheet, questionsOf, planOf, tableOf, searchesOf, scoreSheet, OUTCOME, LEAST } from '../../src/sheet.mjs';
import { CORE, LATER } from '../shell-list.mjs';
import { quotes, asCsv } from '../quotes.mjs';
import { worldBossesOf, bossesOf } from '../../src/raid.mjs';
import { layOut, move } from '../../src/table.mjs';
import { plan } from '../../src/foe.mjs';
import { viewOf as seat } from '../../src/match.mjs';
import { debrief } from '../../src/debrief.mjs';
import { costCase, YEARS } from '../../src/cost.mjs';
import { teamCase, sourcesOf } from '../../src/teamcase.mjs';
import { ASKS, PROTECTED, SPARE, nameOf, deptOf, ruleOf, ruleOwn, linesOf, pts, diff, num, askOf } from '../../game/words.js';

export const at = (p) => new URL('../../' + p, import.meta.url);
export const json = (p) => { if (!existsSync(at(p))) throw new Error(p + ' is missing: measure it first'); return JSON.parse(readFileSync(at(p), 'utf8')); };
export const LIVE = 'https://sjgant80-hub.github.io/kardlings/';
export const CREDITS = ['Powered by the Konomi architecture, created by Thomas Frumkin.', 'DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.'];
export const PAPERS_OF_HIS = ['Dual-Map Ethical Reasoning', 'The Laws of Entropy-Time', 'Dream State Architecture', 'NEXUS'];
export const money = (x) => (x >= 1000 ? '£' + num(Math.round(x)) : x >= 1 ? '£' + x.toFixed(2) : x >= 0.01 ? Math.round(x * 100) + 'p' : 'under 1p');
export const secs = (ms) => (ms / 1000).toFixed(1) + ' s', BAR = 0.6;
export { pts, diff, num, nameOf, deptOf, askOf, YEARS };

/** what each organ is about, in plain words (its sealed wording is in its prereg.json, and is never edited) */
export const ORGAN = {
  1: 'A card is one picture that carries its whole life', 2: 'A card grows its own mind on your device', 3: 'A level is a gain anyone can re-run', 4: 'Fusion: a child must beat both parents', 5: 'A card changes hands by signature, once',
  6: 'Cards of one business answer together', 7: 'The whole drop re-runs from card #0001', 8: 'More cards, and the record still replays', 9: 'Two cards duel on one sealed batch', 10: 'Kits and parties', 11: 'The campaign, and a kit chosen by measurement', 12: 'A duel watched case by case; cups', 13: 'The tie rule',
  14: 'Asked in words, a card answers from its rules or not at all', 15: 'Guilds stand exactly as their members signed', 16: 'Combos, and a team shrunk into one card', 17: 'The hero: rules first, memory next, your own key last', 18: 'A hundred tools, each a card only if its tests passed',
};

async function grounds() {
  const out = [], src = json('data/SOURCES.json').files, open = {};
  for (const [set, d] of Object.entries(SETS)) {
    const files = Object.keys(d.files), g = await openSet(set, Object.fromEntries(files.map((f) => [f, new Uint8Array(readFileSync(at('data/' + f)))]))); if (!g.ok) throw new Error(g.why);
    const { ds } = g, n = (rows) => rows.length, yes = (rows) => rows.reduce((a, i) => a + ds.y[i], 0), s = src.find((x) => x.path === 'data/' + files[0]); open[set] = g;
    out.push({ set, name: ASKS[set].name, ask: ASKS[set].ask, rows: ds.y.length, fit: n(ds.fitRows), gate: n(ds.gateRows), gateYes: yes(ds.gateRows), test: n(ds.testRows), departments: Object.keys(ds.silos).length, dataset: s.dataset, licence: s.licence });
  }
  return { rows: out, open };
}

/** one real match, played out by the kernels the board plays with: you by the hint's rule, the foe a Regular */
export function traced(ground, man, vocab, words = 'paper/1') {
  const book = { drop: [man.first, ...man.cards], bar: Math.round(man.bar * 1e6), grounds: { [ground.id]: ground }, grow: organOf }, voc = vocab.sets ? vocab.sets.telco : vocab.telco, turns = []; let T = layOut({ set: 'telco', data: [ground.id, null, null], words, level: 'regular', edge: false, mine: [], guests: [null, null] }, book); if (!T.ok) throw new Error(T.why);
  const of = (id) => ({ name: nameOf(id), dept: deptOf(T.cards[id].f.depts[0]), gate: T.cards[id].gate, cost: T.cards[id].cost, hearts: T.cards[id].hearts });
  const go = (x) => { const r = move(T, x); if (!r.ok) throw new Error(r.why); T = r.table; for (const e of r.events) { if (e.e === 'turn') turns.push({ turn: e.turn, mine: [], foes: [], trades: [], falls: [] }); const t = turns.at(-1); if (e.e === 'play') (e.by ? t.foes : t.mine).push({ ...of(e.card), lane: e.lane, was: e.was, power: e.power }); else if (e.e === 'trade') t.trades.push({ lane: e.lane, a: nameOf(e.cards[0]), b: nameOf(e.cards[1]), hits: e.hits, broke: e.broke }); else if (e.e === 'fall') t.falls.push({ by: e.by, name: nameOf(e.card), lane: e.lane }); } };
  go({ do: 'keep', swap: [] });
  while (T.state.phase === 'play') {
    const t = turns.at(-1), look = (lane, units, card) => T.judge.power(lane, [...units, { id: card, kept: 0 }].map((u) => ({ id: u.id, kept: Math.min(T.cards[u.id].hearts, u.kept || Infinity) })));
    for (const m of plan(seat(T.state, 0), 'sharp', words + '/you', look)) go({ do: 'play', ...m }); go({ do: 'end' }); t.after = T.state.lanes.map((l) => l.power.slice());
  }
  const first = turns[0].mine[0], id = Object.keys(T.cards).find((k) => nameOf(k) === first.name && T.cards[k].gate === first.gate);
  const crowds = T.state.lanes.map((l, k) => ({ power: l.power.slice(), places: l.sides.map((units) => T.judge.crowd(k, units)) }));
  return { words, turns, crowds, result: T.state.result, fell: debrief(T, 0).map((r) => ({ ...r, name: nameOf(r.id) })), card: { ...of(id), id, rules: linesOf(T.cards[id].f.rules.map((r) => ({ ...r, say: ruleOf(r, voc) }))) } };
}

/** the brochure's worked example: the made-up quotes grown as the game grows any sheet, then scored on quotes it never saw */
export function worked() {
  const all = quotes(1200), old = readSheet(asCsv(all.head, all.rows.slice(0, 900))), fresh = readSheet(asCsv(all.head, all.rows.slice(900))), q = questionsOf(old.head, old.rows)[0], plan = planOf(old.head, old.rows, q), g = ownGround(tableOf(plan, old.head, old.rows), { target: OUTCOME, positive: 'yes', name: 'quotes' }); if (!plan.ok || !g.ok) throw new Error(plan.why || g.why);
  const o = searchesOf(g.id).map((x) => organOf(searchOf('quotes', x.seed, x.grow), viewOf(g, 'quotes'), BAR)).reduce((a, b) => (b.gate > a.gate ? b : a)), mind = { organs: [{ domain: 'quotes', state: o.state, body: o.body }], coupling: null, threshold: o.body.threshold };
  const s = scoreSheet(plan, mind, g.ds.gateRows.map((i) => scoreRow(mind, g, i)), fresh.head, fresh.rows, (r) => { const t = ruleOwn(r, plan); return t.startsWith(SPARE) ? null : t; }); if (!s.ok || o.state !== 'live') throw new Error('the worked example made no card'); const last = fresh.head.length - 1;
  const row = (k) => [...fresh.rows[k].slice(0, last), String(s.rows[k].rank), s.rows[k].call, s.rows[k].why, fresh.rows[k][last]], order = s.rows.map((_, k) => k).sort((a, b) => s.rows[b].rank - s.rows[a].rank || a - b), fifth = Math.round(order.length / 5), won = (ks) => [ks.filter((k) => fresh.rows[k][last] === 'Yes').length, ks.length];
  return { rows: old.rows.length, fresh: fresh.rows.length, gate: o.gate, head: [...fresh.head.slice(0, last), 'rank', 'says won', 'why', 'what happened'], sample: [...order.slice(0, 3), ...order.slice(-3)].map(row), top: won(order.slice(0, fifth)), low: won(order.slice(-fifth)), rules: linesOf(o.body.rules.map((r) => ({ ...r, say: ruleOwn(r, plan) }))) };
}

/** the share of everyone it happened to that stands in the top fifth of a card's list, ties at the edge split evenly */
export function inTopFifth(scores, y) {
  const n = scores.length / 5, order = scores.map((s, k) => [s, y[k]]).sort((a, b) => b[0] - a[0]), edge = order[Math.ceil(n) - 1][0], over = order.filter((x) => x[0] > edge), tied = order.filter((x) => x[0] === edge), yes = (xs) => xs.reduce((a, x) => a + x[1], 0);
  return (yes(over) + ((n - over.length) / tied.length) * yes(tied)) / yes(order);
}
const FIFTHS = { telco: ['customers', 'left'], shop: ['visitors', 'bought'], bank: ['people called', 'said yes'], adult: ['adults', 'made over 50K'], credit: ['card holders', 'missed a payment'] };
/** one card a business: the middle one of its strongest department, on the rows no card grew on */
function fifths(open, man, departments) {
  const cards = [man.first, ...man.cards];
  return Object.entries(FIFTHS).map(([set, [who, did]]) => {
    const g = open[set], d = departments.filter((x) => x.set === set)[0], mine = cards.filter((c) => c.domain === d.domain).sort((a, b) => a.gate - b.gate), c = mine[mine.length >> 1], o = organOf(c.recipe, viewOf(g, d.domain), BAR), mind = { organs: [o], coupling: null, threshold: o.body.threshold }; if (o.gate !== c.gate) throw new Error(c.card + ' does not regrow to its number');
    return { set, say: `${ASKS[set].name}: ${num(g.ds.gateRows.length)} ${who}`, share: inTopFifth(g.ds.gateRows.map((i) => scoreRow(mind, g, i)), g.ds.gateRows.map((i) => g.ds.y[i])), name: ASKS[set].name, rows: g.ds.gateRows.length, who, did, gate: c.gate, card: nameOf(c.card) };
  });
}
/** everything the game loads, the hospital's records with it: what a copy on your own server weighs */
function shell() {
  const files = [...CORE, ...LATER, 'data/diabetic_data.csv']; return { files: files.length, mb: Math.round(files.reduce((a, f) => a + statSync(at(f)).size, 0) / 1e6) };
}

export async function facts() {
  const receipt = json('data/witness/receipt.json'), man = json('drop/manifest.json'), admission = json('drop/admission.json'), vocab = json('data/vocab.json'), basis = json('vendor/sovereign-enterprise/data/basis.json'), lock = json('data/prices.lock.json');
  const organs = Array.from({ length: 18 }, (_, i) => { const k = i + 1, v = json(`data/organ-${k}/verdict.json`), p = json(`data/organ-${k}/prereg.json`); return { k, title: ORGAN[k], blind: !p.disclosure, rulings: v.verdicts.map((x) => ({ id: x.id, held: x.pass, claim: x.claim, saw: x.saw })) }; });
  const all = organs.flatMap((o) => o.rulings.map((r) => ({ ...r, k: o.k }))), kernels = readdirSync(at('src')).filter((f) => f.endsWith('.mjs')), g = await grounds();
  const departments = admission.departments.map((d) => ({ set: d.set, domain: d.domain, name: ASKS[d.set].name + ', ' + deptOf(d.domain).toLowerCase(), best: Math.max(...d.gates), admitted: d.admitted })).sort((a, b) => b.best - a.best), worlds = worldBossesOf(admission), bosses = bossesOf(admission);
  if (departments.length !== 23 || !worlds.length || !bosses.length) throw new Error('the admission record does not read as it did');
  const work = (cases, minutes, seats) => { const c = costCase({ cases: cases / 12, minutes, tokensIn: 150, tokensOut: 2, ms: 0.1 }, lock), t = teamCase(basis, { cases: Math.max(1, Math.round(cases / 12)), minutes, seats, years: YEARS }); if (!c.ok || !t.ok) throw new Error(c.why || t.why); return { cases, minutes, seats, hand: c.total.hand, rented: c.total.rented, card: c.total.card, seat: t.over.rentSeats - t.over.today, aws: t.versus.aws, model: c.model, used: c.used, team: t }; };
  const first = organOf(man.first.recipe, viewOf(g.open.shop, man.first.domain), man.bar), voc = vocab.sets ? vocab.sets.shop : vocab.shop;
  const game = Object.fromEntries(['play', 'fps', 'balance'].map((k) => [k, json(`data/game/${k}.json`)]));
  return {
    when: new Date(game.play.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), least: LEAST, receipt, organs, rulings: all.length, held: all.filter((r) => r.held).length, failed: all.filter((r) => !r.held), saw: (k, id) => organs[k - 1].rulings.find((r) => r.id === id).saw,
    kernels, gated: new Map(receipt.kernels.map((x) => [x.src.slice(4), x])), grounds: g.rows, departments, worlds, bosses, man, cards: 1 + man.cards.length, vendor: [...json('vendor/SOURCES.json').sources, json('vendor/light/SOURCE.json')], trace: traced(g.open.telco, man, vocab),
    first: { id: man.first.card, name: nameOf(man.first.card), domain: man.first.domain, gate: man.first.gate, recipe: man.first.recipe, rules: linesOf(first.body.rules.map((r) => ({ ...r, say: ruleOf(r, voc) }))) },
    worked: worked(), fifths: fifths(g.open, man, departments), shell: shell(), kit: organs[9].rulings.find((r) => r.id === 'Q3').saw.match(/\d+ of \d+/g).flatMap((x) => x.split(' of ').map(Number)), gatedCount: receipt.kernels.length, protectedCount: PROTECTED.length, protectedNames: [...PROTECTED].sort(),
    costs: [work(10000, 2, 2), work(100000, 2, 10), work(1000000, 2, 100)], sources: { cost: work(100000, 2, 10).used.sources, team: sourcesOf(basis), lock }, ...game,
  };
}
