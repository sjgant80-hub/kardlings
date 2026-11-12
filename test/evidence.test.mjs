// test/evidence.test.mjs - every check says how strong it is and how old: the receipt's time read exactly (against the
// platform's own calendar), the window's edges, each standing and the order they are decided in, a forged strength
// refused, a receipt from the future refused, and nothing, however broken, makes it throw.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WINDOW_DAYS, DAY_MS, KIND, stampMs, ageOf, agoText, readReceipt, standingOf } from '../src/evidence.mjs';

const REAL = JSON.parse(readFileSync(new URL('../data/witness/receipt.json', import.meta.url), 'utf8'));
const A = 'a'.repeat(64), B = 'b'.repeat(64);
const receipt = (over = {}, kernels = [{ src: 'src/card.mjs', sha256: A, killed: 77, total: 77, clean: true }]) => ({ kind: KIND, v: 1, run: 41893760094, finished: '2026-11-04T19:33:25.031Z', kernels, ...over });
const T0 = Date.UTC(2026, 10, 4, 19, 33, 25, 31);
const refused = (r, why) => { assert.equal(r.ok, false); assert.equal(typeof r.why, 'string'); assert.match(r.why, why); };
const at = (days, extra = 0) => T0 + days * DAY_MS + extra;

test('a time stamp is read exactly, by the same calendar the platform keeps', () => {
  assert.deepEqual(stampMs('2026-11-04T19:33:25.031Z'), { ok: true, ms: T0 });
  assert.deepEqual(stampMs('1970-01-01T00:00:00Z'), { ok: true, ms: 0 });
  assert.equal(stampMs('2026-11-04T19:33:25.5Z').ms, Date.UTC(2026, 10, 4, 19, 33, 25, 500));
  assert.equal(stampMs('2026-11-04T19:33:25.05Z').ms, Date.UTC(2026, 10, 4, 19, 33, 25, 50));
  for (let y = 1999; y <= 2101; y += 7) for (let mo = 1; mo <= 12; mo++) for (const d of [1, 15, 28]) {
    const s = String(y) + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0') + 'T23:59:59.999Z';
    assert.equal(stampMs(s).ms, Date.UTC(y, mo - 1, d, 23, 59, 59, 999), s);
  }
  for (const s of ['2024-02-29T00:00:00Z', '2000-02-29T12:00:00Z', '2026-12-31T23:59:59Z', '2026-01-31T00:00:00Z', '2026-04-30T00:00:00Z', '2026-03-01T00:00:00Z', '2026-01-01T00:00:00Z'])
    assert.equal(stampMs(s).ms, Date.parse(s), s);
  for (const s of ['2026-02-29T00:00:00Z', '1900-02-29T00:00:00Z', '2026-04-31T00:00:00Z', '2026-13-01T00:00:00Z', '2026-00-10T00:00:00Z', '2026-11-00T00:00:00Z', '2026-11-04T24:00:00Z', '2026-11-04T19:60:00Z', '2026-11-04T19:33:60Z'])
    refused(stampMs(s), /^that time stamp names no real moment$/);
  for (const s of ['2026-11-04', '2026-11-04T19:33:25', '2026-11-04T19:33:25+01:00', '2026-11-04 19:33:25Z', '2026-11-04T19:33:25.0311Z', ' 2026-11-04T19:33:25Z', '26-11-04T19:33:25Z'])
    refused(stampMs(s), /^a time stamp reads like 2026-11-04T19:33:25\.031Z$/);
  for (const s of [null, undefined, 5, T0, ['2026-11-04T19:33:25Z'], {}]) refused(stampMs(s), /^a time stamp is text$/);
});

test('an age: whole days, rounded down, from the stamp to now; a stamp after now is refused', () => {
  assert.deepEqual(ageOf('2026-11-04T19:33:25.031Z', T0), { ok: true, ms: 0, days: 0 });
  assert.deepEqual(ageOf('2026-11-04T19:33:25.031Z', at(1) - 1), { ok: true, ms: DAY_MS - 1, days: 0 });
  assert.deepEqual(ageOf('2026-11-04T19:33:25.031Z', at(1)), { ok: true, ms: DAY_MS, days: 1 });
  assert.equal(ageOf('2026-11-04T19:33:25.031Z', at(7, 3600000)).days, 7);
  assert.deepEqual(ageOf('1970-01-01T00:00:00Z', 0), { ok: true, ms: 0, days: 0 });
  refused(ageOf('2026-11-04T19:33:25.031Z', T0 - 1), /^the receipt is dated after now: a check from the future is refused$/);
  for (const now of [-1, 1.5, '1793820805031', null, NaN, Infinity]) refused(ageOf('2026-11-04T19:33:25.031Z', now), /^now must be a whole number of milliseconds$/);
  refused(ageOf('nope', T0), /^a time stamp reads like/);
  assert.equal(agoText(0), 'under a day ago'); assert.equal(agoText(1), '1 day ago'); assert.equal(agoText(2), '2 days ago'); assert.equal(agoText(31), '31 days ago');
  assert.equal(WINDOW_DAYS, 30); assert.equal(DAY_MS, 86400000); assert.equal(KIND, 'kardlings.witness-receipt');
});

test('the receipt: the real one reads, and anything else, or a forged strength, is refused with the reason', () => {
  assert.equal(readReceipt(REAL).ok, true, readReceipt(REAL).why);
  assert.equal(readReceipt(receipt()).r.run, 41893760094);
  assert.equal(readReceipt(receipt({ run: 1 })).ok, true);
  assert.equal(readReceipt(receipt({}, [])).ok, true, 'a receipt may list no kernels');
  assert.equal(readReceipt(receipt({}, [{ src: 'x.mjs', sha256: A, killed: 1, total: 1, clean: true }, { src: 'y.mjs', sha256: B, killed: 0, total: 3, clean: false }])).ok, true);
  for (const x of [null, [], 'receipt', 5, receipt({ kind: 'other' }), receipt({ v: 2 }), receipt({ v: '1' })]) refused(readReceipt(x), /^this is not the mutation gate's receipt$/);
  for (const run of ['41893760094', '1', 41893760094]) assert.equal(readReceipt(receipt({ run })).ok, true, String(run));
  for (const run of [0, -4, 1.5, '0', '041', '4.5', ' 41', '', null, '1'.repeat(21)]) refused(readReceipt(receipt({ run })), /^the receipt names no run$/);
  refused(readReceipt(receipt({ finished: '2026-11-04' })), /^the receipt's finish time: a time stamp reads like/);
  refused(readReceipt(receipt({ finished: '2026-02-30T00:00:00Z' })), /^the receipt's finish time: that time stamp names no real moment$/);
  for (const kernels of [null, {}, 'src/card.mjs']) refused(readReceipt(receipt({ kernels })), /^the receipt lists no kernels$/);
  const k = (o) => receipt({}, [{ src: 'src/card.mjs', sha256: A, killed: 77, total: 77, clean: true, ...o }]);
  for (const o of [{ src: 5 }, { sha256: A.toUpperCase() }, { sha256: A.slice(1) }, { sha256: null }]) refused(readReceipt(k(o)), /^every kernel in the receipt names its file and its SHA-256$/);
  refused(readReceipt(receipt({}, [null])), /^every kernel in the receipt names its file and its SHA-256$/);
  for (const o of [{ killed: -1 }, { killed: 1.5 }, { total: 0, killed: 0 }, { killed: 78 }, { total: '77' }, { clean: 'yes' }]) refused(readReceipt(k(o)), /^every kernel in the receipt counts its broken versions/);
  refused(readReceipt(k({ killed: 76 })), /^the receipt calls src\/card\.mjs clean with a survivor$/);
  refused(readReceipt(k({ clean: false })), /^the receipt calls src\/card\.mjs not clean with none$/);
  assert.equal(readReceipt(k({ killed: 75, ignored: 2 })).ok, true, 'a clean kernel may count mutants judged equivalent');
  refused(readReceipt(k({ killed: 75, ignored: 1 })), /clean with a survivor$/);
  for (const o of [{ ignored: -1 }, { ignored: 0.5 }, { ignored: '2' }, { killed: 76, ignored: 2 }]) refused(readReceipt(k(o)), /^every kernel in the receipt counts its broken versions/);
  assert.equal(readReceipt(k({ ignored: 0 })).ok, true);
  assert.equal(readReceipt(k({ killed: 1, total: 1 })).ok, true);
});

test('each standing, at the window\x27s edges, and the order they are decided in', () => {
  const s = (over, served, now, w) => standingOf(receipt(...over), served, now, w);
  const held = standingOf(receipt(), { src: 'src/card.mjs', sha256: A }, at(7, 5));
  assert.deepEqual(held, { ok: true, state: 'held', src: 'src/card.mjs', run: '41893760094', days: 7, window: 30, killed: 77, total: 77, says: "77 of 77 broken versions of this check stopped by its tests on GitHub's runner, in run 41893760094, 7 days ago" });
  assert.equal(standingOf(receipt(), { src: 'src/card.mjs', sha256: A }, at(30)).state, 'held', 'day 30 is inside the window');
  const stale = standingOf(receipt(), { src: 'src/card.mjs', sha256: A }, at(31));
  assert.equal(stale.state, 'stale'); assert.equal(stale.says, 'unknown: its gate last ran 31 days ago, past its 30-day window, so its strength is no longer claimed; run the gate again');
  assert.equal(stale.killed, 77, 'the count it last had is kept, but not claimed');
  assert.equal(standingOf(receipt(), { src: 'src/card.mjs', sha256: A }, at(2), 1).state, 'stale');
  assert.equal(standingOf(receipt(), { src: 'src/card.mjs', sha256: A }, at(1), 1).state, 'held');
  assert.equal(standingOf(receipt(), { src: 'src/card.mjs', sha256: A }, T0).says, "77 of 77 broken versions of this check stopped by its tests on GitHub's runner, in run 41893760094, under a day ago");
  const changed = standingOf(receipt(), { src: 'src/card.mjs', sha256: B }, at(3));
  assert.equal(changed.state, 'changed'); assert.equal(changed.says, 'unknown for these bytes: the code served here is not the code the gate judged in run 41893760094, 3 days ago');
  assert.equal(standingOf(receipt(), { src: 'src/card.mjs', sha256: null }, at(3)).state, 'changed', 'bytes that could not be read are not the bytes judged');
  assert.equal(standingOf(receipt(), { src: 'src/card.mjs' }, at(3)).state, 'changed');
  const un = standingOf(receipt(), { src: 'src/dossier.mjs', sha256: A }, at(3));
  assert.deepEqual([un.state, un.killed, un.total, un.says], ['unjudged', null, null, "unknown: the gate's receipt does not name this check"]);
  const bad = [{ src: 'src/card.mjs', sha256: A, killed: 70, total: 77, clean: false }];
  const failed = standingOf(receipt({}, bad), { src: 'src/card.mjs', sha256: A }, at(1));
  assert.equal(failed.state, 'failed'); assert.equal(failed.says, '7 of 77 broken versions of this check got past its tests, in run 41893760094, 1 day ago');
  assert.equal(standingOf(receipt({}, bad), { src: 'src/card.mjs', sha256: A }, at(90)).state, 'failed', 'an old failure is still a failure, not an unknown');
  assert.equal(standingOf(receipt({}, bad), { src: 'src/card.mjs', sha256: B }, at(1)).state, 'changed', 'a failure was of other bytes');
  assert.equal(standingOf(receipt(), { src: 'src/card.mjs', sha256: B }, at(90)).state, 'changed');
  const eq = standingOf(receipt({}, [{ src: 'src/card.mjs', sha256: A, killed: 75, total: 77, ignored: 2, clean: true }]), { src: 'src/card.mjs', sha256: A }, at(2));
  assert.equal(eq.says, "75 of 77 broken versions of this check stopped by its tests (and 2 judged equivalent, each with its written reason) on GitHub's runner, in run 41893760094, 2 days ago");
  const eqf = standingOf(receipt({}, [{ src: 'src/card.mjs', sha256: A, killed: 70, total: 77, ignored: 2, clean: false }]), { src: 'src/card.mjs', sha256: A }, at(2));
  assert.equal(eqf.says, '5 of 77 broken versions of this check got past its tests, in run 41893760094, 2 days ago');
  assert.equal(standingOf(receipt({ run: '7' }), { src: 'src/card.mjs', sha256: A }, at(2)).run, '7');
  const two = receipt({}, [{ src: 'src/dossier.mjs', sha256: B, killed: 5, total: 5, clean: true }, { src: 'src/card.mjs', sha256: A, killed: 77, total: 77, clean: true }]);
  assert.equal(standingOf(two, { src: 'src/card.mjs', sha256: A }, at(1)).killed, 77, 'the named kernel, not the first');
  void s;
});

test('the real receipt: every kernel it names stands as held on the bytes it judged, inside its window', () => {
  const now = Date.parse(REAL.finished) + 5 * DAY_MS;
  for (const k of REAL.kernels) {
    const r = standingOf(REAL, { src: k.src, sha256: k.sha256 }, now);
    assert.equal(r.state, 'held', k.src); assert.equal(r.days, 5); assert.equal(r.killed, k.total);
  }
});

test('what is not a standing is refused with the reason, and nothing makes it throw', () => {
  refused(standingOf(null, { src: 'a', sha256: A }, T0), /^this is not the mutation gate's receipt$/);
  for (const served of [null, 'src/card.mjs', [], {}, { src: 5 }]) refused(standingOf(receipt(), served, T0), /^name the check's kernel: \{ src, sha256 \}$/);
  for (const w of [0, -1, 1.5, '30', null]) refused(standingOf(receipt(), { src: 'src/card.mjs', sha256: A }, T0, w), /^the window is a whole number of days, at least 1$/);
  refused(standingOf(receipt(), { src: 'src/card.mjs', sha256: A }, T0 - 1), /from the future is refused$/);
  refused(standingOf(receipt(), { src: 'src/card.mjs', sha256: A }, 'now'), /^now must be/);
  const trap = { kind: KIND, v: 1, run: 1, finished: '2026-11-04T19:33:25Z', get kernels() { throw new Error('boom'); } };
  refused(standingOf(trap, { src: 'a', sha256: A }, T0), /^the receipt could not be read$/);
  let seed = 0x9e3779b9;
  const rnd = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed % n; };
  const junk = () => [null, undefined, 0, -1, 1.5, '', 'x', [], {}, true, A, '2026-11-04T19:33:25Z', 41893760094, [{}]][rnd(14)];
  for (let i = 0; i < 2000; i++) {
    const x = receipt({ [['kind', 'v', 'run', 'finished', 'kernels'][rnd(5)]]: junk() }, [{ src: 'src/card.mjs', sha256: [A, B, junk()][rnd(3)], killed: [77, 76, junk()][rnd(3)], total: [77, junk()][rnd(2)], clean: [true, false, junk()][rnd(3)] }]);
    const r = standingOf(rnd(2) ? x : junk(), rnd(4) ? { src: ['src/card.mjs', junk()][rnd(2)], sha256: [A, junk()][rnd(2)] } : junk(), [T0, at(rnd(60)), junk()][rnd(3)], [30, junk()][rnd(2)]);
    assert.equal(typeof r.ok, 'boolean');
    if (r.ok) assert.ok(['held', 'stale', 'changed', 'failed', 'unjudged'].includes(r.state) && typeof r.says === 'string');
    else assert.equal(typeof r.why, 'string');
    for (const f of [stampMs, (v) => ageOf(v, T0), readReceipt, agoText]) assert.doesNotThrow(() => f(junk()));
  }
});

test('the source: pure, no imports, no clock, no network, ASCII', () => {
  const src = readFileSync(new URL('../src/evidence.mjs', import.meta.url), 'utf8');
  assert.equal(/^import /m.test(src), false);
  assert.equal(/Date\.|new Date|performance|fetch\(|Math\.random|crypto/.test(src.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')), false);
  assert.equal(/[^\x00-\x7f]/.test(src), false);
});
