// src/table.mjs — THE TABLE: a match laid out from a short setup, and played one move at a time.
//
// A setup is small enough to write down: the business, the match's seed, the foe's level, the cards you brought (each as
// the recipes its mind grows from), and a guest a side. Everything else follows from it. The minds are grown from their
// recipes on the business's own records, every card's number is measured, its cost is where that number stands among the
// drop, both decks are dealt, and the lanes are cut. So the same setup lays out the same table on any device, and a match
// is proved by laying it out again (src/matchproof.mjs) with the very code that played it.
//
// You move; the foe answers by its level's rule (src/foe.mjs). It settles its turn as the turn begins, before you play,
// from what its own seat can see; its cards go down when you end the turn, and then the lanes clash.
//
// Pure: a setup, the drop and the opened grounds in, a table out. No clock, no key, no network.
import { calm, dealLanes, fighterOf, joined, judgeOf, scoresOf } from './lane.mjs';
import { begin, step, viewOf } from './match.mjs';
import { costOf, poolOf, dealDecks } from './deck.mjs';
import { plan, swaps } from './foe.mjs';
import { organOf } from './mind.mjs';
import { viewOf as recordsOf } from './data.mjs';
import { decodeSeed } from '../vendor/dex-frontier/vendor/living-seed/vendor/seed-library/seedlib.mjs';

export const YOU = 0, FOE = 1;
const no = (why) => ({ ok: false, why });
const isObj = (x) => Object.prototype.toString.call(x) === '[object Object]';

/**
 * A card's live departments on a ground: each recipe expressed there, those that clear the card's own bar.
 * grow — organOf, or a stand-in that remembers what it grew
 */
export const mindsOf = calm((card, ground, grow = organOf) => card.recipes.map((recipe) => { const d = decodeSeed(recipe); return d.ok ? grow(recipe, recordsOf(ground, d.seed.domain), card.bar / 1e6) : d; }).filter((o) => o.ok && o.state === 'live'), () => []);

/**
 * The number printed on a card at the table: its one mind's GATE score, or its minds joined and judged out of fold. The
 * cases that happened are laid down first, so each fold holds some of both answers however rare one of them is. null for
 * a card that cannot be measured here
 */
export const numberOf = calm((organs, ground) => {
  if (organs.length === 1) return organs[0].gate;
  const { y, gateRows } = ground.ds, all = { yes: gateRows.filter((i) => y[i]), no: gateRows.filter((i) => !y[i]) };
  return joined(organs.map((o) => scoresOf([o.body.rules], all, [], ground)), [...all.yes.map(() => 1), ...all.no.map(() => 0)]);
}, () => null);

/**
 * Lay a match out.
 * setup: { set, data: [ground ids: the business, then your guest's, then the foe's], words, level, edge, mine: [card],
 *          guests: [card | null, card | null] }, a card being { id, recipes, bar } with its bar in millionths
 * book:  { drop: the drop's lines [{ card, domain, gate, recipe }], bar (millionths), grounds: { id: opened ground }, grow }
 * → { ok, setup, state, plan, judge, cards: { id: { gate, cost, depts, hearts, rules, on } }, grounds: [{ ground, deal }] }
 */
export function layOut(setup, book) {
  try {
    const { set, data, words, level, edge, mine, guests } = setup, grounds = data.map((id) => (id === null ? null : book.grounds[id]));
    if (!grounds[0] || grounds[0].set !== set) return no('the records of this business are not open here');
    if (guests.some((g, by) => g && !grounds[by + 1])) return no('a guest’s own records are not open here, so its answers cannot be measured');
    const grow = book.grow || organOf, pool = poolOf(book.drop, set), here = pool.map((c) => c.gate), all = book.drop.map((c) => c.gate), minds = {}, facts = {};
    const measure = (card, on, gates) => {
      const organs = mindsOf(card, grounds[on], grow);
      if (!organs.length) throw new RangeError(card.id + ' has no live mind on these records');
      const gate = numberOf(organs, grounds[on]);
      if (gate === null) throw new RangeError(card.id + ' cannot be measured on these records');
      minds[card.id] = { organs, on };
      facts[card.id] = { gate, cost: costOf(gate, gates) };
      return { id: card.id, ...facts[card.id] };
    };
    const D = dealDecks(words, pool, { mine: mine.map((c) => measure(c, 0, here)), guests: guests.map((g, by) => g && measure(g, by + 1, all)), edge });
    if (!D.ok) return D;
    const recipe = new Map(book.drop.map((c) => [c.card, c.recipe])), played = D.decks.flat();
    for (const c of played) if (!minds[c.id]) { minds[c.id] = { organs: mindsOf({ recipes: [recipe.get(c.id)], bar: book.bar }, grounds[0], grow), on: 0 }; facts[c.id] = { gate: c.gate, cost: c.cost }; }
    const seats = grounds.map((g) => g && { ground: g, deal: dealLanes(g, words) }), bad = seats.find((s) => s && !s.deal.ok);
    if (bad) return bad.deal;
    const cards = {};
    for (const { id } of played) {
      const { organs, on } = minds[id], f = fighterOf(organs, grounds[on], seats[on].deal.school);
      if (!f.ok) return f;
      cards[id] = { ...facts[id], on, f, rules: f.rules, depts: f.depts, hearts: f.hearts };
    }
    const judge = judgeOf(seats, cards, words), pick = (key) => Object.fromEntries(played.map(({ id }) => [id, cards[id][key]]));
    const s = begin({ decks: D.decks.map((d) => d.map((c) => c.id)), cost: pick('cost'), hearts: pick('hearts') });
    return s.ok ? { ok: true, setup, state: s.state, plan: [], judge, cards, grounds: seats } : s;
  } catch (e) { return no(e instanceof RangeError ? e.message : 'that is not a match that can be laid out'); }
}

/** what a lane would measure for one side with a card added to it: the preview under a card held over a lane */
export const peek = calm((table, by, lane, card) => table.judge.power(lane, [...table.state.lanes[lane].sides[by], { id: card, kept: table.cards[card].hearts }]), () => null);

/** the foe's turn, settled as the turn begins */
function settle(table) {
  const seat = viewOf(table.state, FOE), look = (lane, units, card) => table.judge.power(lane, [...units, { id: card, kept: 0 }].map((u) => ({ id: u.id, kept: Math.min(table.cards[u.id].hearts, u.kept || Infinity) })));
  return plan(seat, table.setup.level, table.setup.words, look);
}

/**
 * One move of yours: { do: 'keep', swap: [ids] } | { do: 'play', card, lane } | { do: 'end' }. The foe's part follows by
 * itself. → { ok, table, events } | a refusal in words a player can read
 */
export const move = calm((table, act) => {
  if (!isObj(table) || !isObj(act)) return no('that is not a move');
  const events = [];
  let state = table.state;
  const go = (a) => { const r = step(state, a, table.judge); if (r.ok) { state = r.state; events.push(...r.events); } return r; };
  const list = { keep: () => [{ do: 'keep', by: YOU, swap: act.swap }, { do: 'keep', by: FOE, swap: swaps(viewOf(state, FOE), table.setup.level) }],
    play: () => [{ do: 'play', by: YOU, card: act.card, lane: act.lane }],
    end: () => [...table.plan.map((p) => ({ do: 'play', by: FOE, ...p })), { do: 'clash' }] };
  if (!Object.prototype.hasOwnProperty.call(list, act.do)) return no('that is not a move');
  if (!isObj(state)) return no('that table cannot be played');
  for (const a of list[act.do]()) { const r = go(a); if (!r.ok) return r; }
  const next = { ...table, state };
  if (act.do !== 'play') next.plan = state.phase === 'play' ? settle(next) : [];
  return { ok: true, table: next, events };
}, () => no('that table cannot be played'));

export default { YOU, FOE, mindsOf, numberOf, layOut, peek, move };
