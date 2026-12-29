// game/modes.js — WAYS TO PLAY: the campaign and its boss, the season ladder, the daily deal, the signed duel and its
// replay, the cup, the raids, the guild.
//
// Part of the I/O shell. A run is its seed and its acts (src/run.mjs), a season its results (src/season.mjs), a duel its
// receipt (src/arena.mjs), a party its strike (src/raid.mjs), a guild its signed statements (src/guild.mjs). The screens
// here only hand facts to those kernels and show what came back.
import { E, work, play, alone, mine, isMe, homeOf, lifeOf, freeOf, keepState, back, chapters, worlds, bosses, bring, mint, struck } from './engine.js';
import { nameOf, askOf, setOfDomain, deptOf, pts, diff, step, num } from './words.js';
import { infos } from './match.js';
import { $, el, fill, btn, download, busy } from './dom.js';
import { addressOf, handOver, inside } from './link.js';
import { bossOf, advance, replayRun, dealOf, placeOf, levelOf, HEARTS } from '../src/run.mjs';
import { KIND as RUN, matchAct, sealRun, rerunRun } from '../src/runproof.mjs';
import { seasonOf, dailyOf, ladderOf } from '../src/season.mjs';
import { poolOf } from '../src/deck.mjs';
import { ratings } from '../src/arena.mjs';
import { callsOf } from '../src/replay.mjs';
import { lootOf, BAR } from '../src/raid.mjs';
import { facts } from '../src/dossier.mjs';
import { guildOf, join, leave, statementOk, MAX_STATEMENTS } from '../src/guild.mjs';
import { BOSSES } from '../vendor/pixelwhisperer/kards/raid.mjs';
import { utf8 } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';

const LEVEL = { rookie: 'Rookie', regular: 'Regular', sharp: 'Sharp' }, today = () => new Date().toISOString();

export function modeViews({ P, sound, start, match }) {
  const V = {}, gate = (id) => (infos.get(id) || P.infoOf(id)).gate || 0, on = (set) => mine().filter((v) => { const h = homeOf(v); return h && h.set === set; });
  const out = () => el('div', { class: 'out', role: 'status' }), door = (title, line, go, more = '') => el('button', { type: 'button', class: 'door' + more, onclick: go }, el('b', {}, title), el('span', {}, line));
  /** a picture the painter gives back whole, on a canvas of its own */
  const painted = (op, m, side, name) => { const cv = el('canvas', { width: side, height: side, class: 'sprite', role: 'img', 'aria-label': name }); work(op, m).then((r) => { if (r.ok) cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.px.buffer, r.px.byteOffset, r.px.length), r.w, r.h), 0, 0); }); return cv; };

  // ── the campaign: seven stops, the last a boss, on one business's held-out cases ───────────────────────────────────────────
  const run = () => E.st.play.run, world = (set) => worlds().get(set), cards = (set) => poolOf([...E.lines.values()], set), poolFor = (r) => cards(r.set).filter((c) => !r.out.includes(c.id)), boss = (r) => bossOf(world(r.set), poolFor(r));
  const now = () => { const r = run(); if (!r) return null; const x = replayRun(r.words, boss(r), r.acts, poolFor(r)); return x.ok ? x.run : null; };
  /** the boss of the run you are on, if it is on this business: nothing pays it out before it has fallen */
  P.bossOn = (set) => { const s = now(); return s && s.set === set ? s.boss : null; };
  /** where the run on the menu stands, in words */
  P.stopSaid = () => { const s = now(); return !s ? 'a run half way' : s.phase === 'won' ? 'won: ' + (s.score / 10).toFixed(1) + ' points' : s.phase === 'lost' ? 'the run is over' : 'stop ' + (s.phase === 'map' ? s.at + 2 : s.at + 1) + ' of 7'; };
  function act(a) { const r = run(); if (!r) return null; const x = advance(now(), a, poolFor(r)); if (!x.ok) { P.say(x.why, true); return null; } r.acts.push(a); keepState(); return x.run; }
  function begin(set) { const n = E.st.play.runs.length, free = new Set(freeOf(set).map((c) => c.id)); E.st.play.run = { words: 'run/' + E.me.pub.slice(0, 8) + '/' + set + '/' + n, set, out: cards(set).filter((c) => !free.has(c.id)).map((c) => c.id), acts: [], proofs: [], strikes: [] }; keepState(); sound.play('press'); P.show('campaign'); }
  async function fight() { const s = now(), at = placeOf(s); if (!at || at.kind !== 'job') return P.show('campaign'); const level = levelOf(at.level, s.tries); return start({ set: s.set, words: dealOf(s), level, edge: false, ...(await bring(s.set, { open: true })), rival: LEVEL[level] + ' · stop ' + (s.at + 1), mode: 'campaign' }); }
  /** what your party would score if it struck now, and with each card on offer in it: { now, with }, measured once a hand */
  const weighed = new Map();
  async function weigh(set, offer = []) {
    const team = await party(set, offer), k = [set, ...team.map((id) => E.cards.get(id).v.head), '+', ...offer].join();
    if (!weighed.has(k)) weighed.set(k, work('together', { set, cards: team.map(lifeOf), offer })); return weighed.get(k);
  }
  /** the two numbers a run is about: your party's, joined, and the boss's */
  function versus(s) { const n = el('b', { class: 'teal' }, '…'); weigh(s.set).then((r) => { if (r.ok) n.textContent = r.now ? pts(r.now) : 'nobody yet'; }); return el('p', { class: 'versus' }, 'Your party ', n, ' · the boss ', el('b', { class: 'red' }, pts(s.best))); }
  V.campaign = async () => {
    const s = now(); if (!s) {
      const c = chapters().chapters.filter((x) => freeOf(x.set).length), done = (set) => E.st.play.runs.filter((r) => r.set === set && r.won).sort((a, b) => b.score - a.score)[0];
      return [P.head('Campaign', '7 stops, the last a boss. 3 hearts'), el('div', { class: 'doors' }, c.map((x) => { const d = done(x.set); return door((d ? (d.crowned ? '★ ' : '✓ ') : '') + askOf(x.set).name, d ? 'best ' + (d.score / 10).toFixed(1) : 'boss ' + pts(freeOf(x.set).at(-1).gate), () => begin(x.set), d ? ' won' : ''); })),
        el('ul', { class: 'facts' }, el('li', {}, 'Win a stop, take 1 of 3 cards. They stay yours'), el('li', {}, 'Lose one: a heart gone, and the rival comes back easier'), el('li', {}, 'The boss is the strongest card you do not hold'), el('li', {}, 'Your cards strike it together: joined, they must score higher'), el('li', {}, 'Beat it, and you can take it'), el('li', {}, 'Save the run: anyone can play it again and reach your score'))];
    }
    const hearts = '♥'.repeat(s.hearts) + '♡'.repeat(HEARTS - s.hearts), at = s.at + 1, SAY = (p) => ({ job: () => LEVEL[p.level], forge: () => 'Forge', gift: () => 'Gift', boss: () => 'Boss' }[p.kind]()), ICON = { job: '⚔', forge: '⚒', gift: '✦', boss: '☠' };
    const go = async (k) => { const x = act({ do: 'go', to: k }); if (!x) return; sound.play('land', 0.4); return x.phase === 'job' ? fight() : P.show('campaign'); };
    const map = el('div', { class: 'map' }, s.map.map((stop, n) => el('div', { class: 'stop' + (n === at && s.phase === 'map' ? ' next' : '') }, stop.map((p, k) => { const been = n <= s.at && s.path[n] === k, open = n === at && s.phase === 'map'; return el('button', { type: 'button', class: 'node ' + p.kind + (been ? ' been' : '') + (open ? ' go' : ''), disabled: !open, onclick: () => go(k), 'aria-label': 'Stop ' + (n + 1) + ': ' + SAY(p) + (been ? ', done' : '') }, el('i', {}, ICON[p.kind]), el('span', {}, SAY(p))); }))));
    return [P.head(askOf(s.set).name, hearts + '  ' + (s.score / 10).toFixed(1) + ' points · ' + s.cards.length + (s.cards.length === 1 ? ' card won' : ' cards won')), map, s.phase === 'boss' || s.phase === 'won' || s.phase === 'lost' ? null : versus(s), ...(await stage(s))];
  };
  V.campaign.wide = true;
  async function stage(s) {
    const spot = out();
    if (s.phase === 'map') return [el('p', { class: 'note' }, s.at < 0 ? 'Pick your first stop' : 'Pick your next stop'), el('div', { class: 'row' }, btn('Leave this run', () => { E.st.play.run = null; keepState(); return P.show('campaign'); }))];
    if (s.phase === 'job') { const own = placeOf(s).level, level = levelOf(own, s.tries); return [el('p', { class: 'note' }, s.tries ? 'A heart gone. The same stop, a new deal' + (level === own ? '' : ', an easier rival: ' + LEVEL[level]) : 'Your match is waiting'), el('div', { class: 'row' }, btn('Play stop ' + (s.at + 1), fight, { class: 'go' }))]; }
    if (s.phase === 'offer') { await P.soon(s.offer); const choose = async (id, t) => { if (t ? !(await P.claim(id, t)) : tiles[0].parentNode.classList.contains('done')) return null; act({ do: 'pick', card: id }); return P.show('campaign'); }; const tiles = s.offer.map((id) => P.tile(id, 'party …', (e) => choose(id, e.currentTarget))); weigh(s.set, s.offer).then((r) => { if (r.ok) tiles.forEach((t, k) => { const w = r.with[k], l = t.querySelector('span'); l.textContent = 'party ' + pts(w) + (r.now ? ' ' + step(r.now, w) : ''); t.setAttribute('aria-label', t.getAttribute('aria-label').replace('party …', l.textContent)); l.classList.toggle('teal', w > s.best); }); }); return [el('p', { class: 'note' }, 'Take one, signed over to your key. Under each: your party with it' + (on(s.set).length ? '' : '. ' + ALONE)), el('div', { class: 'tiles three' }, tiles), el('div', { class: 'row' }, btn('Take none', () => choose(null, null)))]; }
    if (s.phase === 'forge') { const have = on(s.set); await P.soon(have.map((v) => v.id)); have.sort((a, b) => gate(b.id) - gate(a.id)); return [el('p', { class: 'note' }, have.length ? 'Level, kit or fuse a card, then move on' : 'You hold no card here yet'), el('div', { class: 'tiles forge' }, have.slice(0, 5).map((v) => P.tile(v.id, pts(gate(v.id)), () => P.show('card', v.id)))), el('div', { class: 'row' }, btn('Move on', () => { act({ do: 'forge' }); return P.show('campaign'); }, { class: 'go' }))]; }
    if (s.phase === 'boss') { const team = await party(s.set, [s.boss]), yours = el('p', { class: 'big' }, '…', el('small', {}, ' your ' + team.length + ' cards, joined')), line = el('p', { class: 'note' }, 'They strike as one, and must score above it');
      weigh(s.set).then((r) => { if (!r.ok) return; const up = r.now > s.best; yours.firstChild.textContent = r.now ? pts(r.now) : '0'; yours.classList.toggle('teal', up); line.textContent = up ? (r.now >= s.bar ? 'Above it, and past ' + pts(s.bar) + ': the crown is yours to take' : 'Above it. ' + pts(s.bar) + ' or more would win the crown') : 'Not above it yet, and a strike that falls short costs a heart. Win, train or fuse a card here first'; });
      return [el('div', { class: 'two boss' }, el('div', {}, P.tile(s.boss, 'the boss', () => P.show('card', s.boss), { class: 'foe' })), el('div', {}, el('p', { class: 'big red' }, pts(s.best), el('small', {}, ' its score, alone')), yours, line, el('div', { class: 'tiles small' }, team.slice(0, 6).map((id) => P.tile(id, pts(gate(id)), () => P.show('card', id)))), el('div', { class: 'row' }, btn('Strike', () => strikeBoss(s, team, spot), { class: 'go', disabled: !team.length })), spot))]; }
    const won = s.phase === 'won'; return [el('p', { class: 'big word ' + (won ? 'teal' : 'red') }, won ? (s.crowned ? 'Crowned' : 'The boss fell') : 'The run is over', el('small', {}, ' · ' + (s.score / 10).toFixed(1) + ' points · ' + s.stars.reduce((a, b) => a + b, 0) + ' stars')), ...(won ? await spoils(s) : []), el('div', { class: 'row' }, btn('Next run', finish, { class: 'go' }), btn('Save run', saveRun))];
  }
  const finish = () => { const s = now(); if (!s) return null; E.st.play.runs = [...E.st.play.runs, { words: run().words, set: s.set, score: s.score, won: s.phase === 'won', crowned: s.crowned, at: today() }].slice(-60); E.st.play.run = null; keepState(); return P.show('campaign'); };
  /** a fallen boss leaves three of the strongest cards still in the drop */
  const richest = (set) => freeOf(set).sort((a, b) => b.gate - a.gate).slice(0, 3).map((c) => c.id);
  async function spoils(s) { const r = run(); if (r.spoil) return []; const three = richest(s.set); if (!three.length) return []; await P.soon(three); return [el('p', { class: 'note' }, 'It leaves three of the strongest. Take one'), el('div', { class: 'tiles three' }, three.map((id) => P.tile(id, id === s.boss ? 'the boss' : pts(gate(id)), async (e) => { if (!(await P.claim(id, e.currentTarget))) return; r.spoil = id; keepState(); P.say(nameOf(id) + ' is yours'); })))]; }
  /** the run as a file: its seed, every act, and the signed matches in it */
  async function saveRun() { const s = await sealRun(E.me, run()); if (!s.ok) return P.say(s.why, true); download(utf8(JSON.stringify(s.file)), 'kardlings-run-' + s.file.set + '-' + s.file.sig.slice(0, 6) + '.json', 'application/json'); return P.say('Saved. Drop the file on the board and the whole run is played again'); }
  /** a saved run or duel, dropped on the board: every match, strike and case of it made again here */
  V.replay = async (file) => {
    const spot = out(), done = (word, line, facts) => [el('p', { class: 'big word' }, word, el('small', {}, line)), el('ul', { class: 'facts' }, facts.map((f) => el('li', {}, f))), el('div', { class: 'row' }, btn('Play', () => P.play(), { class: 'go' }))];
    if (file.kind !== RUN) {
      const x = file.receipt || {}, r = await busy(spot, 'Fighting that duel again', work('reduel', { file })); if (!r.ok) return [P.head('Refused'), el('p', { class: 'big red why' }, r.why)]; const side = (s) => nameOf(s.card) + ' ' + pts(s.auc);
      return [P.head('Checked', 'fought again here in ' + (r.ms / 1000).toFixed(2) + ' s'), ...done(x.winner === 'draw' ? 'Level' : nameOf((x.winner === 'a' ? x.a : x.b).card) + ' won', ' · ' + side(x.a) + ' v ' + side(x.b), ['the same ' + x.n + ' cases, drawn by both signatures', 'the same scores, to the last digit'])];
    }
    const of = (file.proofs || []).length; let n = 0; fill(spot, el('p', { class: 'wait' }, 'Playing its ' + of + ' matches again'));
    const say = (words) => fill(spot, el('p', { class: 'wait' }, words)), from = { set: file.set, out: Array.isArray(file.out) ? file.out : [] }, book = { boss: boss(from), pool: poolFor(from), match: (receipt) => { say('Match ' + (++n) + ' of ' + of); return play('rerun', { receipt }); }, strike: (s) => { say('The strike at the boss'); return work('restrike', { boss: world(file.set), strike: s }); } }, t0 = performance.now();
    rerunRun(file, book).then((r) => fill(spot, r.ok ? done((r.run.score / 10).toFixed(1) + ' points', ' · ' + ({ won: r.run.crowned ? 'crowned' : 'the boss fell', lost: 'the run ended' }[r.run.phase] || 'still going'), [r.matches + ' matches and ' + r.strikes + (r.strikes === 1 ? ' strike' : ' strikes') + ' played again in ' + ((performance.now() - t0) / 1000).toFixed(1) + ' s', file.acts.length + ' steps, every one the same', 'signed by key ' + file.by.slice(0, 8)]) : [el('p', { class: 'big red word' }, 'Refused'), el('p', {}, r.why)]));
    return [P.head('A campaign run', file.set && askOf(file.set) ? askOf(file.set).name : ''), spot];
  };
  /** who strikes: your strongest here, a few from each department, at most the twelve a party may field */
  async function party(set, more = []) { const all = on(set); await P.soon([...all.map((v) => v.id), ...more]); const by = new Map(); for (const v of all.sort((a, b) => gate(b.id) - gate(a.id))) { const d = v.genome.organs.map((o) => o.split(' ')[2]).join(); by.set(d, [...(by.get(d) || []), v.id]); } const picked = []; for (let k = 0; picked.length < 12 && [...by.values()].some((l) => l.length > k); k++) for (const l of by.values()) if (l[k] && picked.length < 12) picked.push(l[k]); return picked; }
  const strikeParty = (set, team) => work('party', { boss: world(set), cards: team.map(lifeOf), keys: E.me });
  const ALONE = 'A card striking alone lands a little under its own number';
  /** what each card brought to a strike: the score with it, less the score without it. Those that moved nothing are named once */
  const shares = (r) => {
    const here = r.members.filter((m) => m.joined).sort((a, b) => b.contribution - a.contribution), moved = here.filter((m) => Math.abs(m.contribution) >= 500), still = here.filter((m) => !moved.includes(m)), back = r.members.length - here.length;
    const any = still.length > 3 ? 'any one of ' + still.length + ' others' : still.map((m) => nameOf(m.card)).join(', ').replace(/, ([^,]*)$/, ' or $1'), line = (s) => el('li', { class: 'note' }, s);
    return el('ul', { class: 'rows' }, moved.slice(0, 5).map((m) => el('li', {}, el('b', {}, nameOf(m.card)), el('span', { class: 'n ' + (m.contribution > 0 ? 'teal' : 'red') }, diff(m.contribution)))), moved.length > 5 ? line('and ' + (moved.length - 5) + ' more') : null,
      here.length === 1 ? line(ALONE) : null, still.length ? line('Without ' + any + ' the score is the same: the others know what ' + (still.length > 1 ? 'they know' : 'it knows')) : null, back ? line(back === 1 ? '1 stood back for a stronger card of its department' : back + ' stood back for stronger cards of their departments') : null);
  };
  /** the strike is made: its button goes, and the score stands where it was */
  const landed = (spot) => { if (spot.previousElementSibling) spot.previousElementSibling.remove(); };
  async function strikeBoss(s, team, spot) {
    const at = run(), r = await busy(spot, 'Your cards answer every held-out case together', strikeParty(s.set, team)); await back(); if (run() !== at) return P.show('campaign'); if (!r.ok) return P.failed(spot, r.why); const x = act({ do: 'strike', gate: r.clear.gate }); if (!x) return;
    run().strikes.push({ clear: r.clear, team: r.team }); keepState(); struck(r.clear, team); landed(spot); const beat = r.clear.gate > s.best; sound.play(beat ? 'combo' : 'crack', 60000); if (beat) { sound.play('win'); P.paint(richest(s.set)); } fill(spot, el('p', { class: 'big ' + (beat ? 'teal' : 'red') }, pts(r.clear.gate), el('small', {}, beat ? ' beats ' + pts(s.best) : ' short of ' + pts(s.best) + ': a heart gone')), shares(r), el('div', { class: 'row' }, btn(beat ? 'Take the spoils' : 'Go on', () => P.show('campaign'), { class: 'go' })));
  }
  P.after.campaign = (r) => { const s = now(); if (!s || s.phase !== 'job' || r.opts.words !== dealOf(s)) return; if (r.receipt) run().proofs.push(r.receipt); act(matchAct(r.result, r.debrief.top)); if (now() && now().phase === 'offer') P.paint(now().offer); };
  P.next2.campaign = (r, won) => [btn(won ? 'Take a card' : now() && now().phase === 'lost' ? 'See the run' : 'Try again', () => P.show('campaign'), { class: 'go' })];

  // ── the arena ───────────────────────────────────────────────────────────────────────────────────────────────────────
  const ladder = () => ladderOf(E.st.play.results, seasonOf(today()));
  V.arena = () => {
    const l = ladder(), d = E.st.play.days[today().slice(0, 10)], day = dailyOf(today()), me = l.table.findIndex((r) => r.you), from = Math.max(0, Math.min(me - 2, l.table.length - 5)), n = l.next;
    return [P.head('Arena', 'season ' + l.season + ' · resets monthly'), el('div', { class: 'two' }, el('div', {}, el('p', { class: 'big' }, String(l.rating), el('small', {}, ' · place ' + l.place + ' of ' + l.table.length)), el('ul', { class: 'rows' }, l.table.slice(from, from + 5).map((r, k) => el('li', { class: r.you ? 'you' : '' }, el('span', { class: 'n' }, String(from + k + 1)), el('b', {}, r.you ? 'You' : r.name), el('span', { class: 'n' }, String(r.rating))))), l.played ? el('p', { class: 'note' }, l.won + ' won of ' + l.played + ' · best ' + l.best) : null),
      el('div', { class: 'doors one' }, n ? door('Play ' + n.name, LEVEL[n.level] + ' · ' + n.rating + ' · ' + askOf(n.set).name, () => ranked(n), ' go') : door('Season won', 'every rival beaten', () => P.play(), ' go'), door('Daily deal', d ? (d.won ? 'won ' : 'lost ') + diff(d.margin) + ' · ' + askOf(day.set).name : askOf(day.set).name + ' · the same deal for everyone', () => daily(day)), door('Duel', '2 cards, 64 cases, both sign', () => P.show('duel')), door('Cup', '8 cards, one winner', () => P.show('cup')), door('Guild', 'friends’ cards beside yours', () => P.show('guild')))),
      el('p', { class: 'note' }, 'The game plays the rivals. A rating moves as chess ratings do')];
  };
  V.arena.wide = true;
  const ranked = async (n) => { const tries = E.st.play.results.filter((x) => x.rival === n.id).length; return start({ set: n.set, words: 'ladder/' + n.id + '/' + E.me.pub.slice(0, 8) + '/' + tries, level: n.level, edge: n.edge, ...(await bring(n.set)), rival: n.name + ' ' + n.rating, mode: 'arena', rivalId: n.id }); };
  /** a result belongs to its rival's own season: a match can begin in one month and end in the next */
  P.after.arena = (r) => { E.st.play.results = [...E.st.play.results, { season: r.opts.rivalId.split('/')[0], rival: r.opts.rivalId, won: r.result.won === 0 ? true : r.result.won === 1 ? false : null }].slice(-400); };
  P.next2.arena = () => { const l = ladder(); return [btn(l.next ? 'Next: ' + l.next.name : 'Arena', () => (l.next ? ranked(l.next) : P.show('arena')), { class: 'go' }), el('span', { class: 'n' }, 'rating ' + l.rating + ' · place ' + l.place)]; };
  const daily = (d) => start({ ...d, edge: false, mine: [], guest: null, rival: 'Daily · ' + LEVEL[d.level], mode: 'daily' });
  P.after.daily = (r, won) => { const k = r.opts.words.slice(6), days = E.st.play.days; if (!days[k]) days[k] = { won, margin: r.result.margin }; };
  P.next2.daily = (r) => [r.receipt ? P.challenge(r, 'Kardlings daily ' + r.opts.words.slice(6) + ', ' + askOf(r.set).name + ': ' + P.boast(r), { class: 'go' }) : btn('Arena', () => P.show('arena'), { class: 'go' }), el('span', { class: 'n' }, 'your first try counts')];

  // ── a duel: two cards, sixty-four cases neither chose, signed by both sides ──────────────────────────────────────────
  V.duel = async (id) => {
    const cards = mine().filter((v) => { const h = homeOf(v); return h && h.set; }); if (!cards.length) return [P.head('Duel'), el('p', {}, 'A duel takes one of your cards. Win a match and take one'), el('div', { class: 'row' }, btn('Play', () => P.play(), { class: 'go' }))];
    await P.soon(cards.map((v) => v.id)); const a = cards.find((v) => v.id === id) || cards.sort((x, y) => gate(y.id) - gate(x.id))[0], set = homeOf(a).set, near = [...E.lines.values()].filter((l) => setOfDomain(l.domain) === set && l.card !== a.id).sort((x, y) => Math.abs(x.gate - gate(a.id)) - Math.abs(y.gate - gate(a.id)) || x.serial - y.serial), k = E.st.duels.length, rivals = [near[k % 12], near[12 + (k % 20)], near[40 + (k % 30)]].filter(Boolean).map((l) => l.card), spot = out(); await P.soon(rivals);
    return [P.head(nameOf(a.id) + ' duels', pts(gate(a.id)) + ' · ' + askOf(set).name), el('div', { class: 'two card' }, P.face(a.id), el('div', {}, el('h3', {}, 'Pick who it meets'), el('div', { class: 'tiles three' }, rivals.map((b) => P.tile(b, pts(gate(b)), () => clash(a.id, b, set, spot)))), el('ul', { class: 'facts' }, el('li', {}, '64 cases, drawn by both signatures: neither side picks them'), el('li', {}, 'Each ranks them. The one closer to what happened wins')), spot)), rated()];
  };
  V.duel.wide = true;
  const rated = () => { const r = ratings(E.st.duels), mineOnly = r.ok ? Object.entries(r.ratings).filter(([c]) => E.cards.has(c)).sort((a, b) => b[1] - a[1]) : []; return mineOnly.length ? el('p', { class: 'note' }, 'Duel ratings: ' + mineOnly.slice(0, 4).map(([c, n]) => nameOf(c) + ' ' + n).join(' · ')) : null; };
  async function clash(a, b, set, spot) {
    const kit = ((E.st.loadouts[a] || {}).nodes || []).map((n) => lifeOf(typeof n === 'string' ? n : n.card)).filter(Boolean), r = await busy(spot, 'Both sign, the cases are drawn', work('duel', { set, card: lifeOf(a), rival: b, nodes: kit, keys: E.me, words: a + b + E.st.duels.length + today() })); await back(); if (!r.ok) return P.failed(spot, r.why);
    E.st.duels = [...E.st.duels, r.receipt].slice(-400); keepState(); const { a: x, b: y, winner } = r.receipt, yes = r.y.reduce((n, v) => n + v, 0), sides = [callsOf(r.scores.a, yes), callsOf(r.scores.b, yes)], right = [0, 0], cell = (k, s) => el('i', { class: 'case' }), rows = [0, 1].map((s) => r.y.map((_, k) => cell(k, s))), count = [el('b', { class: 'teal' }, '0'), el('b', { class: 'red' }, '0')], done = el('div', {});
    fill(spot, el('div', { class: 'cases' }, el('p', {}, nameOf(a) + ' ', count[0], ' right'), el('div', {}, rows[0]), el('p', {}, nameOf(b) + ' ', count[1], ' right'), el('div', {}, rows[1])), done);
    let k = 0; const tick = setInterval(() => { if (!spot.isConnected) return clearInterval(tick); for (const s of [0, 1]) { const ok = sides[s][k] === Boolean(r.y[k]); if (ok) right[s]++; rows[s][k].className = 'case ' + (ok ? (s ? 'foe' : 'me') : 'no'); count[s].textContent = String(right[s]); } if (k % 4 === 0) sound.play('keep', 0.3 + k / 100); if (++k < r.y.length) return; clearInterval(tick); const w = winner === 'a'; sound.play(w ? 'win' : 'lose');
      fill(done, el('p', { class: 'big word ' + (w ? 'teal' : 'red') }, w ? nameOf(a) + ' wins' : winner === 'b' ? nameOf(b) + ' wins' : 'Level', el('small', {}, ' ' + pts(x.auc) + ' v ' + pts(y.auc))), el('div', { class: 'row' }, btn('Again', () => P.show('duel', a), { class: 'go' }), btn('Save receipt', () => download(utf8(JSON.stringify({ kind: 'kardlings.duel.v1', receipt: r.receipt, signed: r.signed, cards: r.cards, loadout: r.loadout })), 'kardlings-duel-' + a.slice(0, 6) + '-' + b.slice(0, 6) + '.json', 'application/json')))); }, 34); return null;
  }

  // ── the cup: eight cards, seven signed duels ────────────────────────────────────────────────────────────────────────
  V.cup = async () => {
    const cards = mine().filter((v) => { const h = homeOf(v); return h && h.set; }); if (!cards.length) return [P.head('Cup'), el('p', {}, 'A cup takes one of your cards. Win a match and take one'), el('div', { class: 'row' }, btn('Play', () => P.play(), { class: 'go' }))]; await P.soon(cards.map((v) => v.id)); const a = cards.sort((x, y) => gate(y.id) - gate(x.id))[0], set = homeOf(a).set, k = E.st.play.cups.length, near = [...E.lines.values()].filter((l) => setOfDomain(l.domain) === set && !E.cards.has(l.card)).sort((x, y) => Math.abs(x.gate - gate(a.id)) - Math.abs(y.gate - gate(a.id)) || x.serial - y.serial), field = Array.from({ length: 7 }, (_, n) => near[(k * 7 + n) % Math.min(near.length, 63)].card), spot = out();
    const go = async () => { const r = await busy(spot, 'Seven duels, every one signed', work('tournament', { set, cards: [lifeOf(a.id), ...field], keys: E.me, words: 'cup/' + E.me.pub.slice(0, 8) + '/' + k })); await back(); if (!r.ok) return P.failed(spot, r.why); const { rounds, champion: c } = r.played, w = c === a.id; E.st.play.cups = [...E.st.play.cups, { set, won: w, champion: c, at: today() }].slice(-60); E.st.duels = [...E.st.duels, ...r.receipts].slice(-400); keepState(); sound.play(w ? 'win' : 'lose');
      fill(spot, el('div', { class: 'cup' }, rounds.map((round, n) => el('div', {}, el('h3', {}, ['Quarter-finals', 'Semi-finals', 'Final'][n]), round.map((m) => el('p', {}, [m.a, m.b].map((id, s) => [s ? ' v ' : '', el(id === m.winner ? 'b' : 'span', { class: id === a.id ? 'teal' : '' }, nameOf(id))])))))), el('p', { class: 'big ' + (w ? 'teal' : 'red') }, nameOf(c) + (w ? ' lifts the cup' : ' wins it')), el('div', { class: 'row' }, btn('Another cup', () => P.show('cup'), { class: 'go' }), btn('Arena', () => P.show('arena')))); row.remove(); return null; };
    const row = el('div', { class: 'row' }, btn('Start the cup', (e) => { e.currentTarget.disabled = true; go(); }, { class: 'go' }), btn('Arena', () => P.show('arena')));
    return [P.head('Cup', askOf(set).name + ' · ' + E.st.play.cups.filter((c) => c.won).length + ' won'), el('ul', { class: 'facts' }, el('li', {}, nameOf(a.id) + ', your strongest here at ' + pts(gate(a.id)) + ', meets seven close to it'), el('li', {}, 'Every match is a signed duel on 64 cases')), spot, row];
  };

  // ── raids: a party at a world boss, and the eight departments no search has opened ──────────────────────────────────
  V.raids = () => {
    const w = [...worlds().values()], beaten = new Set(E.st.clears.filter((c) => c.gate >= c.bar).map((c) => c.set)), felled = new Set(E.st.strikes.filter((s) => s.gate >= 600000).map((s) => s.domain));
    return [P.head('Raids', beaten.size + ' of ' + w.length + ' world bosses beaten'), el('h3', {}, 'World bosses: your cards strike as one'), el('div', { class: 'doors' }, w.map((b) => door((beaten.has(b.set) ? '★ ' : '') + askOf(b.set).name, 'needs ' + pts(b.bar), () => P.show('raid', b.set), beaten.has(b.set) ? ' won' : ''))),
      el('h3', {}, 'Locked departments: 1 search a strike, 60 opens it'), el('div', { class: 'doors four' }, bosses().map((b) => door((felled.has(b.domain) ? '★ ' : '') + askOf(b.set).name + ': ' + deptOf(b.domain), 'best yet ' + pts(Math.max(b.best, ...E.st.strikes.filter((s) => s.domain === b.domain).map((s) => s.gate))), () => P.show('locked', b.domain))))];
  };
  V.raids.wide = true;
  V.raid = async (set) => {
    const b = world(set), has = cards(set).length > 0, team = await party(set), spot = out(), cv = painted('crest', { set, fallen: E.st.clears.some((c) => c.set === set && c.gate >= c.bar) }, 234, askOf(set).name + ', world boss'); const go = async () => { const r = await busy(spot, 'Your ' + team.length + ' cards answer every case together', strikeParty(set, team)); await back(); if (!r.ok) return P.failed(spot, r.why); struck(r.clear, team); landed(spot); sound.play(r.cleared ? 'win' : 'crack'); fill(spot, el('p', { class: 'big ' + (r.cleared ? 'teal' : 'red') }, pts(r.clear.gate), el('small', {}, r.cleared ? ' beats ' + pts(b.bar) + ': the boss falls' : ' of the ' + pts(b.bar) + ' it takes: ' + step(r.clear.gate, b.bar).slice(1) + ' short')), shares(r), r.cleared ? null : el('div', { class: 'row' }, btn('Level ' + nameOf(team[0]), () => P.show('card', team[0]), { class: 'go' }), has ? btn('Win another card', () => P.play({ set, words: 'raid/' + E.me.pub.slice(0, 8) + '/' + E.st.play.played })) : null)); if (!spot.isConnected) P.say(askOf(set).name + ': ' + pts(r.clear.gate) + ' of ' + pts(b.bar)); return null; };
    return [el('div', { class: 'two card' }, cv, el('div', {}, P.head(askOf(set).name, 'world boss'), el('p', { class: 'big red' }, pts(b.bar), el('small', {}, ' is what it takes, joined')), el('p', { class: 'note' }, 'Its first ' + E.admission.rule.seeds * b.departments + ' searches reached ' + pts(b.best) + '. The bar is ' + (b.best < BAR ? 'the 60 a card needs, and one point more' : 'one point more')), el('div', { class: 'tiles small' }, team.slice(0, 6).map((id) => P.tile(id, pts(gate(id)), () => P.show('card', id)))), team.length ? null : el('p', { class: 'note' }, 'You hold no card of this business yet'), el('div', { class: 'row' }, btn('Strike', go, { class: 'go', disabled: !team.length }), team.length ? null : has ? btn('Win one', () => P.play({ set, words: 'raid/' + E.me.pub.slice(0, 8) + '/' + E.st.play.played })) : btn('Its locked departments', () => P.show('raids'))), spot))];
  };
  V.raid.wide = true;
  /** the search now at a locked department. It has a worker of its own, so it goes on while you play, one at a time */
  let hunt = null;
  const watch = (h, spot) => {
    const bar = el('i'), line = el('p', { class: 'wait' }); h.spot = spot; fill(spot, el('div', { class: 'meter' }, bar), line, el('p', { class: 'note' }, 'Close this and play: it goes on, and tells you when it is done'));
    h.show = () => { bar.style.width = (100 * h.at) / h.of + '%'; const s = Math.ceil(((performance.now() - h.t0) / 1000 / h.at) * (h.of - h.at)); line.textContent = h.at < 12 ? 'Search ' + (h.k + 1) + ': opening the records' : num(h.at) + ' of ' + num(h.of) + ' minds tried · ' + (s > 90 ? Math.round(s / 60) + ' min' : s + ' s') + ' left'; }; h.show();
  };
  V.locked = async (domain) => {
    const set = setOfDomain(domain), b = BOSSES.find((x) => x.key === domain), k = E.st.strikes.filter((s) => s.domain === domain && s.by === E.me.pub).length, spot = out(), cv = painted('boss', { key: domain, scale: 6 }, 192, b.name.toLowerCase());
    const called = askOf(set).name + ', ' + deptOf(domain).toLowerCase(), away = (h) => !h.spot.isConnected || P.open !== 'locked';
    const go = async (e) => {
      if (hunt) return P.failed(spot, 'One search at a time: ' + hunt.called + ' is at mind ' + num(hunt.at) + ' of ' + num(hunt.of)); e.currentTarget.disabled = true; const h = (hunt = { domain, called, k, at: 0, of: 1, t0: performance.now() }); watch(h, spot);
      const r = await alone('strike', { set, domain, k, keys: E.me }, (x) => { if (x.at < 5) h.t0 = performance.now(); h.at = x.at; h.of = x.of; h.show(); }); hunt = null; await back(); if (r.ok && !isMe(r.strike.by)) return null; if (!r.ok) { if (away(h)) P.say(called + ': ' + r.why, true); return P.failed(h.spot, r.why); }
      const s = r.strike; E.st.strikes = [...E.st.strikes, s].slice(-2000); keepState();
      if (s.gate < 600000) { if (away(h)) P.say(called + ': search ' + (k + 1) + ' reached ' + pts(s.gate) + ' of 60'); fill(h.spot, el('p', { class: 'big red' }, pts(s.gate), el('small', {}, ' of the 60 it takes')), el('div', { class: 'row' }, btn('Search again', () => P.show('locked', domain), { class: 'go' }))); sound.play('crack'); return null; }
      const l = lootOf(s), c = l.ok ? await mint(l.genome.name, l.genome.organs[0]) : l; if (away(h)) P.say(c.ok ? called + ' is open: ' + pts(s.gate) + ', and its mind is a card of yours' : c.why, !c.ok); sound.play('win'); fill(h.spot, el('p', { class: 'big teal' }, pts(s.gate), el('small', {}, ' opens it')), el('p', {}, c.ok ? 'Its mind is a card of yours' : c.why)); return null;
    };
    if (hunt && hunt.domain === domain) watch(hunt, spot);
    return [el('div', { class: 'two card' }, cv, el('div', {}, P.head(b.name.charAt(0) + b.name.slice(1).toLowerCase(), askOf(set).name + ': ' + deptOf(domain)), el('p', { class: 'big' }, pts(Math.max(...bosses().filter((x) => x.domain === domain).map((x) => x.best), ...E.st.strikes.filter((s) => s.domain === domain).map((s) => s.gate))), el('small', {}, ' is the best any search has done')), el('ul', { class: 'facts' }, el('li', {}, 'No card exists here: nothing has reached 60'), el('li', {}, 'Each strike is one search from a new seed: 968 minds tried'), el('li', {}, 'Reach 60 and the mind it found is your card')), el('div', { class: 'row' }, btn('Strike ' + (k + 1), go, { class: 'go', disabled: Boolean(hunt && hunt.domain === domain) }), btn('Raids', () => P.show('raids'))), spot))];
  };

  // ── the guild: what each member signed about the cards they hold ─────────────────────────────────────────────────────
  const G = () => E.st.guild, linkOf = (x) => addressOf('guild', [...x, ...best()]), best = () => { const top = new Map(); for (const s of E.st.strikes) { const k = s.by + s.domain; if (!top.has(k) || top.get(k).gate < s.gate) top.set(k, s); } return [...top.values()]; };
  function holdings() { const held = mine().map((v) => ({ v, f: facts(v) })), ids = new Set(held.map((h) => h.v.id)), swarms = held.map((h) => ({ id: h.v.id, members: [h.v.id, ...((E.st.loadouts[h.v.id] || {}).nodes || []).map((n) => (typeof n === 'string' ? n : n.card)).filter((c) => ids.has(c))] })).filter((s) => s.members.length > 1);
    return { cards: held.map(({ f }) => ({ id: f.id, dataset: f.dataset, department: String(f.department).slice(0, 16), stage: f.stage, rarity: f.rarity, generation: f.generation, fresh: false })), wires: [], levels: held.reduce((n, h) => n + h.f.stage, 0), snapshot: false, items: [], swarms, districts: ['scorer', 'tools', 'swarm'], names: { swarm: 'KITTED' } }; }
  /** came: a guild's link, opened */
  V.guild = async (came) => {
    const g = G(), spot = out(), name = el('input', { type: 'text', class: 'in', placeholder: 'guild name', 'aria-label': 'Guild name', maxlength: '32', value: g.name, autocomplete: 'off' }), paste = el('input', { type: 'text', class: 'in', placeholder: 'paste a friend’s link', 'aria-label': 'A member’s link', autocomplete: 'off' });
    const read = g.name ? await guildOf(g.statements, g.name) : null, list = read && read.ok ? read.members.slice().sort((a, b) => b.levels - a.levels || b.cards - a.cards) : [];
    const signIt = async (f) => { const want = name.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32); if (want !== g.name) { g.name = want; g.statements = []; } if (!g.name) return P.failed(spot, 'Name the guild first'); const r = await f(g.n + 1); if (!r.ok) return P.failed(spot, r.why); g.n++; g.statements = [...g.statements, r.statement].slice(-MAX_STATEMENTS); keepState(); const a = await linkOf(g.statements); try { await navigator.clipboard.writeText(a.url); P.say('Signed, and the guild’s link is copied: send it to your friends'); } catch { P.say('Signed'); } return P.show('guild'); };
    const add = async (text) => {
      const got = await inside(text); if (!got.ok) return P.failed(spot, got.why); const x = got.value, all = Array.isArray(x) ? x : x ? [x] : [], l = all.filter((s) => s && s.kind !== 'strike'), had = new Set(E.st.strikes.map((s) => s.sig)), hits = all.filter((s) => s && s.kind === 'strike' && !had.has(s.sig)).slice(0, 96); if (!all.some((s) => s && (s.kind === 'strike' || s.guild))) return P.failed(spot, 'That link does not carry a guild');
      const theirs = l.map((s) => s.guild).find((x) => typeof x === 'string'), good = (await Promise.all(l.map(async (s) => ((await statementOk(s, theirs)).ok ? s : null)))).filter(Boolean), known = new Set(g.statements.map((s) => s.sig));
      if (good.length && theirs !== g.name) { if (list.some((m) => m.by === E.me.pub)) return P.failed(spot, 'That is the guild ' + theirs + '. Leave ' + g.name + ' first, then add it'); g.name = theirs; g.statements = []; }
      g.statements = [...g.statements, ...good.filter((s) => !known.has(s.sig))].slice(-MAX_STATEMENTS); keepState(); if (good.length < l.length && !hits.length) P.say(l.length - good.length + ' refused: a signature that does not check', true);
      if (hits.length) { const r = await busy(spot, 'Checking their ' + hits.length + (hits.length === 1 ? ' strike' : ' strikes') + ' on the records', work('strikes', { list: hits })); if (!r.ok) return P.failed(spot, r.why); E.st.strikes = [...E.st.strikes, ...r.good].slice(-2000); keepState(); P.say(r.good.length + ' of ' + hits.length + ' strikes check and count for the guild' + (r.why ? '. Refused: ' + r.why : ''), Boolean(r.why)); }
      return P.show('guild');
    };
    if (came) setTimeout(() => add(came));
    return [P.head('Guild', g.name ? g.name + ' · ' + list.length + ' of 12' : 'no guild yet'), el('div', { class: 'row' }, name, btn(list.some((m) => m.by === E.me.pub) ? 'Sign again' : 'Join', () => signIt((n) => join(E.me, g.name, holdings(), n)), { class: 'go' })), el('div', { class: 'row' }, paste, btn('Add', () => add(paste.value))),
      list.length ? el('ul', { class: 'rows' }, list.slice(0, 6).map((m, k) => el('li', { class: m.by === E.me.pub ? 'you' : '' }, el('span', { class: 'n' }, String(k + 1)), el('b', {}, m.by === E.me.pub ? 'You' : (isMe(m.by) ? 'your key ' : 'key ') + m.by.slice(0, 8)), el('span', { class: 'n' }, m.levels + ' levels · ' + m.cards + ' cards')))) : el('ul', { class: 'facts' }, el('li', {}, 'Name a guild and join: your key signs the cards you hold'), el('li', {}, 'Swap links with friends by any message you like'), el('li', {}, 'No server: every browser checks every signature')),
      read && read.ok && read.refused.length ? el('p', { class: 'note' }, read.refused.length + ' refused: ' + read.refused[0].why) : E.st.strikes.length ? el('p', { class: 'note' }, 'The link carries your guild’s ' + best().length + ' best ' + (best().length === 1 ? 'strike' : 'strikes') + ' at the locked departments: every browser checks them on the records') : null, spot, el('div', { class: 'row' }, g.name && list.length ? btn('Send the guild’s link', async (e) => { const at = e.currentTarget, a = await linkOf(g.statements); if (!a.ok) return P.say(a.why, true); const how = await handOver(at, 'Our Kardlings guild, ' + g.name + ':', a.url); if (how === 'copied' || how === 'shown') P.say((how === 'copied' ? 'Link copied' : 'Copy the line in the box') + ': whoever opens it sees your guild’s cards beside theirs'); }) : null, list.some((m) => m.by === E.me.pub) ? btn('Leave', () => signIt((n) => leave(E.me, g.name, n))) : null, btn('Arena', () => P.show('arena')))];
  };
  return V;
}
