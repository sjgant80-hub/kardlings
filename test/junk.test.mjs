// junk.test.mjs — every function of every rule file the game added is handed junk in every seat, and then what it is really
// handed with one part of it knocked out. Each answers or refuses in words; none throws. A file added to src/ later is
// tried here without being named. (The twenty-nine files that were here before the game have fuzz tests of their own, and
// their bytes are pinned by the sealed experiments that used them.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { toy, toyDrop, memory, key } from './helpers.mjs';

const BEFORE = 'arena breed build campaign card claims copy cost data dossier drop earn evidence gear guild hero item kit learn mesh mind raid registry replay sandbox shrink talker teamcase tournament'.split(' ');
const files = readdirSync(new URL('../src/', import.meta.url)).filter((f) => f.endsWith('.mjs')).map((f) => f.slice(0, -4)).filter((f) => !BEFORE.includes(f)), G = {};
for (const f of files) G[f] = await import('../src/' + f + '.mjs');
const JUNK = [undefined, null, NaN, -1, 1.5, 1e300, '', 'x', true, [], {}, [null], { length: 5 }, () => 1, Symbol('s'), 10n, Object.create(null), new Uint8Array(3)];
const calls = async (f, tries) => { for (const t of tries) await f(...t); return tries.length; };

test('junk in every seat of every function is answered, never thrown', async () => {
  assert.ok(files.length >= 15); let n = 0;
  for (const f of files) for (const [name, rule] of Object.entries(G[f])) {
    if (typeof rule !== 'function') continue;
    const tries = [[], ...JUNK.flatMap((a) => [[a], [a, a, a], [a, a, a, a, a, a], ...JUNK.map((b) => [a, b])])];
    try { n += await calls(rule, tries); } catch (e) { assert.fail(f + '.' + name + ' threw: ' + e.message); }
  }
  assert.ok(n > 30000, n + ' calls');
});

test('what each says to something it cannot read', async () => {
  const says = { 'lane.scoreOf': 0, 'lane.scoresOf': [], 'lane.powerOf': 500000, 'lane.placesOf': [], 'lane.pairsOf': [], 'lane.callsOf': [], 'lane.hitsOf': [0, 0], 'lane.shuffled': [], 'lane.gathered': [],
    'match.resultOf': { won: null, lanes: [], margin: 0 }, 'match.viewOf': null, 'match.open': [], 'deck.costOf': 1, 'deck.poolOf': [], 'deck.takePlace': [], 'deck.ownOf': [], 'foe.swaps': [], 'foe.plan': [], 'table.mindsOf': [], 'table.numberOf': null, 'table.peek': null,
    'matchproof.needs': [], 'debrief.playedBy': [], 'debrief.misledBy': null, 'debrief.debrief': [], 'debrief.carriedBy': null, 'run.bossOf': null, 'run.beginRun': null, 'run.placeOf': null, 'run.dealOf': '', 'run.together': 0, 'run.offerOf': [], 'run.starsOf': 0, 'runproof.matchAct': null,
    'sheet.cut': [], 'sheet.numberIn': null, 'sheet.dayIn': null, 'sheet.kindOf': { kind: 'out', why: 'it cannot be read' }, 'sheet.questionsOf': [], 'sheet.isYes': false, 'sheet.sayQuestion': '', 'sheet.drawRows': [], 'sheet.growOn': [], 'sheet.caseOf': {}, 'sheet.tableOf': '',
    'carry.scaleOf': [], 'carry.pressed': null, 'book.columnOf': -1, 'book.headingAt': -1 };
  for (const [at, want] of Object.entries(says)) { const [f, name] = at.split('.'); assert.deepEqual(await G[f][name](undefined), want, at); }
  const odd = Symbol('odd'); assert.deepEqual([G.season.seasonOf(odd), G.season.dailyOf(Object.create(null)), G.season.rivalsOf(odd), G.season.carried(odd), G.season.ladderOf([], odd).table.length, G.run.mapOf(odd), G.run.levelOf('sharp', odd), G.sheet.searchesOf(odd), G.carry.opens(odd), G.book.showsDay(1, Object.create(null))], [null, null, [], 1000, 1, [], 'rookie', [], false, false]);
  assert.equal(G.lane.dice({ toString() { throw new Error('no words'); } })(), G.lane.dice(Object.create(null))(), 'words that are none give one and the same stream');
  const refused = { 'lane.dealLanes': [{ id: 'g', ds: { gateRows: [1] } }], 'deck.dealDecks': ['w', [], null], 'table.move': [{ state: {} }, { do: 'end' }], 'matchproof.playThrough': [], 'run.replayRun': ['w'], 'sheet.planOf': [['a'], null, { column: 'a' }], 'sheet.scoreSheet': [{}] };
  for (const [at, args] of Object.entries(refused)) { const [f, name] = at.split('.'), r = G[f][name](...args); assert.equal(r.ok, false, at); assert.match(r.why, /^[a-z].{8,}[^.]$/, at); }
});

// ── the real thing, with one part of it knocked out ────────────────────────────────────────────────────────────────────
const { table: { layOut, move, mindsOf }, match: { viewOf }, deck: { poolOf }, sheet, run: { beginRun, advance, placeOf, dealOf, levelOf } } = G, me = await key('junk');
const ground = toy({ n: 600, departments: ['a', 'b', 'c'], seed: 5 }), drop = toyDrop(ground, { n: 36 }), grow = memory(), book = { grow, drop, bar: 500000, grounds: { [ground.id]: ground } }, pool = poolOf(drop, 'toy');
const card = (c) => ({ id: c.card, recipes: [c.recipe], bar: 500000 }), setup = { set: 'toy', data: [ground.id, null, null], words: 'junk', level: 'sharp', edge: false, mine: [card(drop[3])], guests: [null, null] };
let T = layOut(setup, book); assert.equal(T.ok, true, T.why); const first = T, acts = [{ do: 'keep', swap: [] }]; T = move(T, acts[0]).table; const mid = T;
while (T.state.phase === 'play') { const v = viewOf(T.state, 0), [p] = G.match.open(v), act = p ? { do: 'play', ...p } : { do: 'end' }; const r = move(T, act); assert.equal(r.ok, true, r.why); acts.push(act); T = r.table; }
const { receipt } = await G.matchproof.sealMatch(me, setup, acts, T.state.result), { rules } = Object.values(first.cards)[0], seat = first.grounds[0], crowd = seat.deal.lanes[0], seen = viewOf(mid.state, 0), organs = mindsOf(card(drop[3]), ground);
const BOSS = { set: 'toy', best: 800000, bar: 810000 }, start = beginRun('junk', BOSS), here = advance(start, { do: 'go', to: 0 }, pool).run, won = { do: 'match', won: true, lanes: 2, margin: 5000, top: 900000 };
const proof = { by: me.pub, setup: { words: dealOf(here), set: 'toy', edge: false, level: levelOf(placeOf(here).level, 0) } }, { file } = await G.runproof.sealRun(me, { words: 'junk', set: 'toy', out: [], acts: [{ do: 'go', to: 0 }, won], proofs: [proof], strikes: [] }), runs = { boss: BOSS, pool, match: async () => ({ ok: true, result: { won: 0, lanes: [0, 0, 1], margin: 5000 }, top: 900000 }), strike: async () => ({ ok: true, gate: 1 }) };
const r = G.lane.dice('rows'), rows = Array.from({ length: 200 }, () => { const x = Math.round(r() * 100); return [String(x), ['north', 'south', 'east'][Math.floor(r() * 3)], x + r() * 40 > 70 ? 'yes' : 'no']; }), head = ['spend', 'region', 'left'], question = { column: 'left', yes: 'yes', no: 'no' }, plan = sheet.planOf(head, rows, question); assert.equal(plan.ok, true, plan.why);
const mind = { organs: [{ domain: 'own', state: 'live', body: { rules: [{ feat: 'spend', op: '>', v: 50, w: 1.5 }] } }], threshold: 0.5, coupling: null };
const REAL = {
  'lane.dealLanes': [ground, 'w'], 'lane.fighterOf': [organs, ground, seat.deal.school], 'lane.scoresOf': [[rules, rules], crowd, seat.deal.school, ground], 'lane.powerOf': [[rules], crowd, seat.deal.school, ground], 'lane.pairsOf': [crowd, 'w'], 'lane.callsOf': [rules, G.lane.pairsOf(crowd, 'w'), ground], 'lane.hitsOf': [[true, false], [false, true]],
  'match.begin': [{ decks: [mid.state.decks[0].concat(mid.state.hands[0]), mid.state.decks[1].concat(mid.state.hands[1])], cost: mid.state.cost, hearts: mid.state.hearts }], 'match.step': [mid.state, { do: 'clash' }, mid.judge], 'match.resultOf': [mid.state.lanes], 'match.viewOf': [mid.state, 0], 'match.open': [seen],
  'deck.poolOf': [drop, 'toy'], 'deck.takePlace': [pool.slice(0, 4), pool[9]], 'deck.ownOf': [[pool[3]], pool.slice(4, 12), pool[20]], 'deck.dealDecks': ['w', pool, { mine: [pool[3]], guests: [pool[5], null], edge: true }], 'foe.swaps': [seen, 'sharp'], 'foe.plan': [seen, 'sharp', 'w', () => 600000],
  'table.mindsOf': [card(drop[1]), ground], 'table.numberOf': [[...organs, ...organs], ground], 'table.layOut': [setup, book], 'table.peek': [mid, 0, 0, mid.state.hands[0][0]], 'table.move': [mid, { do: 'end' }],
  'matchproof.playThrough': [setup, acts, book], 'matchproof.sealMatch': [me, setup, acts, T.state.result], 'matchproof.shapeOk': [receipt], 'matchproof.needs': [receipt], 'matchproof.rerunMatch': [receipt, book], 'debrief.debrief': [T, 0], 'debrief.playedBy': [T.state, 0], 'debrief.misledBy': [rules, crowd, seat],
  'run.advance': [here, won, pool], 'run.bossOf': [{ ...BOSS, departments: 3 }, pool], 'run.offerOf': [here, pool], 'run.starsOf': [here, won], 'run.placeOf': [here], 'run.replayRun': ['junk', BOSS, [{ do: 'go', to: 0 }, won], pool], 'run.together': [[{ id: 'a', mind }], { ds: { gateRows: [0, 1], y: [0, 1], cols: { spend: [10, 90] } } }], 'runproof.sealRun': [me, file], 'runproof.runOk': [file], 'runproof.rerunRun': [file, runs],
  'season.ladderOf': [[{ season: '2026-12', rival: '2026-12/3', won: true }], '2026-12'], 'sheet.kindOf': ['spend', rows.map((x) => x[0])], 'sheet.questionsOf': [head, rows], 'sheet.planOf': [head, rows, question], 'sheet.caseOf': [plan, head, rows[0]], 'sheet.tableOf': [plan, head, rows], 'sheet.scoreSheet': [plan, mind, [0, 1, 2], head, rows.slice(0, 5)],
  'carry.noteOk': [{ title: 't', plan, mind, scale: Array(100).fill(0) }], 'book.headingAt': [[['a', 'b'], ['1', '2']]], 'link.toCode': [receipt],
};
/** the same arguments with one part of them, up to three steps in, turned into something else */
function* knocked(x, depth) {
  for (const j of [undefined, null, 'x', -1, [], {}]) yield j;
  if (depth === 0 || x === null || typeof x !== 'object' || x instanceof Map) return;
  const keys = Object.keys(x); for (const k of keys.length > 9 ? [...keys.slice(0, 5), ...keys.slice(-4)] : keys) for (const v of knocked(x[k], depth - 1)) { const y = Array.isArray(x) ? x.slice() : { ...x }; y[k] = v; yield y; }
}
test('a mind whose rule has no weight is worth a coin toss, and is not counted for ever', () => {
  for (const w of [undefined, NaN, Infinity, 'heavy', {}]) {
    const bad = [{ ...rules[0], w }, ...rules.slice(1)], sick = { ...organs[0], body: { rules: bad } }, sad = { ...mind, organs: [{ ...mind.organs[0], body: { rules: [{ feat: 'spend', op: '>', v: 50, w }] } }] };
    assert.equal(G.lane.powerOf([bad], crowd, seat.deal.school, ground), 500000); assert.equal(G.debrief.misledBy([bad[0]], crowd, seat), null); assert.equal(G.table.numberOf([sick, sick], ground), null);
    assert.equal(G.run.together([{ id: 'a', mind: sad }], { ds: { gateRows: [0, 1, 2, 3], y: [0, 1, 0, 1], cols: { spend: [10, 90, 20, 95] } } }), 0);
  }
});
test('the real thing with one part knocked out is answered too', async () => {
  let n = 0;
  for (const [at, args] of Object.entries(REAL)) {
    const [f, name] = at.split('.'), rule = G[f][name], fine = await rule(...args); assert.ok(at === 'debrief.misledBy' || (fine !== null && fine !== undefined && fine.ok !== false), at + ' reads the real thing: ' + (fine && fine.why));   // null from misledBy says no rule misled it
    for (const v of knocked(args, 3)) { n++; try { await rule(...(Array.isArray(v) ? v : [v])); } catch (e) { assert.fail(at + ' threw: ' + e.message); } }
  }
  assert.ok(n > 5000, n + ' calls');
});
