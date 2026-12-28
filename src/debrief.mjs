// src/debrief.mjs — THE DEBRIEF: which of your cards fell short of its own measured strength, by how much, and why.
//
// A card's printed number is its score over every held-out case of its business. In a match it met one crowd of 96. So a
// card can fall short for two reasons, and both are measured here, never guessed:
//
//   the crowd    it scored lower on this crowd than its number says. The rule that misled it is the one whose removal
//                would have raised its score on this very crowd the most, with the count of cases it pushed the wrong way
//   the trades   rules it lost to the cards it faced. What it scored with the rules it had left, against all of them
//
// The two add up to the whole shortfall. A fallen card ends as a coin toss.
//
// Pure: a finished table (src/table.mjs) and a side in, a list out.
import { calm, powerOf, COIN } from './lane.mjs';
import { fires } from '../vendor/dex-frontier/vendor/living-seed/vendor/seed-library/seedlib.mjs';

/** where every card a side played ended: [{ id, lane, kept }], a fallen one with nothing kept */
export const playedBy = calm((state, by) => [
  ...state.lanes.flatMap((l, lane) => l.sides[by].map((u) => ({ id: u.id, lane, kept: u.kept }))),
  ...state.fallen.filter((f) => f.by === by).map((f) => ({ id: f.id, lane: f.lane, kept: 0 }))], () => []);

/** the rule that cost a mind the most on a crowd, or null when every rule helped: { rule, gain, wrong, of } */
export const misledBy = calm((rules, lane, seat) => {
  const score = (list) => (list.length ? powerOf([list], lane, seat.deal.school, seat.ground) : COIN), whole = score(rules);
  const found = rules.map((rule, k) => ({ rule, gain: score(rules.filter((_, j) => j !== k)) - whole })).reduce((a, b) => (b.gain > a.gain ? b : a), { rule: null, gain: 0 });
  if (!found.rule) return null;
  // a rule that adds to the score is wrong on the cases that did not happen, one that takes away on those that did
  const crowd = Math.sign(found.rule.w) === 1 ? lane.no : lane.yes, col = seat.ground.ds.cols[found.rule.feat];
  return { ...found, wrong: crowd.filter((i) => fires(found.rule, col[i])).length, of: crowd.length };
}, () => null);

/** the bigger part of a shortfall; a card that ended at or over its number has no reason to give */
const reasonOf = (crowd, trades) => (Math.sign(crowd + trades) === 1 ? (trades > crowd ? 'trades' : 'crowd') : null);

/**
 * The debrief of one side. → [{ id, lane, kept, hearts, printed, landed, ended, crowd, trades, short, why, misled }],
 * the card that fell furthest short first; scores in millionths
 */
export const debrief = calm((table, by) => {
  const rows = playedBy(table.state, by).map((u) => {
    const card = table.cards[u.id], seat = table.grounds[card.on], lane = seat.deal.lanes[u.lane], on = (n) => (n ? powerOf([card.rules.slice(0, n)], lane, seat.deal.school, seat.ground) : COIN);
    const printed = card.gate, landed = on(card.hearts), ended = on(u.kept), crowd = printed - landed, trades = landed - ended;
    return { ...u, hearts: card.hearts, printed, landed, ended, crowd, trades, short: printed - ended, why: reasonOf(crowd, trades), misled: misledBy(card.rules, lane, seat) };
  });
  return rows.sort((a, b) => b.short - a.short);
}, () => []);

/** the card that carried a side: the one that ended the strongest; null when none was played */
export const carriedBy = calm((rows) => rows.reduce((a, b) => (a && a.ended >= b.ended ? a : b), null), () => null);

export default { playedBy, misledBy, debrief, carriedBy };
