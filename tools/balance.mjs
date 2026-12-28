// tools/balance.mjs — IS IT A FAIR FIGHT? Whole matches and whole campaign runs played out in Node by the game's own
// kernels, many deals a business, and the share a player wins. Nothing here is a model of the game: it is the game
// (src/table.mjs, src/run.mjs), with a player who follows a rule.
//
//   hint     plays the card and lane the game's own hint points at: the one that lifts a lane the most
//   dearest  plays the dearest card it can into the lane where it is furthest behind, and measures nothing
//
// In a campaign run both pick their stops blindly, take the card that leaves their party highest, as the screen shows it,
// fuse and train nothing, and strike the boss with what they won on the way: nobody brings a card from outside the run.
//
//   node tools/balance.mjs              → data/game/balance.json   (--n 40 deals each, --runs 20 runs each, --jobs 3)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { SETS, openSet, departments, viewOf } from '../src/data.mjs';
import { organOf } from '../src/mind.mjs';
import { layOut, move } from '../src/table.mjs';
import { plan } from '../src/foe.mjs';
import { viewOf as seat } from '../src/match.mjs';
import { poolOf, OWN } from '../src/deck.mjs';
import { dice } from '../src/lane.mjs';
import { worldBossesOf } from '../src/raid.mjs';
import { bossOf, beginRun, advance, placeOf, dealOf, levelOf, together } from '../src/run.mjs';
import { matchAct } from '../src/runproof.mjs';

const at = (p) => new URL('../' + p, import.meta.url), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : Number(process.argv[i + 1]); };
export const BUSINESSES = ['telco', 'shop', 'credit', 'adult', 'bank'], LEVELS = ['rookie', 'regular', 'sharp'], PLAYERS = { hint: 'sharp', dearest: 'regular' };

async function one({ set, n, runs }) {
  const json = (p) => JSON.parse(readFileSync(at(p), 'utf8')), ground = await openSet(set, Object.fromEntries(Object.keys(SETS[set].files).map((f) => [f, new Uint8Array(readFileSync(at('data/' + f)))]))), man = json('drop/manifest.json');
  const drop = [man.first, ...man.cards], line = new Map(drop.map((c) => [c.card, c])), bar = Math.round(man.bar * 1e6), kept = new Map(), grow = (r, v, b) => { const k = r + b; if (!kept.has(k)) kept.set(k, organOf(r, v, b)); return kept.get(k); }, book = { drop, bar, grounds: { [ground.id]: ground }, grow };
  if (!departments(ground).some((d) => viewOf(ground, d))) throw new Error(set + ' did not open');
  /** one match, played to its end by a rule. mine: ids of cards the player brings. → its result */
  const match = (words, level, rule, mine = []) => {
    let T = layOut({ set, data: [ground.id, null, null], words, level, edge: false, mine: mine.map((id) => ({ id, recipes: [line.get(id).recipe], bar })), guests: [null, null] }, book); if (!T.ok) throw new Error(T.why);
    const go = (x) => { const r = move(T, x); if (!r.ok) throw new Error(r.why); T = r.table; }; go({ do: 'keep', swap: [] });
    while (T.state.phase === 'play') { const v = seat(T.state, 0), look = (lane, units, card) => T.judge.power(lane, [...units, { id: card, kept: 0 }].map((u) => ({ id: u.id, kept: Math.min(T.cards[u.id].hearts, u.kept || Infinity) }))); for (const m of plan(v, rule, words + '/you', look)) go({ do: 'play', ...m }); go({ do: 'end' }); }
    return T.state.result;
  };
  const rows = [], through = [], strongest = (ids) => [...ids].sort((a, b) => line.get(b).gate - line.get(a).gate), pool = poolOf(drop, set), boss = bossOf(worldBossesOf(json('drop/admission.json')).find((b) => b.set === set), pool);
  const party = (ids) => together(ids.map((id) => { const c = line.get(id), o = grow(c.recipe, viewOf(ground, c.domain), bar / 1e6); return { id, mind: { gate: o.gate, coupling: null, organs: [o] } }; }), ground);
  for (const [player, rule] of Object.entries(PLAYERS)) {
    for (const level of LEVELS) { const t = { won: 0, lost: 0, even: 0 }; for (let k = 0; k < n; k++) { const r = match('balance/' + set + '/' + k, level, rule); if (r.won === 0) t.won++; else if (r.won === 1) t.lost++; else t.even++; } rows.push({ set, player, level, n, ...t }); }
    const t = { won: 0, crowned: 0, reached: 0, matches: 0 };
    for (let k = 0; k < runs; k++) {
      const words = 'balance/run/' + set + '/' + k, blind = dice(words + '/stops'); let run = beginRun(words, boss); const act = (a) => { const x = advance(run, a, pool); if (!x.ok) throw new Error(x.why); run = x.run; };
      while (run.phase !== 'won' && run.phase !== 'lost') {
        if (run.phase === 'map') { act({ do: 'go', to: Math.floor(blind() * run.map[run.at + 1].length) }); if (run.phase === 'boss') t.reached++; }
        else if (run.phase === 'job') { t.matches++; act(matchAct(match(dealOf(run), levelOf(placeOf(run).level, run.tries), rule, strongest(run.cards).slice(0, OWN)), 0)); }
        else if (run.phase === 'offer') { const with3 = run.offer.map((id) => party([...run.cards, id])); act({ do: 'pick', card: run.offer[with3.indexOf(Math.max(...with3))] }); }
        else act(run.phase === 'forge' ? { do: 'forge' } : { do: 'strike', gate: party(run.cards) });
      }
      if (run.phase === 'won') t.won++; if (run.crowned) t.crowned++;
    }
    through.push({ set, player, n: runs, ...t });
  }
  return { rows, runs: through };
}

if (!isMainThread) { one(workerData).then((r) => parentPort.postMessage(r)); } else {
  const n = arg('n', 40), runs = arg('runs', 20), jobs = Math.max(1, arg('jobs', 3)), left = [...BUSINESSES], rows = [], through = [], t0 = Date.now(), players = Object.keys(PLAYERS), order = (a, b) => BUSINESSES.indexOf(a.set) - BUSINESSES.indexOf(b.set) || players.indexOf(a.player) - players.indexOf(b.player) || LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level);
  const hand = async () => { while (left.length) { const set = left.shift(); const r = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { set, n, runs } }); w.on('message', ok); w.on('error', no); }); rows.push(...r.rows); through.push(...r.runs); for (const x of r.rows) console.log(`${x.set.padEnd(7)} ${x.player.padEnd(8)} v ${x.level.padEnd(8)} won ${String(x.won).padStart(3)} · lost ${String(x.lost).padStart(3)} · level ${x.even} of ${x.n}`); for (const x of r.runs) console.log(`${x.set.padEnd(7)} ${x.player.padEnd(8)} campaign   won ${String(x.won).padStart(3)} · crowned ${x.crowned} · reached the boss ${x.reached} of ${x.n} · ${x.matches} matches`); } };
  await Promise.all(Array.from({ length: jobs }, hand)); rows.sort(order); through.sort(order);
  mkdirSync(at('data/game'), { recursive: true }); writeFileSync(at('data/game/balance.json'), JSON.stringify({ kind: 'kardlings.balance', v: 2, n, words: 'balance/<business>/<deal>', players: { hint: 'plays the card and lane that lift a lane the most, as the game’s own hint does', dearest: 'plays the dearest card it can into the lane where it is furthest behind, and measures nothing' }, how: `node tools/balance.mjs --n ${n} --runs ${runs}`, rows, runs: { n: runs, words: 'balance/run/<business>/<run>', rule: 'both pick their stops blindly, take the card that leaves their party highest, fuse and train nothing, and bring no card from outside the run', rows: through } }, null, 1) + '\n'); for (const p of players) { const l = through.filter((x) => x.player === p); console.log(p + ': ' + l.reduce((s, x) => s + x.won, 0) + ' of ' + l.reduce((s, x) => s + x.n, 0) + ' campaign runs won'); } console.log('wrote data/game/balance.json in ' + Math.round((Date.now() - t0) / 1000) + ' s');
}
