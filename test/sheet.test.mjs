// sheet.test.mjs — a file as people save one: commas in quotes, thousands, percents, dates, blanks, yes and no, columns of
// words. Each column is read one way, what is left out says why, and the same plan scores next month's rows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEW, LEAST, TELL, OUTCOME, MOST, ROUNDS, searchesOf, cut, readSheet, numberIn, dayIn, kindOf, questionsOf, isYes, sayQuestion, drawRows, growOn, planOf, caseOf, tableOf, scoreSheet } from '../src/sheet.mjs';
import { ownGround } from '../src/data.mjs';
import { organOf, searchOf, scoreRow, seedsFor } from '../src/mind.mjs';
import { rng } from '../vendor/dex-frontier/vendor/living-seed/vendor/seed-library/seedlib.mjs';

const Q = '\x22';
/** a shop's file: 240 customers, some words, some numbers; who left follows the months and the plan */
const r = rng(4), people = Array.from({ length: 240 }, (_, k) => { const months = Math.floor(r() * 60), plan = ['Basic', 'Plus', 'Pro'][Math.floor(r() * 3)], spend = 1000 + Math.floor(r() * 900); return { id: 'C-' + ((k * 7919) % 1000), months, plan, spend, card: r() < 0.5 ? 'Visa' : 'Cash', left: months + (plan === 'Basic' ? 0 : 25) + r() * 30 < 42 ? 'Yes' : 'No' }; });
const head = ['Customer id', 'Months', 'Plan, now', 'Spend', 'Pays by', 'Churned'], file = [head.map((h) => (h.includes(',') ? Q + h + Q : h)).join(','), ...people.map((p) => [p.id, p.months, p.plan, Q + p.spend.toLocaleString('en-GB') + Q, p.card, p.left].join(','))].join('\r\n');
const S = readSheet(file), plan = planOf(S.head, S.rows, questionsOf(S.head, S.rows)[0]);

test('a file is read as it was saved: quotes, separators, a mark at the front, blank lines, short rows and nameless columns', () => {
  assert.equal(S.ok, true); assert.deepEqual(S.head, head); assert.equal(S.rows.length, 240); assert.equal(S.rows[0][3], people[0].spend.toLocaleString('en-GB'));
  assert.deepEqual(cut('a,"b ""c"", d"\n"x\ny",2', ','), [['a', 'b "c", d'], ['x\ny', '2']]); assert.deepEqual(cut(' a ;b\n;\n1;2', ';'), [['a', 'b'], ['1', '2']]); assert.deepEqual(cut('"a"b"c"', ','), [['abc']]);
  for (const sep of [',', ';', '\t', '|']) assert.deepEqual(readSheet('\uFEFFa' + sep + 'b\n1' + sep + '2\n\n').rows, [['1', '2']]); assert.deepEqual(readSheet('a,b;c,d\n1,2,3').head, ['a', 'b;c', 'd'], 'the separator used most'); assert.deepEqual(readSheet('one\n1\n2').head, ['one']); assert.deepEqual(readSheet('a,b;c\n1,2').head, ['a', 'b;c'], 'as many of each: the comma, which comes first');
  const n = readSheet('x,,x,x,\n1,2,3,4\n5'); assert.deepEqual(n.head, ['x', 'column 2', 'x 2', 'x 3', 'column 5']); assert.deepEqual(n.rows, [['1', '2', '3', '4', ''], ['5', '', '', '', '']]);
  assert.equal(readSheet('a,b\n1,2\n1,2,3').why, 'row 2 has 3 cells and the first line has 2'); assert.equal(readSheet('a,b\n1,2,3').why, 'row 1 has 3 cells and the first line has 2'); assert.equal(readSheet('a,b\n').why, 'the file has a first line and nothing under it'); for (const bad of ['', '  \n ', null, undefined, 4]) assert.equal(readSheet(bad).why, 'the file is empty');
});

test('a number is read through its signs; a day is a count of days, month first only when the sheet says so', () => {
  const cases = { '1,234.5': 1234.5, '1,234,567': 1234567, '12%': 12, '-3': -3, '4,5': 4.5, '4,55': 4.55, '\u00A31 200': 1200, '$9.99': 9.99, '\u20AC7': 7, '.5': 0.5, '3.': 3, '1e3': 1000, '2E-2': 0.02, 0: 0 }; for (const [k, v] of Object.entries(cases)) assert.equal(numberIn(k), v, k); for (const bad of ['', 'x', '1-2', '-', '1.2.3', 'e5', '12 apples', '1,23,4']) assert.equal(numberIn(bad), null, bad);
  assert.equal(dayIn('1970-01-02'), 1); assert.equal(dayIn('2026-12-28T10:00:00'), 20815); assert.equal(dayIn('28/12/2026'), 20815); assert.equal(dayIn('28.12.2026'), 20815); assert.equal(dayIn('12/28/2026', true), 20815); assert.equal(dayIn('1/2/1970', true), 1); assert.equal(dayIn('2/1/1970', false), 1); for (const bad of ['', '2026', '28-12-2026', 'soon']) assert.equal(dayIn(bad), null);
});

test('each column reads one way, or is left out with its reason', () => {
  const k = (cells, name = 'x') => kindOf(name, cells), many = (n, f) => Array.from({ length: n }, (_, i) => String(f(i)));
  assert.deepEqual(k(['3', '', '1', '2', '2']), { kind: 'number', fill: 2 }); assert.equal(k(['', '', '1', '2']).kind, 'two', 'half blank is still read'); assert.equal(k(['', '', '', '1', '2']).why, 'more than half of it is blank'); assert.equal(k(['a', 'a']).why, 'every row is the same');
  assert.deepEqual(k(['No', 'Yes', 'No']), { kind: 'two', yes: 'Yes', no: 'No' }); assert.deepEqual(k(['Visa', 'Cash', 'Visa']), { kind: 'two', yes: 'Cash', no: 'Visa' }, 'with no yes among them, the rarer'); assert.deepEqual(k(['0', '1', '1', '1']), { kind: 'two', yes: '1', no: '0' }); for (const w of ['churned', 'TRUE', 'Won', 'cancelled', 'canceled', 'default']) assert.equal(k([w, w, 'zz']).yes, w);
  assert.equal(k(many(12, (i) => i + 100)).why, 'it is a row number or a reference'); assert.equal(k(many(12, (i) => i * i)).kind, 'number'); assert.equal(k(many(12, (i) => i * i), 'Order id').why, 'it is a row number or a reference'); assert.equal(k(many(12, (i) => i * i), 'Paid').kind, 'number', 'id must stand as its own word'); assert.equal(k(many(12, (i) => (i * i) % 50), 'Order id').kind, 'number', 'a reference is different on every row'); assert.equal(k([...many(11, (i) => i), '99']).kind, 'number');
  assert.deepEqual(k(['2026-01-01', '2026-01-03', '', '2026-01-09']), { kind: 'date', american: false, fill: 20456 }); assert.equal(k(['1/2/2026', '3/4/2026', '5/6/2026']).american, false); assert.equal(k(['1/2/2026', '3/14/2026', '5/6/2026']).american, true); assert.equal(k(['1/12/2026', '3/12/2026', '5/6/2026']).american, false, 'a twelfth is no proof'); assert.equal(k(['2026-01-01', '2026-01-03', 'soon']).kind, 'few');
  assert.deepEqual(k(['b', 'a', 'b', 'c', 'b', 'a']), { kind: 'few', values: ['b', 'a', 'c'] }); assert.equal(FEW, 8); assert.equal(k(many(8, (i) => 'w' + i)).kind, 'few'); assert.equal(k(many(9, (i) => 'w' + i)).why, 'it is free text');
});

test('the question is guessed: a yes/no column by its name, then the others from the last, then whether a number is high', () => {
  assert.deepEqual(questionsOf(S.head, S.rows)[0], { column: 'Churned', yes: 'Yes', no: 'No' }); assert.deepEqual(questionsOf(S.head, S.rows).map((q) => q.column), ['Churned', 'Pays by', 'Spend', 'Months']); assert.equal(sayQuestion({ column: 'Churned', yes: 'Yes' }), 'Churned is Yes'); assert.equal(sayQuestion({ column: 'Spend', over: 420 }), 'Spend over 420');
  assert.equal(isYes({ column: 'a', yes: 'Yes' }, 'Yes'), true); assert.equal(isYes({ column: 'a', yes: 'Yes' }, 'yes'), false); assert.equal(isYes({ column: 'a', over: 5 }, '6'), true); assert.equal(isYes({ column: 'a', over: 5 }, '5'), false);
  const col = (n, yes) => Array.from({ length: n }, (_, i) => [String((i * i) % 97), i < yes ? 'Yes' : 'No']); assert.equal(LEAST, 12); assert.deepEqual(questionsOf(['v', 'Won'], col(40, 12)).map((q) => q.column), ['Won', 'v']); assert.deepEqual(questionsOf(['v', 'Won'], col(40, 28)).map((q) => q.column), ['Won', 'v']); assert.deepEqual(questionsOf(['v', 'Won'], col(40, 11)).map((q) => q.column), ['v'], 'twelve rows of each answer, or it is no question'); assert.deepEqual(questionsOf(['v', 'Won'], col(40, 29)).map((q) => q.column), ['v']); assert.deepEqual(questionsOf(['v', 'Won'], col(23, 11)), []);
  const three = Array.from({ length: 40 }, (_, i) => [String((i * i) % 97), i % 2 ? 'x' : 'y', i % 3 ? 'p' : 'q', String((i * 7) % 41)]); assert.deepEqual(questionsOf(['a', 'b', 'c', 'Total paid'], three).map((q) => q.column), ['c', 'b', 'Total paid', 'a']); assert.deepEqual(questionsOf(['a', 'Won', 'c', 'd'], three).map((q) => q.column), ['Won', 'c', 'd', 'a']);
});

test('a number is a question only when twelve rows stand above its middle value: level with it is not above it', () => {
  const level = (above) => Array.from({ length: 40 }, (_, i) => [String(i < above ? 100 + i : i < 30 ? 5 : 4 - i / 100)]);
  assert.deepEqual(questionsOf(['v'], level(11)), []); assert.deepEqual(questionsOf(['v'], level(12)), [{ column: 'v', over: 5 }]);
});

test('a column that puts 995 in every thousand pairs of cases in order gives the answer away; one pair fewer, and it is a measurement', () => {
  const y = Array.from({ length: 200 }, (_, i) => Number(i % 3 === 0)), sizes = (list) => { const g = growOn(list), yes = g.filter((i) => list[i]).length; return { g, yes, no: g.length - yes, pairs: yes * (g.length - yes) }; };
  let s = sizes(y); while (s.pairs % 200) { y.push(Number(y.length % 3 === 0)); s = sizes(y); }
  // every case that happened stands above every one that did not, but for the lowest of them, which is sunk past `down` of the others
  const column = (down) => { let up = 0, low = 0; const at = new Map(); for (const i of s.g) at.set(i, y[i] ? 1000 + up++ : low++); const first = s.g.find((i) => y[i]); at.set(first, s.no - down - 0.5); return y.map((v, i) => [String(at.get(i) ?? 7), v ? 'Yes' : 'No']); };
  const q = { column: 'Left', yes: 'Yes', no: 'No' }, down = s.pairs / 200; assert.ok(down < s.no, 'one case can carry the whole of it');
  assert.deepEqual(planOf(['Told', 'Left'], column(down), q).why, 'no column besides the answer can be read as a measurement'); assert.equal(planOf(['Told', 'Left'], column(down + 1), q).ok, true); assert.equal(TELL, 0.995);
});

test('the plan: words become yes/no measurements, the reference is left out, and names are safe for a plain table', () => {
  assert.equal(plan.ok, true, plan.why); const names = plan.measures.map((m) => m.name); assert.deepEqual([names[0], names.slice(1, 4).sort(), ...names.slice(4)], ['Months', ['Plan now is Basic', 'Plan now is Plus', 'Plan now is Pro'], 'Spend', 'Pays by is ' + plan.measures.at(-1).value]);
  assert.deepEqual(plan.out, [{ name: 'Customer id', why: 'it is free text' }]);
  const x = caseOf(plan, S.head, S.rows[0]); assert.equal(x.Months, people[0].months); assert.equal(x.Spend, people[0].spend); assert.equal(x['Plan now is ' + people[0].plan], 1); assert.equal(['Basic', 'Plus', 'Pro'].reduce((s, p) => s + x['Plan now is ' + p], 0), 1);
  assert.equal(planOf(S.head, S.rows, undefined).why, 'no column of this sheet has two answers with at least 12 rows each, so there is nothing to predict'); assert.equal(planOf(S.head, S.rows, { column: 'gone', yes: 'x' }).ok, false); assert.equal(planOf(['Won'], S.rows.map((r) => [r[5]]), { column: 'Won', yes: 'Yes' }).why, 'no column besides the answer can be read as a measurement');
});

test('blanks and strange cells take the column’s middle value; a column that gives the answer away is left out, said so', () => {
  const rows = people.map((p, k) => [k % 9 ? String(p.months) : '', p.left === 'Yes' ? '2026-03-0' + (1 + (k % 9)) : '2025-01-0' + (1 + (k % 9)), p.left === 'Yes' ? String(500 + (k % 7)) : String(k % 11), p.left, p.left === 'No' ? String(500 + (k % 7)) : String(k % 11)]), h = ['Months', 'Seen', 'Refund', 'Left', 'Kept'], q = { column: 'Left', yes: 'Yes', no: 'No' }, p = planOf(h, rows, q); assert.equal(TELL, 0.995);
  assert.deepEqual(p.measures.map((m) => m.name), ['Months']); assert.deepEqual(p.out, ['Seen', 'Refund', 'Kept'].map((name) => ({ name, why: 'it gives the answer away' }))); assert.equal(caseOf(p, h, rows[0]).Months, p.measures[0].fill); assert.equal(caseOf(p, h, ['n/a', '', '', '', '']).Months, p.measures[0].fill);
  const d = planOf(['When', 'Left'], people.map((x, k) => ['2026-01-' + String(1 + (k % 28)).padStart(2, '0'), x.left]), q); assert.equal(caseOf(d, ['When'], ['2026-01-02']).When, 20455); assert.equal(caseOf(d, ['When'], ['']).When, d.measures[0].fill);
});

test('a sheet with more than sixteen measurements keeps those that say the most on their own, in the sheet’s order', () => {
  const g = rng(9), rows = people.map((p) => [...Array.from({ length: 18 }, () => String(Math.floor(g() * 500))), String(p.months), p.left]), h = [...Array.from({ length: 18 }, (_, k) => 'noise ' + k), 'Months', 'Left'], p = planOf(h, rows, { column: 'Left', yes: 'Yes', no: 'No' });
  assert.equal(p.measures.length, 16); assert.ok(p.measures.some((m) => m.name === 'Months')); assert.deepEqual(p.measures.map((m) => m.name), h.filter((n) => p.measures.some((m) => m.name === n))); assert.equal(p.out.length, 3); assert.ok(p.out.every((o) => o.why === 'sixteen others say more'));
});

test('only the rows a mind grows on choose its measurements: the very rows the ground will grow it on', () => {
  const y = S.rows.map((x) => Number(x[5] === 'Yes')), g = ownGround(tableOf(plan, S.head, S.rows), { target: OUTCOME, positive: 'yes', name: 'shop' }); assert.equal(g.ok, true, g.why); assert.deepEqual(growOn(y), g.ds.fitRows);
  const unseen = new Set(growOn(y)), bent = S.rows.map((x, i) => (unseen.has(i) ? x : x.map((c, k) => (k === 1 ? '59' : c)))), a = planOf(S.head, bent, plan.question), b = planOf(S.head, S.rows, plan.question); assert.deepEqual(a.measures.map((m) => m.name), b.measures.map((m) => m.name));
});

test('a long sheet is dealt down to eight thousand rows at random, the same draw every time', () => {
  assert.equal(MOST, 8000); const long = Array.from({ length: 8001 }, (_, i) => [i]), d = drawRows(long); assert.equal(d.length, 8000); assert.deepEqual(d, drawRows(long)); assert.equal(new Set(d).size, 8000); assert.notDeepEqual(d.slice(0, 5), long.slice(0, 5)); const just = long.slice(0, 8000); assert.equal(drawRows(just), just);
});

test('grown on the sheet, a mind scores the next one: a rank among the cases it was judged on, and its call', () => {
  const g = ownGround(tableOf(plan, S.head, S.rows), { target: OUTCOME, positive: 'yes', name: 'shop' }), o = organOf(searchOf('shop', 3, { population: 8, elites: 2, generations: 4 }), g.view, 0.5), mind = { organs: [o], coupling: null, threshold: o.body.threshold }, judged = g.ds.gateRows.map((i) => scoreRow(mind, g, i)); assert.equal(o.state, 'live');
  const next = [S.rows[0], S.rows[1], ['new', '1', 'Basic', '1,500', 'Visa', ''], ['new', '59', 'Pro', '1,500', 'Visa', '']], out = scoreSheet(plan, mind, judged, S.head, next); assert.equal(out.ok, true); assert.ok(out.rows[2].rank > out.rows[3].rank); assert.equal(out.rows[3].call, 'no'); assert.ok(out.rows.every((x) => x.rank >= 0 && x.rank <= 100 && ['yes', 'no'].includes(x.call))); assert.equal(out.yes, out.rows.filter((x) => x.call === 'yes').length);
  const lines = out.csv.split('\n'); assert.equal(lines[0], 'Customer id,Months,' + Q + 'Plan, now' + Q + ',Spend,Pays by,Churned,kardling rank,kardling says Churned is Yes,kardling why'); const cell = (s) => (/[,\x22\n]/.test(s) ? Q + s + Q : s); assert.equal(lines[3], 'new,1,Basic,' + Q + '1,500' + Q + ',Visa,,' + out.rows[2].rank + ',' + out.rows[2].call + ',' + cell(out.rows[2].why)); assert.equal(lines.length, 6); assert.equal(readSheet(out.csv).rows.length, 4, 'what it writes reads back');
  const flat = { ...mind, organs: [{ ...o, body: { ...o.body, rules: o.body.rules } }] }, top = scoreSheet(plan, flat, [-1e9, -1e9, 1e9, 1e9], S.head, next.slice(0, 1)); assert.equal(top.rows[0].rank, 50); const sameAs = scoreSheet(plan, mind, [out0()], S.head, next.slice(0, 1)); assert.equal(sameAs.rows[0].rank, 0, 'level with a case is not above it'); function out0() { return o.body.rules.reduce((s, q) => s + ((q.op === '>' ? caseOf(plan, S.head, S.rows[0])[q.feat] > q.v : caseOf(plan, S.head, S.rows[0])[q.feat] <= q.v) ? q.w : 0), 0); }
  assert.equal(scoreSheet(plan, mind, judged, ['Months', 'Spend'], [['1', '2']]).why, 'this sheet has no column called Plan, now, Pays by'); const mixed = scoreSheet({ ...plan, question: { column: 'a "b"', yes: 'x\ny' } }, mind, judged, S.head, next); assert.ok(mixed.csv.startsWith('Customer id,Months')); assert.ok(mixed.csv.includes(Q + 'kardling says a ' + Q + Q + 'b' + Q + Q + ' is x\ny' + Q));
});

test('a sheet grows its card by the same eight searches every time: quick ones first, the full one last, each from its own seed', () => {
  const a = searchesOf('own:abc'), b = searchesOf('own:abd'); assert.equal(a.length, ROUNDS.length); assert.deepEqual(a.map((x) => [x.grow.population, x.grow.elites, x.grow.generations]), ROUNDS.map((r) => [...r])); assert.deepEqual(a.map((x) => x.seed), seedsFor('kardlings/sheet/own:abc', 8)); assert.deepEqual(a, searchesOf('own:abc')); assert.equal(new Set(a.map((x) => x.seed)).size, 8);
  assert.notDeepEqual(a.map((x) => x.seed), b.map((x) => x.seed), 'another sheet, or another question of this one, starts elsewhere'); const work = ([p, e, g]) => p + (g - 1) * (p - e); assert.ok(ROUNDS.every((r, k) => k === 0 || work(r) >= work(ROUNDS[k - 1]))); assert.equal(work(ROUNDS[7]), 968); for (const bad of [null, undefined, 4, {}, []]) assert.equal(searchesOf(bad).length, 8);
});

test('every row says why: the rules it met for the answer, then against it, the strongest first, in the words it is given', () => {
  const rule = (feat, op, v, w) => ({ feat, op, v, w }), rules = [rule('Months', '<=', 12, 2), rule('Spend', '>', 1400, 5), rule('Plan now is Pro', '>', 0, -1), rule('Pays by is Cash', '>', 0, -4), rule('Months', '>', -1, 0)], m = { organs: [{ domain: 'own', state: 'live', body: { rules } }], coupling: null, threshold: 0 };
  const p = { question: { column: 'Churned', yes: 'Yes' }, measures: [{ name: 'Months', from: 'Months', read: 'number', fill: 0 }, { name: 'Spend', from: 'Spend', read: 'number', fill: 0 }, { name: 'Plan now is Pro', from: 'Plan', read: 'is', value: 'Pro' }, { name: 'Pays by is Cash', from: 'Pays', read: 'is', value: 'Cash' }] }, h = ['Months', 'Spend', 'Plan', 'Pays'];
  const why = (r, say) => scoreSheet(p, m, [0], h, [r], say).rows[0].why;
  assert.equal(why(['3', '1500', 'Pro', 'Cash']), 'for: Spend > 1400, Months <= 12. against: Pays by is Cash > 0, Plan now is Pro > 0'); assert.equal(why(['3', '10', 'Basic', 'Visa']), 'for: Months <= 12'); assert.equal(why(['30', '10', 'Pro', 'Visa']), 'against: Plan now is Pro > 0'); assert.equal(why(['30', '10', 'Basic', 'Visa']), 'it meets none of the rules', 'a rule that adds nothing is no reason');
  assert.equal(why(['3', '1500', 'Pro', 'Cash'], (x) => (x.feat === 'Months' ? null : x.feat.toUpperCase())), 'for: SPEND. against: PAYS BY IS CASH, PLAN NOW IS PRO', 'said by whoever knows the words; a rule with no words is left out'); for (const bad of [null, 4, 'x', {}]) assert.equal(why(['3', '10', 'Basic', 'Visa'], bad), 'for: Months <= 12');
  const twice = { organs: [{ domain: 'own', state: 'live', body: { rules: [rule('Months', '<=', 12, 2), rule('Spend', '>', 5, 1.5), rule('Months', '<=', 12, -3), rule('Spend', '>', 5, 1), rule('Pays by is Cash', '>', 0, 1), rule('Pays by is Cash', '>', 0, -1)] } }], coupling: null, threshold: 0 };
  assert.equal(scoreSheet(p, twice, [0], h, [['3', '10', 'Basic', 'Cash']]).rows[0].why, 'for: Spend > 5. against: Months <= 12', 'a rule held twice is one reason, by what its weights come to, and none when they come to nothing');
  const sly = scoreSheet({ ...p, question: { column: '=1+1', yes: 'x' } }, m, [0], h, [['3', '10', 'Basic', 'Visa']]); assert.ok(sly.csv.split('\n')[0].split(',').slice(4).every((c) => c.startsWith('kardling ')), 'no cell of ours opens as a formula'); assert.match(sly.csv.split('\n')[1], /,\d+,(yes|no),(for|against|it) ?/);
});
