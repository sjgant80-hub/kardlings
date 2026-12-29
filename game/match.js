// game/match.js — ONE MATCH ON THE BOARD: deals, drags, previews, the foe's turn, the clash, the combo reveal, the end.
// The worker holds the table and every number; this file plays them out. A press is answered on the very next frame: the
// card moves at once, on what the worker measured ahead, and the worker's reply confirms it.
import { E, play, work, onPlay, allHands, lifeOf, lineOf, fielded, sealed } from './engine.js';
import { nameOf, deptOf, setOfDomain, askOf, pts, diff, step, ruleOf } from './words.js';
import { COLOURS } from './scene.js';
import { $, el, fill } from './dom.js';
import { vocabOf } from '../src/talker.mjs';

const { TEAL, CORAL, GOLD, INK } = COLOURS, ROPE = 75, BURN = 20;
export const infos = new Map();

export function createMatch({ scene, sound, art, over, last }) {
  const M = { live: false, attract: false, hands: false, watch: null, lent: new Map(), board: null, cards: {}, setup: null, acts: [], peeks: {}, set: 'telco', opts: null, combos: new Map(), told: new Set(), best: null, n: 0, busy: false, ends: 0, first: 0 };
  const L = () => scene.L, say = (s, bad, up) => { const p = $('#say'); p.textContent = s; p.classList.toggle('bad', Boolean(bad)); p.classList.toggle('up', Boolean(up)); if (up) p.style.setProperty('--top', Math.round(scene.laneBox(1).y) + 'px'); p.style.setProperty('--for', Math.max(2.8, 1.3 + String(s).split(' ').length * 0.27).toFixed(1) + 's'); p.classList.remove('show'); void p.offsetWidth; p.classList.add('show'); };   // up for as long as it takes to read
  M.say = say; M.hush = () => $('#say').classList.remove('show');
  onPlay((m) => { if (m.on === 'peeks') { M.peeks = m.peeks; M.hintAt = performance.now(); if (scene.target !== null && scene.drag) hover(scene.target); } });

  /** what a card's face says in this match */
  function inform(c, set) {
    const domain = c.depts[0], home = setOfDomain(domain), own = E.owns.find((o) => o.name === domain);
    infos.set(c.id, { name: nameOf(c.id), dept: c.depts.length > 1 ? c.depts.length + ' departments' : own ? own.title : deptOf(domain), gate: c.gate, cost: c.cost, hearts: c.hearts, rules: c.rules, guest: home !== set, better: c.better, serial: c.serial });
  }
  const sprite = (id, more) => { const c = M.cards[id]; return scene.card(id, { gate: c.gate, cost: c.cost, hearts: c.hearts, kept: c.hearts, foil: Math.max(0, (c.better - 0.82) / 0.18), ...more }); };

  /** the cards of somebody else's match that are neither the drop's own nor yours as they stand: what they are worth was measured by the table, not here */
  function lentTo(receipt) {
    const same = (c) => (lineOf(c.id) && lineOf(c.id).recipe === c.recipes.join()) || (E.cards.has(c.id) && fielded(E.cards.get(c.id).v).recipes.join() === c.recipes.join());
    return new Map((receipt ? [...receipt.setup.mine, ...receipt.setup.guests] : []).filter((c) => c && !same(c)).map((c) => [c.id, c]));
  }

  // ── the deal ────────────────────────────────────────────────────────────────────────────────────────────────────────
  M.deal = async (opts) => {
    const n = ++M.n; Object.assign(M, { live: true, attract: Boolean(opts.attract), watch: opts.watch || null, hands: !opts.attract && !opts.watch, by: E.me.pub, lent: lentTo(opts.receipt), opts, acts: [], combos: new Map(), told: new Set(), best: null, peeks: {}, ends: 0 });
    stopRope(); scene.fast(1); scene.clear(); scene.phase = M.attract ? 'title' : 'keep'; scene.attract = M.attract; scene.busy = true;
    // four backs leave the deck on the press; they turn over when the table has been laid and their faces are painted
    if (!M.attract) for (let k = 0; k < 4; k++) setTimeout(() => { if (n !== M.n || M.dealt === n) return; const id = 'wait/' + n + '/' + k, c = scene.card(id, { side: 0, zone: 'hand', cost: 99, foil: 0 }); scene.put(c, fromDeck()); scene.hand.push(id); sound.play('draw'); }, k * 90);
    const r = await play('deal', opts); allHands(); if (n !== M.n) return false; M.dealt = n;
    if (!r.ok) { M.live = false; say(r.why, true); return r; }
    Object.assign(M, { board: r.board, cards: r.cards, setup: r.setup, set: r.set });
    for (const c of Object.values(r.cards)) { inform(c, r.set); if (M.lent.has(c.id)) E.lent.set(c.id, c.depts[0]); }
    for (const id of Object.keys(r.cards)) art.fresh(id);
    const laid = scene.hand.map((id) => { const c = scene.cards.get(id), at = { x: c.x, y: c.y, z: c.z, rx: c.rx, ry: Math.PI, rz: c.rz, s: c.s }; scene.remove(id); return at; });
    scene.clear(); if (!scene.dust || scene.dust.rows !== r.crowd.rows) scene.fillDust(r.crowd.rows, r.crowd.yes);
    const a = askOf(r.set); fill($('#ask'), el('b', {}, a.ask), el('span', { class: 'of' }, a.name), el('span', { class: 'sides' }, el('em', {}, el('i', { class: 'yes' }), a.yes), ' ', el('em', {}, el('i', {}), a.no)), el('span', { class: 'goal' }, 'hold 2 of 3 lanes to win')); $('#rival').textContent = opts.rival || ''; document.body.dataset.set = r.set;
    art.ready([...r.board.hand, ...Object.keys(r.cards)], 50);
    scene.foeHand = r.board.theirs; foes(r.board.theirs, true);
    scene.phase = 'keep'; scene.hand = []; hud();
    r.board.hand.forEach((id, k) => { const c = sprite(id, { side: 0, zone: 'hand' }); scene.put(c, laid[k] || fromDeck()); scene.hand.push(id); if (!laid[k]) sound.play('draw'); });
    mirror(); if (!M.hands) { await scene.sleep(M.attract ? 1500 : 900); if (n === M.n) autopilot(n); return true; }
    scene.busy = false; if (opts.teach) { setTimeout(() => { if (n === M.n) M.keep([]); }, 700); return true; }   // the first match goes straight to its first turn
    document.body.classList.add('keep'); return true;
  };
  const fromDeck = () => ({ x: L().deck[0], y: L().deck[1], z: 60, rx: 0, ry: Math.PI, rz: 0, s: 0.7, f: 0 });
  /** the foe's hand: backs, as many as it holds */
  function foes(count, quiet) {
    const have = [...scene.cards.values()].filter((c) => c.zone === 'foe');
    for (let k = have.length; k < count; k++) { const c = scene.card('foe/' + M.n + '/' + k + '/' + Math.random(), { side: 1, zone: 'foe', foil: 0 }); scene.put(c, { x: quiet ? scene.foeAt(k, count)[0] : L().foeDeck[0], y: scene.foeAt(k, count)[1] - 60, z: 0, rx: 0, ry: Math.PI, rz: 0, s: 1, f: 0 }); }
    for (const c of have.slice(count)) scene.remove(c.id);
  }

  /** have a match ready before PLAY is pressed: its minds grown, its faces painted */
  M.ahead = async (opts) => { const r = await play('ahead', opts); if (r.ok) art.ready([...new Set(r.ids)], 10); return r.ok; };

  // ── your moves ──────────────────────────────────────────────────────────────────────────────────────────────────────
  const free = () => M.live && M.hands && !scene.busy;
  /** why a card cannot go to a lane now, or '' */
  M.why = (id, lane) => {
    if (!M.board || scene.phase !== 'play') return 'wait for your turn'; const c = M.cards[id];
    if (c.cost > scene.energy) return nameOf(id) + ' costs ' + c.cost + ': you have ' + scene.energy + ' energy';
    if (lane !== null && lane !== undefined && M.board.lanes[lane].mine.length > 2) return 'this lane is full: 3 cards a side';
    return '';
  };
  function hover(lane) {
    const id = scene.drag; scene.target = lane; scene.refuse = lane !== null && Boolean(M.why(id, lane));
    const p = lane !== null && !scene.refuse && M.peeks[id] ? M.peeks[id][lane] : null; scene.preview(p ? lane : -1, p);
    const g = $('#ghost'); if (!p) { g.classList.remove('show'); return; }
    const was = M.board.lanes[lane].power[0], b = scene.laneBox(lane); g.textContent = pts(was) + ' → ' + pts(p.power) + '  ' + step(was, p.power); g.classList.toggle('down', p.power < was); g.style.left = b.x + b.w / 2 + 'px'; g.style.top = b.y + b.h * (scene.L.tall ? 1.0 : 0.985) + 'px'; g.classList.add('show');
  }
  M.over = hover; scene.picked = () => M.held;
  M.lift = (id) => { if (!free() || scene.phase !== 'play' || !scene.hand.includes(id)) return false; scene.drag = id; scene.hover = null; scene.cards.get(id).zone = 'drag'; unhint(); sound.play('lift'); probe(id); return true; };
  M.letGo = (lane) => {
    const id = scene.drag; if (!id) return; scene.drag = null; scene.target = null; scene.refuse = false; scene.preview(-1, null); $('#ghost').classList.remove('show'); const c = scene.cards.get(id); if (!c) return;
    const why = lane === null ? '' : M.why(id, lane); if (lane === null || why) { c.zone = 'hand'; if (why) { sound.play('no'); say(why, true); } else sound.play('back'); return; }
    M.put(id, lane);
  };
  M.put = (id, lane) => {
    const why = M.why(id, lane); if (why) { sound.play('no'); say(why, true); return false; } unhint();
    const c = scene.cards.get(id), l = M.board.lanes[lane], slot = l.mine.length, seen = M.peeks[id] && M.peeks[id][lane];
    // answered at once, from what was measured ahead
    scene.energy -= c.cost; scene.hand = scene.hand.filter((x) => x !== id); M.board.hand = M.board.hand.filter((x) => x !== id); l.mine.push({ id, kept: c.hearts }); Object.assign(c, { zone: 'board', lane, slot }); M.peeks = {}; mirror(); hud(); if (!M.first) M.first = performance.now();
    scene.throwTo(c, scene.landing(c), 210, 46 * L().u, () => landed(c, lane, seen)); sound.play('fly');
    M.queue = (M.queue || Promise.resolve()).then(async () => {
      const r = await play('move', { act: { do: 'play', card: id, lane } }); if (!r.ok) { say(r.why, true); return; }
      M.acts.push({ do: 'play', card: id, lane }); const now = r.board; M.board = now; if (!seen) settle(lane, now); mirror(); hud();
      if (!now.hand.some((x) => M.cards[x].cost <= now.energy[0] && now.lanes.some((q) => q.mine.length < 3))) $('#end').classList.add('glow'); else if (!M.attract) hintSoon();
    });
    return true;
  };
  const settle = (k, b) => { scene.setLane(k, 0, b.lanes[k].power[0], b.lanes[k].crowd[0]); scene.setLane(k, 1, b.lanes[k].power[1], b.lanes[k].crowd[1]); };
  function thump(c) { const p = (c.gate - 500000) / 480000, col = c.side ? CORAL : TEAL; sound.play('land', p); scene.quake((3 + p * 9) * Math.min(1, L().u * 1.4)); scene.ring(c.x, c.y + L().token.h * 0.3, L().token.w * (2.2 + p), col); scene.burst(c.x, c.y + L().token.h * 0.42, 6, 16 + Math.round(p * 26), [0.75, 0.86, 0.92], 0.8 + p * 0.5); c.flash = 0.35; }
  function landed(c, lane, seen) { thump(c); if (seen) scene.setLane(lane, 0, seen.power, seen.crowd); reveal(lane); }

  // ── combos: what the cards you hold together there are worth on every held-out case, measured while you drag ─────────
  const team = (lane, more = []) => [...M.board.lanes[lane].mine.map((u) => u.id), ...more].filter((id) => !infos.get(id).guest);
  function together(ids) {
    if (ids.some((id) => M.lent.has(id))) return Promise.resolve({ ok: false }); const key = [...ids].sort().join(); if (!M.combos.has(key)) M.combos.set(key, work('measure', { set: M.set, cards: [...ids].map((id) => (E.cards.has(id) ? lifeOf(id) : id)) })); return M.combos.get(key);
  }
  function probe(id) { if (infos.get(id).guest) return; M.board.lanes.forEach((l, k) => { if (l.mine.length && l.mine.length < 3 && team(k).length) together(team(k, [id])); }); }
  async function reveal(lane) {
    const ids = team(lane), n = M.n; if (ids.length < 2) return; const r = await together(ids); if (n !== M.n || !r.ok || r.receipt.verdict !== 'combo' || !r.sigil) return;
    const key = r.receipt.parts.filter((p) => p.joined).map((p) => p.card).sort().join(); if (M.told.has(key)) return; M.told.add(key);
    const q = scene.sleep(180); await q; if (n !== M.n) return; const f = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255], [ink, accent, edge] = r.sigil.colors.map(f);
    scene.rune({ cells: r.sigil.cells, ink, accent, edge, x: L().laneX(lane), y: L().laneY, lift: r.receipt.lift, head: r.sigil.name || 'COMBO' }); sound.play('combo', r.receipt.lift); scene.quake(5);
    const x = L().laneX(lane); scene.burst(x, L().laneY, 40, 70, GOLD, 1.3); if (!M.best || r.receipt.lift > M.best.receipt.lift) M.best = r;
    if (!M.attract && M.live) say(r.receipt.parts.filter((p) => p.joined).map((p) => nameOf(p.card)).join(' + ') + ': ' + pts(r.receipt.gate) + ' on all ' + r.receipt.n.toLocaleString('en-GB') + ' cases, ' + diff(r.receipt.lift) + ' over the best of them alone');
  }

  // ── the turn: yours, then what comes back ───────────────────────────────────────────────────────────────────────────
  M.keep = async (swap) => { if (scene.phase !== 'keep' || scene.busy) return; scene.busy = true; document.body.classList.remove('keep'); sound.play('press'); const act = { do: 'keep', swap }; const r = await play('move', { act }); if (!r.ok) { scene.busy = false; return say(r.why, true); } M.acts.push(act); scene.swap.clear(); await show(r); };
  M.end = async () => {
    if (!free() || scene.phase !== 'play') return; scene.busy = true; unhint(); if (scene.drag) M.letGo(null); stopRope(); $('#end').classList.remove('glow'); sound.play('press'); hud(); await M.queue; const act = { do: 'end' }, r = await play('move', { act }); if (!r.ok) { scene.busy = false; return say(r.why, true); } M.acts.push(act); await show(r);
  };
  /** play a reply's events out, one beat after another; a press on the board runs them faster */
  async function show(r) {
    const n = M.n, live = () => n === M.n, S = (ms) => scene.sleep(ms); let trades = 0;
    for (const e of r.events) {
      if (!live()) return;
      if (e.e === 'keep' && e.by === 0) { for (const id of e.out) { const c = scene.cards.get(id); c.zone = 'deck'; } sound.play('back'); if (e.out.length) await S(220); if (!live()) return; scene.hand = scene.hand.map((id) => (e.out.includes(id) ? e.in[e.out.indexOf(id)] : id)); for (const id of e.in) { const c = sprite(id, { side: 0, zone: 'hand' }); scene.put(c, { x: L().deck[0], y: L().deck[1], z: 40, ry: Math.PI, s: 0.7 }); sound.play('draw'); } if (e.in.length) await S(520); if (!live()) return; mirror(); }
      if (e.e === 'turn') { scene.phase = 'play'; scene.energy = e.turn; M.turn = e.turn; if (e.turn === 6 && M.hands) last({ set: M.set, opts: M.opts }); hud(e.turn); sound.play('turn'); if (!M.attract) scene.say('Turn ' + e.turn, INK, 900, e.turn === 1 ? '6 turns · hold 2 of 3 lanes' : e.turn === 6 ? 'last turn' : ''); await S(e.turn === 1 ? 260 : 340); }
      if (e.e === 'draw') { if (e.by) foes(scene.foeHand = scene.foeHand + 1); else { const c = sprite(e.card, { side: 0, zone: 'hand' }); scene.put(c, { x: L().deck[0], y: L().deck[1], z: 60, ry: Math.PI, rz: 0.2, s: 0.7, f: 0 }); scene.hand.push(e.card); sound.play('draw'); mirror(); await S(150); } }
      if (e.e === 'play') {
        if (!e.by) continue; scene.foeHand--; const backs = [...scene.cards.values()].filter((c) => c.zone === 'foe'), from = backs[Math.floor(backs.length / 2)] || { x: scene.foeAt(0, 1)[0], y: scene.foeAt(0, 1)[1] }; if (from.id) scene.remove(from.id);
        const c = sprite(e.card, { side: 1, zone: 'show', lane: e.lane, slot: e.slot }); scene.put(c, { x: from.x, y: from.y, z: 20, rx: 0, ry: Math.PI, rz: 0, s: 0.5, f: 0 }); c.to = { x: L().laneX(e.lane) * 0.62, y: L().laneY - L().lane.h * 0.3, z: 80, rx: -0.12, ry: 0, rz: 0, s: L().tall ? 1.1 : 1.05, f: 0 }; sound.play('fly'); await S(M.attract ? 380 : 430); if (!live()) return; c.zone = 'board';
        await new Promise((done) => { scene.throwTo(c, scene.landing(c), 190, 30, () => { thump(c); scene.setLane(e.lane, 1, e.power); done(); }); }); await S(110);
      }
      if (e.e === 'trade') {
        const [a, b] = e.cards.map((id) => scene.cards.get(id)); if (!a || !b) continue; if (!trades++) await S(160); const dir = Math.sign(b.y - a.y) || -1, reach = L().token.h * 0.42; a.kick = [(b.x - a.x) * 0.2, dir * reach]; b.kick = [(a.x - b.x) * 0.2, -dir * reach]; scene.beam({ x: a.x, y: a.y }, { x: b.x, y: b.y }, e.hits[0] >= e.hits[1] ? TEAL : CORAL); sound.play('hit');
        [a, b].forEach((c, k) => { const lost = e.broke[k]; if (!lost) return; c.kept -= lost; c.flash = 1; scene.float('−' + lost, c.x, c.y, CORAL, (L().tall ? 20 : 34) * L().u, 900); scene.burst(c.x, c.y, 20, 8 + lost * 8, k ? CORAL : TEAL, 0.9); sound.play('crack'); }); if (e.broke.some(Boolean)) scene.quake(3); await S(M.attract ? 170 : 200);
      }
      if (e.e === 'fall') { const c = scene.cards.get(e.card); if (c) { sound.play('fall'); scene.burst(c.x, c.y, 16, 46, GOLD, 1.1); scene.tween(620, (k) => { c.burn = k; }, () => scene.remove(e.card)); await S(260); } }
      if (e.e === 'power') scene.setLane(e.lane, e.by, e.power);
      if (e.e === 'over') { await S(500); if (live()) await finish(e, r.board); return; }
    }
    if (!live()) return; M.board = r.board; r.board.lanes.forEach((l, k) => { for (const side of [0, 1]) { scene.setLane(k, side, l.power[side], l.crowd[side], true); [l.mine, l.foe][side].forEach((u, slot) => { const c = scene.cards.get(u.id); if (c) { c.slot = slot; c.kept = u.kept; } }); } });
    scene.energy = r.board.energy[0]; scene.busy = false; mirror(); hud(); if (M.hands) { rope(); hintSoon(); }
  }

  // ── the end ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  async function finish(e, board) {
    const n = M.n; M.board = board; stopRope(); board.lanes.forEach((l, k) => { for (const s of [0, 1]) scene.setLane(k, s, l.power[s], l.crowd[s], true); scene.lanes[k].won = e.lanes[k]; }); scene.phase = 'over'; hud(); const [word, col] = e.won === 0 ? [M.watch ? 'Won' : 'Victory', TEAL] : e.won === 1 ? [M.watch ? 'Lost' : 'Defeat', CORAL] : ['Dead level', GOLD];
    if (!M.attract) sound.play(e.won === 0 ? 'win' : 'lose'); if (e.won === 0 && !M.attract) for (const k of [0, 1, 2]) if (e.lanes[k] === 0) scene.burst(L().laneX(k), L().laneY, 40, 90, k % 2 ? GOLD : TEAL, 1.5);
    if (!M.attract) scene.say(word, col, 1900, e.lanes.filter((w) => w === 0).length + ' of 3 lanes'); await scene.sleep(M.attract ? 2600 : 1500); if (n !== M.n) return; M.live = false; const d = M.hands ? await play('debrief') : null; if (n !== M.n) return;
    const seal = M.hands ? await sealed(M.setup, M.acts, board.result) : null; $('#say').classList.remove('show');   // what was said of the match does not stand in front of how it ended
    over({ attract: M.attract, watch: Boolean(M.watch), result: board.result, debrief: d, receipt: seal && seal.ok ? seal.receipt : null, combo: M.best, opts: M.opts, set: M.set, cards: M.cards });
  }
  M.quit = () => { M.n++; M.live = false; stopRope(); scene.drag = null; document.body.classList.remove('keep'); $('#ghost').classList.remove('show'); unhint(); };

  // ── the board behind the title plays itself, by the same rules; a match you watch plays the moves it was signed with ──
  async function autopilot(n) {
    while (n === M.n && M.live) {
      const r = M.watch ? { ok: true, acts: M.watch } : await play('auto', {}); if (n !== M.n || !r.ok || !r.acts.length) return;
      for (const act of r.acts) {
        if (n !== M.n) return;
        if (act.do === 'keep') { scene.busy = true; const x = await play('move', { act }); if (n !== M.n) return; if (x.ok) await show(x); } else if (act.do === 'play') {
          const c = scene.cards.get(act.card); if (!c) break; const x = await play('move', { act }); if (n !== M.n) return; if (!x.ok) break; const ev = x.events[0]; scene.energy -= c.cost; scene.hand = scene.hand.filter((i) => i !== act.card); Object.assign(c, { zone: 'board', lane: act.lane, slot: ev.slot });
          M.board = x.board; await new Promise((done) => { scene.throwTo(c, scene.landing(c), 300, 70 * L().u, () => { thump(c); scene.setLane(act.lane, 0, ev.power, x.board.lanes[act.lane].crowd[0]); reveal(act.lane); done(); }); }); hud(); await scene.sleep(620);
        } else { scene.busy = true; const x = await play('move', { act }); if (n !== M.n) return; if (!x.ok) return; await show(x); await scene.sleep(500); }
      }
      if (M.watch) return;                                        // what was signed is played once
    }
  }

  // ── the rope: it burns through the last twenty seconds of a turn, and can be switched off ────────────────────────────
  let ropeAt = 0, ropeOn = false;
  function rope() { stopRope(); if (!E.st.play.rope || M.opts.noRope) return; ropeOn = true; ropeAt = performance.now(); }
  function stopRope() { ropeOn = false; $('#rope').classList.remove('burn'); }
  M.tick = () => {
    if (!ropeOn || document.hidden) return; if (scene.paused) { ropeAt += 16; return; } const s = (performance.now() - ropeAt) / 1000, r = $('#rope'); if (s < ROPE - BURN) return; r.classList.add('burn'); r.style.setProperty('--left', Math.max(0, (ROPE - s) / BURN).toFixed(3)); if (s >= ROPE) { ropeOn = false; M.end(); }
  };
  /** the play that raises a lane most, shown when you have not moved for a while (at once in your first match) */
  M.best3 = () => { let top = null; for (const [id, ls] of Object.entries(M.peeks)) if (M.cards[id].cost <= scene.energy) ls.forEach((p, lane) => { if (p) { const up = p.power - M.board.lanes[lane].power[0]; if (!top || up > top.up) top = { id, lane, up }; } }); return top; };
  let hintTimer = 0;
  function unhint() { clearTimeout(hintTimer); scene.hint = null; $('#hint').classList.remove('show'); }   // the moment you do anything of your own
  /** the window has changed size: the hand that shows the move would point at where things were */
  M.sized = () => { if (scene.hint) { unhint(); hintSoon(); } };
  function hintSoon() { clearTimeout(hintTimer); hintTimer = setTimeout(M.hint, M.opts.teach && M.turn < 3 ? 900 : 12000); }
  M.hint = () => {
    if (!free() || scene.phase !== 'play' || scene.drag) return; const b = M.best3(); if (!b || b.up <= 0) return; scene.hint = b.id; if (!M.opts.teach) return; const h = $('#hint'), a = scene.screenOf(b.id), l = scene.laneBox(b.lane); if (!a) return; h.style.setProperty('--x0', a.x + a.w / 2 + 'px'); h.style.setProperty('--y0', a.y + a.h * 0.4 + 'px'); h.style.setProperty('--x1', l.x + l.w / 2 + 'px'); h.style.setProperty('--y1', l.y + l.h * 0.72 + 'px'); h.classList.add('show');
  };

  // ── the words round the board, and the same hand and lanes as buttons for a keyboard or a screen reader ──────────────
  function hud(gain) {
    const b = $('#energy'), max = scene.phase === 'play' ? M.turn || 0 : 0; if (b.childElementCount !== 6) fill(b, Array.from({ length: 6 }, () => el('i'))); [...b.children].forEach((i, k) => { i.className = k < scene.energy ? 'on' : k < max ? 'spent' : ''; if (gain && k === max - 1) i.className = 'on new'; }); b.setAttribute('aria-label', 'Energy ' + scene.energy + ' of ' + max);
    const e = $('#end'); e.disabled = !(free() && scene.phase === 'play'); $('#turn').textContent = scene.phase === 'play' ? scene.energy + ' of ' + max : ''; $('#end small').textContent = scene.phase === 'play' ? (scene.busy ? 'theirs' : 'turn ' + M.turn + ' of 6') : ''; document.body.dataset.phase = scene.phase;
  }
  M.hud = hud;
  function mirror() {
    if (!M.hands) { fill($('#hand')); fill($('#lanes')); return; }
    const had = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.card : null;
    fill($('#hand'), scene.hand.filter((id) => infos.has(id)).map((id, k) => { const i = infos.get(id); return el('button', { type: 'button', 'data-card': id, 'aria-label': i.name + ', ' + i.dept + ', costs ' + i.cost + ', power ' + pts(i.gate) + ', ' + i.hearts + ' rules. Card ' + (k + 1), onfocus: () => { scene.hover = id; }, onblur: () => { if (scene.hover === id) scene.hover = null; }, onclick: () => M.choose(id) }, i.name); }));
    if (had) { const b = $('#hand [data-card="' + had + '"]') || $('#hand button'); if (b) b.focus({ preventScroll: true }); }
    fill($('#lanes'), M.board ? M.board.lanes.map((l, k) => el('button', { type: 'button', 'data-lane': k, 'aria-label': 'Lane ' + (k + 1) + ': you ' + pts(l.power[0]) + ' with ' + l.mine.length + ' cards, rival ' + pts(l.power[1]) + ' with ' + l.foe.length, onclick: () => M.toLane(k) }, 'Lane ' + (k + 1))) : []);
  }
  M.mirror = mirror;
  /** a card chosen by tap or key waits for its lane */
  M.choose = (id) => { if (scene.phase === 'keep') { if (scene.busy) return; if (scene.swap.has(id)) scene.swap.delete(id); else scene.swap.add(id); sound.play('over'); $('#keep').firstChild.textContent = scene.swap.size ? 'Swap ' + scene.swap.size : 'Keep hand'; return; } if (scene.phase !== 'play') return; const why = M.why(id, null); if (why) { sound.play('no'); say(why, true); return; } M.held = M.held === id ? null : id; scene.hover = M.held; if (M.held) { unhint(); sound.play('lift'); probe(id); say(nameOf(id) + ': now choose a lane', false, true); } };
  M.toLane = (k) => { if (!M.held) return; const id = M.held; M.held = null; scene.hover = null; M.put(id, k); };
  /** back from a panel: a card levelled or kitted there plays so from the next match, and this one shows the card it was dealt */
  M.recall = () => { for (const c of Object.values(M.cards)) { const i = infos.get(c.id), was = i && i.gate + '/' + i.cost + '/' + i.hearts; inform(c, M.set); if (was !== c.gate + '/' + c.cost + '/' + c.hearts) art.fresh(c.id); } };
  M.detail = (id) => { const c = M.cards[id], s = scene.cards.get(id); return c && s ? { ...infos.get(id), kept: s.kept, side: s.side, all: c.rules } : null; };
  M.vocab = (set) => vocabOf(E.vocab, set); M.ruleOf = ruleOf;
  return M;
}
