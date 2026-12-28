// game/cards.js — YOUR CARDS: the collection, one card up close, the forge (level, kit, fuse, skin), and the ways a card
// leaves or arrives: a picture that carries it, a gift signed over to another key, a card somebody sent you.
//
// Part of the I/O shell. Every number is a kernel's: a level (src/mind.mjs), a kit (src/campaign.mjs, src/kit.mjs), a
// fusion (src/breed.mjs), a saved card (src/card.mjs, src/carry.mjs). Every refusal shows the reason the kernel gave.
import { E, work, play, each, seeds, mine, isMine, homeOf, lifeOf, lineOf, keep, grown, skin, hand, picture, unpack, nextSerial, keepState, homeAt, wear, fielded } from './engine.js';
import { nameOf, askOf, setOfDomain, serialOf, pts, diff, num, protectedOf, ruleOwn, ASKS } from './words.js';
import { infos } from './match.js';
import { el, fill, btn, download, busy } from './dom.js';
import { verify, facts } from '../src/dossier.mjs';
import { recipesOf, MARGIN } from '../src/mind.mjs';

const THEMES = ['synthwave-v1', 'blockcraft-v1', 'lcd-v1', 'memphis-v1', 'blueprint-v1'], HANDS = 4, WAVES = 3, KEY = /^[0-9a-f]{64}$/;

export function cardViews({ P, art, sound }) {
  const V = {}, look = { set: 'all', page: 0 }, tall = () => document.body.classList.contains('tall');
  const place = (v) => { const h = homeOf(v); return h ? h.set || 'own' : 'away'; }, wordOf = (k) => (k === 'own' ? 'Your sheets' : k === 'away' ? 'Sheets elsewhere' : askOf(k).name);
  const on = (h) => ({ ...h, sheet: undefined }), gate = (id) => (infos.get(id) || P.infoOf(id)).gate || 0;
  /** your other cards on the same records as this one */
  const beside = (v) => { const h = homeOf(v), key = h && (h.set || h.own.key); return h ? mine().filter((x) => { const k = homeOf(x); return x.id !== v.id && k && (k.set || k.own.key) === key; }) : []; };

  // ── the collection ──────────────────────────────────────────────────────────────────────────────────────────────────
  V.cards = async () => {
    const all = mine(), at = new Map(all.map((v) => [v.id, place(v)])), count = {}; for (const k of at.values()) count[k] = (count[k] || 0) + 1; if (!count[look.set]) look.set = 'all';
    if (!all.length) return [P.head('Your cards', 'none yet'), el('div', { class: 'doors three' }, [['Win one', 'Take 1 of 3 after every win', () => P.play()], ['Grow one', 'Your own sheet becomes a card', () => P.show('sheet')], ['Open one', 'A card file or key file you were sent', P.pickFile]].map(([a, b, f]) => el('button', { type: 'button', class: 'door', onclick: f }, el('b', {}, a), el('span', {}, b))))];
    await P.soon(all.map((v) => v.id)); const PER = tall() ? 6 : 10, list = all.filter((v) => look.set === 'all' || at.get(v.id) === look.set).sort((a, b) => gate(b.id) - gate(a.id)), pages = Math.ceil(list.length / PER); look.page = Math.min(look.page, pages - 1);
    const chip = (k, label, n) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(look.set === k), onclick: () => { look.set = k; look.page = 0; P.again(); } }, label + ' ' + n), flip = (d) => () => { look.page += d; P.again(); };
    return [P.head('Your cards', all.length + ' held · 1,000 in the drop'), Object.keys(count).length > 1 ? el('div', { class: 'chips' }, chip('all', 'All', all.length), Object.keys(count).map((k) => chip(k, wordOf(k), count[k]))) : null,
      el('div', { class: 'tiles' }, list.slice(look.page * PER, (look.page + 1) * PER).map((v) => P.tile(v.id, (E.st.play.pins.includes(v.id) ? '★ ' : '') + (gate(v.id) ? pts(gate(v.id)) : nameOf(v.id)), () => P.show('card', v.id)))),
      el('div', { class: 'row' }, pages > 1 ? [btn('‹', flip(-1), { disabled: !look.page, 'aria-label': 'Earlier cards' }), el('span', { class: 'n' }, look.page + 1 + ' of ' + pages), btn('›', flip(1), { disabled: look.page === pages - 1, 'aria-label': 'More cards' })] : null, btn('Open a card file', P.pickFile), btn('Save key file', P.saveKey), btn('My key', () => P.show('mykey')))];
  };
  V.cards.wide = true;
  V.mykey = () => [P.head('Your key', 'what others need to give you a card'), el('p', { class: 'code' }, E.me.pub), el('ul', { class: 'facts' }, el('li', {}, 'Made in this browser. It signs every card you make, level or give'), el('li', {}, 'Kept here locked: it can sign, and no page can read it out'), el('li', {}, 'Save the key file to move your cards to another device')),
    el('div', { class: 'row' }, btn('Copy key', async () => { try { await navigator.clipboard.writeText(E.me.pub); P.say('Copied'); } catch { P.say('Select the key and copy it', true); } }, { class: 'go' }), btn('Save key file', P.saveKey), btn('Open a key file', P.pickFile))];

  // ── one card ────────────────────────────────────────────────────────────────────────────────────────────────────────
  const face = (id) => art.onto(el('canvas', { width: 384, height: 560, class: 'face', role: 'img', 'aria-label': 'The card ' + nameOf(id) }), id);
  const ruleList = (rules, most) => el('ul', { class: 'rules' }, rules.slice(0, most).map((r) => el('li', { class: r.up ? 'up' : 'down' }, r.say)), rules.length > most ? el('li', { class: 'more' }, 'and ' + (rules.length - most) + ' more') : null);
  const law = (rules) => { const hit = [...new Set(rules.map((r) => r.feat && protectedOf(r.feat)).filter(Boolean))]; return hit.length ? el('p', { class: 'law' }, 'Reads ' + hit.join(', ') + ': check you may lawfully use that before it decides about a person (Equality Act 2010)') : null; };
  V.card = async (id) => {
    const c = E.cards.get(id), v = c && c.v, line = lineOf(id); if (!c && !line) return [P.head('No such card'), el('p', {}, 'The drop has no card with that number')];
    await P.soon([id]); const i = infos.get(id) || P.infoOf(id), yours = isMine(id), home = v ? homeOf(v) : { set: setOfDomain(line.domain) }, kit = (E.st.loadouts[id] || {}).nodes || [], out = el('div', { class: 'out', role: 'status' }), a = home && home.set ? askOf(home.set) : null, f = v ? facts(v) : null, sheet = Boolean(v) && !(home && home.set);
    const note = [i.dept, line ? 'drop ' + serialOf(line.serial) : v ? 'made by ' + (v.maker === E.me.pub ? 'you' : 'key ' + v.maker.slice(0, 8)) : '', f && f.stage ? 'level ' + f.stage : '', kit.length ? 'kit of ' + kit.length : ''].filter(Boolean).join(' · ');
    const asks = a ? a.ask : home && home.sheet ? home.sheet.title + ': ' + (home.sheet.ask || 'yes or no') : 'grown on a sheet that is not here', pin = E.st.play.pins.includes(id), group = (label, ...kids) => el('div', { class: 'group' }, el('span', {}, label), kids);
    return [el('div', { class: 'two card' }, face(id), el('div', {}, P.head(i.name, note), el('p', { class: 'big' }, i.gate ? pts(i.gate) : '–', el('small', {}, i.n ? ' on ' + num(i.n) + ' cases it never saw' : home ? ' on cases it never saw' : ' its records are not in this browser')), el('p', { class: 'asks' }, asks), ruleList(i.rules, tall() ? 4 : 6), law(i.rules),
      yours ? [group('Use', home ? btn('Play it', () => playIt(id), { class: 'go' }) : null, home ? btn(pin ? 'Unpin' : 'Pin to deck', () => { const p = E.st.play; p.pins = pin ? p.pins.filter((x) => x !== id) : [...p.pins, id].slice(-5); keepState(); P.prepare(); P.again(id); }) : null, sheet ? btn('Score a sheet', () => P.show('score', id)) : null, home && home.set ? btn('Duel', () => P.show('duel', id)) : null, home && home.set ? btn('Ask it', () => P.show('ask', id)) : null),
        home ? group('Forge', btn('Level up', () => levelUp(id, out)), btn(kit.length ? 'Take kit off' : 'Kit it', () => (kit.length ? unkit(id) : kitUp(id, out))), btn('Fuse', () => P.show('fuse', id)), btn('New skin', () => reskin(id))) : null,
        group('Share', btn('Save card', () => saveCard(id, false)), sheet && home ? btn('Save with its rows', () => saveCard(id, true)) : null, btn('Give', () => P.show('give', id)), btn('Make it a hero', () => P.show('hero', id)))]
        : el('p', { class: 'note' }, 'In the drop. Win on ' + askOf(home.set).name + ' and it may be one of the three you choose from'), out))];
  };
  V.card.wide = true;
  /** a match with this card in your opening hand */
  const playIt = (P.playIt = async (id) => { const { v } = E.cards.get(id), h = homeOf(v), set = h && h.set; return P.play({ open: id, ...(set ? { set, words: 'open/' + E.me.pub.slice(0, 8) + '/' + E.st.play.played } : {}) }); });
  const changed = async (id) => { art.fresh(id); await P.inform([id]); };

  // ── the forge ───────────────────────────────────────────────────────────────────────────────────────────────────────
  const failed = (out, ...kids) => { sound.play('no'); fill(out, el('p', { class: 'red' }, ...kids)); };
  /** searches from new seeds, four at a time, until one beats the mind it would replace by 0.2, or twelve are done */
  async function levelUp(id, out) {
    const { v } = E.cards.get(id), home = homeOf(v), was = gate(id), all = recipesOf(v), t = (E.st.tries ||= {}), press = t[id] || 0, { domain } = all[press % all.length], head = id + '/' + domain, note = el('p', { class: 'wait' }, 'Searching for a better mind'); t[id] = press + 1; fill(out, note); let best = null, top = 0, need = 0, done = 0, why = '';
    const heard = (r) => { done++; const m = r.ok ? null : /found ([\d.]+).*mind’s ([\d.]+)/.exec(r.why || ''); if (r.ok) { if (!best || r.after > best.after) best = r; } else if (m) { top = Math.max(top, Math.round(m[1] * 1e6)); need = Math.round(m[2] * 1e6) + MARGIN; } else why = r.why; fill(note, 'Search ' + done + ' of ' + HANDS * WAVES + (need ? ' · best ' + pts(best ? best.after : top) + ' · a level needs ' + pts(need) : '')); };
    for (let wave = 0; wave < WAVES && !best && !why; wave++) { const from = t[head] || 0, list = seeds('kardlings/level/' + head, from + HANDS).slice(from); t[head] = from + HANDS; keepState(); await Promise.all(each('level', list.map((seed) => ({ ...on(home), cards: [lifeOf(id)], domain, seed }))).map((q) => q.then(heard))); }
    if (!best) { if (why) return failed(out, why); const kin = [...E.lines.values()].filter((l) => l.domain === domain), there = kin.filter((l) => l.gate >= need).length; return failed(out, 'Best of ' + done + ': ' + pts(top) + '. A level needs ' + pts(need) + (kin.length && !there ? ': none of the drop’s ' + kin.length + ' searches here ever got there. Kit it or fuse it instead' : (kin.length ? ': ' + there + ' of the drop’s ' + kin.length + ' searches here got there' : '') + '. Press again, the next start elsewhere')); }
    const r = await grown(id, best.receipt); if (!r.ok) return failed(out, r.why); await changed(id); sound.play('combo', 30000); P.say(nameOf(id) + ' levelled: ' + pts(was) + ' → ' + pts(gate(id)) + ', on search ' + done); P.prepare(); if (P.open === 'card') P.again(id);
  }
  /** your cards that lift this one most, each tried and measured, then signed on */
  async function kitUp(id, out) {
    const { v } = E.cards.get(id), others = beside(v).filter((x) => x.genome.organs.length === 1).sort((a, b) => gate(b.id) - gate(a.id)).slice(0, 12), was = gate(id); if (!others.length) return failed(out, 'A kit is your other cards of the same records. You hold none yet');
    const home = on(homeOf(v)), k = await busy(out, 'Trying ' + others.length + ' of your cards with it', work('kitFor', { ...home, cards: [lifeOf(id), ...others.map((x) => lifeOf(x.id))] })); if (!k.ok) return failed(out, k.why); if (!k.steps.length) return failed(out, 'None of your ' + others.length + ' other cards here makes it stronger');
    const s = await wear(id, k.nodes, (E.st.loadouts[id] || {}).tools); if (!s.ok) return failed(out, s.why); await changed(id); sound.play('combo', k.gate - k.alone); P.say('Kitted with ' + k.nodes.map(nameOf).join(' and ') + ': ' + pts(was) + ' → ' + pts(gate(id))); P.prepare(); if (P.open === 'card') P.again(id);
  }
  async function unkit(id) { await wear(id, [], E.st.loadouts[id].tools); await changed(id); P.prepare(); P.again(id); }
  async function reskin(id) { const { v } = E.cards.get(id), r = await skin(id, THEMES[(THEMES.indexOf(v.theme) + 1) % THEMES.length]); if (!r.ok) return P.say(r.why, true); art.fresh(id); sound.play('over'); P.again(id); }
  V.fuse = async (id) => {
    if (!E.cards.has(id)) return V.cards(); const { v } = E.cards.get(id), others = beside(v); await P.soon(others.map((x) => x.id)); others.sort((a, b) => gate(b.id) - gate(a.id)); const i = infos.get(id) || P.infoOf(id), out = el('div', { class: 'out', role: 'status' });
    if (!others.length) return [P.head('Fuse ' + i.name), el('p', {}, 'Fusing takes two cards of the same records. You hold one here'), el('div', { class: 'row' }, btn('Win another', () => playIt(id), { class: 'go' }), btn('Back', () => P.show('card', id)))];
    const go = async (other) => {
      const name = ('fused-' + nameOf(id) + '-' + nameOf(other)).toLowerCase().slice(0, 32), r = await busy(out, 'Crossing ' + i.name + ' with ' + nameOf(other) + ', up to 12 tries', work('fuse', { ...on(homeOf(v)), cards: [lifeOf(id), lifeOf(other)], keys: E.me, serial: nextSerial(), name }));
      if (!r.ok) return failed(out, r.why); E.st.births[r.born ? 'kept' : 'refused']++; keepState(); if (!r.born) return failed(out, 'No card: after ' + (r.tries || 12) + ' tries none beat both parents (' + r.parents.map(pts).join(' and ') + ')');
      const k = await keep(r.dossier); if (!k.ok) return failed(out, k.why); const h = homeOf(v); if (h.own) homeAt(k.id, h.own.key); await changed(k.id); sound.play('combo', 40000); P.say(nameOf(k.id) + ' beats both parents: ' + pts(r.gate) + ' over ' + r.parents.map(pts).join(' and ')); P.prepare(); P.show('card', k.id);
    };
    return [P.head('Fuse ' + i.name + ' with', 'kept only if it beats both'), el('div', { class: 'tiles' }, others.slice(0, tall() ? 6 : 10).map((x) => P.tile(x.id, infos.get(x.id).dept + ' ' + pts(gate(x.id)), () => go(x.id)))), out, el('div', { class: 'row' }, btn('Back', () => P.show('card', id)))];
  };
  V.fuse.wide = true;

  // ── a card leaves: a picture, or a gift ─────────────────────────────────────────────────────────────────────────────
  async function saveCard(id, rows) {
    const r = await picture(id, rows); if (!r.ok) return P.say(r.why, true); download(r.png, 'kardling-' + nameOf(id).toLowerCase() + '-' + id.slice(0, 6) + (rows ? '-with-rows' : '') + '.png', 'image/png'); const { v } = E.cards.get(id), h = homeOf(v);
    P.say(h && h.set ? 'Saved. The same mind regrows from this picture anywhere, offline' : rows ? 'Saved with its rows: whoever has the file has them, and can play and measure it' : 'Saved: its mind travels, not one row does. Anyone can score a sheet with it');
  }
  V.give = (id) => {
    const input = el('input', { type: 'text', class: 'in', placeholder: 'their key: 64 letters and digits', 'aria-label': 'The key of who you give it to', maxlength: '70', spellcheck: 'false', autocomplete: 'off' }), out = el('div', { class: 'out', role: 'status' });
    const go = async () => { const to = input.value.trim().toLowerCase(); if (!KEY.test(to)) return failed(out, 'A key is 64 letters and digits. They find theirs under Cards, My key'); if (to === E.me.pub) return failed(out, 'That is your own key'); const h = homeOf(E.cards.get(id).v), rows = Boolean(h && h.own) && check.checked, sent = await picture(id, rows); if (!sent.ok) return failed(out, sent.why); const r = await hand(id, to); if (!r.ok) return failed(out, r.why); const p = await picture(id, rows); if (!p.ok) return failed(out, p.why); download(p.png, 'kardling-' + nameOf(id).toLowerCase() + '-for-' + to.slice(0, 8) + '.png', 'image/png'); E.st.play.pins = E.st.play.pins.filter((x) => x !== id); keepState(); P.prepare(); P.say(nameOf(id) + ' is theirs. Send them the picture'); P.show('cards'); };
    const h = homeOf(E.cards.get(id).v), check = el('input', { type: 'checkbox', id: 'withrows' });
    return [P.head('Give ' + nameOf(id), 'signed over for good'), input, h && h.own ? el('label', { class: 'tick', for: 'withrows' }, check, ' Send its rows too, so they can play it') : null, el('div', { class: 'row' }, btn('Give it', go, { class: 'go' }), btn('Keep it', () => P.show('card', id))), out];
  };

  // ── a card arrives in a picture ─────────────────────────────────────────────────────────────────────────────────────
  V.found = async ({ dossier, note, sent }) => {
    const v = await verify(dossier); if (!v.ok) return [P.head('Refused'), el('p', { class: 'red' }, v.why)]; const id = v.id, yours = v.owner === E.me.pub, line = lineOf(id);
    if (yours) { const had = isMine(id), k = await keep(dossier); if (!k.ok) return [P.head('Refused'), el('p', { class: 'red' }, k.why)]; await unpack(id, note, sent); P.say(had ? 'You hold this card already' : nameOf(id) + ' is yours'); P.prepare(); return V.card(id); }
    E.shown.set(id, { d: dossier, v }); art.fresh(id); const set = setOfDomain(v.genome.organs[0].split(' ')[2]), plan = note && note.has ? note.note.plan : null, f = facts(v); let x = null, from = set;
    if (set) x = await work('number', { set, cards: [fielded(v)] }); else if (note && note.table) { from = note.data; const opts = { target: 'outcome', positive: 'yes', name: note.name }; await play('own', { key: from, text: note.table, opts, plan }); x = await work('number', { own: { key: from, text: note.table, opts }, plan, cards: [fielded(v)] }); }
    const c = x && x.ok ? x.cards[0] : null, rules = c ? c.rules : note && note.has ? note.note.mind.organs.flatMap((o) => o.body.rules).map((r) => ({ say: ruleOwn(r, plan), up: r.w > 0, feat: r.feat })) : [], number = c ? c.gate : note && note.has ? note.gate : 0;
    infos.set(id, { name: nameOf(id), dept: set ? P.infoOf(id).dept : note && note.has ? note.note.title : f.title, gate: number, cost: 0, hearts: rules.length, rules, guest: true, better: 0 }); art.fresh(id);
    const fight = async () => { const q = set ? { set, words: 'sent/' + id.slice(0, 8) + '/' + E.st.play.played } : {}, m = P.next(); return P.play({ ...m, ...q, rival: 'key ' + v.owner.slice(0, 8), foe: { ...fielded(v), gate: number, from } }); };
    return [el('div', { class: 'two card' }, face(id), el('div', {}, P.head(nameOf(id), 'belongs to key ' + v.owner.slice(0, 8)), el('p', { class: 'big' }, number ? pts(number) : '–', el('small', {}, c ? ' measured again here on ' + num(x.rows) + ' cases' : note && note.has ? ' as key ' + note.by.slice(0, 8) + ' signed it' : ' its records are not in this browser')), ruleList(rules, 6), law(rules),
      el('ul', { class: 'facts' }, el('li', {}, 'Every signature in its life checks, from key ' + v.maker.slice(0, 8)), line ? el('li', {}, 'drop ' + serialOf(line.serial)) : null, note && note.has && !note.table ? el('li', {}, 'It came without its rows: it can score a sheet, not fight') : null),
      el('div', { class: 'row' }, c ? btn('Fight it', fight, { class: 'go' }) : null, note && note.has ? btn('Score a sheet', () => P.show('score', { note: note.note, name: nameOf(id), gate: number }), { class: c ? '' : 'go' }) : null)))];
  };
  V.found.wide = true;
  Object.assign(P, { face, ruleList, law, failed, place, beside, saveCard, ASKS });
  return V;
}
