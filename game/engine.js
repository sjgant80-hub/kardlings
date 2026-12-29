// game/engine.js — THE GAME WITHOUT ITS PICTURES: the player's key and cards, the drop, the workers, what this browser
// keeps. No canvas and no page element is touched here; game/main.js and the panels draw what this holds.
//
// The I/O shell. Whatever decides anything is a kernel in src/. Storage keeps the name the site has always used
// ('digi-card', one store), so cards and progress from before the board existed are still here.
import { verify, facts, give, addReceipt, reskin, issue, rarityOf } from '../src/dossier.mjs';
import { record } from '../src/registry.mjs';
import { recipesOf, seedsFor } from '../src/mind.mjs';
import { demoMaker, themeOf } from '../src/drop.mjs';
import { poolOf, costOf, ownOf } from '../src/deck.mjs';
import { campaign, chaptersOf } from '../src/campaign.mjs';
import { worldBossesOf, bossesOf } from '../src/raid.mjs';
import { sealMatch } from '../src/matchproof.mjs';
import { crown, heroOk, levelOf } from '../src/hero.mjs';
import { appsOf, mintApp, verifyItem } from '../src/item.mjs';
import { handsOf } from '../src/gear.mjs';
import { rungOf } from '../src/ladder.mjs';
import { offered } from '../src/copy.mjs';
import { seal } from '../vendor/dex-frontier/vendor/living-seed/src/genome.mjs';
import { generate, exportPriv, importPriv } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/keys.mjs';
import { utf8, fromHex, canonical } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';
import { sha256Hex } from '../vendor/dex-frontier/vendor/living-seed/vendor/seed-library/sha256.mjs';
import { vocabOf } from '../src/talker.mjs';
import { setOfDomain, ruleOf, ruleOwn } from './words.js';
import { json } from './files.js';

export const E = { me: null, hex: null, maker: null, man: null, vocab: null, admission: null, lines: new Map(), log: null, reg: null, tail: [], cards: new Map(), shown: new Map(), lent: new Map(), owns: [], hero: null, checked: new Set(), st: null, ready: null, whole: null };

// ── what this browser keeps ───────────────────────────────────────────────────────────────────────────────────────────
let dbp = null, held = null;
const db = () => (dbp ||= new Promise((res, rej) => { const r = indexedDB.open('digi-card', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(held = r.result); r.onerror = () => rej(r.error); }));
const kv = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); }); };
export const load = (k) => kv('readonly', (s) => s.get(k)).catch(() => undefined);
export const save = (k, v) => kv('readwrite', (s) => s.put(v, k)).then(() => true, () => false);
export const forget = (k) => kv('readwrite', (s) => s.delete(k)).catch(() => undefined);
let saving = 0;
/** progress, written once the moment has passed */
export const keepState = () => { clearTimeout(saving); saving = setTimeout(keepNow, 250); };
const keepNow = () => { clearTimeout(saving); saving = 0; save('game', E.st); };
/** a tab closed inside that moment loses nothing: written there and then, and committed before the page is gone */
const keepLast = () => { if (!saving || !held) return; clearTimeout(saving); saving = 0; try { const t = held.transaction('kv', 'readwrite'); t.objectStore('kv').put(E.st, 'game'); if (t.commit) t.commit(); } catch { /* the page is closing: there is nobody left to tell */ } };
if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', () => { if (document.hidden) keepLast(); }); addEventListener('pagehide', keepLast); }
const FRESH = { played: 0, won: 0, results: [], days: {}, run: null, runs: [], pins: [], sound: true, rope: true, seen: {}, receipts: [], cups: [] };

// ── the workers: one for the match, a few for the slow work ───────────────────────────────────────────────────────────
function handle(url, onSay) {
  const wait = new Map(), h = { busy: 0, has: new Set(), sets: new Set(), dead: null }; let w = null, n = 0;
  h.start = () => {
    if (w) return; w = new Worker(url, { type: 'module' });
    w.onmessage = ({ data: m }) => { if (m.on) { onSay && onSay(m); return; } const k = wait.get(m.n); wait.delete(m.n); h.busy--; if (k) k(m.r); };
    w.onerror = (e) => { h.dead = 'this part of the game could not start in your browser: ' + (e.message || 'its worker did not load'); for (const k of wait.values()) k({ ok: false, why: h.dead }); wait.clear(); h.busy = 0; };
  };
  h.end = () => { if (w) w.terminate(); };
  h.ask = (m) => { h.start(); return h.dead ? Promise.resolve({ ok: false, why: h.dead }) : new Promise((res) => { h.busy++; wait.set(++n, res); w.postMessage({ ...m, n }); }); };
  return h;
}
const says = new Set();
export const onPlay = (f) => { says.add(f); };
const table = handle(new URL('./play.js', import.meta.url), (m) => says.forEach((f) => f(m))); table.start();
export const play = (op, m = {}) => table.ask({ ...m, op });
/** what this machine gets (src/ladder.mjs): how many hands measure at once, how finely it is drawn, what is fetched ahead */
export const machine = (webgl) => { const n = navigator, line = n.connection || {}; return rungOf({ webgl, touch: matchMedia('(pointer: coarse)').matches, metered: line.saveData === true || line.type === 'cellular', cores: n.hardwareConcurrency, memory: n.deviceMemory, dots: devicePixelRatio }); };
const pool = Array.from({ length: machine('WebGL2RenderingContext' in globalThis).hands }, () => handle(new URL('./work.js', import.meta.url)));
/** one hand only paints, so a face is never kept waiting behind a long measurement */
const painter = handle(new URL('./work.js', import.meta.url)), PAINTS = new Set(['face', 'back', 'sigil', 'boss', 'crest']);
/** Until a match is on the table one hand does all there is to do: every worker loads the kernels for itself, and six of them at once
 * kept the match's own waiting for seconds on a busy machine. Then the others start, one after another */
let crew = 1; export function allHands() { if (crew > 1) return; crew = pool.length; pool.forEach((h, k) => setTimeout(h.start, 400 * k)); }
/** ask the least busy worker; a job on an own table carries the table to a worker once */
export function work(op, m = {}, on = null) {
  const wait = (h) => h.busy + (m.set && !h.sets.has(m.set) ? 0.5 : 0), w = on || (PAINTS.has(op) && painter) || pool.slice(0, crew).reduce((a, b) => (wait(b) < wait(a) ? b : a));   // of two idle workers, the one that already has the records open
  let own = m.own; if (m.set) w.sets.add(m.set);
  if (own) { const first = !w.has.has(own.key); w.has.add(own.key); own = first ? { key: own.key, text: own.text, opts: own.opts } : { key: own.key }; }
  return w.ask({ ...m, own, op });
}
/** a dropped sheet stays with one worker while its owner chooses what to ask */
export const sheetWork = (op, m) => work(op, m, pool[0]);
/** one long job in a worker of its own, so nothing else ever waits behind it. hear: what it says on the way */
export const alone = async (op, m, hear) => { const h = handle(new URL('./work.js', import.meta.url), hear), r = await h.ask({ ...m, op }); h.end(); return r; };
/** the same job to every worker at once: [promise] */
export const each = (op, jobs) => jobs.map((m, k) => work(op, m, pool[k % pool.length]));

// ── the key: kept in this browser locked (it signs; nothing can read it out), or in a file you hold ────────────────────
const locked = async (hex) => crypto.subtle.importKey('pkcs8', fromHex(hex), { name: 'Ed25519' }, false, ['sign']);
async function adopt(keys) { E.hex = await exportPriv(keys); E.me = { pub: keys.pub, priv: await locked(E.hex) }; await save('key', E.me); }
async function loadMe() {
  const k = await load('key');
  if (k && k.pub && k.priv) { E.me = k; return; }
  const old = await load('me');
  if (old && old.pub && old.priv) { try { await adopt(old); await forget('me'); return; } catch { E.me = old; return; } }
  await adopt(await generate());
}

// ── the player's cards: the lives this browser has signed or been given since the drop ───────────────────────────────
async function hold(d) { const v = await verify(d); if (v.ok) E.cards.set(v.id, { d, v }); return v; }
/** your cards, strongest first where the number is known */
export const mine = () => [...E.cards.values()].filter((c) => c.v.owner === E.me.pub).map((c) => c.v);
export const lifeOf = (id) => (E.cards.has(id) ? E.cards.get(id).d : E.log && E.log.get(id)) || null;
export const lineOf = (id) => E.lines.get(id) || null;
export const isMine = (id) => E.cards.has(id) && E.cards.get(id).v.owner === E.me.pub;

/** which records a card reads: a business by name, one of your own sheets, or nothing this browser holds */
export function homeOf(v) {
  const domain = v.genome.organs[0].split(' ')[2], set = setOfDomain(domain);
  if (set) return { set };
  const own = E.owns.find((o) => o.key === (E.st.homes || {})[v.id]) || E.owns.find((o) => o.name === domain);
  return own ? { own: { key: own.key, text: own.text, opts: own.opts }, sheet: own } : null;
}
async function rerun(receipt, v, k, d) {
  if (receipt.kind === 'drop') return { ok: true };                 // #0001's own receipt, checked when the drop was replayed
  const key = sha256Hex(v.id + ':' + k + ':' + JSON.stringify(receipt));
  if (E.checked.has(key)) return { ok: true };
  const home = homeOf(v), r = home ? await work('recheck', { ...home, sheet: undefined, dossier: d, receipt, k }) : { ok: false, why: 'the records it was measured on are not in this browser' };
  if (r.ok) { E.checked.add(key); save('checked', [...E.checked]); }
  return r;
}
/** put a card's new life on record. → { ok, id } | a refusal; a life that parts from the one on record is refused */
export async function keep(d) {
  await E.ready;
  const r = await record(E.reg, d, { rerun });
  if (!r.ok) return r;
  E.reg = r.reg;
  const v = await hold(d);
  if (r.entry) { E.tail.push(d); await save('tail', E.tail); }
  return { ok: true, id: v.id, v };
}

/** the drop's cards nobody on this device has been given yet, of one business */
export const freeOf = (set) => poolOf([...E.lines.values()].map((l) => ({ ...l, card: l.card })), set).filter((c) => !E.cards.has(c.id));
/** a card from the drop, signed over to you by the drop's maker (its key is public, so your browser can sign the gift) */
export async function take(id) {
  if (!E.log) await E.genesis;
  const d = E.log.get(id);
  if (!d) return { ok: false, why: 'the drop has no card ' + id };
  if (E.cards.has(id)) return { ok: false, why: 'that card has already been given out here' };
  const r = await give(d, E.maker, E.me.pub);
  return r.ok ? keep(r.dossier) : r;
}
export const nextSerial = () => 1 + [...E.cards.values()].filter((c) => c.v.maker === E.me.pub).reduce((m, c) => Math.max(m, c.v.serial), 0);

/** a card as the table takes it: the recipes its mind grows from, its kit's after its own */
export function fielded(v) {
  const kit = ((E.st.loadouts[v.id] || {}).nodes || []).map((n) => E.cards.get(n.card)).filter((c) => c && c.v.owner === E.me.pub).map((c) => c.v);
  return { id: v.id, recipes: [v, ...kit].flatMap((x) => recipesOf(x).map((r) => r.recipe)), bar: Math.round(v.genome.gate.auc * 1e6) };
}

/** sign what a card carries as it all stands now: its kit cards, and the apps (by their item ids). Nothing carried is no kit */
export async function wear(id, nodes, tools = []) {
  const items = (await heldApps()).filter((a) => tools.includes(a.v.id)); if (!nodes.length && !items.length) { delete E.st.loadouts[id]; keepState(); return { ok: true, loadout: null }; }
  const r = await work('equip', { cards: [id, ...nodes].map(lifeOf), items: items.map((a) => a.item), keys: E.me }); if (r.ok) { E.st.loadouts[id] = r.loadout; keepState(); } return r;
}
/** a kit is signed for each card as it stands: sign again after one changes, and take apart a kit whose card has gone */
async function refit() {
  for (const [id, lo] of Object.entries(E.st.loadouts)) {
    const held = [id, ...lo.nodes.map((n) => n.card)].map((c) => E.cards.get(c)); if (held.some((c) => !c || c.v.owner !== E.me.pub)) { delete E.st.loadouts[id]; keepState(); continue; }
    if ([lo.head, ...lo.nodes.map((n) => n.head)].every((h, k) => h === held[k].v.head)) continue; if (!(await wear(id, lo.nodes.map((n) => n.card), lo.tools)).ok) { delete E.st.loadouts[id]; keepState(); }
  }
}

// ── the apps a hero can carry: each stands in for a rented tool, and its own tests passed on GitHub ────────────────────
let gearing = null;
export const gear = () => (gearing ||= Promise.all(['fall-kit/socket-kards', 'mint-an-app/catalogue-data', 'mint-an-app/mint-data'].map((f) => json('vendor/' + f + '.json'))).then(([record, rows, mints]) => {
  const apps = appsOf(rows, mints), all = [...apps.values()].filter((a) => offered(a.app)), h = handsOf(record, { proven: all.filter((a) => a.tier === 'proven').map((a) => a.app), tools: all.map((a) => a.app) }); if (!h.ok) throw new Error(h.why);
  return { apps, cards: h.cards.filter((c) => c.gear && apps.has(c.name) && offered(c.name)) };
}).catch((e) => { gearing = null; throw e; }));
/** the apps this key holds, each checked against the record of the commit and the run it names: [{ item, v }] */
export async function heldApps() { if (!E.st.items.length) return []; const { apps } = await gear(), out = []; for (const item of E.st.items) { const v = await verifyItem(item, apps); if (v.ok && v.owner === E.me.pub) out.push({ item, v }); } return out; }
/** an app as an item of yours, signed by your key: the one you hold already, or a new one → { ok, id } */
export async function holdApp(name) {
  const has = (await heldApps()).find((a) => a.v.body.app === name); if (has) return { ok: true, id: has.v.id }; const { apps } = await gear(), r = await mintApp(E.me, apps, name), v = r.ok ? await verifyItem(r.item, apps) : r; if (!v.ok) return v;
  E.st.items = [...E.st.items, r.item].slice(-200); keepState(); return { ok: true, id: v.id };
}

// ── your record: what you made, and what your parties measured, each entry through its own gate (src/earn.mjs) ─────────
let filing = null;
export const logbook = () => (filing ||= (async () => {
  const vs = mine(), r = await work('ledger', { ledger: E.st.record || null, cards: vs.map((v) => lifeOf(v.id)), ids: vs.map((v) => v.id), items: (await heldApps()).map((a) => a.item), clears: E.st.clears, parties: E.st.parties || {}, bosses: [...worlds().values()], keys: E.me, at: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z') });
  if (r.ok) { E.st.record = r.ledger; keepState(); } return r;
})().finally(() => { filing = null; }));
export const relive = async () => { const vs = mine(); return work('relive', { ledger: E.st.record, cards: vs.map((v) => lifeOf(v.id)), ids: vs.map((v) => v.id), items: (await heldApps()).map((a) => a.item), clears: E.st.clears }); };
/** a party struck a world boss: keep its receipt and who was sent, and file what each card brought while they still stand so */
export function struck(clear, team) { E.st.clears = [...E.st.clears, clear].slice(-200); E.st.parties = { ...(E.st.parties || {}), [sha256Hex(canonical(clear))]: team }; keepState(); logbook().catch(() => {}); }

// ── the number on a card, as the table will print it: measured here once for a card as it stands (its kit included) ────
const known = new Map(), asOf = (f) => f.id + '@' + f.recipes.join('+'); let noting = 0;
/** what was measured here is kept for the next visit: the rules as rules, so their words are always today's */
const noteKnown = () => { clearTimeout(noting); noting = setTimeout(() => save('known', [...known].slice(-300).map(([k, { said, ...x }]) => [k, { ...x, rules: x.rules.map(({ feat, op, v, w }) => ({ feat, op, v, w })) }])), 900); };
const inWords = (x, home) => { const voc = home.set ? vocabOf(E.vocab, home.set) : null, plan = home.sheet && home.sheet.plan; return { ...x, said: true, rules: x.rules.map((r) => ({ ...r, up: r.w > 0, say: home.set ? ruleOf(r, voc) : ruleOwn(r, plan) })) }; };
/** [verified cards] → Map(id → { gate, cost, hearts, depts, rules }) */
export async function numbers(vs) {
  const jobs = new Map(), out = new Map();
  for (const v of vs) { const f = fielded(v), key = asOf(f), home = homeOf(v), x = known.get(key); if (x && (x.said || home)) { if (!x.said) known.set(key, inWords(x, home)); out.set(v.id, known.get(key)); continue; } if (!home) continue; const at = home.set || home.own.key; if (!jobs.has(at)) jobs.set(at, { home, cards: [] }); jobs.get(at).cards.push({ f, key }); }
  await Promise.all([...jobs.values()].map(async ({ home, cards }) => {
    const r = await work('number', { ...home, sheet: undefined, plan: home.sheet && home.sheet.plan, cards: cards.map((c) => c.f) }); if (!r.ok) return;
    r.cards.forEach((c, k) => { const all = home.set ? gatesOf(home.set) : gatesOf(null), x = { ...c, n: r.rows, cost: costOf(c.gate || 0, all), better: all.filter((g) => g <= c.gate).length / all.length, said: true }; known.set(cards[k].key, x); out.set(c.id, x); }); noteKnown();
  }));
  return out;
}
const ladders = new Map();
/** every drop score of a business, or of the whole drop: what a cost is read off */
export function gatesOf(set) { if (!ladders.has(set)) ladders.set(set, [...E.lines.values()].filter((l) => !set || l.domain.startsWith(set + '-')).map((l) => l.gate)); return ladders.get(set); }

/** your side of a match on a business: your pinned cards first, then your strongest, two of a cost at most; and one guest from another ground */
export async function bring(set, { first: want = null, open: anyone = false } = {}) {
  const here = [], away = [], pins = new Set(E.st.play.pins);
  for (const v of mine()) { const h = homeOf(v); if (h && !(anyone && h.own)) (h.set === set ? here : away).push({ v, h }); }   // anyone: only cards whose records everybody has
  const n = await numbers([...here, ...away.filter((x) => x.h.own || pins.has(x.v.id) || x.v.id === want || x.v.id === E.heroId)].map((x) => x.v)), gate = (x) => (n.get(x.v.id) || { gate: 0 }).gate || 0;
  // the card you asked for leads; at home your hero is next, then the pinned; a guest seat goes to a pinned card, then one of your own sheet, then the hero
  const by = (...tests) => (a, b) => tests.reduce((d, t) => d || Number(t(b)) - Number(t(a)), 0) || gate(b) - gate(a), asked = (x) => x.v.id === want, hero = (x) => x.v.id === E.heroId, pin = (x) => pins.has(x.v.id), list = (l, ...tests) => l.filter((x) => gate(x)).sort(by(...tests));
  const [guest] = list(away, asked, pin, (x) => Boolean(x.h.own), hero), sized = (x) => ({ id: x.v.id, gate: gate(x), cost: n.get(x.v.id).cost, v: x.v }), called = (x) => asked(x) || hero(x) || pin(x), all = list(here, asked, hero, pin);
  // a guest is priced among the whole drop, as the table does it
  const own = ownOf(all.filter(called).map(sized), all.filter((x) => !called(x)).map(sized), guest ? { ...sized(guest), cost: costOf(gate(guest), gatesOf(null)) } : null).map((x) => fielded(x.v)), seated = (id) => Boolean(id) && (own.some((c) => c.id === id) || Boolean(guest && guest.v.id === id));
  return { open: seated(want) ? want : own.some((c) => c.id === E.heroId) ? E.heroId : null, mine: own, guest: guest ? { ...fielded(guest.v), gate: gate(guest), from: guest.h.set || guest.h.own.key } : null };
}
/** which of your cards a match on their own business takes, and your guest: what the cards page marks → a Set of ids */
export async function coming() {
  const sets = [...new Set(mine().map((v) => (homeOf(v) || {}).set).filter(Boolean))], sides = await Promise.all((sets.length ? sets : ['telco']).map((set) => bring(set)));
  return new Set(sides.flatMap((s) => [...s.mine, s.guest]).filter(Boolean).map((c) => c.id));
}

// ── your sheet: a card grown on your own rows, which never leave this browser ─────────────────────────────────────────
export const sheetOf = (key) => E.owns.find((o) => o.key === key) || null;
/** keep a planned sheet and open it for the match worker */
export async function addSheet(s) { E.owns = [...E.owns.filter((o) => o.key !== s.key), s]; await play('own', { key: s.key, text: s.text, opts: s.opts, plan: s.plan }); return save('owns', E.owns); }
/** the cards of yours that read one sheet */
export const grownFrom = (key) => mine().filter((v) => { const h = homeOf(v); return Boolean(h && h.own) && h.own.key === key; });
/**
 * Forget a sheet's rows, here and in every worker. Each of its cards keeps the note it would carry if it were saved now:
 * its rules, how a sheet is read for it and the scale it ranks on, so it scores sheets as before. → { ok } | a refusal
 */
export async function dropSheet(key) {
  const list = grownFrom(key), notes = {};
  for (const v of list) { const p = await picture(v.id), r = p.ok ? await work('readPng', { bytes: p.png }) : p; if (!r.ok) return r; notes[v.id] = { note: r.note, sent: r.sent }; }
  E.notes = { ...E.notes, ...notes }; E.owns = E.owns.filter((o) => o.key !== key); for (const v of list) delete E.st.homes[v.id]; const gone = new Set(list.map((v) => v.id)); E.st.play.pins = E.st.play.pins.filter((id) => !gone.has(id)); keepState();
  await Promise.all([save('notes', E.notes), save('owns', E.owns), play('unown', { key }), ...pool.map((h) => { h.has.delete(key); return h.ask({ op: 'unown', key }); })]); return { ok: true, cards: list.length };
}
/** remember which sheet a card grew on */
export const homeAt = (id, key) => { E.st.homes = { ...(E.st.homes || {}), [id]: key }; keepState(); };
/** what a card of a sheet carries when it is saved: written here where its sheet is, else the note it arrived with */
export async function noteFor(v) {
  const home = homeOf(v); if (home && home.set) return null;
  if (home) { const r = await work('note', { own: home.own, cards: [lifeOf(v.id)], title: home.sheet.title, plan: home.sheet.plan }); return r.ok ? { it: r.it } : r; }
  return E.notes[v.id] ? { sent: E.notes[v.id].sent, it: { ...E.notes[v.id].note } } : null;
}
/** a card as a picture. rows: send the sheet's rows with it, so it can be measured again and played anywhere */
export async function picture(id, rows = false) {
  const { v, d } = E.cards.get(id), n = await noteFor(v), home = homeOf(v); if (n && n.why) return n;
  return work('png', { card: d, keys: E.me, ...(n && n.sent ? { sent: n.sent } : n ? { it: { ...n.it, table: rows && home ? home.own.text : null } } : {}) });
}
/** take in what a picture carried: its rows as a sheet of this browser, its note beside the card */
export async function unpack(id, note, sent) {
  if (!note) return; E.notes = { ...E.notes, [id]: { note, sent } }; await save('notes', E.notes);
  if (note.table) { await addSheet({ key: note.data, name: note.name, title: note.note.title, text: note.table, opts: { target: 'outcome', positive: 'yes', name: note.name }, plan: note.note.plan, from: note.by }); homeAt(id, note.data); }
}
/** seal a grown mind as a card of yours */
export async function mint(name, fixed) {
  const s = await seal({ name, parents: [], gate: { auc: 0.6 }, organs: [fixed] }, E.me);
  if (!s.ok) return s;
  await E.ready;
  const serial = nextSerial(), c = await issue(s.text, E.me, { serial, to: E.me.pub, theme: themeOf(serial), generation: 0 });
  return c.ok ? keep(c.dossier) : c;
}
const changed = async (d) => { const r = await keep(d); if (r.ok) await refit(); return r; };
/** add a proven receipt (a level), a new skin, or hand a card on */
export const grown = async (id, receipt) => { const r = await addReceipt(lifeOf(id), E.me, receipt); return r.ok ? changed(r.dossier) : r; };
export const skin = async (id, theme) => { const r = await reskin(lifeOf(id), E.me, theme); return r.ok ? changed(r.dossier) : r; };
export const hand = async (id, to) => { const r = await give(lifeOf(id), E.me, to); return r.ok ? changed(r.dossier) : r; };

// ── the key file: your key and every card you hold ────────────────────────────────────────────────────────────────────
/** a key this browser keeps locked cannot be read into a file, so your cards are signed over to a new key first */
async function rekey() {
  const next = await generate();
  for (const v of mine()) { const r = await hand(v.id, next.pub); if (!r.ok) return r; }
  await adopt(next);
  if (E.hero) { const h = await heroOk(E.hero); if (h.ok && E.cards.has(h.card)) await crownCard(h.card, h.caps, h.budget); }
  return { ok: true };
}
export async function keyFile() {
  if (!E.hex) { const r = await rekey(); if (!r.ok) return r; }
  const body = { kind: 'digi-card.wallet', key: { pub: E.me.pub, pkcs8: E.hex }, cards: mine().map((v) => lifeOf(v.id)), ...(E.hero ? { hero: E.hero } : {}) };
  E.st.play.saved = new Date().toISOString(); keepState();
  return { ok: true, name: 'digi-wallet-' + E.me.pub.slice(0, 8) + '.json', bytes: utf8(JSON.stringify(body)), cards: body.cards.length };
}
export async function openKeyFile(w) {
  try {
    if (!w || w.kind !== 'digi-card.wallet' || !w.key) return { ok: false, why: 'this file is not a Kardlings key file' };
    const keys = await importPriv(w.key.pkcs8);
    if (keys.pub !== w.key.pub) return { ok: false, why: 'the key in this file is not the one it names' };
    await adopt(keys);
    const refused = [];
    for (const d of Array.isArray(w.cards) ? w.cards : []) { const r = await keep(d); if (!r.ok) refused.push(r.why); }
    if (w.hero && (await heroOk(w.hero)).ok) { E.hero = w.hero; await save('hero', w.hero); }
    return { ok: true, cards: mine().length, refused };
  } catch { return { ok: false, why: 'this key file could not be opened' }; }
}

// ── the hero ──────────────────────────────────────────────────────────────────────────────────────────────────────────
export async function crownCard(id, caps = ['talk'], budget = 0) {
  const { v } = E.cards.get(id), home = homeOf(v), r = await crown(E.me, { card: id, set: home && home.set, theme: v.theme, caps, budget, at: new Date().toISOString() });
  if (r.ok) { E.hero = r.hero; E.heroId = id; await save('hero', r.hero); }
  return r;
}
/** the hero as its pass stands, and how far it has come; what its own page did for it is kept beside the game's own count */
export async function heroNow() {
  E.hero = (await load('hero')) || null; const ok = E.hero ? await heroOk(E.hero) : null; if (!ok || !ok.ok || ok.owner !== E.me.pub || !isMine(ok.card)) { E.heroId = null; return null; }
  E.heroId = ok.card; const did = [(await load('hero-acts')) || {}, E.st.heroActs || {}].map((a) => a[ok.card] || {}), m = await load('hero-memory'), n = (k) => did.reduce((s, a) => s + (a[k] || 0), 0);
  return { ...ok, level: levelOf({ crowned: true, asked: n('asked'), remembered: m && m.memory ? Object.entries(m.memory).reduce((s, [k, l]) => s + (k !== 'skin' && Array.isArray(l) ? l.length : 0), 0) : 0, trained: facts(E.cards.get(ok.card).v).stage, keyed: n('keyed'), geared: E.st.loadouts[ok.card] ? 1 : 0 }) };
}

/** sign a finished match, so anyone can play it again from its file */
export const sealed = (setup, acts, result) => sealMatch(E.me, setup, acts, result);

// ── the campaign's six businesses and the bosses over them, from the drop's own admission record ──────────────────────
export const chapters = () => campaign(E.admission, E.st.strikes || [], E.st.clears || []);
export const worlds = () => new Map(worldBossesOf(E.admission).map((b) => [b.set, b]));
export const bosses = () => bossesOf(E.admission);

/** what a card's face says: its facts as the painter reads them, for a card you hold or a line of the drop */
export function faceFacts(id) {
  const held = E.cards.get(id) || E.shown.get(id); if (held) return { facts: facts(held.v), theme: held.v.theme };
  const l = E.lines.get(id), [set, ...rest] = (l ? l.domain : E.lent.get(id) || 'custom-card').split('-');   // lent: a card in somebody else's match, by its first department
  return { facts: { id, title: [set, ...rest].map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ').slice(0, 24), dataset: set, department: rest.join('-').slice(0, 16), stage: 0, rarity: rarityOf(0), generation: 0, parents: [] }, theme: l ? themeOf(l.serial) : 'synthwave-v1' };
}

/** open everything play needs; the thousand-card drop is replayed behind the game, and E.ready says when it has been */
export async function boot() {
  E.genesis = json('drop/log.json').then((log) => { E.log = new Map(log.map((e) => [e.card, { v: 1, genome: e.genome, events: e.events }])); return E.log; });
  E.genesis.catch(() => {});
  const [man, vocab, admission, st, tail, owns, hero, checked, maker, notes, , numbered] = await Promise.all([json('drop/manifest.json'), json('data/vocab.json'), json('drop/admission.json'), load('game'), load('tail'), load('owns'), load('hero'), load('checked'), demoMaker(), load('notes'), loadMe(), load('known')]);
  Object.assign(E, { man, vocab, admission, maker, hero: hero || null, checked: new Set(checked || []), tail: tail || [], notes: notes || {} });
  for (const l of [{ ...man.first, serial: 1 }, ...man.cards]) E.lines.set(l.card, l);
  for (const [k, x] of Array.isArray(numbered) ? numbered : []) known.set(k, x);
  E.st = { v: 1, days: [], strikes: [], clears: [], duels: [], items: [], loadouts: {}, births: { kept: 0, refused: 0 }, ...(st || {}) };
  E.st.play = { ...FRESH, ...(E.st.play || {}) }; E.st.clears = E.st.clears.map((c) => c.clear || c);
  E.owns = (owns || []).map((o) => (o.key ? o : { key: o.set, name: o.opts.name, text: o.text, opts: o.opts, title: o.opts.name }));
  for (const o of E.owns) play('own', { key: o.key, text: o.text, opts: o.opts, plan: o.plan });
  for (const d of E.tail) await hold(d);
  await heroNow();
  E.ready = new Promise((go) => { setTimeout(go, 4000); }).then(() => { allHands(); return work('drop'); }).then(async (r) => {   // seconds of work for one hand: the first turn comes before it
    if (!r.ok) throw new Error('the drop does not replay here: ' + r.why);
    E.reg = r.reg; E.whole = { ms: r.ms, n: r.n, decoder: r.whole };
    for (const d of E.tail) { const x = await record(E.reg, d, { rerun }); if (x.ok) E.reg = x.reg; }
    return E.whole;
  });
  E.ready.catch(() => {});
  return E;
}
export const seeds = seedsFor;
export { chaptersOf, facts };
