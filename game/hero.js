// game/hero.js — YOUR HERO: one of your cards, crowned. It opens in your hand, answers from its own rules, carries apps
// that stand in for rented tools, and climbs six steps. Beside it, the record of everything you made.
//
// Part of the I/O shell: what a hero is and how far it has come is src/hero.mjs, what a card can answer src/talker.mjs,
// its missions src/learn.mjs, its apps src/gear.mjs and src/item.mjs, the box an app opens in src/sandbox.mjs, and the
// record src/earn.mjs. Memory and your own AI key live on a page of their own (talk.html), so this one talks to nobody.
import { E, work, mine, isMine, homeOf, lifeOf, keepState, crownCard, heroNow, gear, heldApps, holdApp, wear, logbook, relive } from './engine.js';
import { nameOf, askOf, pts, num } from './words.js';
import { infos } from './match.js';
import { el, fill, btn, download, busy } from './dom.js';
import { classOf, STEPS } from '../src/hero.mjs';
import { asks, reply } from '../src/talker.mjs';
import { mark, MAX_TRIES } from '../src/learn.mjs';
import { factsOf } from '../src/gear.mjs';
import { SANDBOX, askedFor, boxable } from '../src/sandbox.mjs';
import { utf8 } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';

export function heroViews({ P, sound, art }) {
  const V = {}, gate = (id) => (infos.get(id) || P.infoOf(id)).gate || 0, can = (v) => { const h = homeOf(v); return Boolean(h && h.set && classOf(h.set)); };

  // ── the hero ────────────────────────────────────────────────────────────────────────────────────────────────────────
  V.hero = async (id) => {
    if (id && isMine(id)) { if (!can(E.cards.get(id).v)) return [P.head('Not this one'), el('p', {}, 'A hero is a card of one of the drop’s businesses. A card of your own sheet has no class yet'), el('div', { class: 'row' }, btn('Back', () => P.show('card', id)))]; const had = await heroNow(); if (!had || had.card !== id) { const r = await crownCard(id, had ? had.caps : ['talk'], had ? had.budget : 0); if (!r.ok) return [P.head('Refused'), el('p', { class: 'red' }, r.why)]; sound.play('win'); P.say(nameOf(id) + ' is your hero: it opens in your hand'); P.prepare(); } }
    const h = await heroNow(); if (!h) return choose();
    await P.soon([h.card]); const l = h.level, lo = E.st.loadouts[h.card], worn = (await heldApps().catch(() => [])).filter((a) => lo && lo.tools.includes(a.v.id));
    return [el('div', { class: 'two card' }, P.face(h.card), el('div', {}, P.head(nameOf(h.card), h.cls.title), el('p', { class: 'big word' }, 'Level ' + l.level, el('small', {}, ' of ' + l.of + ' · ' + pts(gate(h.card)) + ' on cases it never saw')), el('ul', { class: 'steps' }, STEPS.map((s, k) => el('li', { class: l.lit[k] ? 'on' : '' }, s.title))), el('p', { class: 'note' }, 'Next: ' + l.next),
      el('div', { class: 'group' }, el('span', {}, 'Use'), btn('Play it', () => P.playIt(h.card), { class: 'go' }), btn('Ask it', () => P.show('ask', h.card)), btn('Train or kit', () => P.show('card', h.card))),
      el('div', { class: 'group' }, el('span', {}, 'Apps'), worn.map((a) => btn(a.v.body.app, () => P.show('app', a.v.body.app))), worn.length < 2 ? btn(worn.length ? 'One more' : 'Pick 2 apps', () => P.show('gear')) : null),
      el('div', { class: 'group' }, el('span', {}, 'More'), el('a', { class: 'b', href: 'talk.html' }, 'Memory and your own AI'), btn('Your record', () => P.show('record')), btn('Another hero', () => fill(document.querySelector('#panel .body'), choose())))))];
  };
  V.hero.wide = (id) => Boolean(id || E.heroId) || mine().length > 4;
  function choose() {
    const list = mine().filter(can), spot = el('div', { class: 'tiles' }); if (!list.length) return [P.head('Your hero'), el('p', {}, 'A hero is one of your cards. Win a match and take one'), el('div', { class: 'row' }, btn('Play', () => P.play(), { class: 'go' }))];
    P.inform(list.map((v) => v.id)).then(() => fill(spot, list.sort((a, b) => gate(b.id) - gate(a.id)).slice(0, 5).map((v) => P.tile(v.id, classOf(homeOf(v).set).title, () => P.show('hero', v.id)))));
    return [P.head('Crown a hero', 'one of your cards'), spot, el('ul', { class: 'facts' }, el('li', {}, 'It opens in your hand on its own business'), el('li', {}, 'It answers questions from its own rules'), el('li', {}, 'It carries 2 apps and climbs 6 steps'))];
  }

  // ── asking a card: answered from its own rules, or not at all ───────────────────────────────────────────────────────
  const minds = new Map();
  V.ask = async (id) => {
    const v = E.cards.has(id) && E.cards.get(id).v, home = v && homeOf(v); if (!home || !home.set) return [P.head('Ask it'), el('p', {}, 'Only a card of one of the drop’s businesses has words to answer with. A card of your own sheet scores sheets instead')];
    const key = id + '@' + v.head, got = minds.get(key) || (await work('talk', { set: home.set, cards: [lifeOf(id)] })); if (!got.ok) return [P.head('Ask it'), el('p', { class: 'red' }, got.why)]; minds.set(key, got); const { ctx } = got, talks = (E.st.talks ||= {}), a = askOf(home.set);
    const box = el('input', { type: 'text', class: 'in', placeholder: a.ask, 'aria-label': 'Your question', maxlength: '1000', autocomplete: 'off' }), said = el('div', { class: 'said', role: 'status' }), learnt = el('div', {}), chips = el('div', { class: 'chips' }, asks(ctx).map((q) => el('button', { type: 'button', class: 'chip', onclick: () => put(q) }, q)));
    const marks = () => { const m = mark(talks[id] || [], ctx), n = m.filter((x) => x.passed).length, next = m.find((x) => !x.passed); fill(learnt, el('ul', { class: 'steps ten' }, m.map((x, k) => el('li', { class: x.passed ? 'on' : '', title: x.title }, String(k + 1)))), el('p', { class: 'note' }, next ? 'Mission ' + (m.indexOf(next) + 1) + ': ' + next.how : 'All ' + n + ' missions passed')); };
    const put = (q) => { box.value = q; const r = reply(q, ctx), ok = r.verdict === 'VERIFIED'; talks[id] = [...(talks[id] || []), q].slice(-MAX_TRIES); if (ok) { const all = (E.st.heroActs ||= {}), x = (all[id] ||= { asked: 0, keyed: 0 }); x.asked++; } keepState(); sound.play(ok ? 'keep' : 'no', 0.7); fill(said, el('p', { class: ok ? '' : 'red' }, r.text), el('p', { class: 'note' }, ok ? 'From its ' + ctx.mind.organs.reduce((n, o) => n + (o.state === 'live' ? o.body.rules.length : 0), 0) + ' rules. Ask again and the answer is the same, word for word' : 'It says so rather than guess')); marks(); };
    box.onkeydown = (e) => { if (e.key === 'Enter' && box.value.trim()) put(box.value.trim()); }; marks();
    return [P.head('Ask ' + nameOf(id), 'no AI service, no key'), chips, el('div', { class: 'row' }, box, btn('Ask', () => box.value.trim() && put(box.value.trim()), { class: 'go' })), said, learnt, el('div', { class: 'row' }, btn('Back', () => P.show('card', id)))];
  };
  V.ask.wide = true;

  // ── apps a hero carries ─────────────────────────────────────────────────────────────────────────────────────────────
  const KINDS = [['AI you own', 'AI'], ['CRM and sales', 'Sales'], ['Accounting and tax', 'Accounts'], ['Legal', 'Legal'], ['Health and care', 'Health'], ['Insurance, mortgages and advice', 'Finance'], ['HR and recruitment', 'People'], ['Property and trades', 'Trades'], ['Office, notes and design', 'Office'], ['Files, identity and security', 'Security'], ['Bookings, forms and marketing', 'Bookings']]; let kind = KINDS[0][0];
  function picture(c) { const cv = el('canvas', { width: 192, height: 280 }), f = factsOf(c); if (f.ok) work('face', { facts: f.facts, theme: 'blockcraft-v1' }).then((r) => { if (r.ok) cv.getContext('2d').putImageData(new ImageData(r.px, 192, 280), 0, 0); }); return cv; }
  V.gear = async (k) => {
    if (k) kind = k; let g; try { g = await gear(); } catch (e) { return [P.head('Apps'), el('p', { class: 'red' }, String(e.message || e))]; } const list = g.cards.filter((c) => c.category === kind);
    return [P.head('Apps for your hero', g.cards.length + ' of them, 2 at a time'), el('div', { class: 'chips' }, KINDS.map(([name, short]) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(name === kind), onclick: () => P.show('gear', name) }, short))),
      el('div', { class: 'tiles' }, list.slice(0, 10).map((c) => el('button', { type: 'button', class: 'tile', 'aria-label': c.title + ': in place of ' + c.said, onclick: () => P.show('app', c.name) }, picture(c)))), el('p', { class: 'note' }, 'Each does the job of a rented tool, runs in your browser and passed its own tests on GitHub'), el('div', { class: 'row' }, btn('Hero', () => P.show('hero')))];
  };
  V.gear.wide = true;
  V.app = async (name) => {
    const g = await gear(), c = g.cards.find((x) => x.name === name), a = g.apps.get(name), h = await heroNow(), lo = h && E.st.loadouts[h.card], held = await heldApps(), it = held.find((x) => x.v.body.app === name), on = Boolean(it && lo && lo.tools.includes(it.v.id)), worn = lo ? lo.tools : [], nodes = lo ? lo.nodes.map((n) => n.card) : []; if (!c || !a) return [P.head('No such app')];
    const carry = async () => { const r = await holdApp(name); if (!r.ok) return P.say(r.why, true); const w = await wear(h.card, nodes, [...worn, r.id].slice(-2)); if (!w.ok) return P.say(w.why, true); sound.play('land', 0.8); P.say(c.title.toLowerCase() + ' is in your hero’s kit'); return P.show('hero'); }, off = async () => { const w = await wear(h.card, nodes, worn.filter((x) => x !== it.v.id)); if (!w.ok) return P.say(w.why, true); return P.show('hero'); };
    return [el('div', { class: 'two card' }, el('div', { class: 'face' }, picture(c)), el('div', {}, P.head(name, c.category), el('p', { class: 'big teal word' }, 'In place of ' + c.said), el('ul', { class: 'facts' }, el('li', {}, 'Runs in your browser: no account, no server'), el('li', {}, 'Its own tests passed on GitHub at commit ' + a.sha.slice(0, 7) + ' ', el('a', { href: a.run, target: '_blank', rel: 'noopener' }, 'see the run')), el('li', {}, 'It never moves a score: a card wins on its mind')),
      el('div', { class: 'row' }, h ? btn(on ? 'Take it off' : 'Carry it', on ? off : carry, { class: 'go' }) : btn('Crown a hero first', () => P.show('hero'), { class: 'go' }), btn('Open in a box', () => P.show('box', name)), el('a', { class: 'b', href: a.page, target: '_blank', rel: 'noopener' }, 'Open in a tab')), el('div', { class: 'row' }, btn('All apps', () => P.show('gear', c.category)))))];
  };
  V.app.wide = true;
  V.box = async (name) => {
    const { apps } = await gear(), a = apps.get(name), page = a.page; if (!boxable(page, location.href)) return [P.head(name), el('p', {}, 'Its page is on another address, so it opens in a tab of its own'), el('div', { class: 'row' }, el('a', { class: 'b go', href: page, target: '_blank', rel: 'noopener' }, 'Open it'), btn('Back', () => P.show('app', name)))];
    const html = await fetch(page).then((r) => (r.ok ? r.text() : '')).catch(() => ''), q = askedFor(html); return [P.head(name, 'in a box: it cannot reach your cards'), el('iframe', { class: 'boxed', sandbox: SANDBOX.join(' '), title: name, src: page }), el('p', { class: 'note' }, 'It asks for ' + q.network + ', ' + q.frames), el('div', { class: 'row' }, btn('Close it', () => P.show('app', name)))];
  };
  V.box.wide = true;

  // ── the record ──────────────────────────────────────────────────────────────────────────────────────────────────────
  /** what is on it already is there at once. What is new goes through its own check behind the page, and is counted in when it holds */
  V.record = () => {
    const spot = el('div', { class: 'out', role: 'status' }), list = el('ul', { class: 'facts big' }), red = (why) => el('p', { class: 'red' }, why), none = 'Nothing on it yet', filed = logbook().catch((e) => ({ ok: false, why: String(e.message || e) }));
    const told = () => { const l = E.st.record, n = (f) => (l ? num(l.log.filter((x) => f(x.entry)).length) : '–'); fill(list, [[n(() => true), ' entries, each through its own check'], [n((e) => e.by === E.me.pub), ' things you made: cards and apps, signed by you'], [n((e) => e.type === 'value'), ' measured shares: what each card brought to a party']].map(([b, say]) => el('li', {}, el('b', {}, b), say))); return Boolean(l); };
    if (told()) filed.then(told); else busy(spot, 'Putting what you hold through its checks', filed).then((r) => fill(spot, told() ? null : red(r.why || none)));
    const again = async () => { const x = await busy(spot, 'Every signature and every gate again', filed.then(() => (E.st.record ? relive() : { ok: false, why: none }))); fill(spot, x.ok && x.same ? el('p', { class: 'teal' }, 'Replayed from nothing in ' + num(x.ms) + ' ms: all ' + x.n + ' entries hold') : red(x.why || 'It replays to another end')); };
    return [P.head('Your record', 'signed, and replayable by anyone'), list, spot, el('div', { class: 'row' }, btn('Replay it', again, { class: 'go' }), btn('Save it', async () => { await filed; if (!E.st.record) return P.say(none, true); return download(utf8(JSON.stringify(E.st.record)), 'kardlings-record-' + E.me.pub.slice(0, 8) + '.json', 'application/json'); }), btn('Hero', () => P.show('hero')))];
  };
  return V;
}
