// game/work.js — THE SLOW WORK, OFF THE BOARD: painting faces, measuring builds, growing, levelling, fusing, raids and
// duels, each by the same mutation-gated kernel the tests judge. Two or three of these run at once (game/engine.js).
//
// The I/O shell: it fetches, checks the cards it is handed (each is verified here before anything is measured) and
// passes the kernels' own answers back. The key that signs a strike, a duel or a fusion comes with the job and is not kept.
import { SETS, openSet, ownGround, viewOf, digest } from '../src/data.mjs';
import { organOf, searchOf, fixedOf, GROW, level, mindOf, rerun as rerunLevel, scoreRow, answer, caseAt } from '../src/mind.mjs';
import { verify, facts, issue, give } from '../src/dossier.mjs';
import { replay as replayLog, record, empty } from '../src/registry.mjs';
import { checkDrop, decoderHash, themeOf, demoMaker } from '../src/drop.mjs';
import { recipeOf, measure } from '../src/build.mjs';
import { appsOf, verifyItem } from '../src/item.mjs';
import { begin, releaseOfDrop, releaseOfCard, releaseOfItem, valuesOfClear, jobOf, gateFor, add } from '../src/earn.mjs';
import { replay as replayRecord } from '../vendor/kcc-mesh/contrib.mjs';
import { canonical } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';
import { shrink, checkShrink, studentOf } from '../src/shrink.mjs';
import { breed, birthCheck } from '../src/breed.mjs';
import { equip, kitChallenge, kitAccept, kitDuel, kitRerun } from '../src/kit.mjs';
import { challenge, accept, duel, rerun as rerunDuel } from '../src/arena.mjs';
import { strike, strikeSeed, check as checkStrike, partyStrike, partyOf, checkClear, BAR } from '../src/raid.mjs';
import { consent } from '../src/mesh.mjs';
import { cardOf, readCard } from '../src/card.mjs';
import { bracketOf, playOut } from '../src/tournament.mjs';
import { readSheet, drawRows, questionsOf, sayQuestion, planOf, tableOf, scoreSheet, OUTCOME } from '../src/sheet.mjs';
import { scaleOf, signNote, withNote, checkNote, noteOf } from '../src/carry.mjs';
import { embed, read as chunks } from '../vendor/fallkard-forge/card.mjs';
import { autoKit } from '../src/campaign.mjs';
import { mindsOf, numberOf } from '../src/table.mjs';
import { together } from '../src/run.mjs';
import { vocabOf } from '../src/talker.mjs';
import { germinate } from '../vendor/dex-frontier/vendor/living-seed/vendor/seed-library/seedlib.mjs';
import { cutHere } from './letters.js';
import { ruleOf, ruleOwn, SPARE } from './words.js';
import { bookOf } from '../src/book.mjs';
import { toCode, fromCode } from '../src/link.mjs';
import { paintArt, spriteOf, checkFacts, THEMES, RAR, PIXEL } from '../vendor/pixelwhisperer/kards/kardart.mjs';
import { paintBack } from '../vendor/pixelwhisperer/kards/back.mjs';
import { buildSigil, comboName } from '../vendor/pixelwhisperer/kards/build.mjs';
import { bossSprite, paintChapter } from '../vendor/pixelwhisperer/kards/raid.mjs';
import { generate } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/keys.mjs';
import { sha256Hex } from '../vendor/dex-frontier/vendor/living-seed/vendor/seed-library/sha256.mjs';
import { json, bytesOf } from './files.js';

const no = (why) => ({ ok: false, why });
const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make().catch((e) => { kept.delete(key); throw e; })); return kept.get(key); };

/** a business by its name, or an own table by the text its owner dropped: { set } | { own: { text, opts } } */
const groundOf = (m) => (m.own ? once('own:' + m.own.key, async () => { if (!m.own.text) throw new Error('that sheet is not open in this worker'); const g = ownGround(m.own.text, m.own.opts); if (!g.ok) throw new Error(g.why); return g; })
  : once('set:' + m.set, async () => { const files = {}; for (const f of Object.keys(SETS[m.set].files)) files[f] = await bytesOf('data/' + f); const g = await openSet(m.set, files); if (!g.ok) throw new Error(g.why); return g; }));
/** every card that arrives is checked here first */
async function checked(list) {
  const out = [];
  for (const d of list) { const v = await verify(d); if (!v.ok) throw new Error('a card does not check: ' + v.why); out.push(v); }
  return out;
}
/** the drop's own cards by id, as the published log holds them */
const genesis = () => once('log', async () => new Map((await json('drop/log.json')).map((e) => [e.card, { v: 1, genome: e.genome, events: e.events }])));
const dossiers = async (m) => { const log = await genesis(); return checked(m.cards.map((c) => (typeof c === 'string' ? log.get(c) : c))); };

const rgba = (px, n) => { const o = new Uint8ClampedArray(n * 4); for (let i = 0, j = 0; j < o.length; i += 3, j += 4) { o[j] = px[i]; o[j + 1] = px[i + 1]; o[j + 2] = px[i + 2]; o[j + 3] = 255; } return o; };
const LW = 192, LH = 280, WX = 8, WY = 24, WW = 176, WH = 152;
/** the art window with nobody in it: the theme's own scene, drawn round an empty creature, so the board can move the two apart */
function scenery(f, theme) {
  const c = checkFacts(f), sp = spriteOf(f.id), th = THEMES[theme], cv = PIXEL.newCanvas(), look = th.look ? th.look(c.f, th) : { ui: th.ui, p: RAR[c.f.ri], body: th.body, acc: th.acc };
  th.scene(cv, c.f, { ...sp, v: new Uint8Array(sp.v.length) }, look);
  return (x, y) => cv.d[(y + WY + PIXEL.PAD) * cv.cw + PIXEL.PAD + x + WX];
}
function face({ facts: f, theme }) {
  const p = paintArt(f, theme, LW, LH);
  if (!p.ok) return p;
  const px = rgba(p.px, LW * LH), back = new Uint8ClampedArray(WW * WH * 4), far = scenery(f, theme);
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    const q = far(x, y), o = (y * WW + x) * 4, i = ((y + WY) * LW + x + WX) * 4;
    back[o] = q >> 16; back[o + 1] = (q >> 8) & 255; back[o + 2] = q & 255;
    back[o + 3] = Math.abs(px[i] - back[o]) + Math.abs(px[i + 1] - back[o + 1]) + Math.abs(px[i + 2] - back[o + 2]) > 6 ? 255 : 0;   // where the creature stands
  }
  return { px, back, w: LW, h: LH, bw: WW, bh: WH };
}

// ── the apps a hero can carry, from the estate's own records of them ────────────────────────────────────────────────────
const apps = () => once('apps', async () => appsOf(await json('vendor/mint-an-app/catalogue-data.json'), await json('vendor/mint-an-app/mint-data.json')));
const itemsOf = async (list) => { const a = list && list.length ? await apps() : null, out = []; for (const it of list || []) { const v = await verifyItem(it, a); if (!v.ok) throw new Error('an app does not check: ' + v.why); out.push(v); } return out; };
/** what the record's gates read: the drop, and every card, app and party strike they are asked about */
const gates = async (m, clears) => { const items = new Map(), genomes = new Map(m.cards.map((d, k) => ['digi:' + m.ids[k], d.genome])); for (const [k, v] of (await itemsOf(m.items)).entries()) items.set('item:' + v.id, m.items[k]); return gateFor({ manifest: await once('man', () => json('drop/manifest.json')), genomes, items, apps: await apps(), clears }); };

// ── a spreadsheet as its owner saved it: read once, kept in this worker while they choose what to ask it ───────────────
const sheets = new Map();
function sheetOf(m) {
  if (!sheets.has(m.key)) { const r = readSheet(m.text); if (!r.ok) throw new Error(r.why); sheets.clear(); sheets.set(m.key, { head: r.head, all: r.rows.length, rows: drawRows(r.rows) }); }
  return sheets.get(m.key);
}

const ops = {
  /** an Excel file as the text of the table in it */
  async book(m) { const r = await bookOf(m.bytes); return r.ok ? { text: r.text, sheet: r.sheet } : r; },
  /** a dropped sheet: its size, and the questions it can answer with the best guess first */
  sheet(m) { const s = sheetOf(m), qs = questionsOf(s.head, s.rows); return { rows: s.all, used: s.rows.length, columns: s.head.length, questions: qs.map((q) => ({ q, say: sayQuestion(q) })) }; },
  /** one question put to it: the measurements a mind will read, and the table they make */
  plan(m) {
    const s = sheetOf(m), p = planOf(s.head, s.rows, m.question); if (!p.ok) return p;
    const text = tableOf(p, s.head, s.rows), opts = { target: OUTCOME, positive: 'yes', name: m.name }, g = ownGround(text, opts); if (!g.ok) return g;
    const { ds } = g; return { plan: p, text, opts, ground: g.id, all: s.all, used: s.rows.length, grown: ds.fitRows.length, judged: ds.gateRows.length, sealed: ds.testRows.length, yes: ds.gateRows.reduce((n, i) => n + ds.y[i], 0) };
  },
  /** score a new sheet with the mind written in a card's note → the same sheet with a rank, a call and its reasons on every row */
  score(m) { const r = readSheet(m.text), said = (x) => { const s = ruleOwn(x, m.note.plan); return s.startsWith(SPARE) ? null : s; }; if (!r.ok) return r; const s = scoreSheet(m.note.plan, m.note.mind, m.note.scale, r.head, r.rows, said); return s.ok ? { csv: s.csv, yes: s.yes, n: s.rows.length } : s; },
  /** a card's own note, written from the sheet it grew on: its mind, how a sheet is read for it, the scale it ranks on */
  async note(m) {
    const g = await groundOf(m), [v] = await dossiers(m), x = mindOf(v, g), live = x.organs.filter((o) => o.state === 'live'); if (!live.length) return no('no mind of this card is live on this sheet');
    return { it: { card: v.id, data: g.id, gate: numberOf(live, g), name: g.ds.name, note: { title: m.title, plan: m.plan, mind: { organs: live.map((o) => ({ domain: o.domain, state: o.state, body: o.body })), coupling: x.coupling, threshold: x.threshold }, scale: scaleOf(g.ds.gateRows.map((i) => scoreRow(x, g, i))) } } };
  },
  /** what the table will print on a card: its measured number, a heart for every rule, and the rules in words */
  async number(m) {
    const g = await groundOf(m), voc = m.own ? null : vocabOf(await once('vocab', () => json('data/vocab.json')), m.set);
    return { rows: g.ds.gateRows.length, cards: m.cards.map((c) => { const organs = mindsOf(c, g), rules = organs.flatMap((o) => o.body.rules).sort((a, b) => Math.abs(b.w) - Math.abs(a.w)); return { id: c.id, gate: numberOf(organs, g), hearts: rules.length, depts: organs.map((o) => o.domain), rules: rules.map((r) => ({ say: m.own ? ruleOwn(r, m.plan) : ruleOf(r, voc), up: r.w > 0, ...r })) }; }) };
  },
  /** the cards of yours that lift one card most, each tried and measured (src/campaign.mjs autoKit) */
  async kitFor(m) { const g = await groundOf(m), [v, ...others] = await dossiers(m), r = autoKit(v, others, g); return r.ok ? { nodes: r.nodes, alone: r.alone, gate: r.gate, steps: r.steps } : r; },
  async equip(m) { const [v, ...nodes] = await dossiers(m); return equip(m.keys, v, nodes, await itemsOf(m.items)); },
  /** what a talk with a card reads: its mind, its business's own words, and the records its rules may name */
  async talk(m) { const g = await groundOf(m), [v] = await dossiers(m), x = mindOf(v, g), voc = vocabOf(await once('vocab', () => json('data/vocab.json')), m.set); return x.gate === null ? no('no mind of this card is live here') : { ctx: { mind: x, voc, features: g.ds.features, gate: numberOf(x.organs.filter((o) => o.state === 'live'), g), rows: g.ds.gateRows.length } }; },
  /** one held-out case read by one card, rule by rule: what counted, the score, the call it makes, and what happened */
  async trace(m) {
    const g = await groundOf(m), [v] = await dossiers(m), x = mindOf(v, g), i = g.ds.gateRows[m.n % g.ds.gateRows.length], voc = vocabOf(await once('vocab', () => json('data/vocab.json')), m.set), a = answer(x, caseAt(g, i)), same = (r) => a.fired.some((f) => f.feat === r.feat && f.op === r.op && f.v === r.v), all = g.ds.gateRows.map((k) => scoreRow(x, g, k));
    return { rules: x.organs.filter((o) => o.state === 'live').flatMap((o) => o.body.rules).sort((p, q) => Math.abs(q.w) - Math.abs(p.w)).map((r) => ({ ...r, say: ruleOf(r, voc), on: same(r) })), score: a.score, call: a.label === 1, was: g.ds.y[i] === 1, below: all.filter((s) => s < a.score).length, of: all.length };
  },
  /** the record of what you made and what your parties measured, brought up to date: every entry through its own gate */
  async ledger(m) {
    const man = await once('man', () => json('drop/manifest.json')), line = (id) => (man.first.card === id ? { ...man.first, serial: 1 } : man.cards.find((c) => c.card === id)); let l = m.ledger; if (!l) { const b = await begin(); if (!b.ok) return b; l = b.ledger; }
    const drops = new Set(), want = (id) => { if (line(id) && !l.assets['digi:' + id]) drops.add(id); }, vs = await dossiers(m), made = vs.map((v, k) => ({ v, d: m.cards[k] })).filter((x) => x.v.maker === m.keys.pub), clears = new Map(), values = [], front = [];
    for (const v of vs) if (v.maker === man.maker) want(v.id); for (const x of made) x.v.genome.parents.forEach(want);
    for (const c of m.clears) {
      const h = sha256Hex(canonical(c)), job = jobOf(c.set, h); if (Object.keys(l.values).some((k) => k.endsWith('|' + job))) continue; const g = await groundOf({ set: c.set }), list = [];
      for (const v of vs) { const x = await consent(m.keys, v, partyOf(c.set)); if (x.ok) list.push({ v, consent: x.consent }); } const boss = m.bosses.find((b) => b.set === c.set), team = m.parties[h] || c.members.map((x) => x.card), field = team.map((id) => list.find((x) => x.v.id === id)).filter(Boolean);
      if (!boss || !(await checkClear(c, boss, field, g)).ok) continue; clears.set(h, c); c.members.forEach((x) => want(x.card)); values.push(...(await valuesOfClear(c, m.at)).entries);
    }
    for (const id of drops) front.push((await releaseOfDrop(line(id))).entry);
    for (const x of made.sort((a, b) => a.v.generation - b.v.generation)) { const r = await releaseOfCard(m.keys, x.d.genome, m.at); if (r.ok) front.push(r.entry); }
    for (const it of m.items) { const r = await releaseOfItem(m.keys, it, await apps(), m.at); if (r.ok) front.push(r.entry); }
    const r = await add(l, [...front, ...values], await gates(m, clears)); return { ledger: r.ledger, added: r.added, refused: r.refused, proved: [...clears.keys()] };
  },
  /** the record replayed from nothing: every signature and every gate again */
  async relive(m) { const clears = new Map(m.clears.map((c) => [sha256Hex(canonical(c)), c])), t0 = performance.now(), r = await replayRecord(m.ledger.log, { gate: await gates(m, clears) }); return r.ok ? { same: r.ledger.head === m.ledger.head, n: m.ledger.log.length, ms: Math.round(performance.now() - t0) } : r; },
  /** replay the drop and every public give from nothing: each seal and signature, with the decoder the page itself runs */
  async drop() {
    const [man, log, pub] = await Promise.all([json('drop/manifest.json'), json('drop/log.json'), json('registry/log.json').catch(() => [])]), files = {}, t0 = performance.now();
    await Promise.all(Object.keys(man.decoder.files).map(async (p) => { files[p] = await digest(await bytesOf('decoder/v1/' + p)); }));
    const decoder = decoderHash(files), glog = log.slice(0, man.first.receipt.cards);
    const r = await replayLog([...log, ...pub], { rerun: async (receipt, v, k, d) => (receipt.kind === 'drop' ? checkDrop(receipt, { decoder, log: glog, maker: man.maker }) : rerunLevel(receipt, v, k, d, { ground: await groundOf({ set: v.genome.organs[0].split(' ')[2].split('-')[0] }) })) });
    return r.ok ? { reg: r.reg, ms: Math.round(performance.now() - t0), n: log.length, decoder, whole: decoder === man.decoder.hash } : r;
  },
  face,
  /** a sheet of the board's letters */
  letters: cutHere,
  back({ maker, theme }) { const p = paintBack({ serial: null, maker }, theme, LW, LH); return p.ok ? { px: rgba(p.px, LW * LH), w: LW, h: LH } : p; },
  boss({ key, scale }) { return bossSprite(key, scale); },
  /** a world boss: the crest of its business, cut from the painter's own chapter, where it stands alone under its sky */
  crest({ set, fallen }) {
    const K = 3, S = 78 * K, p = paintChapter({ n: 1, set, raids: [], world: { best: 0, bar: 1, fallen } }, 'synthwave-v1', 240 * K, 160 * K); if (!p.ok) return p;
    const px = new Uint8ClampedArray(S * S * 4).fill(255); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let c = 0; c < 3; c++) px[(y * S + x) * 4 + c] = p.px[((y + 33 * K) * 240 * K + x + 81 * K) * 3 + c];
    return { ok: true, w: S, h: S, px };
  },
  sigil({ kind, set, parts }) {
    const x = { job: { set, bar: 0 }, kind, parts: parts.map((id, k) => ({ id, role: kind === 'kit' ? (k ? 'node' : 'lead') : kind === 'fusion' ? 'parent' : 'member' })) }, s = buildSigil(x), n = comboName({ ...x });
    return s.ok ? { cells: s.cells, colors: s.colors, name: n.ok ? n.name : '' } : s;
  },
  /** what cards are worth together on every held-out case of a business: src/build.mjs measure, out of fold */
  async measure(m) {
    const g = await groundOf(m), vs = await dossiers(m), b = recipeOf(vs, g);
    if (!b.ok) return b;
    const r = measure(b.build, vs, g);
    if (!r.ok) return r;
    const parts = r.receipt.parts.filter((p) => p.joined).map((p) => p.card), art = parts.length > 1 ? ops.sigil({ kind: 'party', set: g.set === 'own' ? 'custom' : g.set, parts }) : null;
    return { build: b.build, receipt: r.receipt, sigil: art && art.cells ? art : null };
  },
  /** grow a mind on a table: the search's own dice, at the size asked for */
  async grow(m) {
    const g = await groundOf(m), domain = m.domain || g.ds.name, t0 = performance.now(), o = organOf(searchOf(domain, m.seed, m.grow), viewOf(g, domain), m.bar);
    return o.ok ? { fixed: o.fixed, gate: o.gate, state: o.state, rules: o.body.rules, ms: Math.round(performance.now() - t0) } : o;
  },
  /** a level's receipt re-run: the mind it names, expressed on its records again */
  async recheck(m) { return rerunLevel(m.receipt, await verify(m.dossier), m.k, m.dossier, { ground: await groundOf(m) }); },
  async level(m) { const g = await groundOf(m), [v] = await dossiers(m); return level(v, g, { domain: m.domain, seed: m.seed }); },
  async fuse(m) {
    const g = await groundOf(m), [a, b] = await dossiers(m), r = await breed(a, b, g, m.keys, { seed: 1 + a.receipts.length + b.receipts.length, name: m.name });
    if (!r.born) return { born: false, why: r.why, tries: r.tries, parents: [mindOf(a, g).gate, mindOf(b, g).gate] };
    const c = await issue(r.genome, m.keys, { serial: m.serial, to: m.keys.pub, theme: themeOf(m.serial), generation: Math.max(a.generation, b.generation) + 1 }), v = await verify(c.dossier);
    return { born: true, dossier: c.dossier, gate: r.gate, parents: r.parents, tries: r.tries, check: birthCheck(v, a, b, g) };
  },
  /** a kit teaches one small card its answers. What the search finds is a card only if it beats the best card in the kit */
  async shrink(m) {
    const g = await groundOf(m), vs = await dossiers(m), b = recipeOf(vs, g); if (!b.ok) return b;
    const r = await shrink(m.keys, b.build, vs, g, { k: m.k }); if (!r.ok) return r;
    const c = await checkShrink(r.shrink, b.build, vs, g); if (!c.ok) return c;
    const s = r.shrink.kept ? studentOf(r.shrink) : null; return s && !s.ok ? s : { shrink: r.shrink, genome: s && s.genome };
  },
  /** a signed duel on 64 held-out cases; the other card is handed, for this duel only, to a key made for it here */
  async duel(m) {
    const g = await groundOf(m), rival = await generate(), log = await genesis(), maker = await demoMaker(), b = await give(log.get(m.rival), maker, rival.pub);
    if (!b.ok) return b;
    const [vA, vB, ...nodes] = await dossiers({ cards: [m.card, b.dossier, ...(m.nodes || [])] }), nonce = 'd-' + sha256Hex(m.words).slice(0, 24);
    if (nodes.length) {
      const lo = await equip(m.keys, vA, nodes); if (!lo.ok) return lo;
      const ch = await kitChallenge(m.keys, vA, lo.loadout, nonce); if (!ch.ok) return ch;
      const ac = await kitAccept(rival, vB, null, ch.challenge); if (!ac.ok) return ac;
      const d = await kitDuel({ v: vA, loadout: lo.loadout, nodes }, { v: vB, nodes: [] }, g, { challenge: ch.challenge, accept: ac.accept });
      return d.ok ? { receipt: d.receipt, signed: { challenge: ch.challenge, accept: ac.accept }, scores: d.scores, y: d.y, kitted: true, cards: [m.card, b.dossier, ...m.nodes], loadout: lo.loadout } : d;
    }
    const ch = await challenge(m.keys, vA, nonce); if (!ch.ok) return ch;
    const ac = await accept(rival, vB, ch.challenge); if (!ac.ok) return ac;
    const d = await duel(vA, vB, g, { challenge: ch.challenge, accept: ac.accept });
    return d.ok ? { receipt: d.receipt, signed: { challenge: ch.challenge, accept: ac.accept }, scores: d.scores, y: d.y, cards: [m.card, b.dossier], loadout: null } : d;
  },
  /** a saved duel fought again: the two cards, both signatures, the same sixty-four cases */
  async reduel({ file }) {
    const [vA, vB, ...nodes] = await dossiers({ cards: file.cards }), g = await groundOf({ set: String(file.receipt.data).split(':')[0] }), t0 = performance.now();
    const r = file.loadout ? await kitRerun(file.receipt, { v: vA, loadout: file.loadout, nodes }, { v: vB, nodes: [] }, g, file.signed) : await rerunDuel(file.receipt, vA, vB, g, file.signed);
    return r.ok ? { ms: Math.round(performance.now() - t0) } : r;
  },
  /** a strike of a saved run, struck again by the same cards with their owner's consent */
  async restrike({ boss, strike: s }) {
    const vs = await dossiers({ cards: s.team.map((x) => x.card) }), r = await checkClear(s.clear, boss, vs.map((v, k) => ({ v, consent: s.team[k].consent })), await groundOf({ set: boss.set }));
    return r.ok ? { gate: s.clear.gate } : r;
  },
  /** eight cards, one winner: every match a signed duel, every draw from the receipts before it (src/tournament.mjs) */
  async tournament(m) {
    const g = await groundOf(m), log = await genesis(), maker = await demoMaker(), keys = [], vs = [];
    for (const [k, c] of m.cards.entries()) { const own = typeof c !== 'string', key = own ? m.keys : await generate(), d = own ? { dossier: c } : await give(log.get(c), maker, key.pub); if (!own && !d.ok) return d; keys[k] = key; vs[k] = await verify(d.dossier); }
    const by = new Map(vs.map((v, k) => [v.id, k])), bracket = bracketOf(vs.map((v) => v.id), []), receipts = [];
    if (!bracket.ok) return bracket;
    for (let guard = 0; guard < 40; guard++) {
      const p = playOut(bracket, receipts), next = p.ok && p.rounds.flat().find((x) => x.open && x.a && x.b);
      if (!next) return { bracket, played: p, receipts };
      const [a, b] = [by.get(next.a), by.get(next.b)], ch = await challenge(keys[a], vs[a], 't-' + sha256Hex(m.words + '/' + receipts.length).slice(0, 24)), ac = await accept(keys[b], vs[b], ch.challenge), d = await duel(vs[a], vs[b], g, { challenge: ch.challenge, accept: ac.accept });
      if (!d.ok) return d;
      receipts.push(d.receipt);
    }
    return no('the tournament did not come to an end');
  },
  /** one search of a locked department, each mind counted as it is tried; src/raid.mjs signs what it found */
  async strike(m) {
    const of = GROW.population + (GROW.generations - 1) * (GROW.population - GROW.elites), seed = strikeSeed(m.keys.pub, m.domain, m.k); let at = 0; const say = () => self.postMessage({ on: 'tried', at, of }); say();
    const g = await groundOf({ set: m.set }), view = viewOf(g, m.domain), r = germinate(view, searchOf(m.domain, seed, GROW), { tick: () => { if (++at % 4 === 0) say(); } }); if (!r.ok) return no('the search could not run here: ' + r.error);
    return strike(m.keys, g, m.domain, m.k, { organ: organOf(fixedOf(m.domain, seed, r.genome), view, BAR / 1e6) });
  },
  /** a friend's strikes: each one's signature, its seed and the mind it found, checked here on the records themselves */
  async strikes({ list }) {
    const good = []; let why = '';
    for (const s of list) { const set = String(s && s.domain).split('-')[0], c = Object.prototype.hasOwnProperty.call(SETS, set) ? await checkStrike(s, await groundOf({ set })) : no('not a strike'); if (c.ok) good.push(s); else why = c.why; }
    return { good, why };
  },
  /** a sheet its owner has had forgotten */
  unown({ key }) { kept.delete('own:' + key); sheets.clear(); return {}; },
  /** a party at a world boss: each card consents by its owner's key, then the real join is measured on all of its cases */
  async party(m) {
    const g = await groundOf({ set: m.boss.set }), vs = await dossiers(m), list = [];
    for (const v of vs) { const c = await consent(m.keys, v, partyOf(m.boss.set)); if (!c.ok) return c; list.push({ v, consent: c.consent }); }
    const r = await partyStrike(m.boss, list, g);
    return r.ok ? { team: list.map((x, k) => ({ card: m.cards[k], consent: x.consent })), clear: r.clear, cleared: r.cleared, best: r.best, members: r.mesh.members.map((x) => ({ card: x.card, joined: x.joined, share: x.share, contribution: x.contribution, why: x.why || null })) } : r;
  },
  /** what your party would score if it struck now, and with each card on offer in it: known before you choose */
  async together(m) {
    const g = await groundOf({ set: m.set }), of = async (cards) => (await dossiers({ cards })).map((v) => ({ id: v.id, mind: mindOf(v, g) })), held = await of(m.cards), more = await of(m.offer);
    return { now: together(held, g), with: more.map((x) => together([...held, x], g)) };
  },
  /** what the game signed, as a code short enough for an address, and back */
  code(m) { return toCode(m.value); },
  uncode(m) { return fromCode(m.code); },
  /** a card as a picture; it: the note to sign into it, sent: a note that came with it, passed on as it was signed */
  async png(m) { const r = await cardOf(m.card, paintArt); if (!r.ok) return r; if (m.sent) return { png: embed(r.png, m.sent.payloadB64, m.sent.manifest) }; return m.it ? withNote(r.png, m.keys, m.it) : { png: r.png }; },
  /** the same note without a picture, as the player's key file carries it, and one from such a file, checked against its card */
  async signNote(m) { return signNote(m.keys, m.it); },
  async checkNote(m) { const v = await verify(m.card); return v.ok ? checkNote(m.sent, { id: v.id, held: heldBy(m.card, v) }) : v; },
  async readPng(m) {
    const r = await readCard(m.bytes, paintArt); if (!r.ok) return r;
    const n = await noteOf(m.bytes, { id: r.id, held: heldBy(r.dossier, r.v) }); if (!n.ok) return n;
    if (!n.has) return { dossier: r.dossier, note: null }; const { manifest, payloadB64 } = chunks(m.bytes); return { dossier: r.dossier, note: n, sent: { manifest, payloadB64 } };
  },
};

/** every key that has held a card */
const heldBy = (d, v) => d.events.map((e) => e.to).concat(v.maker);
/** the one fault of the joining sum a player's own sheet can meet, in words */
const PLAIN = { 'singular system': 'One of the two answers is too rare in this sheet to judge two minds together. More rows of it fix that' };
self.onmessage = async ({ data: m }) => {
  let r;
  try { r = Object.prototype.hasOwnProperty.call(ops, m.op) ? { ok: true, ...(await ops[m.op](m)) } : no('unknown work'); } catch (e) { const said = String((e && e.message) || e); r = no(PLAIN[said] || said); }
  const move = [r.px, r.back, r.png].filter((x) => x && x.buffer instanceof ArrayBuffer).map((x) => x.buffer);
  self.postMessage({ n: m.n, r }, move);
};
