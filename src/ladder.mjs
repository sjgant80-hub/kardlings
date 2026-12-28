// src/ladder.mjs — THE DEVICE LADDER: the same game on what the player has, one rung smaller each time.
//
// The rungs are konomi-mesh's: a laptop, a phone, a node with no graphics card. Each plays by the same rules and shows the
// same numbers. What changes is how many hands measure at once, how finely the board is drawn, and what is fetched ahead.
//
//   laptop   a graphics card and a mouse: the cores the page does not need, up to four hands; two dots a point
//   phone    a touch screen: two hands, a third where there are eight cores and the memory for it; two dots a point
//   node     no graphics card: two hands, a dot and a half a point at most, on a plain canvas
//
// The larger records are fetched ahead, for play with the network off, except on a line that is metered or asked to be
// spared: there each is fetched when a match wants it.
//
// pace() holds the board to its sixty pictures a second by drawing it less finely, a step at a time, and only while that
// helps. Three steps that win nothing are given back, because then it is not the dots (a phone saving its battery draws
// thirty, however few there are), and it rests before it tries again, twice as long each time. A board that has long been
// smooth is drawn finer again, twice at most.
//
// Pure: facts about a machine, or the time between two pictures, in; a choice out. What is not known counts against the
// machine. Total: junk is the smallest rung, and a pace that is not one starts afresh.
export const RUNGS = Object.freeze(['laptop', 'phone', 'node']);
export const HANDS = 2, MOST = 4, DOTS = 2, BARE = 1.5;                 // fewest hands, most hands, most dots a point, and without a card
export const STEP = 0.84, LEAST = 0.5, LOOK = 60, LATE = 21.5;          // one step, the coarsest, pictures a look, late (ms)
export const ALLOWED = 2, TRIES = 3, HELPS = 0.9, LONG = 20, CLIMBS = 2;

const fine = (x) => Math.round(x * 1e4) / 1e4, whole = (x) => (Number.isInteger(x) ? x : 0), size = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);

/** what this machine gets. caps: { webgl, touch, metered (true or not), cores, memory (GB), dots (a point) }
 *  → { rung, hands, dots, ahead } */
export function rungOf(caps) {
  const c = caps instanceof Object ? caps : {}, cores = whole(c.cores), ahead = c.metered !== true;
  const dots = Math.max(1, Math.min(DOTS, size(c.dots)));
  if (c.webgl !== true) return { rung: 'node', hands: HANDS, dots: Math.min(BARE, dots), ahead };
  if (c.touch === true) {
    let hands = HANDS; if (cores >= 8 && size(c.memory) >= 6) hands = HANDS + 1;
    return { rung: 'phone', hands, dots, ahead };
  }
  return { rung: 'laptop', hands: Math.max(HANDS, Math.min(MOST, cores - 4)), dots, ahead };
}

/** a board that has drawn nothing yet: as fine as it can be.
 *  sharp: how finely (1 is every dot) · seen, late, spent: this look so far · from, steps: where the steps began, and how
 *  many have won nothing · smooth, climbs: looks without a late picture, and times it was drawn finer for them · rest,
 *  lull: looks left before it tries again, and how long the next rest is */
export const PACE = Object.freeze({ sharp: 1, seen: 0, late: 0, spent: 0, from: null, steps: 0, smooth: 0, climbs: 0, rest: 0, lull: LONG });
const KEYS = Object.keys(PACE).filter((k) => k !== 'from');
const paced = (p) => p instanceof Object && KEYS.every((k) => Number.isFinite(p[k])) && (p.from === null || (p.from instanceof Object && Number.isFinite(p.from.sharp) && Number.isFinite(p.from.mean)));

/** one picture later. gap: milliseconds since the one before → the pace, with how finely to draw the next (sharp) */
export function pace(p, gap) {
  const s = paced(p) ? p : PACE; if (!(size(gap) > 0)) return s;
  const seen = s.seen + 1, late = s.late + (gap > LATE ? 1 : 0), spent = s.spent + gap;
  if (seen < LOOK) return { ...s, seen, late, spent };
  const next = { ...s, seen: 0, late: 0, spent: 0, smooth: 0 }, mean = spent / LOOK;                 // a look is over: what did it show?
  if (s.rest > 0) return { ...next, rest: s.rest - 1 };
  if (late <= ALLOWED) {
    const calm = { ...next, from: null, steps: 0, smooth: late === 0 ? s.smooth + 1 : 0 };
    if (calm.smooth < LONG || s.climbs >= CLIMBS || s.sharp === 1) return calm;
    return { ...calm, sharp: Math.min(1, fine(s.sharp / STEP)), smooth: 0, climbs: s.climbs + 1 };
  }
  const first = s.from === null || mean < s.from.mean * HELPS, from = first ? { sharp: s.sharp, mean } : s.from, steps = first ? 0 : s.steps;   // the steps so far did help: count from here
  if (steps === TRIES) return { ...next, sharp: from.sharp, from: null, steps: 0, rest: s.lull, lull: s.lull * 2 };
  return { ...next, sharp: Math.max(LEAST, fine(s.sharp * STEP)), from, steps: steps + 1 };
}
