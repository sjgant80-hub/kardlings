// src/run.mjs — THE RUN: one business of the campaign, played as a map of jobs with a boss at the end.
//
// A run is dealt from its seed: seven stops, some with a choice of two. A job is a match on that business's held-out
// cases. Win it and you choose one of three cards, one from each department, stronger the further you are; a gift is the
// same choice without the match, and a forge lets you fuse or train a card. The last stop is the boss: the strongest card of
// the business still in the drop (bossOf), and no stop before it offers that card. The cards you hold strike it as one
// party (src/raid.mjs partyStrike, the real join), and it falls when their joined score beats its own. A party that clears
// the bar of the world boss as well, which is higher still, is crowned. What your cards would score together is known
// before you choose (together), so every choice is made on the number the boss will meet.
//
// A lost match, or a strike that falls short, costs a heart; a run has three. A lost match is dealt again with the rival
// one level easier (levelOf). How often a run is won, by whom, is counted in data/game/balance.json.
//
// Stars on a job: one for the win, one for holding all three lanes, one when a lane of yours read at or over the world
// boss's bar. The score is the points you held over the foe at the end of every match you won, and the points your party
// beat the boss by, in tenths of a point.
//
// Every step is an act, and a run is its seed and its acts: the same acts replay the same run anywhere (replayRun). The
// matches inside it are proved by their own receipts (src/matchproof.mjs).
//
// Pure and total: an act that cannot be made is refused in plain words and changes nothing.
import { calm, dice, joined, shuffled } from './lane.mjs';
import { LEVELS } from './foe.mjs';
import { scoreRow } from './mind.mjs';
import { MAX_MEMBERS } from './mesh.mjs';

export const HEARTS = 3;
export const OFFER = 3;
const TENTH = 1000;                       // a tenth of a point of AUC, in millionths
const no = (why) => ({ ok: false, why });
const isObj = (x) => Object.prototype.toString.call(x) === '[object Object]';
const job = (level) => ({ kind: 'job', level });
const FORKS = [[job('regular'), { kind: 'forge' }], [job('regular'), { kind: 'gift' }], [job('sharp'), job('regular')], [{ kind: 'forge' }, { kind: 'gift' }]];

/** the map a seed deals: seven stops, each a list of one or two places to go */
export const mapOf = calm((words) => {
  const r = dice('kardlings/map/' + words);
  return [[job('rookie')], ...shuffled(FORKS, r).map((f) => shuffled(f, r)), [job('sharp')], [{ kind: 'boss' }]];
}, () => []);

/**
 * The boss of a run: the strongest card of the business still in the drop, so the number to beat is the one on its face.
 * world: the world boss of the business (src/raid.mjs worldBossesOf), whose bar crowns; pool: the cards this run could
 * offer, the strongest last (src/deck.mjs poolOf, without those already out). → { set, card, best, bar } in millionths
 */
export const bossOf = calm((world, pool) => { const { id, gate } = pool.at(-1); return { set: world.set, card: id, best: gate, bar: world.bar }; }, () => null);

/** begin a run. boss: bossOf */
export const beginRun = calm((words, boss) => ({ words: String(words), set: boss.set, boss: boss.card, best: boss.best, bar: boss.bar, map: mapOf(words), at: -1, path: [], phase: 'map', hearts: HEARTS, tries: 0, score: 0, stars: [], cards: [], offer: null, crowned: false }), () => null);

/** where the run stands: the place you are at, or null before the first */
export const placeOf = calm((run) => (run.at < 0 ? null : run.map[run.at][run.path[run.at]]), () => null);
/** the seed of the match being played: a new deal for every stop and every try */
export const dealOf = calm((run) => [run.words, run.at, run.tries].join('/'), () => '');

/** the level a stop is played at: the place's own, and one easier for every try already lost there */
export const levelOf = calm((level, tries) => LEVELS[Math.max(0, LEVELS.indexOf(level) - tries)], () => LEVELS[0]);

/**
 * What cards would score together if they struck now, by the strike's own rule (src/mesh.mjs assemble): the best-proven
 * card for each set of departments, ties to the lower id, at most twelve, joined out of fold on GATE. The strike also
 * asks each card to lead a coin over 400 redraws; a mind over the bar does. cards: [{ id, mind }] (src/mind.mjs mindOf).
 * → millionths, or 0 with nobody to field
 */
export const together = calm((cards, ground) => {
  const { gateRows: rows, y } = ground.ds, field = new Map();
  for (const { mind } of cards.filter((c) => c.mind.gate !== null).sort((a, b) => b.mind.gate - a.mind.gate || a.id.localeCompare(b.id, 'en'))) {
    const domains = mind.organs.filter((o) => o.state === 'live').map((o) => o.domain).join('+');
    if (!field.has(domains)) field.set(domains, mind);
  }
  return joined([...field.values()].slice(0, MAX_MEMBERS).map((mind) => rows.map((i) => scoreRow(mind, ground, i))), rows.map((i) => y[i])) ?? 0;
}, () => 0);

/**
 * The cards offered at a stop: one from each of three departments, none you already hold and never the boss, which is
 * beaten first. pool: src/deck.mjs poolOf.
 * Each is the best of two cards at the first stop, and of one more at every stop after it.
 */
function offers(run, pool) {
  const r = dice('kardlings/offer/' + dealOf(run)), held = new Set([...run.cards, run.boss]), open = pool.filter((c) => !held.has(c.id));
  const depts = shuffled([...new Set(open.map((c) => c.domain))].sort(), r).slice(0, OFFER), draws = 2 + run.at;
  return depts.map((d) => shuffled(open.filter((c) => c.domain === d), r).slice(0, draws).reduce((a, b) => (b.gate > a.gate ? b : a)).id);
}
/** the same for whoever asks: nothing is offered to junk */
export const offerOf = calm(offers, () => []);

/** the stars of a won job: the win, all three lanes, a lane at or over the bar */
export const starsOf = calm((run, won) => 1 + Number(won.lanes === 3) + Number(won.top >= run.bar), () => 0);
const lose = (run) => { const hearts = run.hearts - 1; return { ...run, hearts, tries: run.tries + 1, phase: hearts ? run.phase : 'lost' }; };
const gain = (run, millionths) => run.score + Math.max(0, Math.round(millionths / TENTH));
const offered = (run, pool) => ({ ...run, phase: 'offer', offer: offers(run, pool) });

const acts = {
  go(run, act, pool) {
    if (run.phase !== 'map') return no('finish this stop first');
    const at = run.at + 1, place = run.map[at][act.to];
    if (!place) return no('there is no such stop');
    const next = { ...run, at, path: [...run.path, act.to], tries: 0, phase: place.kind };
    return { ok: true, run: place.kind === 'gift' ? offered(next, pool) : next };
  },
  match(run, act, pool) {
    if (run.phase !== 'job') return no('there is no match to play here');
    if (!act.won) return { ok: true, run: lose(run) };
    return { ok: true, run: offered({ ...run, score: gain(run, act.margin), stars: [...run.stars, starsOf(run, act)] }, pool) };
  },
  pick(run, act) {
    if (run.phase !== 'offer') return no('there is no card to choose here');
    if (act.card !== null && !run.offer.includes(act.card)) return no('that card was not offered');
    return { ok: true, run: { ...run, phase: 'map', offer: null, cards: act.card === null ? run.cards : [...run.cards, act.card] } };
  },
  forge(run) { return run.phase === 'forge' ? { ok: true, run: { ...run, phase: 'map' } } : no('there is no forge here'); },
  strike(run, act) {
    if (run.phase !== 'boss') return no('the boss is not here yet');
    return { ok: true, run: act.gate > run.best ? { ...run, phase: 'won', score: gain(run, act.gate - run.best), crowned: act.gate >= run.bar } : lose(run) };
  },
};

/**
 * One act of a run: { do: 'go', to } | { do: 'match', won, lanes, margin, top } | { do: 'pick', card | null } |
 * { do: 'forge' } | { do: 'strike', gate }. → { ok, run } | a refusal
 */
export function advance(run, act, pool) {
  if (!isObj(run) || !isObj(act) || !Object.prototype.hasOwnProperty.call(acts, act.do)) return no('that is not a step of a run');
  try { return acts[act.do](run, act, pool); } catch { return no('this run cannot go on'); }
}

/** a run from its seed and its acts, or the first act that cannot be made. → { ok, run } | a refusal */
export const replayRun = calm((words, boss, list, pool) => {
  let run = beginRun(words, boss);
  for (const [k, act] of list.entries()) { const r = advance(run, act, pool); if (!r.ok) return no('step ' + (k + 1) + ': ' + r.why); run = r.run; }
  return { ok: true, run };
}, () => no('that is not a run'));

export default { HEARTS, OFFER, mapOf, bossOf, beginRun, placeOf, dealOf, levelOf, together, offerOf, starsOf, advance, replayRun };
