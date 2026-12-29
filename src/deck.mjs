// src/deck.mjs — THE DECKS: what each card costs, and the twelve cards each side brings.
//
// A card's cost is not typed in: it is where the card's measured GATE score stands among every card the drop holds for its
// business. The lowest sixth cost 1, the next sixth 2, up to 6 for the top sixth, so every business deals an even spread
// and a stronger mind always costs at least as much as a weaker one. A card the drop does not hold (one you levelled, one
// you fused, one grown from your own table) is placed among them by its own score, the same way.
//
// A match deals both sides the same shape: two cards of every cost, twelve in all, drawn by the match's seed from the
// drop, no card on both sides. Your own cards of that business take the place of the dealt card nearest their cost. Each
// side may bring one guest, a card of another business or of your own table, which takes a place the same way. The first
// four cards always hold one that costs 1, so nobody ever sits out the first turn.
//
// Which of your own come (`ownOf`): the strongest, and never more than two of one cost, so a deck keeps its shape however
// many strong cards you win. Five that cost 6 are the five strongest and a worse deck: over 200 deals they won 104 matches
// where no cards of your own won 115, and the strongest at two of a cost won 128.
//
// Pure and deterministic: scores and a seed in, two ordered lists of ids out.
import { calm, dice, shuffled } from './lane.mjs';
import { byId } from './tournament.mjs';

export const COSTS = 6;        // a card costs 1 to 6
export const EACH = 2;         // cards of each cost in a deck
export const SIZE = COSTS * EACH;
export const OWN = 5;          // the most of your own cards a deck takes, a guest not counted
export const FIRST = 4;        // the opening hand always holds a card that costs 1
const no = (why) => ({ ok: false, why });

const strongest = (a, b) => b.gate - a.gate || byId(a.id, b.id);
/** the cost of a score among a business's scores: 1 for the lowest sixth, 6 for the highest */
export const costOf = calm((gate, gates) => {
  const below = gates.filter((g) => g < gate).length;
  return Math.min(COSTS, Math.floor((COSTS * below) / gates.length) + 1);
}, () => 1);

/** every drop card of one business with its cost, lowest first. cards: the drop's lines [{ card, domain, gate, … }] */
export const poolOf = calm((cards, set) => {
  const mine = cards.filter((c) => c.domain.startsWith(set + '-')).map((c) => ({ id: c.card, domain: c.domain, gate: c.gate }));
  return mine.sort((a, b) => a.gate - b.gate || byId(a.id, b.id)).map((c, k) => ({ ...c, cost: Math.floor((COSTS * k) / mine.length) + 1 }));
}, () => []);

/** put a card into a deck where the card nearest its cost was (the first such card); marked, so the next one takes another */
export const takePlace = calm((deck, card) => {
  const open = deck.filter((x) => !x.held), at = open.reduce((m, x) => (Math.abs(x.cost - card.cost) < Math.abs(m.cost - card.cost) ? x : m), open[0]);
  return deck.map((x) => (x === at ? { ...card, held: true } : x));
}, () => []);

/**
 * The cards of your own that come to a match. called: those you asked for or pinned, first things first, always taken;
 * rest: every other card you hold here, taken strongest first while a deck still deals another of its cost; guest: the card
 * of another business that comes too, and counts. Each { id, gate, cost } → at most OWN of them
 */
export const ownOf = calm((called, rest, guest = null) => {
  const own = called.slice(0, OWN), full = (cost) => [...own, guest].filter((x) => x && x.cost === cost).length >= EACH;
  for (const c of rest.slice().sort(strongest)) if (own.length < OWN && !full(c.cost)) own.push(c);
  return own;
}, () => []);

/** a deck in the order it is drawn, with a card that costs 1 among the first four */
function ordered(deck, r) {
  const list = shuffled(deck, r), at = list.findIndex((x) => x.cost === 1);
  return at < FIRST ? list : [list[at], ...list.slice(0, at), ...list.slice(at).slice(1)];
}

/**
 * Deal both decks. words: the match's seed; pool: poolOf(); mine: your own cards of this business [{ id, gate, cost }];
 * guests: [yours or null, theirs or null]; edge: true when the other side is dealt the strongest of each cost.
 * → { ok, decks: [[{ id, cost, … }], […]] } | a refusal
 */
export const dealDecks = calm((words, pool, { mine = [], guests = [null, null], edge = false } = {}) => {
  if (!Array.isArray(pool)) return no('decks are dealt from a business’s cards');
  const r = dice('kardlings/decks/' + words), held = new Set(mine.map((x) => x.id)), sides = [[], []];
  for (let cost = 1; cost <= COSTS; cost++) {
    const bin = shuffled(pool.filter((x) => x.cost === cost && !held.has(x.id)), r);
    if (bin.length < EACH * 2) return no('this business has only ' + bin.length + ' cards that cost ' + cost + ': a match deals ' + EACH * 2);
    sides[0].push(...bin.slice(0, EACH));
    const rest = bin.slice(EACH);
    sides[1].push(...(edge ? rest.sort(strongest) : rest).slice(0, EACH));
  }
  const own = mine.slice().sort(strongest).slice(0, OWN);
  sides[0] = own.reduce(takePlace, sides[0]);
  guests.forEach((g, by) => { if (g) sides[by] = takePlace(sides[by], { ...g, guest: true }); });
  return { ok: true, decks: sides.map((d) => ordered(d, r)) };
}, () => no('these cards cannot be dealt'));

export default { COSTS, EACH, SIZE, OWN, costOf, poolOf, takePlace, ownOf, dealDecks };
