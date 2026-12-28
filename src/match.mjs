// src/match.mjs — THE MATCH: the turn machine. Two sides, three lanes, six turns; hold two lanes at the end and you win.
//
//   keep    each side looks at four cards once and swaps any it does not want for the next ones in its deck
//   play    a card goes from the hand to a lane with room (three a side), for its cost out of the turn's energy; turn n
//           gives n energy, and what is not spent is gone. The lane is measured the moment the card lands
//   clash   the turn ends: in every lane, cards that face each other trade. Each pair of cases only one of them put the
//           right way round is a hit, and the side with fewer hits loses a rule for each one it fell short by, its weakest
//           first. A card with no rules left falls. The lanes are measured again, and the next turn begins
//
// Nothing here is typed in as a strength: every number a lane shows, and every hit, comes from the judge it is handed
// (src/lane.mjs, measured on cases no card has seen). A card's hearts are its mind's rules.
//
// Pure: a state and an act in, a new state and what happened out; the state handed in is never changed. Junk is refused in
// plain words, never thrown. No clock: the rope that ends a slow turn is the page's, and it ends it with this same clash.
import { LANES, COIN, calm } from './lane.mjs';

export const TURNS = 6;
export const SLOTS = 3;       // cards a side may have in one lane
export const OPEN = 4;        // cards in the opening hand
export const HAND = 7;        // the most a hand holds
const no = (why) => ({ ok: false, why });
const isObj = (x) => Object.prototype.toString.call(x) === '[object Object]';
const whole = (n) => Number.isInteger(n);
const SIDES = [0, 1];

/**
 * Open a match. decks: two lists of card ids, first card on top; cost and hearts: { id: whole number, 1 or more }.
 * → { ok, state } | a refusal
 */
export function begin(setup) {
  const { decks, cost, hearts } = isObj(setup) ? setup : {};
  if (!Array.isArray(decks) || decks.length !== 2 || !decks.every(Array.isArray)) return no('a match has two decks');
  const all = decks.flat();
  if (new Set(all).size !== all.length) return no('a card is in one deck, once');
  if (!isObj(cost) || !isObj(hearts)) return no('a match knows every card’s cost and hearts');
  if (decks.some((d) => d.length < OPEN + TURNS)) return no('a deck holds at least ' + (OPEN + TURNS) + ' cards');
  if (!all.every((id) => whole(cost[id]) && cost[id] >= 1 && whole(hearts[id]) && hearts[id] >= 1)) return no('every card has a cost and hearts of at least 1');
  return { ok: true, state: {
    phase: 'keep', turn: 0, energy: [0, 0], kept: [false, false], hands: decks.map((d) => d.slice(0, OPEN)), decks: decks.map((d) => d.slice(OPEN)),
    lanes: Array.from({ length: LANES }, () => ({ sides: [[], []], power: [COIN, COIN] })), fallen: [], cost: { ...cost }, hearts: { ...hearts }, result: null,
  } };
}

/** the next turn: its energy, and a card each for a hand with room and a deck with cards */
function nextTurn(s, events) {
  s.turn += 1; s.phase = 'play'; s.energy = [s.turn, s.turn];
  events.push({ e: 'turn', turn: s.turn });
  for (const by of SIDES) if (s.decks[by].length && s.hands[by].length < HAND) { const card = s.decks[by].shift(); s.hands[by].push(card); events.push({ e: 'draw', by, card }); }
}

/** how a finished board stands: who holds each lane, who holds more of them, and by how much in all (side 0 less side 1) */
export const resultOf = calm((lanes) => {
  const margin = lanes.reduce((t, l) => t + l.power[0] - l.power[1], 0), signs = lanes.map((l) => Math.sign(l.power[0] - l.power[1]));
  const lead = Math.sign(signs.reduce((t, x) => t + x, 0)) || Math.sign(margin), side = { 1: 0, '-1': 1, 0: null };
  return { won: side[lead], lanes: signs.map((x) => side[x]), margin };
}, () => ({ won: null, lanes: [], margin: 0 }));
/** two results of one deal, both side 0's: a win over a level match over a loss, then the wider margin. → 1 when a is the better, 0 level, -1 */
export const better = calm((a, b) => { const rank = (r) => [1, null, 0].indexOf(r.won); return Math.sign(rank(a) - rank(b) || a.margin - b.margin) || 0; }, () => 0);

const acts = {
  keep(s, act, judge, events) {
    if (s.phase !== 'keep' || s.kept[act.by]) return 'the opening hand is looked at once';
    const hand = s.hands[act.by], swap = Array.isArray(act.swap) ? act.swap : [];
    if (new Set(swap).size !== swap.length || !swap.every((id) => hand.includes(id))) return 'only cards in the hand can be swapped';
    const got = s.decks[act.by].splice(0, swap.length);
    s.hands[act.by] = hand.map((id) => (swap.includes(id) ? got[swap.indexOf(id)] : id));
    s.decks[act.by].push(...swap); s.kept[act.by] = true;
    events.push({ e: 'keep', by: act.by, out: swap, in: got });
    if (s.kept.every(Boolean)) nextTurn(s, events);
    return null;
  },
  play(s, act, judge, events) {
    if (s.phase !== 'play') return 'cards are played in a turn';
    const hand = s.hands[act.by], lane = s.lanes[act.lane];
    if (!hand.includes(act.card)) return 'that card is not in the hand';
    if (!lane) return 'there are ' + LANES + ' lanes';
    const units = lane.sides[act.by], cost = s.cost[act.card];
    if (units.length >= SLOTS) return 'this lane is full: ' + SLOTS + ' cards a side';
    if (cost > s.energy[act.by]) return 'it costs ' + cost + ' and ' + s.energy[act.by] + ' energy is left';
    s.energy[act.by] -= cost; hand.splice(hand.indexOf(act.card), 1);
    units.push({ id: act.card, kept: s.hearts[act.card] });
    const was = lane.power[act.by];
    lane.power[act.by] = judge.power(act.lane, units);
    events.push({ e: 'play', by: act.by, card: act.card, lane: act.lane, slot: units.length - 1, was, power: lane.power[act.by] });
    return null;
  },
  clash(s, act, judge, events) {
    if (s.phase !== 'play') return 'a turn ends once it has begun';
    s.lanes.forEach((lane, l) => {
      const [A, B] = lane.sides;
      A.slice(0, B.length).forEach((a, slot) => {
        const b = B[slot], t = judge.trade(l, s.turn, slot, a, b), [x, y] = t.hits;
        const broke = [[a, y - x], [b, x - y]].map(([u, n]) => { const k = Math.max(0, Math.min(u.kept, n)); u.kept -= k; return k; });
        events.push({ e: 'trade', lane: l, slot, cards: [a.id, b.id], hits: t.hits, calls: t.calls, broke });
      });
      for (const by of SIDES) {
        for (const u of lane.sides[by]) if (!u.kept) { s.fallen.push({ id: u.id, by, lane: l, turn: s.turn }); events.push({ e: 'fall', by, card: u.id, lane: l }); }
        lane.sides[by] = lane.sides[by].filter((u) => u.kept);
        const was = lane.power[by], power = judge.power(l, lane.sides[by]);
        if (power !== was) { lane.power[by] = power; events.push({ e: 'power', by, lane: l, was, power }); }
      }
    });
    if (s.turn === TURNS) { s.phase = 'over'; s.result = resultOf(s.lanes); events.push({ e: 'over', ...s.result }); } else nextTurn(s, events);
    return null;
  },
};

/**
 * One act on a state: { do: 'keep', by, swap } | { do: 'play', by, card, lane } | { do: 'clash' }.
 * → { ok, state, events } | a refusal saying why, in words a player can read
 */
export function step(state, act, judge) {
  if (!isObj(state) || !isObj(act) || !Object.prototype.hasOwnProperty.call(acts, act.do)) return no('that is not a move');
  if (act.do !== 'clash' && !SIDES.includes(act.by)) return no('a move is made by side 0 or side 1');
  try {
    const s = structuredClone(state), events = [], why = acts[act.do](s, act, judge, events);
    return why ? no(why) : { ok: true, state: s, events };
  } catch { return no('that state cannot be played'); }
}

/** what one side can see: its own hand, both boards, the numbers on them, and how many cards the other holds — never which */
export const viewOf = calm((state, by) => {
  const them = 1 - by;
  return { turn: state.turn, energy: state.energy[by], hand: [...state.hands[by]], theirs: state.hands[them].length, cost: { ...state.cost },
    lanes: state.lanes.map((l) => ({ mine: l.sides[by].map((u) => ({ ...u })), foe: l.sides[them].map((u) => ({ ...u })), power: [l.power[by], l.power[them]], room: SLOTS - l.sides[by].length })) };
}, () => null);

/** the plays open to a side right now: [{ card, lane }] */
export const open = calm((view) => view.hand.filter((c) => view.cost[c] <= view.energy).flatMap((card) => view.lanes.flatMap((l, lane) => (l.room ? [{ card, lane }] : []))), () => []);

export default { TURNS, SLOTS, OPEN, HAND, begin, step, resultOf, better, viewOf, open };
