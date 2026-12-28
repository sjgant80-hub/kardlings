// game/play.js — THE MATCH'S OWN WORKER. The table (src/table.mjs) lives here with its judge, so a measurement never
// costs the board a frame: the page asks, plays its animation, and the number lands on the beat.
//
// The I/O shell of a match: it fetches records and the drop, remembers minds it has grown, and hands facts to the page.
// Every decision, score, deal and foe move is a kernel's (src/), which is why the shell itself is not mutation-gated.
import { SETS, openSet, ownGround, viewOf } from '../src/data.mjs';
import { organOf } from '../src/mind.mjs';
import { layOut, move, peek, numberOf, YOU, FOE } from '../src/table.mjs';
import { viewOf as seatOf } from '../src/match.mjs';
import { plan, swaps } from '../src/foe.mjs';
import { poolOf } from '../src/deck.mjs';
import { debrief, carriedBy } from '../src/debrief.mjs';
import { rerunMatch, needs, shapeOk } from '../src/matchproof.mjs';
import { vocabOf } from '../src/talker.mjs';
import { ruleOf, ruleOwn } from './words.js';
import { json, bytesOf } from './files.js';

const base = Promise.all([json('drop/manifest.json'), json('data/vocab.json')]).then(([man, vocab]) => {
  const drop = [{ ...man.first, serial: 1 }, ...man.cards], by = new Map(drop.map((c) => [c.card, c]));
  return { drop, by, bar: Math.round(man.bar * 1e6), vocab };
});

// ── the records, opened once; an own table is opened from the text its owner dropped, which stays in this browser ──────
const open = new Map(), own = new Map(), plans = new Map();
/** a rule in words: a business's own, or your sheet's */
const sayer = (vocab, g) => { const voc = vocabOf(vocab, g.set), plan = plans.get(g.id); return (r) => (g.set === 'own' ? ruleOwn(r, plan) : ruleOf(r, voc)); };
function groundOf(key) {
  if (own.has(key)) return Promise.resolve(own.get(key));
  if (!Object.prototype.hasOwnProperty.call(SETS, key)) return Promise.reject(new Error('this sheet is not open in this browser'));
  if (!open.has(key)) open.set(key, (async () => {
    const files = await Promise.all(Object.keys(SETS[key].files).map(async (f) => [f, await bytesOf('data/' + f)])), g = await openSet(key, Object.fromEntries(files));
    if (!g.ok) throw new Error(g.why);
    return g;
  })().catch((e) => { open.delete(key); throw e; }));
  return open.get(key);
}

// ── a mind grown once stays grown: kept by the records it grew on, its recipe and its bar ─────────────────────────────
const grown = new WeakMap();
function grow(recipe, view, bar) {
  if (!grown.has(view.y)) grown.set(view.y, new Map());
  const kept = grown.get(view.y), key = recipe + '@' + bar;
  if (!kept.has(key)) kept.set(key, organOf(recipe, view, bar));
  return kept.get(key);
}

let table = null, book = null, words = '', turn = 0;
const strip = (c) => c && { id: c.id, recipes: c.recipes, bar: c.bar };

/** the foe's guest when you bring one: the drop's card nearest in strength from another business that opens quickly */
async function answerTo(gate, set) {
  const { drop } = await base, from = drop.filter((c) => ['telco', 'shop'].some((s) => s !== set && c.domain.startsWith(s + '-'))).sort((a, b) => Math.abs(a.gate - gate) - Math.abs(b.gate - gate) || a.serial - b.serial);
  return from[0];
}

/** what the page may know of the board: everything but the foe's hand and what it means to play */
function board() {
  const s = table.state;
  return { phase: s.phase, turn: s.turn, energy: s.energy, hand: s.hands[YOU], theirs: s.hands[FOE].length, left: s.decks.map((d) => d.length), result: s.result, fallen: s.fallen,
    lanes: s.lanes.map((l, k) => ({ mine: l.sides[YOU], foe: l.sides[FOE], power: l.power, crowd: l.sides.map((units) => table.judge.crowd(k, units)) })) };
}

/** what every lane would read with each card in the hand added to it: ready before the card is picked up */
function peeks() {
  const s = table.state, mine = turn, out = {}, list = s.phase === 'play' ? [...s.hands[YOU]] : [];
  const next = () => {
    if (mine !== turn) return;                                   // the board has moved on
    const card = list.shift();
    if (!card) { self.postMessage({ on: 'peeks', peeks: out }); return; }
    out[card] = s.lanes.map((l, k) => (l.sides[YOU].length > 2 ? null : { power: peek(table, YOU, k, card), crowd: table.judge.crowd(k, [...l.sides[YOU], { id: card, kept: table.cards[card].hearts }]) }));
    setTimeout(next, 0);
  };
  next();
}

const facts = async () => {
  const { by, vocab, drop } = await base, pool = poolOf(drop, table.setup.set), says = table.grounds.map((g) => g && sayer(vocab, g.ground));
  return Object.fromEntries(Object.entries(table.cards).map(([id, c]) => {
    const line = by.get(id), peers = pool.filter((p) => p.domain === (line ? line.domain : c.depts[0])), say = says[c.on];
    return [id, { id, gate: c.gate, cost: c.cost, hearts: c.hearts, depts: c.depts, guest: c.on > 0, serial: line ? line.serial : 0, better: peers.length ? peers.filter((p) => p.gate <= c.gate).length / peers.length : 1,
      rules: c.rules.map((r) => ({ ...r, say: say(r), up: r.w > 0 })) }];
  }));
};

/** what the records a match was played on are called here: a business by its name, a sheet by the key it is open under */
const keyOf = (id) => (id.startsWith('own:') ? [...own.keys()].find((k) => own.get(k).id === id) : id.split(':')[0]);
/** the very deal of a signed match, to be played anew: the same cards, the same draws, the same rival */
function dealOf({ setup: s }) { const from = (c, id) => c && { ...c, from: keyOf(id) }; return { set: s.set, words: s.words, level: s.level, edge: s.edge, mine: s.mine, guest: from(s.guests[0], s.data[1]), foe: from(s.guests[1], s.data[2]), as: true }; }

/** open what a match reads, grow every mind in it and lay the table → { ok, table, book, words, setup, g, set } */
async function lay({ open: first = null, ...m }) {
  // a card just grown is dealt into the opening hand: the first seed of a few that puts it there. The seed is on the receipt
  for (let k = 0; first && k < 24; k++) { const t = await lay({ ...m, words: m.words + '/' + k }); if (!t.ok || t.table.state.hands[YOU].includes(first)) return t; }
  const { set, words: w, level, edge, mine = [], guest = null, foe = null, as = false } = m;
  // your rival's guest: the card somebody sent you, or the drop's answer to the guest you bring
  const { drop, bar } = await base, g = await groundOf(set), answer = guest && !foe && !as && (await answerTo(guest.gate, set)), theirs = foe || (answer && { id: answer.card, recipes: [answer.recipe], bar, from: answer.domain.split('-')[0] });
  const seats = [g, guest && (await groundOf(guest.from)), theirs && (await groundOf(theirs.from))];
  const b = { drop, bar, grow, grounds: Object.fromEntries(seats.filter(Boolean).map((s) => [s.id, s])) };
  const setup = { set, data: seats.map((s) => (s ? s.id : null)), words: w, level, edge: Boolean(edge), mine: mine.map(strip), guests: [strip(guest), strip(theirs)] };
  const t = layOut(setup, b);
  return t.ok ? { ok: true, table: t, book: b, words: w, setup, g, set } : t;
}

const ops = {
  /** grow the minds of a match before it is asked for, so the press that deals it is answered at once → its card ids */
  async ahead(m) { const t = await lay(m); return t.ok ? { ids: [...t.table.state.hands[YOU], ...Object.keys(t.table.cards)] } : t; },
  /** open a business and grow the drop's minds on it in small steps, so a deal is instant when it comes */
  async warm({ set }) {
    const [{ drop, bar }, g] = await Promise.all([base, groundOf(set)]);
    for (const c of drop.filter((x) => x.domain.startsWith(set + '-')).slice(0, 200)) { grow(c.recipe, viewOf(g, c.domain), bar / 1e6); await new Promise((r) => { setTimeout(r, 0); }); }
    return { set };
  },
  /** what the drop's cards print, read off the records this match already has open → { rows, cards } */
  async number({ set, cards }) {
    const [{ by, bar, vocab }, g] = await Promise.all([base, groundOf(set)]), say = sayer(vocab, g);
    return { rows: g.ds.gateRows.length, cards: cards.map(({ id }) => { const { recipe, domain } = by.get(id), o = grow(recipe, viewOf(g, domain), bar / 1e6), rules = [...o.body.rules].sort((a, b) => Math.abs(b.w) - Math.abs(a.w)); return { id, gate: numberOf([o], g), hearts: rules.length, depts: [domain], rules: rules.map((r) => ({ say: say(r), up: r.w > 0, ...r })) }; }) };
  },
  unown({ key }) { const g = own.get(key); own.delete(key); if (g) plans.delete(g.id); return {}; },
  async own({ key, text, opts, plan = null }) { const g = ownGround(text, opts); if (!g.ok) return g; own.set(key, g); plans.set(g.id, plan); return { ground: g.id, rows: g.ds.gateRows.length }; },
  /** lay a match out: { set, words, level, edge, mine: [card], guest: { card, from: a business or an own table } | null }, or { receipt } */
  async deal(m) {
    const t = await lay(m.receipt ? dealOf(m.receipt) : m); if (!t.ok) return t;
    const { setup, g, set } = t;
    ({ table, book, words } = t); turn++;
    const ds = g.ds, crowd = ds.gateRows.length;
    return { setup, cards: await facts(), board: board(), set, crowd: { rows: crowd, yes: ds.gateRows.reduce((s, i) => s + ds.y[i], 0) } };
  },
  move({ act }) {
    const r = move(table, act);
    if (!r.ok) return r;
    table = r.table; turn++; setTimeout(peeks, 0);
    return { events: r.events, board: board() };
  },
  /** a seat that plays itself, for the board behind the title: the sharp rule, from what your side can see */
  auto({ level = 'sharp' }) {
    const s = table.state, seat = seatOf(s, YOU);
    if (s.phase === 'keep') return { acts: [{ do: 'keep', swap: swaps(seat, level) }] };
    if (s.phase !== 'play') return { acts: [] };
    const look = (lane, units, card) => table.judge.power(lane, [...units, { id: card, kept: 0 }].map((u) => ({ id: u.id, kept: Math.min(table.cards[u.id].hearts, u.kept || Infinity) })));
    return { acts: [...plan(seat, level, words + '/you', look).map((p) => ({ do: 'play', ...p })), { do: 'end' }] };
  },
  /** how each of your cards did against the number printed on it */
  async debrief() {
    const { vocab } = await base, rows = debrief(table, YOU), best = carriedBy(rows), say = (id) => sayer(vocab, table.grounds[table.cards[id].on].ground);
    return { rows: rows.map((r) => ({ ...r, misled: r.misled && { ...r.misled, say: say(r.id)(r.misled.rule) } })), carried: best && best.id, top: Math.max(...table.state.lanes.map((l) => l.power[YOU])) };
  },
  /** play a signed match again, from its file or its link */
  async rerun({ receipt }) {
    const { drop, bar } = await base, whole = await shapeOk(receipt), ids = needs(receipt), grounds = {}; if (!whole.ok) return whole;   // its signature is read before anything is opened for it
    for (const id of ids) { const key = keyOf(id); if (!key) return { ok: false, sheet: true, why: 'A card grown on somebody’s own sheet played in this match. Open that card here first, saved with its rows' }; grounds[id] = await groundOf(key); }
    const t0 = performance.now(), r = await rerunMatch(receipt, { drop, bar, grounds, grow });
    return r.ok ? { result: r.result, top: Math.max(...r.table.state.lanes.map((l) => l.power[YOU])), moves: receipt.acts.length, ms: Math.round(performance.now() - t0) } : r;
  },
};

self.onmessage = async ({ data: m }) => {
  let r;
  try { r = Object.prototype.hasOwnProperty.call(ops, m.op) ? { ok: true, ...(await ops[m.op](m)) } : { ok: false, why: 'unknown work' }; } catch (e) { r = { ok: false, why: String((e && e.message) || e) }; }
  self.postMessage({ n: m.n, r });
};
