// src/runproof.mjs — THE RUN AS A RECEIPT: a whole campaign run in one signed file anyone can play again.
//
// It holds the seed the run was dealt from, the cards that were already out of the drop, every step you took, the signed
// match behind every stop, and every strike at the boss with the cards that struck and their owner's consent.
//
// To re-run it is to run it: each step is made again by the rules of a run (src/run.mjs), each match is played again from
// its own receipt (src/matchproof.mjs) and must be the very deal that stop deals, each strike is struck again on the
// business's held-out cases (src/raid.mjs), and what a step says happened must be what comes out here. The score, the
// hearts and the crown are never read from the file: they are what the replay ends on.
//
// Pure apart from the signature: the matches and the strikes are handed back to the caller to play. Total: a file that is
// not a run is refused in plain words, never thrown.
import { calm } from './lane.mjs';
import { beginRun, advance, placeOf, dealOf, levelOf } from './run.mjs';
import { sign, verify as verifySig } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/keys.mjs';
import { canonical, utf8 } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';

export const KIND = 'kardlings.run.v1';
export const FIELDS = ['acts', 'by', 'kind', 'out', 'proofs', 'set', 'sig', 'strikes', 'words'];
export const STEPS = 60;          // more steps than any run can take: seven stops, a choice at each, three hearts
const no = (why) => ({ ok: false, why });
const isObj = (x) => Object.prototype.toString.call(x) === '[object Object]';
const exactly = (x, keys) => isObj(x) && Object.keys(x).sort().join() === keys.join();
const unsigned = (r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'sig'));
const same = (a, b) => canonical(a) === canonical(b);

/** what a finished match is to a run: won or not, the lanes held, the points held over the foe, your best lane */
export const matchAct = calm((result, top) => ({ do: 'match', won: result.won === 0, lanes: result.lanes.filter((w) => w === 0).length, margin: result.margin, top }), () => null);

/** seal a run with its player's key. run: { words, set, out, acts, proofs, strikes }. → { ok, file } | a refusal */
export async function sealRun(keys, run) {
  if (!keys || typeof keys.pub !== 'string') return no('a run is signed by the player who played it');
  if (!isObj(run)) return no('there is no run to save');
  const { words, set, out, acts, proofs, strikes } = run, body = { kind: KIND, words, set, out, acts, proofs, strikes, by: keys.pub };
  try { return { ok: true, file: { ...body, sig: await sign(keys, utf8(canonical(body))) } }; } catch { return no('there is no run to save'); }
}

/** is this a run, whole and signed? → { ok } | why not */
export async function runOk(file) {
  try {
    if (!exactly(file, FIELDS) || file.kind !== KIND) return no('this file is not a Kardlings run');
    if (![file.out, file.acts, file.proofs, file.strikes].every(Array.isArray) || file.acts.length > STEPS) return no('this run does not say how it went');
    return (await verifySig(file.by, file.sig, utf8(canonical(unsigned(file))))) ? { ok: true } : no('the signature does not match: this file was changed after it was signed');
  } catch { return no('this file is not a Kardlings run'); }
}

/** a match of the run: the player's own, dealt by this very stop, and ending as the step says */
async function played(run, act, proof, file, book) {
  if (!proof) return no('its match is not in the file');
  const s = proof.setup, at = placeOf(run);
  if (proof.by !== file.by) return no('its match was signed by somebody else');
  if (s.words !== dealOf(run) || s.set !== file.set || s.edge !== false || s.level !== levelOf(at.level, run.tries)) return no('its match is not the one this stop deals');
  const r = await book.match(proof);
  if (!r.ok) return no(r.why);
  return same(matchAct(r.result, r.top), act) ? r : no('played again, its match does not end as the step says');
}

/** a strike at the boss: the same cards, struck again on the same cases, to the same score */
async function struck(act, strike, book) {
  if (!strike) return no('its strike is not in the file');
  const r = await book.strike(strike);
  if (!r.ok) return no(r.why);
  return r.gate === act.gate ? r : no('struck again, the party does not score what the step says');
}

/**
 * Run a run again. book: { boss: src/run.mjs bossOf, pool: the cards this run could offer (src/deck.mjs poolOf, without those
 * in file.out), match(receipt) → { ok, result, top } | why not, strike(strike) → { ok, gate } | why not }.
 * → { ok, run, matches, strikes } | the first step that does not come out
 */
export async function rerunRun(file, book) {
  const shape = await runOk(file);
  if (!shape.ok) return shape;
  try {
    const proofs = file.proofs.slice(), strikes = file.strikes.slice(), tried = { match: 0, strike: 0 };
    let run = beginRun(file.words, book.boss);
    for (const [k, act] of file.acts.entries()) {
      const step = 'step ' + (k + 1) + ': ', r = advance(run, act, book.pool);
      if (!r.ok) return no(step + r.why);
      const again = act.do === 'match' ? await played(run, act, proofs.shift(), file, book) : act.do === 'strike' ? await struck(act, strikes.shift(), book) : { ok: true };
      if (!again.ok) return no(step + again.why);
      if (act.do in tried) tried[act.do]++;
      run = r.run;
    }
    if (proofs.length || strikes.length) return no('it holds a match or a strike that no step of the run played');
    return { ok: true, run, matches: tried.match, strikes: tried.strike };
  } catch { return no('this run cannot be played again here'); }
}

export default { KIND, FIELDS, STEPS, matchAct, sealRun, runOk, rerunRun };
