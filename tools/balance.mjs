// tools/balance.mjs — IS IT A FAIR FIGHT? Whole matches played out in Node by the game's own kernels, many deals a
// business, and the share a player wins at each level of the foe. Nothing here is a model of the game: it is the game
// (src/table.mjs), with a player who follows a rule.
//
//   hint     plays the card and lane the game's own hint points at: the one that lifts a lane the most
//   dearest  plays the dearest card it can into the lane where it is furthest behind, and measures nothing
//
//   node tools/balance.mjs              → data/game/balance.json   (--n 40 deals each, --jobs 3)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { SETS, openSet, departments, viewOf } from '../src/data.mjs';
import { organOf } from '../src/mind.mjs';
import { layOut, move } from '../src/table.mjs';
import { plan } from '../src/foe.mjs';
import { viewOf as seat } from '../src/match.mjs';

const at = (p) => new URL('../' + p, import.meta.url), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : Number(process.argv[i + 1]); };
export const BUSINESSES = ['telco', 'shop', 'credit', 'adult', 'bank'], LEVELS = ['rookie', 'regular', 'sharp'], PLAYERS = { hint: 'sharp', dearest: 'regular' };

async function one({ set, n }) {
  const ground = await openSet(set, Object.fromEntries(Object.keys(SETS[set].files).map((f) => [f, new Uint8Array(readFileSync(at('data/' + f)))]))), man = JSON.parse(readFileSync(at('drop/manifest.json'), 'utf8'));
  const drop = [man.first, ...man.cards], kept = new Map(), grow = (r, v, b) => { const k = r + b; if (!kept.has(k)) kept.set(k, organOf(r, v, b)); return kept.get(k); }, book = { drop, bar: Math.round(man.bar * 1e6), grounds: { [ground.id]: ground }, grow }, out = [];
  if (!departments(ground).some((d) => viewOf(ground, d))) throw new Error(set + ' did not open');
  for (const [player, rule] of Object.entries(PLAYERS)) for (const level of LEVELS) {
    const t = { won: 0, lost: 0, even: 0 };
    for (let k = 0; k < n; k++) {
      const words = 'balance/' + set + '/' + k; let T = layOut({ set, data: [ground.id, null, null], words, level, edge: false, mine: [], guests: [null, null] }, book); if (!T.ok) throw new Error(T.why);
      const go = (x) => { const r = move(T, x); if (!r.ok) throw new Error(r.why); T = r.table; }; go({ do: 'keep', swap: [] });
      while (T.state.phase === 'play') { const v = seat(T.state, 0), look = (lane, units, card) => T.judge.power(lane, [...units, { id: card, kept: 0 }].map((u) => ({ id: u.id, kept: Math.min(T.cards[u.id].hearts, u.kept || Infinity) }))); for (const m of plan(v, rule, words + '/you', look)) go({ do: 'play', ...m }); go({ do: 'end' }); }
      const r = T.state.result; if (r.won === 0) t.won++; else if (r.won === 1) t.lost++; else t.even++;
    }
    out.push({ set, player, level, n, won: t.won, lost: t.lost, even: t.even });
  }
  return out;
}

if (!isMainThread) { one(workerData).then((r) => parentPort.postMessage(r)); } else {
  const n = arg('n', 40), jobs = Math.max(1, arg('jobs', 3)), left = [...BUSINESSES], rows = [], t0 = Date.now();
  const hand = async () => { while (left.length) { const set = left.shift(); const r = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { set, n } }); w.on('message', ok); w.on('error', no); }); rows.push(...r); for (const x of r) console.log(`${x.set.padEnd(7)} ${x.player.padEnd(8)} v ${x.level.padEnd(8)} won ${String(x.won).padStart(3)} · lost ${String(x.lost).padStart(3)} · level ${x.even} of ${x.n}`); } };
  await Promise.all(Array.from({ length: jobs }, hand)); rows.sort((a, b) => BUSINESSES.indexOf(a.set) - BUSINESSES.indexOf(b.set) || Object.keys(PLAYERS).indexOf(a.player) - Object.keys(PLAYERS).indexOf(b.player) || LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
  mkdirSync(at('data/game'), { recursive: true }); writeFileSync(at('data/game/balance.json'), JSON.stringify({ kind: 'kardlings.balance', v: 1, n, words: 'balance/<business>/<deal>', players: { hint: 'plays the card and lane that lift a lane the most, as the game’s own hint does', dearest: 'plays the dearest card it can into the lane where it is furthest behind, and measures nothing' }, how: 'node tools/balance.mjs --n ' + n, rows }, null, 1) + '\n'); console.log('wrote data/game/balance.json in ' + Math.round((Date.now() - t0) / 1000) + ' s');
}
