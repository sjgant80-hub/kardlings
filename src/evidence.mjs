// src/evidence.mjs - every check says how strong it is and how old.
//
// A check that says "passed" is only as good as two things it usually leaves out: how much it would have caught, and when
// that was last true. The mutation gate's receipt (data/witness/receipt.json, the run's own artifact from GitHub's runner)
// has both: for each kernel, how many deliberately broken versions its tests stopped, and when the run finished. This
// module reads that receipt for one check and gives its standing:
//   held      every broken version stopped, on these very bytes, within the window
//   stale     the same, but the run is older than the window: the strength reads UNKNOWN until the gate runs again
//   changed   the bytes served here are not the bytes the gate judged: unknown for these bytes
//   failed    some broken versions got past the tests
//   unjudged  the gate's receipt does not name this check
// A green with no date is only a memory of a green, so past the window it is never "held". A receipt dated after now is
// refused. Pure: the caller hands in now (milliseconds) and the served bytes' SHA-256; integer arithmetic only; never throws.
// Written by Kar for Kardlings.

/** The window, in days, inside which a gate's run still counts as the check's strength. */
export const WINDOW_DAYS = 30;
/** Milliseconds in a day. */
export const DAY_MS = 86400000;
/** The receipt kind this reads. */
export const KIND = 'kardlings.witness-receipt';

const no = (why) => ({ ok: false, why });
const whole = (n) => Number.isInteger(n) && n >= 0;
const isObj = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const HEX64 = /^[0-9a-f]{64}$/, RUN = /^[1-9][0-9]{0,19}$/;
const STAMP = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z$/;

// days since 1970-01-01 of a Gregorian date (Howard Hinnant's days_from_civil); month 13 is January of the next year
function civil(y, m, d) {
  const yy = m <= 2 ? y - 1 : y, era = Math.floor(yy / 400), yoe = yy - era * 400;
  const doy = Math.floor((153 * (m > 2 ? m - 3 : m + 9) + 2) / 5) + d - 1;
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468;
}

/** A time stamp as GitHub's runner writes it (UTC: 2026-11-04T19:33:25.031Z) -> { ok: true, ms } | { ok: false, why }. */
export function stampMs(s) {
  if (typeof s !== 'string') return no('a time stamp is text');
  const m = STAMP.exec(s);
  if (!m) return no('a time stamp reads like 2026-11-04T19:33:25.031Z');
  const [y, mo, d, h, mi, se] = m.slice(1, 7).map(Number);
  if (mo < 1 || mo > 12 || d < 1 || d > civil(y, mo + 1, 1) - civil(y, mo, 1) || h > 23 || mi > 59 || se > 59) return no('that time stamp names no real moment');
  return { ok: true, ms: ((civil(y, mo, d) * 24 + h) * 60 + mi) * 60000 + se * 1000 + Number((m[7] || '').padEnd(3, '0')) };
}

/** How old a stamp is at now. -> { ok: true, ms, days (whole days, rounded down) } | { ok: false, why }. */
export function ageOf(stamp, nowMs) {
  const t = stampMs(stamp);
  if (!t.ok) return t;
  if (!whole(nowMs)) return no('now must be a whole number of milliseconds');
  if (t.ms > nowMs) return no('the receipt is dated after now: a check from the future is refused');
  return { ok: true, ms: nowMs - t.ms, days: Math.floor((nowMs - t.ms) / DAY_MS) };
}

/** An age in plain words. */
export const agoText = (days) => (days === 0 ? 'under a day ago' : days === 1 ? '1 day ago' : days + ' days ago');

/** Is this the gate's receipt? -> { ok: true, r } | { ok: false, why }. Reads only what a standing needs, and refuses a
 *  receipt that calls a kernel clean while counting a survivor (a forged strength). */
export function readReceipt(x) {
  if (!isObj(x) || x.kind !== KIND || x.v !== 1) return no('this is not the mutation gate\x27s receipt');
  if (!(Number.isInteger(x.run) && x.run >= 1) && !(typeof x.run === 'string' && RUN.test(x.run))) return no('the receipt names no run');   // GitHub's runner writes it as digits
  const t = stampMs(x.finished);
  if (!t.ok) return no('the receipt\x27s finish time: ' + t.why);
  if (!Array.isArray(x.kernels)) return no('the receipt lists no kernels');
  for (const k of x.kernels) {
    if (!isObj(k) || typeof k.src !== 'string' || !HEX64.test(k.sha256)) return no('every kernel in the receipt names its file and its SHA-256');
    const ig = k.ignored === undefined ? 0 : k.ignored;   // mutants judged equivalent, each with its written reason
    if (!whole(k.killed) || !whole(k.total) || !whole(ig) || k.total < 1 || k.killed + ig > k.total || typeof k.clean !== 'boolean') return no('every kernel in the receipt counts its broken versions: killed of total, any judged equivalent, and whether it is clean');
    if (k.clean !== (k.killed + ig === k.total)) return no('the receipt calls ' + k.src + (k.clean ? ' clean with a survivor' : ' not clean with none'));
  }
  return { ok: true, r: x };
}

/** The standing of one check. served: { src: the kernel's path, sha256: the SHA-256 of the bytes this page serves (null if
 *  they could not be read) }. -> { ok: true, state, src, run, days, window, killed, total, says } | { ok: false, why }. */
export function standingOf(receipt, served, nowMs, windowDays = WINDOW_DAYS) {
  try {
    const r = readReceipt(receipt);
    if (!r.ok) return r;
    if (!isObj(served) || typeof served.src !== 'string') return no('name the check\x27s kernel: { src, sha256 }');
    if (!Number.isInteger(windowDays) || windowDays < 1) return no('the window is a whole number of days, at least 1');
    const a = ageOf(r.r.finished, nowMs);
    if (!a.ok) return a;
    const k = r.r.kernels.find((x) => x.src === served.src), when = agoText(a.days);
    const ig = k && k.ignored ? k.ignored : 0, also = ig ? ' (and ' + ig + ' judged equivalent, each with its written reason)' : '';
    const at = { src: served.src, run: String(r.r.run), days: a.days, window: windowDays, killed: k ? k.killed : null, total: k ? k.total : null };
    if (!k) return { ok: true, state: 'unjudged', ...at, says: 'unknown: the gate\x27s receipt does not name this check' };
    if (served.sha256 !== k.sha256) return { ok: true, state: 'changed', ...at, says: 'unknown for these bytes: the code served here is not the code the gate judged in run ' + r.r.run + ', ' + when };
    if (!k.clean) return { ok: true, state: 'failed', ...at, says: (k.total - k.killed - ig) + ' of ' + k.total + ' broken versions of this check got past its tests, in run ' + r.r.run + ', ' + when };
    if (a.days > windowDays) return { ok: true, state: 'stale', ...at, says: 'unknown: its gate last ran ' + when + ', past its ' + windowDays + '-day window, so its strength is no longer claimed; run the gate again' };
    return { ok: true, state: 'held', ...at, says: k.killed + ' of ' + k.total + ' broken versions of this check stopped by its tests' + also + ' on GitHub\x27s runner, in run ' + r.r.run + ', ' + when };
  } catch (e) { return no('the receipt could not be read'); }
}

export default { WINDOW_DAYS, DAY_MS, KIND, stampMs, ageOf, agoText, readReceipt, standingOf };
