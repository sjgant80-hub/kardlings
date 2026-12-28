// ladder.test.mjs — what each machine gets, at every edge; and a board that holds its sixty pictures a second by giving
// up dots only while that helps, on simulated cards and screens as well as step by step.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RUNGS, HANDS, MOST, DOTS, BARE, STEP, LEAST, LOOK, LATE, ALLOWED, TRIES, LONG, CLIMBS, PACE, rungOf, pace } from '../src/ladder.mjs';

/** what a stranger might hand in */
const HOSTILE = [undefined, null, 0, -1, NaN, Infinity, '', 'x', true, [], [1], {}, { a: 1 }, () => 1, Symbol('x'), 10n, new Date(0), Object.create(null), new Map()];

const laptop = { webgl: true, touch: false, metered: false, cores: 12, memory: 16, dots: 1 }, phone = { webgl: true, touch: true, metered: false, cores: 8, memory: 6, dots: 3 };
/** a look of LOOK pictures, some of them late */
const look = (p, late = 0, slow = 40, quick = 16.7) => { for (let k = 0; k < LOOK; k++) p = pace(p, k < late ? slow : quick); return p; };

test('three rungs: a laptop, a phone, a node with no graphics card', () => {
  assert.deepEqual(RUNGS, ['laptop', 'phone', 'node']);
  assert.deepEqual(rungOf(laptop), { rung: 'laptop', hands: 4, dots: 1, ahead: true });
  assert.deepEqual(rungOf(phone), { rung: 'phone', hands: 3, dots: 2, ahead: true });
  assert.deepEqual(rungOf({ ...laptop, webgl: false }), { rung: 'node', hands: 2, dots: 1, ahead: true });
  assert.deepEqual(rungOf({ ...phone, webgl: false }), { rung: 'node', hands: 2, dots: 1.5, ahead: true }); assert.equal(BARE, 1.5);
});

test('a laptop keeps four cores for the page and gives the rest to hands, two to four', () => {
  assert.deepEqual([1, 4, 6, 7, 8, 9, 64].map((cores) => rungOf({ ...laptop, cores }).hands), [2, 2, 2, 3, 4, 4, 4]); assert.equal(MOST, 4); assert.equal(HANDS, 2);
});

test('a phone gets a third hand with eight cores and six gigabytes, and not with one short of either', () => {
  const hands = (cores, memory) => rungOf({ ...phone, cores, memory }).hands; assert.deepEqual([hands(8, 6), hands(9, 8), hands(7, 6), hands(8, 5.9), hands(7, 5), hands(8, undefined)], [3, 3, 2, 2, 2, 2]);
});

test('two dots a point at most and one at least, and a metered line fetches nothing ahead', () => {
  assert.deepEqual([0.5, 1, 1.25, 2, 3, NaN, '2', undefined].map((dots) => rungOf({ ...laptop, dots }).dots), [1, 1, 1.25, 2, 2, 1, 1, 1]); assert.equal(DOTS, 2);
  for (const c of [laptop, phone, { ...laptop, webgl: false }]) { assert.equal(rungOf({ ...c, metered: true }).ahead, false); assert.equal(rungOf({ ...c, metered: undefined }).ahead, true); }
});

test('what is not known counts against the machine; junk is the smallest rung and never throws', () => {
  const least = { rung: 'node', hands: 2, dots: 1, ahead: true };
  for (const x of HOSTILE) { assert.deepEqual(rungOf(x), least); const r = rungOf({ webgl: true, touch: x, metered: x, cores: x, memory: x, dots: x }); assert.ok(RUNGS.includes(r.rung) && r.hands >= HANDS && r.hands <= MOST && r.dots >= 1 && r.dots <= DOTS); }
  assert.deepEqual(rungOf(), least); assert.equal(rungOf({ webgl: true }).hands, 2); assert.equal(rungOf({ webgl: 1 }).rung, 'node'); assert.equal(rungOf({ webgl: true, touch: 1 }).rung, 'laptop');
});

test('a smooth board is left as it is; two late pictures in a look are let go, the third costs a step', () => {
  assert.equal(look(PACE).sharp, 1); assert.equal(look(PACE, ALLOWED).sharp, 1); const p = look(PACE, ALLOWED + 1); assert.equal(p.sharp, STEP); assert.deepEqual([p.seen, p.late, p.spent, p.steps], [0, 0, 0, 1]);
  assert.equal(look(PACE, LOOK, LATE).sharp, 1, 'a picture exactly on the line is in time'); assert.equal(look(PACE, LOOK, LATE + 0.01).sharp, STEP);
  let q = PACE; for (let k = 0; k < LOOK - 1; k++) q = pace(q, 40); assert.deepEqual([q.sharp, q.seen, q.late], [1, LOOK - 1, LOOK - 1]); assert.equal(pace(q, 40).sharp, STEP, 'a look is judged on its last picture, not before');
  assert.deepEqual(PACE, { sharp: 1, seen: 0, late: 0, spent: 0, from: null, steps: 0, smooth: 0, climbs: 0, rest: 0, lull: LONG }, 'the pace handed in is never changed');
});

test('a card with too many dots to draw settles where it keeps up, and stays there', () => {
  const screen = 1000 / 60, settle = (cost) => { let p = PACE; const seen = []; for (let k = 0; k < LOOK * 200; k++) { p = pace(p, Math.ceil((cost * p.sharp * p.sharp) / screen - 1e-9) * screen || screen); if (p.seen === 0) seen.push(p.sharp); } return seen; };
  for (const cost of [5, 17, 20, 25, 32, 40, 55, 65]) { const seen = settle(cost), last = seen.at(-1); assert.ok(cost * last * last <= screen + 1e-6, cost + ' ms a picture ends at ' + last); assert.ok(new Set(seen.slice(-100)).size === 1, cost + ' settles'); if (cost < screen) assert.ok(seen.every((x) => x === 1)); }
  const heavy = settle(160); assert.equal(heavy.at(-1), LEAST, 'the coarsest it will draw'); assert.ok(heavy.every((x) => x >= LEAST));
});

test('steps that win nothing are given back, and it rests twice as long before each new try', () => {
  let p = PACE; const slow = () => { p = look(p, LOOK, 33.3); return p; };                            // a screen that draws thirty a second, whatever is asked of it
  const s = [slow(), slow(), slow()].map((x) => +x.sharp.toFixed(4)); assert.deepEqual(s, [STEP, STEP ** 2, STEP ** 3].map((x) => +x.toFixed(4))); slow(); assert.deepEqual([p.sharp, p.rest, p.lull, p.from, p.steps], [1, LONG, 2 * LONG, null, 0]);
  for (let k = 0; k < LONG; k++) { slow(); assert.equal(p.sharp, 1); assert.equal(p.rest, LONG - 1 - k); } slow(); assert.equal(p.sharp, STEP, 'rested, it tries again'); for (let k = 0; k < TRIES; k++) slow(); assert.deepEqual([p.sharp, p.rest, p.lull], [1, 2 * LONG, 4 * LONG]);
  let blurred = 0; p = PACE; for (let k = 0; k < 1000; k++) if (slow().sharp < 1) blurred++; assert.ok(blurred < 30, blurred + ' of 1000 looks');
});

test('a step helps when the pictures come at least a tenth sooner: then it is counted from there', () => {
  const a = look(PACE, LOOK, 50); assert.deepEqual([a.from.sharp, a.steps], [1, 1]); assert.ok(Math.abs(a.from.mean - 50) < 1e-9);
  const not = look(a, LOOK, 45.1); assert.deepEqual([not.from.sharp, not.steps], [1, 2]); const won = look(a, LOOK, 44.9); assert.deepEqual([won.from.sharp, won.steps], [STEP, 1]); assert.ok(Math.abs(won.from.mean - 44.9) < 1e-9);
  const even = look({ ...a, from: { sharp: 1, mean: 50 } }, LOOK, 45); assert.equal(even.steps, 2, 'exactly a tenth is not sooner by more than a tenth');
});

test('a board long smooth is drawn finer again, twice at most, and never past every dot', () => {
  let p = look(look(PACE, LOOK, 60), LOOK, 40); const low = p.sharp; assert.ok(low < STEP); assert.equal(p.from.sharp, STEP);
  for (let k = 0; k < LONG - 1; k++) { p = look(p); assert.equal(p.sharp, low); assert.equal(p.smooth, k + 1); assert.equal(p.from, null); } p = look(p); assert.equal(p.sharp, STEP); assert.deepEqual([p.climbs, p.smooth], [1, 0]);
  for (let k = 0; k < LONG; k++) p = look(p); assert.equal(p.sharp, 1); assert.equal(p.climbs, 2); p = look(p, LOOK); assert.equal(p.sharp, STEP); for (let k = 0; k < 3 * LONG; k++) p = look(p); assert.equal(p.sharp, STEP, 'no third climb'); assert.equal(CLIMBS, 2);
  let q = { ...PACE, sharp: 0.95 }; for (let k = 0; k < LONG; k++) q = look(q); assert.equal(q.sharp, 1); let full = PACE; for (let k = 0; k < LONG + 3; k++) full = look(full); assert.deepEqual([full.climbs, full.smooth], [0, LONG + 3], 'a board already at every dot has nowhere to climb');
  let r = { ...PACE, sharp: STEP }; for (let k = 0; k < LONG - 1; k++) r = look(r); r = look(r, 1); assert.deepEqual([r.smooth, r.sharp], [0, STEP], 'one late picture starts the count again');
});

test('junk is no picture and no pace: nothing throws, and a pace that is not one starts afresh', () => {
  for (const x of HOSTILE) { assert.ok(Number.isFinite(pace(PACE, x).sharp)); const p = pace(x, 16); assert.equal(p.sharp, 1); assert.equal(p.seen, 1); }
  for (const g of [0, -5, NaN, Infinity, '16', null]) assert.equal(pace(PACE, g), PACE); for (const k of Object.keys(PACE)) assert.equal(pace({ ...PACE, sharp: 0.7, [k]: 'x' }, 16).sharp, 1, k); assert.equal(pace({ ...PACE, sharp: 0.7, from: { sharp: 1 } }, 16).sharp, 1); assert.equal(pace({ ...PACE, sharp: 0.7, from: { mean: 1 } }, 16).sharp, 1); assert.equal(pace({ ...PACE, sharp: 0.7, from: { sharp: 1, mean: 40 } }, 16).sharp, 0.7);
});
