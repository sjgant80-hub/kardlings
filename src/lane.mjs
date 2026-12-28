// src/lane.mjs — THE LANES: three crowds of real cases no card has ever seen, and what a team of minds is worth on each.
//
// A match is played on one business. The seed deals three lanes from its GATE rows (the rows a mind is judged on, never
// grown on; TEST is not read here): each lane is a crowd of 32 cases that happened and 64 that did not. A side's number in
// a lane is its team's AUC on that crowd, in millionths: how often it puts a case that happened above one that did not. An
// empty side is a coin toss, 500,000. One card answers alone. Two or more answer as one, joined by non-negative stacking
// (dex-frontier's compose.mjs, the join the whole repository uses), and the join is learned on other GATE rows, dealt at
// random from outside all three lanes: a lane's own cases never teach the team that is judged on them.
//
// A fighter is a mind as the board plays it: every rule it has, strongest first, in one list. A card with more than one
// department (fused, or kitted with nodes) has them joined the same way, on the same outside rows, so each rule carries
// the weight it really has in the whole mind. Its hearts are its rules. In a trade two minds order the same number of
// pairs, one case that happened and one that did not; a pair only one of them puts the right way round is a hit. A broken
// rule is really gone: the mind scores without it, and its lane is measured again.
//
// A guest is a card of another business, or one grown from its owner's own table. It cannot read this business's cases, so
// it answers its own: a quarter of its points above a coin toss, on a crowd dealt from its own unseen rows, is added to
// its lane.
//
// Pure and deterministic: a ground, a seed and minds in, whole numbers out. No clock, no canvas, no network. Total: every
// function the game's rules give out answers whatever it is handed. A door refuses in words; the rest are given out through
// calm(), each with the answer it gives to junk written beside it. Inside a rule file the bare functions are used, so a
// fault is never taken for an answer.
import { rng, draw, auc, fires } from '../vendor/dex-frontier/vendor/living-seed/vendor/seed-library/seedlib.mjs';
import { coupleNonNegative, coupled } from '../vendor/dex-frontier/src/compose.mjs';
import { oofAuc } from '../vendor/dex-frontier/src/select.mjs';
import { sha256Hex } from '../vendor/dex-frontier/vendor/living-seed/vendor/seed-library/sha256.mjs';

export const LANES = 3;
export const YES = 32;          // cases that happened, in one lane's crowd
export const NO = 64;           // cases that did not
export const SCHOOL = 600;      // GATE rows outside the lanes a join is learned on
export const PAIRS = 8;         // pairs two minds order in one trade
export const COIN = 500000;     // a coin toss, in millionths of AUC
export const FULL = 1000000;    // every pair the right way round
export const GUEST = 4;         // a guest adds one part in this many of its points above a coin toss
const no = (why) => ({ ok: false, why });

/** a rule that never throws: handed something it cannot read, it answers other() */
export const calm = (rule, other) => (...a) => { try { return rule(...a); } catch { return other(); } };

/** a seeded stream from any words: the same words, the same stream, on any device */
export const dice = calm((words) => rng(parseInt(sha256Hex(String(words)).slice(0, 8), 16)), () => rng(0));
/** a list in a stream's order; the list itself is left as it was */
export const shuffled = calm((list, r) => list.map((x) => [r(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]), () => []);
/**
 * A search can find one rule twice, each time with a weight of its own, and a case that meets it meets both. Told as one
 * line: its weights added up, and at, where each copy stood in the list. → [{ ...rule, w, at }], in the list's own order
 */
export const gathered = calm((rules) => rules.reduce((all, r, k) => {
  const one = all.find((x) => x.feat === r.feat && x.op === r.op && x.v === r.v);
  if (!one) return [...all, { ...r, at: [k] }];
  one.w += r.w; one.at.push(k); return all;
}, []), () => []);

/**
 * Deal the three lanes of a match from an opened ground's GATE rows. A ground with enough cases gives three separate
 * crowds; a small table gives each lane its own draw from the rows it has.
 * → { ok, id, lanes: [{ yes: [row], no: [row] }], school: [row] } | a refusal
 */
export const dealLanes = calm((ground, seed) => {
  const ds = ground && ground.ds;
  if (!ds || !Array.isArray(ds.gateRows)) return no('a match is dealt from the records of a business');
  const r = dice('kardlings/lanes/' + ground.id + '/' + seed);
  const yes = shuffled(ds.gateRows.filter((i) => ds.y[i]), r), nay = shuffled(ds.gateRows.filter((i) => !ds.y[i]), r);
  if (Math.min(yes.length, nay.length) < 2) return no('these records hold ' + yes.length + ' unseen cases that happened and ' + nay.length + ' that did not: a lane needs at least 2 of each');
  const cut = (xs, size, l) => (xs.length >= LANES * size ? xs.slice(l * size, l * size + size) : shuffled(xs, r).slice(0, size));
  const lanes = Array.from({ length: LANES }, (_, l) => ({ yes: cut(yes, YES, l), no: cut(nay, NO, l) }));
  const used = new Set(lanes.flatMap((x) => [...x.yes, ...x.no]));
  return { ok: true, id: ground.id, lanes, school: shuffled(ds.gateRows.filter((i) => !used.has(i)), r).slice(0, SCHOOL) };
}, () => no('these records cannot be read'));

/** what a list of weighted rules scores one row */
const score = (rules, cols, row) => rules.reduce((s, x) => (fires(x, cols[x.feat][row]) ? s + x.w : s), 0);
/** a score has a place in an order only if it is a number: the count over one that is not would never end */
const sure = (s) => { if (!Number.isFinite(s)) throw new RangeError('a score that is no number'); return s; };

/**
 * A mind as the board plays it. organs: the live departments it fields, each { domain, body: { rules } } (its own, then
 * its kit's nodes); ground and school: where a mind of several departments has its join learned.
 * → { ok, rules: [{ feat, op, v, w }], depts, hearts } | a refusal
 */
export const fighterOf = calm((organs, ground, school) => {
  const live = (Array.isArray(organs) ? organs : []).filter((o) => o && o.body && Array.isArray(o.body.rules) && o.body.rules.length);
  if (!live.length) return no('this card has no live mind on these records: it does not guess, so it does not play');
  const { cols, y } = ground.ds;
  const join = live.length > 1 ? coupleNonNegative(live.map((o) => school.map((i) => score(o.body.rules, cols, i))), school.map((i) => y[i])) : null;
  const parts = live.map((o, k) => ({ domain: o.domain, rules: o.body.rules, gain: join ? join.weights[k + 1] / join.sd[k] : 1 })).filter((p) => p.gain > 0);
  if (!parts.length) return no('joined on these records, no department of this card leads a coin: it does not play');
  const rules = parts.flatMap((p) => p.rules.map((x) => ({ feat: x.feat, op: x.op, v: x.v, w: x.w * p.gain }))).sort((a, b) => Math.abs(b.w) - Math.abs(a.w));
  return { ok: true, rules, depts: parts.map((p) => p.domain), hearts: rules.length };
}, () => no('this card cannot be read on these records'));

/** what a team scores each case of one lane's crowd: those that happened, then those that did not. team: [[rule]] */
function scores(team, lane, school, ground) {
  const { cols, y } = ground.ds, rows = [...lane.yes, ...lane.no], read = (at) => team.map((rules) => at.map((i) => score(rules, cols, i)));
  const here = read(rows), join = team.length > 1 ? coupleNonNegative(read(school), school.map((i) => y[i])) : null;
  return join ? rows.map((_, k) => coupled(join, here.map((s) => s[k]))) : here[0];
}
/** what a team is worth on one lane's crowd, in millionths; nobody there is a coin toss */
const power = (team, lane, school, ground) => (team.length ? Math.round(auc(scores(team, lane, school, ground).map(sure), [...lane.yes.map(() => 1), ...lane.no.map(() => 0)]) * FULL) : COIN);
const JOIN = { learn: (cols, y) => { const c = coupleNonNegative(cols, y); return { predict: (s) => sure(coupled(c, s)) }; } };
/** several minds as one, each case answered by a join that never saw it (four folds), in millionths. cols: what each mind scores every case; y: what happened. null when that is no number */
export const joined = calm((cols, y) => Math.round(oofAuc(JOIN, cols, y) * FULL), () => null);
/** where each case stands when a team has put the crowd in order: 1 is the lowest, twice the crowd less 1 the highest, level cases together in the middle of the places they share */
const places = (list) => list.map((s) => list.filter((t) => t < s).length + list.filter((t) => t <= s).length);

/** the pairs of one trade: [a case that happened, a case that did not], drawn from the lane's crowd */
function pairs(lane, words) {
  const r = dice(words);
  return Array.from({ length: PAIRS }, () => [lane.yes[draw(r, lane.yes.length)], lane.no[draw(r, lane.no.length)]]);
}

/** which of the pairs a list of rules puts the right way round; a tie is not right */
const calls = (rules, list, ground) => list.map(([p, q]) => score(rules, ground.ds.cols, p) > score(rules, ground.ds.cols, q));

/** the hits of a trade: the pairs one side got right and the other did not. → [a’s hits, b’s hits] */
const hits = (a, b) => [a.filter((x, k) => x && !b[k]).length, b.filter((x, k) => x && !a[k]).length];

// the same six, for whoever asks: junk scores nothing, and is worth a coin toss
export const scoreOf = calm(score, () => 0), scoresOf = calm(scores, () => []), powerOf = calm(power, () => COIN), placesOf = calm(places, () => []), pairsOf = calm(pairs, () => []), callsOf = calm(calls, () => []), hitsOf = calm(hits, () => [0, 0]);

/**
 * The judge of one match. grounds: [{ ground, deal }], the business first, then any guest's; cards: { id: { f, on } },
 * each card's fighter and which ground it reads; words: the match's seed. Units are { id, kept }. Every lane's answer is
 * kept, so asking twice is free.
 *   hearts(id)                       how many rules a card has when it lands
 *   power(lane, units)               a side's number: its team on this business, and a quarter of each guest's points
 *   crowd(lane, units)               the lane's cases as the team on this business orders them (placesOf), or null with nobody there
 *   trade(lane, turn, slot, a, b)    { calls: [[a right, b right]], hits: [a, b] }
 */
export function judgeOf(grounds, cards, words) {
  const seen = new Map(), left = (u) => cards[u.id].f.rules.slice(0, u.kept), at = (u) => cards[u.id].on;
  const side = (units, lane, on) => power(units.map(left), grounds[on].deal.lanes[lane], grounds[on].deal.school, grounds[on].ground);
  const measure = (lane, units) => units.filter(at).reduce((s, u) => s + Math.round((side([u], lane, at(u)) - COIN) / GUEST), side(units.filter((u) => !at(u)), lane, 0));
  return {
    hearts: (id) => cards[id].f.hearts,
    power: (lane, units) => {
      const key = lane + units.map((u) => ' ' + u.id + '/' + u.kept).sort().join('');
      if (!seen.has(key)) seen.set(key, Math.min(FULL, measure(lane, units)));
      return seen.get(key);
    },
    crowd: (lane, units) => {
      const team = units.filter((u) => !at(u)).map(left);
      return team.length ? places(scores(team, grounds[0].deal.lanes[lane], grounds[0].deal.school, grounds[0].ground)) : null;
    },
    trade: (lane, turn, slot, a, b) => {
      const [A, B] = [a, b].map((u) => calls(left(u), pairs(grounds[at(u)].deal.lanes[lane], 'kardlings/trade/' + [words, lane, turn, slot].join('/')), grounds[at(u)].ground));
      return { calls: A.map((x, k) => [x, B[k]]), hits: hits(A, B) };
    },
  };
}

export default { LANES, YES, NO, SCHOOL, PAIRS, COIN, FULL, GUEST, calm, dice, shuffled, dealLanes, joined, scoreOf, fighterOf, scoresOf, powerOf, placesOf, pairsOf, callsOf, hitsOf, judgeOf };
