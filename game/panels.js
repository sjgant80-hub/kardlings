// game/panels.js — WHAT OPENS OVER THE BOARD: the menu, the end of a match, a card up close, and the doors to the rest.
// The board plays on behind every panel; Esc, the cross or a press on the board closes it. No panel scrolls, none is a
// page to read: short lines, each a fact or a number, and every number here came from a kernel in src/.
//
// Part of the I/O shell (it draws and it listens), so not mutation-gated; tools/play-check.mjs opens every panel.
import { E, work, play, faceFacts, keepState, numbers, asSigned, bring, freeOf, take, mine, isMine, isMe, lineOf, homeOf, lifeOf, keyFile, openKeyFile, keep } from './engine.js';
import { nameOf, deptOf, askOf, setOfDomain, serialOf, pts, diff, step, num, linesOf, ASKS } from './words.js';
import { infos } from './match.js';
import { $, $$, el, fill, btn, download, legend, once, oneAtATime } from './dom.js';
import { offerOf } from '../src/run.mjs';
import { better } from '../src/match.mjs';
import { addressOf, handOver, inside } from './link.js';
import { dailyOf, SETS as SEASON } from '../src/season.mjs';
import { utf8 } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';
import { cardViews } from './cards.js';
import { sheetViews } from './sheet.js';
import { modeViews } from './modes.js';
import { heroViews } from './hero.js';
import { codexViews } from './codex.js';

export function createPanels(ctx) {
  const { scene, sound, art, match, start, home } = ctx, fresh = oneAtATime(), P = { open: null }, box = $('#panel'), body = $('#panel .body'), views = {};
  let turn = 0, back = null, touched = false, held = false, owed = []; const lift = () => setTimeout(() => { held = false; const all = owed; owed = []; for (const f of all) f(); }, 0), lifted = () => (held ? new Promise((go) => { owed.push(go); }) : null);
  body.addEventListener('click', (e) => { if (e.target.closest('button, a, input, textarea, label')) touched = true; }, true);   // a panel you have pressed something in is not drawn again under your hand,
  body.addEventListener('pointerdown', () => { held = true; }, true); addEventListener('pointerup', lift, true); addEventListener('pointercancel', lift, true);   // nor in the middle of a press: that would lose it

  // Back on a phone is a request to close: it closes the panel that is open, or opens the menu over a match. One for every
  // press: a second Back with nothing pressed between them goes back, so nobody is ever held here. Esc is a key: game/main.js
  let guard = null, due = true;
  P.guard = () => { const on = due && Boolean(P.open || (match.live && !match.attract)); if (guard && !on) { guard.destroy(); guard = null; } if (on && !guard && globalThis.CloseWatcher) { guard = new CloseWatcher(); guard.onclose = () => { guard = null; due = false; if (P.open) P.leave(); else P.show('menu'); }; } };
  for (const press of ['click', 'keydown']) addEventListener(press, () => { due = true; setTimeout(P.guard, 0); }, true);

  // ── opening and closing ─────────────────────────────────────────────────────────────────────────────────────────────
  // again: the panel that is open, drawn anew. What is on it stays, and stays pressable, until the new one can take its place
  P.show = async (name, arg, again = false) => {
    const n = ++turn, fixed = $('#p-' + name), stay = again && !fixed; if (!P.open) back = document.activeElement; if (!stay) $$('.panel.show').forEach((p) => p.classList.remove('show'));
    P.open = name; P.arg = arg; touched = false; P.guard(); if (!again) fresh(); document.body.classList.add('paneled'); scene.paused = true; sound.start(); if (!stay) sound.play('over'); scene.dofTo = 1;
    if (fixed) { fixed.classList.add('show'); if (views[name]) views[name](arg, fixed); const b = $('button, a', fixed); if (b) b.focus({ preventScroll: true }); return; }
    if (!views[name]) return P.close(); const w = views[name].wide; box.className = 'panel show ' + ((typeof w === 'function' ? w(arg) : w) ? 'wide' : ''); const t0 = performance.now(), line = el('p', { class: 'wait' }, '…'); if (!stay) fill(body, line);
    const slow = stay ? setTimeout(() => { if (n === turn) body.classList.add('dim'); }, 180) : setInterval(() => { line.textContent = 'Opening · ' + Math.round((performance.now() - t0) / 1000) + ' s'; }, 500); let kids = null; try { kids = await views[name](arg); await lifted(); } finally { clearTimeout(slow); if (n === turn) body.classList.remove('dim'); } if (n !== turn) return;
    const at = document.activeElement, was = stay && body.contains(at) ? at.innerText : null; if (kids) { fill(body, kids); if (!again) fresh(); } const b = (was && $$('button, a', body).find((x) => x.innerText === was)) || $('.b.go', body) || $('.b, button', body); if (b) b.focus({ preventScroll: true });
  };
  P.close = () => { if (!P.open) return; turn++; P.open = null; P.guard(); fresh(); if (match.live && !match.attract) match.recall(); document.body.classList.remove('paneled'); scene.paused = false; scene.dofTo = 0; $$('.panel.show').forEach((p) => p.classList.remove('show')); if (back && back.isConnected && back !== document.body) back.focus({ preventScroll: true }); };
  /** the player closes it. With no match on the table there would be nothing left to press: the title comes back */
  P.leave = () => { P.close(); if (!match.live) home(); };
  /** the panel that is open, drawn again with what has changed */
  P.again = (arg = P.arg) => P.show(P.open, arg, true);
  /** the phone was turned, or the window became one: what is laid out for its shape is laid out again */
  P.turned = () => { if (['cards', 'card', 'fuse'].includes(P.open)) P.again(); };
  /** another player is here, or the one who is came back from another tab: these cards' faces, the match laid out ahead and the panel that is open are made again from what is held now. A match somebody else began is left */
  P.moved = (ids = [...E.cards.keys()]) => { hush(); if (match.live && match.hands && match.by !== E.me.pub) home(); for (const id of ids) art.fresh(id); P.prepare(); if (P.open && !touched) P.again(); };
  const hush = () => { const on = E.st.play.sound; sound.set(on); $('#sound').classList.toggle('off', !on); $('#sound').setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); };
  P.head = (title, note) => el('h2', {}, title, note ? el('small', {}, note) : null);
  P.say = (s, bad) => match.say(s, bad);
  /** a card on offer is pressed: it is signed over to your key, once → true when it is yours. In the first seconds of a visit the drop is still
   * being checked behind the game, and it says so; what cannot be had leaves the others to choose from */
  P.claim = async (id, tile) => {
    const all = tile.parentNode; if (all.classList.contains('done')) return false; all.classList.add('done'); tile.classList.add('on'); sound.play('land', 0.9);
    let got = { ok: false, why: 'That card could not be signed over: press it again' }; const late = setTimeout(() => P.say('Checking the seals of ' + num(E.lines.size) + ' cards first'), 600);
    try { got = E.cards.has(id) ? { ok: true } : await take(id); } finally { clearTimeout(late); if (!got.ok) { all.classList.remove('done'); tile.classList.remove('on'); P.say(got.why, true); } }
    return got.ok;
  };

  // ── a card's face, wherever it is shown ─────────────────────────────────────────────────────────────────────────────
  P.factsOf = faceFacts;
  P.infoOf = (id) => {
    const l = lineOf(id), c = E.cards.get(id), domain = c ? c.v.genome.organs[0].split(' ')[2] : l ? l.domain : '', many = c && c.v.genome.organs.length > 1, own = E.owns.find((o) => o.name === domain);
    return { name: nameOf(id), dept: many ? c.v.genome.organs.length + ' departments' : own ? own.title : deptOf(domain), gate: l && (!c || (!c.v.receipts.length && !E.st.loadouts[id])) ? l.gate : null, cost: 0, hearts: 0, rules: [], guest: false };
  };
  /** measure what a face prints, for cards of yours and cards of the drop, then set them again */
  P.inform = async (ids) => {
    const own = ids.filter((id) => E.cards.has(id)), rest = ids.filter((id) => !E.cards.has(id) && lineOf(id) && (match.lent.has(id) || !(infos.get(id) && infos.get(id).rules.length))), put = (id, x) => { const i = P.infoOf(id); infos.set(id, { ...i, gate: x.gate, cost: x.cost, hearts: x.hearts, rules: x.rules, better: x.better, depts: x.depts, n: x.n }); art.fresh(id); };
    const known = await numbers(own.map((id) => E.cards.get(id).v)); known.forEach((x, id) => put(id, x));
    for (const id of own) { const s = known.has(id) || homeOf(E.cards.get(id).v) ? null : asSigned((E.notes[id] || {}).note); if (s) { put(id, { ...s, cost: 0, hearts: s.rules.length, better: 0 }); Object.assign(infos.get(id), { dept: s.title, by: s.by }); } }
    const bySet = Map.groupBy ? Map.groupBy(rest, (id) => setOfDomain(lineOf(id).domain)) : rest.reduce((m, id) => { const s = setOfDomain(lineOf(id).domain); m.set(s, [...(m.get(s) || []), id]); return m; }, new Map());
    await Promise.all([...bySet].map(async ([set, list]) => { const r = await (set === match.set ? play : work)('number', { set, cards: list.map((id) => ({ id, recipes: [lineOf(id).recipe], bar: Math.round(E.man.bar * 1e6) })) }); if (r.ok) for (const c of r.cards) { const line = lineOf(c.id), peers = [...E.lines.values()].filter((l) => l.domain === line.domain), all = [...E.lines.values()].filter((l) => setOfDomain(l.domain) === set); put(c.id, { ...c, n: r.rows, cost: Math.min(6, Math.floor((6 * all.filter((l) => l.gate < line.gate).length) / all.length) + 1), better: peers.filter((l) => l.gate <= line.gate).length / peers.length }); } }));
  };
  /** have these cards' faces ready before anybody looks at them */
  P.paint = (ids, ms = 10) => P.inform(ids).then(() => art.ready(ids, ms));
  /** the same, but a panel never waits for it: what is not here at once is set when it comes, and the panel drawn again */
  P.soon = async (ids, then = () => null) => { const at = turn; let come = false; const all = P.inform(ids).then(then).then(() => { come = true; }); await Promise.race([all, new Promise((go) => { setTimeout(go, 90); })]); if (!come) { all.then(lifted).then(() => { if (at === turn && P.open && !touched) P.again(); }); } };
  /** a card as a button: its painted face, and a line under it */
  P.tile = (id, label, on, more = {}) => { const i = infos.get(id) || P.infoOf(id), n = i.gate ? pts(i.gate) : '', under = String(label || '').replace(n, '').replace('★', 'pinned').replace('●', 'plays').trim(); return el('button', { type: 'button', class: 'tile' + (more.class ? ' ' + more.class : ''), 'data-card': id, 'aria-label': [i.name, under === i.name ? '' : under, n && 'power ' + n].filter(Boolean).join(', '), onclick: on }, art.onto(el('canvas', { width: 384, height: 560 }), id), label ? el('span', {}, label) : null); };

  // ── the menu, and the doors under the title ─────────────────────────────────────────────────────────────────────────
  const DOORS = [['campaign', 'Campaign'], ['arena', 'Arena'], ['raids', 'Raids'], ['cards', 'Cards'], ['sheet', 'Your sheet'], ['hero', 'Hero'], ['how', 'How it works']];
  views.menu = () => {
    const live = match.live && !match.attract, p = E.st.play, n = mine().length;
    const line = { campaign: () => (p.run ? askOf(p.run.set).name + ', ' + P.stopSaid() : '7 stops, the last a boss'), arena: () => 'ranked, a daily deal, duels', raids: () => E.st.clears.length + E.st.strikes.filter((s) => isMe(s.by)).length + ' strikes made', cards: () => P.training() || n + ' yours · ' + num(E.lines.size - [...E.cards.keys()].filter((id) => E.lines.has(id)).length) + ' to win', sheet: () => 'your file becomes a card', hero: () => (E.hero ? 'crowned' : 'crown a card'), how: () => 'proof, fails, papers' };
    const toggle = (label, on, f) => el('button', { type: 'button', class: 'b tog', 'aria-pressed': String(on), onclick: () => { f(); P.again(); } }, label + (on ? ' on' : ' off'));
    return [P.head('Kardlings', live ? 'the match waits' : null),
      el('div', { class: 'doors' }, el('button', { type: 'button', class: 'door go', onclick: () => (live ? P.close() : P.play()) }, el('b', {}, live ? 'Back to the match' : 'Play'), el('span', {}, live ? 'turn ' + match.turn + ' of 6' : P.sayNext())), DOORS.map(([k, label]) => el('button', { type: 'button', class: 'door', onclick: () => P.show(k) }, el('b', {}, label), el('span', {}, line[k]())))),
      el('div', { class: 'row' }, toggle('Sound', p.sound, P.sound), toggle('Turn timer', p.rope, () => { E.st.play.rope = !E.st.play.rope; keepState(); }), btn('Save key file', () => P.saveKey()), btn('Open a file', P.pickFile), globalThis.installer ? btn('Install', P.install) : null, live ? btn('Leave match', home, { class: 'bad' }) : null, btn('Credits', () => P.show('credits')))];
  };
  P.sound = () => { E.st.play.sound = !E.st.play.sound; hush(); keepState(); };
  /** the browser's own offer to install, kept by game/door.js until it is asked for */
  P.install = async () => { const e = globalThis.installer; globalThis.installer = null; if (!e) return; e.prompt(); const c = await e.userChoice; P.say(c && c.outcome === 'accepted' ? 'Installed. It opens like any app, network or none' : 'Not installed. It plays the same here'); if (P.open === 'menu') P.again(); };
  const count = (n, one) => num(n) + ' ' + one + (n === 1 ? '' : one.endsWith('h') ? 'es' : 's');
  /** a player in one file. rows: the rows of your own sheets go too */
  P.saveKey = async (rows = false) => { P.say('Writing your key file…'); const r = await keyFile(rows); if (!r.ok) return P.say(r.why, true); download(r.bytes, r.name, 'application/json'); return P.say('Saved: your key, ' + count(r.cards, 'card') + ' and all you have played. Whoever holds this file holds them' + (r.sheets ? '. Your sheets’ rows stayed here' : '')); };

  // ── a quick match: the next business round, against a rival that grows with your record ─────────────────────────────
  const LEVEL = { rookie: 'Rookie', regular: 'Regular', sharp: 'Sharp' };
  P.next = () => { const p = E.st.play, n = p.played, level = p.won < 2 ? 'rookie' : p.won < 6 ? 'regular' : 'sharp'; return { set: SEASON[n % SEASON.length], level, words: 'quick/' + E.me.pub.slice(0, 8) + '/' + n }; };
  P.sayNext = () => { const n = P.next(); return askOf(n.set).name + ' · ' + LEVEL[n.level]; };
  P.play = async (more = {}) => { const n = { ...P.next(), ...more }, teach = !E.st.play.played && !more.set; return start({ ...n, edge: n.edge || false, ...(await bring(n.set, { first: n.open || null })), rival: n.rival || LEVEL[n.level], teach, mode: n.mode || 'quick' }); };
  /** the next match laid out before it is asked for */
  P.prepare = async () => { const n = P.next(); return match.ahead({ ...n, edge: false, ...(await bring(n.set)) }); };

  // ── the end of a match ──────────────────────────────────────────────────────────────────────────────────────────────
  const REASON = (r, set) => {
    const a = askOf(set), i = infos.get(r.id);
    if (!r.why) return i.name + ' beat its own number';
    if (r.why === 'trades') return 'lost ' + (r.hearts - r.kept) + ' of ' + r.hearts + ' rules in the lane';
    if (!r.misled) return 'this crowd was harder than its number says';
    return '“' + r.misled.say + '” misled it on ' + r.misled.wrong + ' of ' + r.misled.of + ' who ' + (r.misled.of > 32 ? a.no : a.yes);
  };
  /** the three cards a win here would offer. They are known from the deal, so they are painted while the last turn is still being played */
  const prizes = ({ set, opts }) => ((opts.mode || 'quick') === 'campaign' ? [] : offerOf({ words: opts.words, at: { rookie: 0, regular: 2, sharp: 4 }[opts.level] || 0, tries: 0, cards: [], boss: P.bossOn(set) }, freeOf(set)));
  P.last = (m) => P.paint(prizes(m));
  P.over = async (r) => {
    const p = E.st.play, won = r.result.won === 0, mode = r.opts.mode || 'quick'; p.played++; if (won) p.won++;
    p.last = { set: r.set, won: r.result.won, margin: r.result.margin }; if (r.receipt) p.receipts = [...p.receipts, r.receipt].slice(-20);
    if (P.after[mode]) await P.after[mode](r, won); keepState();
    const take = won ? prizes(r) : []; if (take.length) await P.paint(take, 400); await P.show('over', { ...r, mode, take }); P.prepare();
  };
  P.after = {};
  /** this match as a link: whoever opens it sees it played again and checked, and can play the same deal */
  P.challenge = (r, words, more) => {
    const own = r.receipt.setup.data.some((id) => String(id).startsWith('own:')), made = addressOf('match', r.receipt), next = own ? 'It opens wherever the card of that sheet is open, saved with its rows' : 'Whoever opens it sees this match checked, and can play the same deal';
    return btn('Challenge', async (e) => { const at = e.currentTarget, a = await made; if (!a.ok) return P.say(a.why, true); const how = await handOver(at, words, a.url); if (how !== 'kept') P.say({ sent: 'Sent. ', copied: 'Link copied. ', shown: 'Copy the line in the box. ' }[how] + next); }, more);
  };
  /** what you say when you send it */
  P.boast = (r) => 'I held ' + r.result.lanes.filter((w) => w === 0).length + ' of 3 lanes against a ' + LEVEL[r.receipt.setup.level] + ' rival in Kardlings, ' + diff(r.result.margin) + ' points. Same cards, your turn:';
  views.over = async (r) => {
    const won = r.result.won === 0, worst = r.debrief.rows.find((x) => x.why), small = innerWidth < 700 && innerHeight < 760 && r.take.length, rows = r.debrief.rows.slice(0, innerHeight < 346 ? 4 : small ? (r.opts.receipt ? 3 : 4) : 6), word = won ? 'Victory' : r.result.won === 1 ? 'Defeat' : 'Dead level';
    const again = el('div', { class: 'row' }, P.next2[r.mode] ? P.next2[r.mode](r, won) : [btn(won ? 'Next match' : 'New deal', () => P.play(), { class: 'go' }), btn('Same deal again', () => start(r.opts))],
      r.receipt ? btn('Save match', () => { download(utf8(JSON.stringify(r.receipt)), 'kardlings-match-' + r.receipt.sig.slice(0, 8) + '.json', 'application/json'); P.say(r.receipt.setup.data.some((id) => String(id).startsWith('own:')) ? 'Saved. It plays again wherever the card of that sheet is open, saved with its rows' : 'Saved. Drop the file on the board and it plays again, move for move'); }) : null, r.receipt && r.mode !== 'daily' ? P.challenge(r, P.boast(r)) : null, btn('Menu', () => P.show('menu')));
    const dare = r.opts.receipt ? against(r.result, r.opts.receipt) : null;
    const lanes = el('div', { class: 'lanes3' }, r.result.lanes.map((w, k) => { const l = match.board.lanes[k].power; return el('span', { class: w === 0 ? 'me' : w === 1 ? 'foe' : '' }, el('b', {}, pts(l[0])), ' v ', pts(l[1])); }));
    const fall = worst ? el('p', { class: 'fall' }, el('b', {}, infos.get(worst.id).name), ' fell ', el('b', { class: 'red' }, step(worst.ended, worst.printed).slice(1)), ' short of its ' + pts(worst.printed) + ': ' + REASON(worst, r.set)) : null;
    const table = el('ul', { class: 'rows' }, el('li', { class: 'cap' }, el('b', {}, r.debrief.rows.length > rows.length ? rows.length + ' of your ' + r.debrief.rows.length + ' cards' : 'Your cards'), el('span', { class: 'n' }, 'on the card → here')), rows.map((x) => { const i = infos.get(x.id), up = step(x.printed, x.ended), less = up.startsWith('−'); return el('li', {}, el('b', {}, i.name), el('span', { class: 'track' }, el('i', { style: 'left:' + place(x.printed) }), el('u', { style: 'left:' + place(x.ended), class: less ? 'foe' : 'me' })), el('span', { class: 'n' }, pts(x.printed) + ' → ' + pts(x.ended)), el('span', { class: 'n ' + (less ? 'red' : 'teal') }, up)); }));
    const pick = r.take.length ? el('div', {}, el('h3', {}, 'Take one'), el('div', { class: 'tiles three' }, r.take.map((id) => P.tile(id, null, async (e) => { if (!(await P.claim(id, e.currentTarget))) return; P.say(infos.get(id).name + ' is yours, signed over by the drop'); P.prepare(); })))) : null;
    const held = r.result.lanes.filter((w) => w === 0).length; return [P.head(word, (r.result.won === null ? diff(r.result.margin) + ' points' : held + ' of 3 lanes') + (r.combo ? ' · best combo ' + diff(r.combo.receipt.lift) : '')), lanes, dare, el('div', { class: pick ? 'two' : '' }, el('div', {}, fall, table), pick), again];
  };
  views.over.wide = true;
  P.next2 = {};
  /** the deal of a link, played: your result beside the one that came with it */
  const against = (mine, receipt) => { const b = better(mine, receipt.result), whose = isMe(receipt.by) ? 'your own' : 'their', say = (x) => x.lanes.filter((w) => w === 0).length + ' of 3 lanes, ' + diff(x.margin); return el('p', { class: 'dare' }, el('b', { class: b > 0 ? 'teal' : b < 0 ? 'red' : '' }, (b > 0 ? 'Better than ' : b < 0 ? 'Short of ' : 'Level with ') + whose + ' result'), ' · you ' + say(mine) + ' · ' + whose.replace(/^their$/, 'theirs') + ' ' + say(receipt.result)); };
  P.next2.dare = (r) => [btn('Try again', () => start(r.opts), { class: 'go' }), btn('Next match', () => P.play())];
  const place = (m) => Math.max(0, Math.min(100, (m - 450000) / 5000)).toFixed(1) + '%';

  // ── a card in a lane, up close ──────────────────────────────────────────────────────────────────────────────────────
  P.token = (id) => P.show('token', id);
  views.token = (id) => {
    const d = match.detail(id); if (!d) return P.close(); const row = (gone) => (r) => el('li', { class: (r.up ? 'up' : 'down') + gone }, r.say);
    return [el('div', { class: 'two card' }, art.onto(el('canvas', { width: 384, height: 560 }), id), el('div', {}, P.head(d.name, d.side ? 'your rival’s' : 'yours'), el('p', { class: 'big score' }, pts(d.gate), el('small', {}, ' of 100 on cases it never saw')),
      el('ul', { class: 'rules' }, linesOf(d.all.slice(0, d.kept)).map(row('')), linesOf(d.all.slice(d.kept)).map(row(' gone'))), legend(askOf(match.set).yes)))];
  };

  // ── anything dropped on the board: a sheet, a card, a match, a key ──────────────────────────────────────────────────
  P.pickFile = () => $('#file').click();
  P.take = async (file) => {
    if (!file || P.catch(file)) return; const name = file.name || 'file', then = async (view, x) => { await P.show(view, x); match.hush(); };   // what it said it was doing is done
    if (/\.png$/i.test(name) || file.type === 'image/png') {
      P.say('Reading the card…'); const r = await work('readPng', { bytes: new Uint8Array(await file.arrayBuffer()) }); if (!r.ok) return P.say(/PNG|chunk/.test(r.why) ? 'Refused: this picture was damaged or changed on its way here' : r.why, true);
      return then('found', r);
    }
    if (/\.json$/i.test(name)) {
      let j; try { j = JSON.parse(await file.text()); } catch { return P.say('This file is not one the game wrote', true); }
      if (j.kind === 'digi-card.wallet') { P.say('Opening your key file…'); const r = await openKeyFile(j); if (!r.ok) return P.say(r.why, true); P.moved(); await P.show(r.stays ? 'mykey' : 'cards'); return P.say('You are back: ' + count(r.cards, 'card') + ', ' + count(r.played, 'match') + ' played' + (r.refused.length ? '. ' + r.refused.length + ' refused: ' + r.refused[0] : r.stays ? '. Who played here before is kept too' : ''), r.refused.length > 0); }
      if (j.kind === 'kardlings.match.v1') { P.say('Playing that match again…'); return then('rerun', j); }
      if (j.kind === 'kardlings.run.v1' || j.kind === 'kardlings.duel.v1') { P.say('Playing it again…'); return then('replay', j); }
      return P.say('This file is not one the game wrote', true);
    }
    if (P.open === 'score' && P.scoring) return P.scoring(file);
    return P.show('sheet', { file });
  };
  /** a signed match, from its file or its link: played again here first, then open to whoever has it */
  views.rerun = async (from) => {
    const got = typeof from === 'string' ? await inside(from) : { ok: true, value: from }, receipt = got.value, r = got.ok ? await play('rerun', { receipt }) : got; P.waiting = r.sheet ? from : null;   // it waits for a card somebody has yet to send
    if (r.sheet) return [P.head('Not yet', 'one card is missing'), el('p', {}, r.why), el('div', { class: 'row' }, btn('Open the card', P.pickFile, { class: 'go' }), btn('Play', () => P.play()), btn('Menu', () => P.show('menu')))];
    if (!r.ok) return [P.head('Refused'), el('p', { class: 'big red why' }, r.why), el('div', { class: 'row' }, btn('Play', () => P.play(), { class: 'go' }), btn('Menu', () => P.show('menu')))];
    const { setup: s, acts, by } = receipt, mine = isMe(by), w = r.result.won, level = LEVEL[s.level], deal = { receipt, set: s.set, words: s.words, level: s.level, edge: s.edge };
    return [P.head(mine ? 'Your match' : 'A challenge', 'played again and checked here in ' + (r.ms / 1000).toFixed(2) + ' s'), el('p', { class: 'big word' }, (mine ? 'You ' : 'They ') + (w === 0 ? 'won' : w === 1 ? 'lost' : 'drew level'), el('small', {}, ' · ' + r.result.lanes.filter((x) => x === 0).length + ' of 3 lanes · ' + diff(r.result.margin) + ' points')),
      el('ul', { class: 'facts' }, el('li', {}, askOf(s.set).name + ', against a ' + level + ' rival'), el('li', {}, r.moves + ' moves, each made again by the same rules: the same result, to the last digit'), el('li', {}, 'Signed by key ' + by.slice(0, 8)), el('li', {}, 'Your turn: the same cards, the same draws, the same rival')),
      el('div', { class: 'row' }, btn('Play this deal', () => start({ ...deal, rival: level, teach: !E.st.play.played, mode: 'dare' }), { class: 'go' }), btn('Watch it', async () => { if ((await start({ ...deal, rival: 'Watching · ' + level, watch: acts, mode: 'watch' })) === true) P.say('Hold the board to run it faster'); }), btn('Menu', () => P.show('menu')))];
  };

  Object.assign(P, { views, nameOf, serialOf, ASKS, isMine, homeOf, lifeOf, keep, num, count, pts, diff, dailyOf });
  for (const make of [cardViews, sheetViews, modeViews, heroViews, codexViews]) Object.assign(views, make({ ...ctx, P }));

  // ── the page's own controls ─────────────────────────────────────────────────────────────────────────────────────────
  P.ready = () => {
    $('#play').onclick = once(() => P.play()); $('#menu').onclick = () => (P.open === 'menu' ? P.leave() : P.show('menu')); $('#sound').onclick = P.sound; hush();
    $$('[data-open]').forEach((b) => { b.onclick = () => P.show(b.dataset.open); }); $$('.panel .x').forEach((b) => { b.onclick = P.leave; });
    const f = $('#file'); f.onchange = () => { P.take(f.files[0]); f.value = ''; };
    const over = (on) => document.body.classList.toggle('drop', on); addEventListener('dragover', (e) => { e.preventDefault(); over(true); }); addEventListener('dragleave', (e) => { if (!e.relatedTarget) over(false); }); addEventListener('drop', (e) => { e.preventDefault(); over(false); P.take(e.dataTransfer.files[0]); });
    addEventListener('hashchange', () => P.link(location.hash));
  };
  /** where each section of the page this game replaced lives now: links to them are out in the world */
  const MOVED = Object.fromEntries(Object.entries({ how: 'what what-is-it start first faq about', proof: 'drop explorer evals paper', brochure: 'business', sheet: 'own mint', raids: 'mesh', cards: 'wallet open boot kit send fusion builds', record: 'base estate', hero: 'talk talker', campaign: 'levels' }).flatMap(([at, was]) => was.split(' ').map((w) => [w, at])));
  /** a link into the game: #card=N opens a card, any panel opens by its name, and an old address lands on what it meant */
  P.link = async (hash) => {
    const h = String(hash || '').replace('#', ''), n = /^card=(\d{1,4})$/.exec(h), at = MOVED[h] || h, sent = /^(match|guild)\b/.exec(h); if (!h) return false;
    if (sent) { if (sent[1] === 'match') P.say('Playing that match again…'); P.show(sent[1] === 'match' ? 'rerun' : 'guild', h); return false; }   // it stays in the address: a message app's own browser hands it on, and a reload finds it
    if (n) { const l = [...E.lines.values()].find((x) => x.serial === Number(n[1])); if (l) { P.show('card', l.card); return false; } }
    if (h === 'first-game') { await start({ set: 'telco', level: 'rookie', words: 'first', edge: false, mine: [], guest: null, teach: true, rival: 'Rookie', mode: 'quick' }); return true; }
    if (views[at] || $('#p-' + at)) P.show(at); return false;
  };
  return P;
}
