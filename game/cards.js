// game/cards.js — YOUR CARDS: the collection, one card up close, the forge (level, kit, fuse, skin), and the ways a card
// leaves or arrives: a picture that carries it, a gift signed over to another key, a card somebody sent you.
//
// Part of the I/O shell. Every number is a kernel's: a level (src/mind.mjs), a kit (src/campaign.mjs, src/kit.mjs), a
// fusion (src/breed.mjs), a saved card (src/card.mjs, src/carry.mjs). Every refusal shows the reason the kernel gave.
import { E, work, play, each, seeds, coming, asSigned, mine, isMine, isMe, homeOf, lifeOf, lineOf, keep, receive, grown, grownFrom, fullUp, back, dropSheet, sheetOf, skin, hand, picture, nextSerial, keepState, wear, fielded, mint, others, goOnAs, bringOver } from './engine.js';
import { nameOf, askOf, setOfDomain, deptOf, serialOf, pts, num, protectedOf, linesOf, ASKS } from './words.js';
import { infos } from './match.js';
import { el, fill, btn, download, busy, legend } from './dom.js';
import { verify, facts } from '../src/dossier.mjs';
import { recipesOf, MARGIN } from '../src/mind.mjs';

const THEMES = ['synthwave-v1', 'blockcraft-v1', 'lcd-v1', 'memphis-v1', 'blueprint-v1'], HANDS = 4, WAVES = 3, KEY = /^[0-9a-f]{64}$/;

export function cardViews({ P, art, sound, match }) {
  const V = {}, look = { set: 'all', page: 0, fuse: 0 }, tall = () => document.body.classList.contains('tall');
  const place = (v) => { const h = homeOf(v); return h ? h.set || 'own' : 'away'; }, wordOf = (k) => (k === 'own' ? 'Your sheets' : k === 'away' ? 'Sheets elsewhere' : askOf(k).name);
  const on = (h) => ({ ...h, sheet: undefined }), gate = (id) => (infos.get(id) || P.infoOf(id)).gate || 0, playing = () => match.live && !match.attract;
  /** a card changed while a match waits: that match goes on with the card it was dealt */
  const later = (id) => (playing() && match.cards[id] ? '. This match keeps the card it was dealt' : ''), wearing = (id) => ((E.st.loadouts[id] || {}).nodes || []).map((n) => (typeof n === 'string' ? n : n.card)).filter(isMine);
  /** your other cards on the same records as this one */
  const beside = (v) => { const h = homeOf(v), key = h && (h.set || h.own.key); return h ? mine().filter((x) => { const k = homeOf(x); return x.id !== v.id && k && (k.set || k.own.key) === key; }) : []; };

  /** what a level asks of a card of one department, and how many of the drop's searches there ever reached it: said before you press */
  const odds = (v, home, now) => { const at = home && home.set ? recipesOf(v) : [], kin = at.length === 1 ? [...E.lines.values()].filter((l) => l.domain === at[0].domain) : [], got = kin.filter((l) => l.gate >= now + MARGIN).length; return kin.length ? 'The next level needs ' + pts(now + MARGIN) + '. ' + (got ? got + ' of the drop’s ' + kin.length + ' cards in this department have it' : 'None of the drop’s ' + kin.length + ' cards in this department has it: kit it or fuse it') : null; };

  /** one page of a list of cards, and the buttons that turn it: two rows on a laptop or an upright phone, one on a phone lying on its side */
  const leaf = (list, key, arg) => {
    const per = tall() ? 6 : document.body.classList.contains('low') ? 8 : 12, pages = Math.ceil(list.length / per), at = (look[key] = Math.max(0, Math.min(look[key], pages - 1))), flip = (d) => () => { look[key] += d; return P.again(arg); };
    return [list.slice(at * per, (at + 1) * per), pages > 1 ? [btn('‹', flip(-1), { disabled: !at, 'aria-label': 'Earlier cards' }), el('span', { class: 'n' }, at + 1 + ' of ' + pages), btn('›', flip(1), { disabled: at === pages - 1, 'aria-label': 'More cards' })] : null];
  };

  let marked = new Set();   // the cards a match takes, asked again each time the page opens

  // ── the collection ──────────────────────────────────────────────────────────────────────────────────────────────────
  V.cards = async () => {
    const all = mine(), at = new Map(all.map((v) => [v.id, place(v)])), count = {}, away = given(); for (const k of at.values()) count[k] = (count[k] || 0) + 1; if (look.set === 'given' ? !away.length : !count[look.set]) look.set = 'all';
    if (look.set === 'given') await P.soon(away.map((v) => v.id)); if (!all.length && look.set !== 'given') return [P.head('Your cards', 'none yet'), el('div', { class: 'doors three' }, [['Win one', 'Take 1 of 3 after every win', () => P.play()], ['Grow one', 'Your own sheet becomes a card', () => P.show('sheet')], ['Open one', 'A card file or key file you were sent', P.pickFile]].map(([a, b, f]) => el('button', { type: 'button', class: 'door', onclick: f }, el('b', {}, a), el('span', {}, b))))];
    await P.soon(all.map((v) => v.id), async () => { marked = await coming(); }); const [here, turn] = leaf(all.filter((v) => look.set === 'all' || at.get(v.id) === look.set).sort((a, b) => gate(b.id) - gate(a.id)).concat(look.set === 'given' ? away : []), 'page');
    const chip = (k, label, n) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(look.set === k), onclick: () => { look.set = k; look.page = 0; return P.again(); } }, label + ' ' + n);
    return [P.head('Your cards', all.length + ' held · 1,000 in the drop'), Object.keys(count).length > 1 || away.length ? el('div', { class: 'chips' }, chip('all', 'All', all.length), Object.keys(count).map((k) => chip(k, wordOf(k), count[k])), away.length ? chip('given', 'Given away', away.length) : null) : null,
      el('div', { class: 'tiles' }, here.map((v) => look.set === 'given' ? P.tile(v.id, 'key ' + v.owner.slice(0, 8), () => P.show('give', v.id)) : P.tile(v.id, (E.st.play.pins.includes(v.id) ? '★ ' : marked.has(v.id) ? '● ' : '') + (gate(v.id) ? pts(gate(v.id)) : nameOf(v.id)), () => P.show('card', v.id), { class: E.st.play.pins.includes(v.id) || marked.has(v.id) ? 'plays' : '' }))),
      el('div', { class: 'row' }, turn, btn(T.on ? 'Stop' : 'Level all up', train, { 'aria-pressed': String(T.on) }), btn('Open a card', P.pickFile), btn('Save key file', () => P.saveKey()), btn('My key', () => P.show('mykey'))), (T.line = el('p', { class: 'note', role: 'status' }, T.on || T.at ? T.say() : '● come to matches on their business, 5 at most: pinned ★, then the strongest, 2 of a cost'))];
  };
  V.cards.wide = () => mine().length > 4;
  /** the key you play with, the file that carries you to another device, and anybody else who has played in this browser */
  V.mykey = () => {
    const spot = el('div', { class: 'out', role: 'status' }), was = others(), who = (p) => 'key ' + p.pub.slice(0, 8);
    const switched = async (words, job, say) => { const r = await busy(spot, words, job); if (!r.ok) return failed(spot, r.why); P.moved(); await P.show('cards'); return P.say(say(r)); };
    return [P.head('Your key', 'what others need to give you a card'), el('p', { class: 'code' }, E.me.pub), el('ul', { class: 'facts' }, el('li', {}, 'It signs every card you make, level or give'), el('li', {}, 'It stays in this browser, and leaves it only in the key file you save'), el('li', {}, 'That file is you on any other device: cards, kits, hero and all you have played')),
      el('div', { class: 'row' }, btn('Copy key', async () => { try { await navigator.clipboard.writeText(E.me.pub); P.say('Copied'); } catch { P.say('Select the key and copy it', true); } }, { class: 'go' }), btn('Save key file', () => P.saveKey()), E.owns.length ? btn('Save it with my sheets’ rows', () => P.saveKey(true)) : null, btn('Open a key file', P.pickFile)),
      was.slice(0, 2).map((p) => el('div', { class: 'who' }, el('p', {}, 'Also played here: ', el('b', {}, who(p)), ' · ' + P.count(p.cards, 'card') + ' · ' + P.count(p.played, 'match')),
        btn('Bring them over', () => switched('Signing their cards over to your key', bringOver(p.pub), (r) => P.count(r.cards, 'card') + ' signed over to your key' + (r.stay ? '. ' + r.stay + ' stayed with theirs' : ''))), btn('Go on as them', () => switched('Opening', goOnAs(p.pub), (r) => 'You play as ' + who(p) + ': ' + P.count(r.cards, 'card'))))), was.length > 2 ? el('p', { class: 'note' }, 'and ' + (was.length - 2) + ' more') : null, spot];
  };

  // ── one card ────────────────────────────────────────────────────────────────────────────────────────────────────────
  const face = (id) => art.onto(el('canvas', { width: 384, height: 560, class: 'face', role: 'img', 'aria-label': 'The card ' + nameOf(id) }), id);
  const ruleList = (rules, most) => { const lines = linesOf(rules), more = lines.slice(most).reduce((n, r) => n + r.at.length, 0); return el('ul', { class: 'rules' }, lines.slice(0, most).map((r) => el('li', { class: r.up ? 'up' : 'down' }, r.say)), more ? el('li', { class: 'more' }, 'and ' + more + ' more') : null); };
  const law = (rules) => { const hit = [...new Set(rules.map((r) => r.feat && protectedOf(r.feat)).filter(Boolean))]; return hit.length ? el('p', { class: 'law' }, 'Reads ' + hit.join(', ') + ': check you may lawfully use that before it decides about a person (Equality Act 2010)') : null; };
  V.card = async (id) => {
    const c = E.cards.get(id), v = c && c.v, line = lineOf(id); if (!c && !line) return [P.head('No such card'), el('p', {}, 'The drop has no card with that number')];
    await P.soon([id]); const i = infos.get(id) || P.infoOf(id), yours = isMine(id), home = v ? homeOf(v) : { set: setOfDomain(line.domain) }, kit = (E.st.loadouts[id] || {}).nodes || [], chance = !yours ? null : kit.length ? 'Shrink kit: it teaches one small card, kept only if it beats every card in it. Measured, 4 of 20 were' : odds(v, home, i.gate), out = el('div', { class: 'out', role: 'status' }, chance ? el('p', { class: 'note' }, chance) : null), a = home && home.set ? askOf(home.set) : null, f = v ? facts(v) : null, sheet = Boolean(v) && !(home && home.set);
    const note = [i.dept, line ? 'drop ' + serialOf(line.serial) : v ? 'made by ' + (isMe(v.maker) ? 'you' : 'key ' + v.maker.slice(0, 8)) : '', f && f.stage ? 'level ' + f.stage : '', kit.length ? 'kit of ' + kit.length : ''].filter(Boolean).join(' · ');
    const asks = a ? a.ask : home && home.sheet ? home.sheet.title + ': ' + (home.sheet.ask || 'yes or no') : 'Its own sheet is not here: it scores sheets, it cannot fight. Drop that sheet and it wakes', pin = E.st.play.pins.includes(id), group = (label, ...kids) => el('div', { class: 'group' }, el('span', {}, label), kids);
    return [el('div', { class: 'two card' }, face(id), el('div', {}, P.head(i.name, note), yours && E.refused.has(id) ? el('p', { class: 'red' }, 'The record refuses this card: ' + E.refused.get(id)) : null, el('p', { class: 'big score' }, i.gate ? pts(i.gate) : '–', el('small', {}, i.n ? ' of 100 on ' + num(i.n) + ' cases it never saw. A coin toss gets 50' : home ? ' of 100 on cases it never saw. A coin toss gets 50' : i.gate ? ' of 100, as ' + (isMe(i.by) ? 'you' : 'key ' + i.by.slice(0, 8)) + ' signed it' : ' its records are not in this browser')), el('p', { class: 'asks' }, asks), ruleList(i.rules, tall() ? 4 : 6), legend(a ? a.yes : (home && home.sheet && home.sheet.ask) || 'yes'), law(i.rules),
      yours ? [group('Use', home ? btn('Play it', () => playIt(id), { class: 'go' }) : null, home ? btn(pin ? 'Unpin' : 'Pin to deck', () => { const p = E.st.play; p.pins = pin ? p.pins.filter((x) => x !== id) : [...p.pins, id].slice(-5); keepState(); P.prepare(); P.again(id); }) : null, sheet ? btn('Score a sheet', () => P.show('score', id)) : null, home && home.set ? btn('Duel', () => P.show('duel', id)) : null, home && home.set ? btn('Ask it', () => P.show('ask', id)) : null),
        home ? group('Forge', btn('Level up', () => levelUp(id, out)), btn(kit.length ? 'Take kit off' : 'Kit it', () => (kit.length ? unkit(id) : kitUp(id, out))), kit.length ? btn('Shrink kit', () => shrinkKit(id, out)) : null, btn('Fuse', () => { look.fuse = 0; return P.show('fuse', id); }), btn('New skin', () => reskin(id))) : null,
        group('Share', btn('Save card', () => saveCard(id, false)), sheet && home ? btn('Save with its rows', () => saveCard(id, true)) : null, sheet && home ? btn('Forget its rows', () => P.show('forget', id)) : null, btn('Give', () => P.show('give', id)), btn('Make it a hero', () => P.show('hero', id)))]
        : el('p', { class: 'note' }, 'In the drop. Win on ' + askOf(home.set).name + ' and it may be one of the three you choose from'), out))];
  };
  V.card.wide = true;
  /** a match with this card in your opening hand */
  const playIt = (P.playIt = async (id) => { const { v } = E.cards.get(id), h = homeOf(v), set = h && h.set; return P.play({ open: id, ...(set ? { set, words: 'open/' + E.me.pub.slice(0, 8) + '/' + E.st.play.played } : {}) }); });
  /** a card was made or changed: measured, and its face painted, before a word is said about it */
  const changed = async (id) => { art.fresh(id); await Promise.all([P.inform([id]), art.ready([id], 900)]); };

  // ── the forge ───────────────────────────────────────────────────────────────────────────────────────────────────────
  /** is the player still on this card's page? What was started there may end after they have left it */
  const still = (id, view = 'card') => P.open === view && P.arg === id;
  const failed = (out, ...kids) => { sound.play('no'); fill(out, el('p', { class: 'red' }, ...kids)); };
  /** searches from new seeds, four at a time, until one beats the mind it would replace by 0.2, or that many waves are done */
  async function seek(id, waves, hear = () => {}) {
    const why = fullUp(id); if (why) return { done: 0, why }; const { v } = E.cards.get(id), home = homeOf(v), all = recipesOf(v), t = E.st.tries, press = t[id] || 0, { domain } = all[press % all.length], head = id + '/' + domain, s = { domain, best: null, top: 0, need: 0, done: 0, why: '' }; t[id] = press + 1;
    const heard = (r) => { s.done++; const m = r.ok ? null : /found ([\d.]+).*mind’s ([\d.]+)/.exec(r.why || ''); if (r.ok) { if (!s.best || r.after > s.best.after) s.best = r; } else if (m) { s.top = Math.max(s.top, Math.round(m[1] * 1e6)); s.need = Math.round(m[2] * 1e6) + MARGIN; } else s.why = r.why; hear(s); };
    for (let wave = 0; wave < waves && !s.best && !s.why; wave++) { const from = t[head] || 0, list = seeds('kardlings/level/' + head, from + HANDS).slice(from); t[head] = from + HANDS; keepState(); await Promise.all(each('level', list.map((seed) => ({ ...on(home), cards: [lifeOf(id)], domain, seed }))).map((q) => q.then(heard))); }
    await back(); return s;
  }
  async function levelUp(id, out) {
    const was = gate(id), many = recipesOf(E.cards.get(id).v).length > 1, its = (d) => (many ? deptOf(d).toLowerCase() + ' ' : ''), note = el('p', { class: 'wait' }, 'Searching for a better mind'); fill(out, note);   // a fused card levels one department at a time
    const { best, top, need, done, why, domain } = await seek(id, WAVES, (s) => fill(note, 'Search ' + s.done + ' of ' + HANDS * WAVES + (s.need ? ' · best ' + its(s.domain) + pts(s.best ? s.best.after : s.top) + ' · the next level needs ' + pts(s.need) : '')));
    if (!best) { if (why) return failed(out, why); const kin = [...E.lines.values()].filter((l) => l.domain === domain), there = kin.filter((l) => l.gate >= need).length; return failed(out, 'Best ' + (many ? its(domain) + 'mind ' : '') + 'of ' + done + ': ' + pts(top) + '. The next level needs ' + pts(need) + (kin.length && !there ? ', and none of the drop’s ' + kin.length + ' cards in this department has it. Kit it or fuse it instead' : (kin.length ? ', and ' + there + ' of the drop’s ' + kin.length + ' cards in this department have it' : '') + '. Press again: the next search starts somewhere else')); }
    const r = await grown(id, best.receipt); if (!r.ok) return failed(out, r.why); await changed(id); sound.play('combo', 30000); P.say(nameOf(id) + ' levelled: ' + pts(was) + ' → ' + pts(gate(id)) + ', on search ' + done + later(id)); P.prepare(); if (still(id)) P.again(id);
  }
  /** training: every card you hold searches for a level, one after another, for as long as you leave it on. It stands still while you play */
  const T = { on: false, done: 0, levels: 0, at: '', line: null, say: () => (T.on ? 'Levelling up ' + T.at + ' · ' : 'Stopped · ') + num(T.done) + ' searches · ' + T.levels + (T.levels === 1 ? ' level' : ' levels') + ' gained' + (T.on ? (playing() ? ' · waits while you play' : ' · leave this open, all night if you like') : '') };
  const told = () => { if (T.line && T.line.isConnected) T.line.textContent = T.say(); };
  P.training = () => (T.on ? 'training · ' + T.levels + (T.levels === 1 ? ' level' : ' levels') + ' gained' : '');
  async function train() {
    if (T.on) { T.on = false; told(); return P.again(); } Object.assign(T, { on: true, done: 0, levels: 0, at: 'your cards' }); P.again(); const me = E.me.pub;
    while (T.on && isMe(me)) {
      let ran = 0, why = 'no card of yours has its records in this browser';
      for (const { id } of mine().filter((v) => homeOf(v))) {
        while (T.on && playing()) await new Promise((go) => { setTimeout(go, 600); }); await back(); if (!T.on) break; if (!isMine(id)) continue; T.at = nameOf(id); told();
        const s = await seek(id, 1); T.done += s.done; if (s.why) { why = s.why; told(); continue; } ran++; if (s.best && isMine(id)) { const was = gate(id), r = await grown(id, s.best.receipt); if (r.ok) { T.levels++; await changed(id); sound.play('combo', 30000); P.say(nameOf(id) + ' levelled in training: ' + pts(was) + ' → ' + pts(gate(id)) + later(id)); if (!playing()) P.prepare(); if (P.open === 'cards') P.again(); } } told();
      }
      if (!ran && T.on && !playing()) { T.on = false; P.say('Nothing here can train: ' + why, true); if (P.open === 'cards') P.again(); }
    }
    T.on = false; return null;
  }
  /** the kit teaches one small card everything it knows; what the search finds is yours only if it beats every card in the kit */
  async function shrinkKit(id, out) {
    const home = homeOf(E.cards.get(id).v), team = [id, ...wearing(id)], t = E.st.tries, key = 'shrink/' + [...team].sort().join('/'), k = t[key] || 0, r = await busy(out, 'The kit teaches, a search learns: try ' + (k + 1), work('shrink', { ...on(home), cards: team.map(lifeOf), keys: E.me, k })); if (!r.ok) return failed(out, r.why); t[key] = k + 1; keepState(); const s = r.shrink;
    if (!r.genome) return failed(out, 'Not kept: the small card scores ' + pts(s.gate) + '. The best card in the kit scores ' + pts(s.best) + ', and it must beat that by 0.2. Press again for another search');
    const c = await mint(r.genome.name, r.genome.organs[0], home.own ? home.own.key : null); if (!c.ok) return failed(out, c.why); await changed(c.id); sound.play('combo', 40000); P.say(nameOf(c.id) + ' learned from the kit: ' + pts(s.gate) + ', over the ' + pts(s.best) + ' of its best teacher'); P.prepare(); return still(id) ? P.show('card', c.id) : null;
  }
  /** your cards that lift this one most, each tried and measured, then signed on */
  async function kitUp(id, out) {
    const { v } = E.cards.get(id), others = beside(v).filter((x) => x.genome.organs.length === 1).sort((a, b) => gate(b.id) - gate(a.id)).slice(0, 12), was = gate(id); if (!others.length) return failed(out, 'A kit is your other cards of the same records. You hold none yet');
    const home = on(homeOf(v)), k = await busy(out, 'Trying ' + others.length + ' of your cards with it', work('kitFor', { ...home, cards: [lifeOf(id), ...others.map((x) => lifeOf(x.id))] })); if (!k.ok) return failed(out, k.why); if (!k.steps.length) return failed(out, 'None of your ' + others.length + ' other cards here makes it stronger');
    const s = await wear(id, k.nodes, (E.st.loadouts[id] || {}).tools); if (!s.ok) return failed(out, s.why); await changed(id); sound.play('combo', k.gate - k.alone); P.say('Kitted with ' + k.nodes.map(nameOf).join(' and ') + ': ' + pts(was) + ' → ' + pts(gate(id)) + later(id)); P.prepare(); if (still(id)) P.again(id);
  }
  async function unkit(id) { await wear(id, [], E.st.loadouts[id].tools); await changed(id); P.prepare(); if (still(id)) P.again(id); }
  async function reskin(id) { const { v } = E.cards.get(id), r = await skin(id, THEMES[(THEMES.indexOf(v.theme) + 1) % THEMES.length]); if (!r.ok) return P.say(r.why, true); art.fresh(id); sound.play('over'); P.again(id); }
  V.fuse = async (id) => {
    if (!E.cards.has(id)) return V.cards(); const { v } = E.cards.get(id), others = beside(v); await P.soon(others.map((x) => x.id)); const here = recipesOf(v).map((r) => r.domain), far = (x) => Number(recipesOf(x).some((r) => !here.includes(r.domain))); others.sort((a, b) => far(b) - far(a) || gate(b.id) - gate(a.id)); const i = infos.get(id) || P.infoOf(id), out = el('div', { class: 'out', role: 'status' }), [mates, turn] = leaf(others, 'fuse', id);
    if (!others.length) return [P.head('Fuse ' + i.name), el('p', {}, 'Fusing takes two cards of the same records. You hold one here'), el('div', { class: 'row' }, btn('Win another', () => playIt(id), { class: 'go' }), btn('Back', () => P.show('card', id)))];
    const go = async (other) => {
      const both = () => [id, other].map((x) => pts(gate(x))).join(' and '), name = ('fused-' + nameOf(id) + '-' + nameOf(other)).toLowerCase().slice(0, 32), r = await busy(out, 'Crossing ' + i.name + ' with ' + nameOf(other) + ', up to 12 tries', work('fuse', { ...on(homeOf(v)), cards: [lifeOf(id), lifeOf(other)], keys: E.me, serial: nextSerial(), name }));
      if (!r.ok) return failed(out, r.why); E.st.births[r.born ? 'kept' : 'refused']++; keepState(); if (!r.born) return failed(out, 'No card: after ' + (r.tries || 12) + ' tries none beat both parents (' + both() + ')');
      const h = homeOf(v), k = await keep(r.dossier, h.own ? h.own.key : null); if (!k.ok) return failed(out, k.why); await changed(k.id); sound.play('combo', 40000); P.say(nameOf(k.id) + ' beats both parents: ' + pts(gate(k.id)) + ' over ' + both()); P.prepare(); if (still(id, 'fuse')) P.show('card', k.id);
    };
    return [P.head('Fuse ' + i.name + ' with', 'kept only if it beats both'), el('div', { class: 'tiles' }, mates.map((x) => P.tile(x.id, infos.get(x.id).dept + ' ' + pts(gate(x.id)), () => go(x.id)))), homeOf(v).set ? el('p', { class: 'note' }, 'On sealed rows, fused with another department 40 of 40 beat both parents. With its own, 12 of 26') : null, out, el('div', { class: 'row' }, turn, btn('Back', () => P.show('card', id)))];
  };
  V.fuse.wide = true;

  // ── a card leaves: a picture, or a gift ─────────────────────────────────────────────────────────────────────────────
  async function saveCard(id, rows) {
    const r = await picture(id, rows); if (!r.ok) return P.say(r.why, true); download(r.png, 'kardling-' + nameOf(id).toLowerCase() + '-' + id.slice(0, 6) + (rows ? '-with-rows' : '') + '.png', 'image/png'); const { v } = E.cards.get(id), h = homeOf(v);
    P.say(h && h.set ? 'Saved. The same mind regrows from this picture anywhere, offline' : rows ? 'Saved with its rows: whoever has the file has them, and can play and measure it' : 'Saved: its mind travels, not one row does. Anyone can score a sheet with it');
  }
  /** the rows leave this browser; the cards grown on them stay, and still score sheets */
  V.forget = (id) => {
    const h = homeOf(E.cards.get(id).v); if (!h || !h.own) return V.card(id); const { key } = h.own, s = sheetOf(key), list = grownFrom(key), rows = num(s.text.split('\n').length - 1), out = el('div', { class: 'out', role: 'status' });
    const go = async () => { const r = await busy(out, 'Writing each card’s note, then forgetting', dropSheet(key)); if (!r.ok) return failed(out, r.why); await Promise.all(list.map((v) => changed(v.id))); P.say('The ' + rows + ' rows of ' + s.title + ' are gone from this browser'); P.prepare(); return P.show('card', id); };
    return [P.head('Forget the ' + rows + ' rows of ' + s.title + '?', 'this cannot be undone here'), el('ul', { class: 'facts' }, el('li', {}, (list.length > 1 ? list.length + ' cards stay' : nameOf(id) + ' stays') + ' and can still score sheets and be saved'), el('li', {}, 'Without the rows it cannot be played, levelled, kitted or fused here'), el('li', {}, 'Save it with its rows first, and that picture brings them back')),
      el('div', { class: 'row' }, btn('Keep them', () => P.show('card', id), { class: 'go' }), btn('Save with its rows', () => saveCard(id, true)), btn('Forget them', go, { class: 'bad' })), out];
  };
  const given = () => [...E.cards.values()].map((c) => c.v).filter((v) => !isMe(v.owner)), sendOff = async (id, to, rows) => { const p = await picture(id, rows); if (p.ok) download(p.png, 'kardling-' + nameOf(id).toLowerCase() + '-for-' + to.slice(0, 8) + '.png', 'image/png'); return p; };
  V.give = (id) => {
    const { owner } = E.cards.get(id).v, sheet = (homeOf(E.cards.get(id).v) || {}).own, again = (rows) => async () => { const p = await sendOff(id, owner, rows); P.say(p.ok ? 'Saved again' : p.why, !p.ok); };
    if (!isMe(owner)) return [P.head(nameOf(id) + ' is theirs', 'signed over to key ' + owner.slice(0, 8)), el('ul', { class: 'facts' }, el('li', {}, 'Send them the picture you saved: dropped on their board, it is theirs to play'), el('li', {}, 'It opens as theirs with their key and nobody else’s')), el('div', { class: 'row' }, btn('Save the picture again', again(false), { class: 'go' }), sheet ? btn('With its rows', again(true)) : null, btn('Your cards', () => P.show('cards')))];
    const input = el('input', { type: 'text', class: 'in', placeholder: 'their key: 64 letters and digits', 'aria-label': 'The key of who you give it to', maxlength: '70', spellcheck: 'false', autocomplete: 'off' }), out = el('div', { class: 'out', role: 'status' });
    const go = async () => { const to = input.value.trim().toLowerCase(); if (!KEY.test(to)) return failed(out, 'A key is 64 letters and digits. They find theirs under Cards, My key'); if (to === E.me.pub) return failed(out, 'That is your own key'); const h = homeOf(E.cards.get(id).v), rows = Boolean(h && h.own) && check.checked, sent = await picture(id, rows); if (!sent.ok) return failed(out, sent.why); const r = await hand(id, to); if (!r.ok) return failed(out, r.why); E.st.play.pins = E.st.play.pins.filter((x) => x !== id); keepState(); P.prepare(); const p = await sendOff(id, to, rows); P.say(p.ok ? nameOf(id) + ' is theirs. Send them the picture' : p.why, !p.ok); if (still(id, 'give')) P.show('give', id); };
    const h = homeOf(E.cards.get(id).v), check = el('input', { type: 'checkbox', id: 'withrows' });
    return [P.head('Give ' + nameOf(id), 'signed over for good'), input, h && h.own ? el('label', { class: 'tick', for: 'withrows' }, check, ' Send its rows too, so they can play it') : null, el('div', { class: 'row' }, btn('Give it', go, { class: 'go' }), btn('Keep it', () => P.show('card', id))), out];
  };

  // ── a card arrives in a picture ─────────────────────────────────────────────────────────────────────────────────────
  V.found = async ({ dossier, note, sent }) => {
    const v = await verify(dossier); if (!v.ok) return [P.head('Refused'), el('p', { class: 'red' }, v.why)]; const id = v.id, yours = isMe(v.owner), line = lineOf(id), theirs = yours ? null : others().find((p) => p.keys.includes(v.owner));
    if (yours) { const had = isMine(id), k = await receive(dossier, note, sent); if (!k.ok) return [P.head('Refused'), el('p', { class: 'red' }, k.why)]; if (!isMine(id)) return [P.head(nameOf(id)), el('p', {}, 'You gave this card away: it belongs to key ' + k.v.owner.slice(0, 8))]; P.say(had ? 'You hold this card already' : nameOf(id) + ' is yours'); P.prepare(); return V.card(id); }
    E.shown.set(id, { d: dossier, v }); art.fresh(id); const set = setOfDomain(v.genome.organs[0].split(' ')[2]), plan = note && note.has ? note.note.plan : null, f = facts(v); let x = null, from = set;
    if (set) x = await work('number', { set, cards: [fielded(v)] }); else if (note && note.table) { from = note.data; const opts = { target: 'outcome', positive: 'yes', name: note.name }; await play('own', { key: from, text: note.table, opts, plan }); x = await work('number', { own: { key: from, text: note.table, opts }, plan, cards: [fielded(v)] }); }
    const c = x && x.ok ? x.cards[0] : null, { rules, gate: number } = c || asSigned(note) || { rules: [], gate: 0 };
    infos.set(id, { name: nameOf(id), dept: set ? P.infoOf(id).dept : note && note.has ? note.note.title : f.title, gate: number, cost: 0, hearts: rules.length, rules, guest: true, better: 0 }); art.fresh(id);
    const fight = async () => { const q = set ? { set, words: 'sent/' + id.slice(0, 8) + '/' + E.st.play.played } : {}, m = P.next(); return P.play({ ...m, ...q, rival: 'key ' + v.owner.slice(0, 8), foe: { ...fielded(v), gate: number, from } }); };
    return [el('div', { class: 'two card' }, face(id), el('div', {}, P.head(nameOf(id), 'belongs to key ' + v.owner.slice(0, 8)), el('p', { class: 'big' }, number ? pts(number) : '–', el('small', {}, c ? ' measured again here on ' + num(x.rows) + ' cases' : note && note.has ? ' as key ' + note.by.slice(0, 8) + ' signed it' : ' its records are not in this browser')), ruleList(rules, 6), law(rules),
      el('ul', { class: 'facts' }, el('li', {}, 'Every signature in its life checks, from key ' + v.maker.slice(0, 8)), line ? el('li', {}, 'drop ' + serialOf(line.serial)) : null, note && note.has && !note.table ? el('li', {}, 'It came without its rows: it can score a sheet, not fight') : null),
      el('div', { class: 'row' }, theirs ? btn('Go on as key ' + theirs.pub.slice(0, 8), async () => { const r = await goOnAs(theirs.pub); if (!r.ok) return P.say(r.why, true); P.moved(); return P.show('found', { dossier, note, sent }); }) : null, c && !set && P.waiting ? btn('Open the match', () => P.show('rerun', P.waiting), { class: 'go' }) : null, c ? btn('Fight it', fight, { class: !set && P.waiting ? '' : 'go' }) : null, note && note.has ? btn('Score a sheet', () => P.show('score', { note: note.note, name: nameOf(id), gate: number }), { class: c ? '' : 'go' }) : null)))];
  };
  V.found.wide = true;
  Object.assign(P, { face, ruleList, law, failed, place, beside, saveCard, ASKS });
  return V;
}
