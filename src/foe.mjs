// src/foe.mjs — THE FOE: the player across the board. It sees what you see from your seat (src/match.mjs viewOf): its own
// hand, both boards and the numbers on them. It never sees your hand, and it chooses its turn before you play yours.
//
//   rookie    plays whatever it can afford into any lane with room
//   regular   plays the dearest card it can afford into the lane where it is furthest behind
//   sharp     reads the lanes first, as you can by holding a card over one: it asks what each lane would measure with each
//             card it can afford, and plays the one that raises a lane the most, until nothing it holds would raise any
//
// Pure: a view, the cost of each card, a level, a seed and the lanes' own answer in; a list of plays out, every one of
// them legal in the order it is given.
import { calm, dice } from './lane.mjs';
import { open } from './match.mjs';

export const LEVELS = Object.freeze(['rookie', 'regular', 'sharp']);
export const DEAR = 4;      // a card that costs more than this is swapped out of the opening hand

/** the moves that score highest, all of them when they tie */
const best = (moves, score) => { const s = moves.map(score), top = Math.max(...s); return moves.filter((m, k) => s[k] === top); };
const behind = (view) => (m) => view.lanes[m.lane].power[1] - view.lanes[m.lane].power[0];

// each level's choice among the plays open to it, best first; an empty list ends its turn
const pick = {
  rookie: (view, moves) => moves,
  regular: (view, moves) => best(best(moves, (m) => view.cost[m.card]), behind(view)),
  sharp: (view, moves, peek) => { const rise = (m) => peek(m.lane, view.lanes[m.lane].mine, m.card) - view.lanes[m.lane].power[0]; return best(moves, rise).filter((m) => rise(m) > 0); },
};

/** the cards a foe swaps out of its opening hand: the dear ones; a rookie keeps whatever it is dealt */
export const swaps = calm((view, level) => (level === LEVELS[0] ? [] : view.hand.filter((id) => view.cost[id] > DEAR)), () => []);

/**
 * A foe's turn. view: viewOf(state, its side); level: one of LEVELS (one nobody knows plays as a rookie); words: the
 * match's seed; peek(lane, units, card): what that side of the lane would measure with the card added.
 * → [{ card, lane }], in the order it plays them
 */
export const plan = calm((view, level, words, peek) => {
  const r = dice('kardlings/foe/' + words + '/' + view.turn), of = pick[LEVELS.includes(level) ? level : LEVELS[0]], plays = [];
  for (let now = view; ;) {
    const list = of(now, open(now), peek);
    if (!list.length) return plays;
    const m = list[Math.floor(r() * list.length)], power = peek(m.lane, now.lanes[m.lane].mine, m.card);
    plays.push(m);
    now = { ...now, energy: now.energy - now.cost[m.card], hand: now.hand.filter((c) => c !== m.card),
      lanes: now.lanes.map((l, k) => (k === m.lane ? { ...l, room: l.room - 1, mine: [...l.mine, { id: m.card, kept: Infinity }], power: [power, l.power[1]] } : l)) };
  }
}, () => []);

export default { LEVELS, DEAR, swaps, plan };
