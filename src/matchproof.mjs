// src/matchproof.mjs — THE MATCH AS A RECEIPT: a short signed file anyone can play again to the same end.
//
// A receipt holds the setup a match was laid out from, the moves you made, and how it ended, signed with your key. It
// carries no rows of anybody's records: a business is named by the hash of its published files, and a table of your own
// by the hash of its bytes. The foe's moves are not in it, because they follow from its level's rule.
//
// To re-run it is to play it: the minds are grown from their recipes, the cards measured, the decks dealt and every move
// made again (src/table.mjs, the code the match was played with). It checks when the very same result comes out.
// A match a guest from an own table played in re-runs wherever that table is, and says so where it is not.
//
// Pure apart from the signature. Total: a file that is not a receipt is refused in plain words, never thrown.
import { calm } from './lane.mjs';
import { layOut, move } from './table.mjs';
import { LEVELS } from './foe.mjs';
import { sign, verify as verifySig } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/keys.mjs';
import { canonical, utf8 } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';

export const KIND = 'kardlings.match.v1';
export const FIELDS = ['acts', 'by', 'kind', 'result', 'setup', 'sig'];
export const SETUP = ['data', 'edge', 'guests', 'level', 'mine', 'set', 'words'];
export const MOST = 80;          // the most moves a match can take: a keep, six turns, and nine cards played
export const MINDS = 280;        // the most minds brought to a deal: five cards and a guest a side, eight minds in each and in the four its kit holds
const CARD = /^\x22[0-9a-f]{16}\x22$/;
const no = (why) => ({ ok: false, why });
const isObj = (x) => Object.prototype.toString.call(x) === '[object Object]';
const exactly = (x, keys) => isObj(x) && Object.keys(x).sort().join() === keys.join();
const unsigned = (r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'sig'));

/** play a setup's moves from the first to the last. → { ok, table, result, events } | which move could not be made */
export const playThrough = calm((setup, acts, book) => {
  let table = layOut(setup, book);
  if (!table.ok) return table;
  const events = [];
  for (const [k, act] of acts.entries()) {
    const r = move(table, act);
    if (!r.ok) return no('move ' + (k + 1) + ' cannot be made: ' + r.why);
    table = r.table; events.push(...r.events);
  }
  return { ok: true, table, result: table.state.result, events };
}, () => no('these are not the moves of a match'));

/** seal a finished match with its player's key. → { ok, receipt } | a refusal */
export async function sealMatch(keys, setup, acts, result) {
  if (!keys || typeof keys.pub !== 'string') return no('a match is signed by the player who played it');
  if (!exactly(setup, SETUP) || !Array.isArray(acts) || !isObj(result)) return no('only a finished match has a receipt');
  const r = { kind: KIND, setup, acts, result, by: keys.pub };
  try { return { ok: true, receipt: { ...r, sig: await sign(keys, utf8(canonical(r))) } }; } catch { return no('this match could not be signed'); }
}

/** is this a receipt, whole and signed? → { ok } | why not */
export async function shapeOk(receipt) {
  try {
    if (!exactly(receipt, FIELDS) || receipt.kind !== KIND) return no('this file is not a Kardlings match');
    if (!exactly(receipt.setup, SETUP) || !LEVELS.includes(receipt.setup.level)) return no('this match does not say how it was laid out');
    if (!Array.isArray(receipt.acts) || receipt.acts.length > MOST) return no('a match has at most ' + MOST + ' moves');
    const cards = [...receipt.setup.mine, ...receipt.setup.guests.filter(Boolean)];
    if (!cards.every((c) => CARD.test(JSON.stringify(c.id))) || cards.flatMap((c) => c.recipes).length > MINDS) return no('this match was dealt with something that is not a card');
    return (await verifySig(receipt.by, receipt.sig, utf8(canonical(unsigned(receipt))))) ? { ok: true } : no('the signature does not match: this file was changed after it was signed');
  } catch { return no('this file is not a Kardlings match'); }
}

/** the records a receipt needs open to be played again: ground ids, the business first */
export const needs = calm((receipt) => receipt.setup.data.filter((id) => typeof id === 'string'), () => []);

/** play a receipt again. book: as for src/table.mjs layOut. → { ok, result, table, events } | why it does not check */
export async function rerunMatch(receipt, book) {
  const shape = await shapeOk(receipt);
  if (!shape.ok) return shape;
  const r = playThrough(receipt.setup, receipt.acts, book);
  if (!r.ok) return no('it does not play again here: ' + r.why);
  if (canonical(r.result) !== canonical(receipt.result)) return no('played again here, it does not end as the receipt says');
  return r;
}

export default { KIND, MOST, MINDS, playThrough, sealMatch, shapeOk, needs, rerunMatch };
