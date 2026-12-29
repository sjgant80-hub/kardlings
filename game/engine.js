// game/engine.js — THE GAME WITHOUT ITS PICTURES: the player's key and cards, the drop, the workers, what this browser
// keeps. No canvas and no page element is touched here; game/main.js and the panels draw what this holds.
//
// The I/O shell. Whatever decides anything is a kernel in src/. Storage keeps the name the site has always used
// ('digi-card', one store), so cards and progress from before the board existed are still here.
import { verify, facts, give, addReceipt, reskin, issue, rarityOf } from '../src/dossier.mjs';
import { record, standing } from '../src/registry.mjs';
import { recipesOf, seedsFor } from '../src/mind.mjs';
import { demoMaker, themeOf } from '../src/drop.mjs';
import { poolOf, costOf, ownOf } from '../src/deck.mjs';
import { campaign, chaptersOf } from '../src/campaign.mjs';
import { worldBossesOf, bossesOf } from '../src/raid.mjs';
import { sealMatch } from '../src/matchproof.mjs';
import { crown, heroOk, levelOf } from '../src/hero.mjs';
import { appsOf, mintApp, giveItem, verifyItem } from '../src/item.mjs';
import { handsOf } from '../src/gear.mjs';
import { rungOf } from '../src/ladder.mjs';
import { offered } from '../src/copy.mjs';
import { sayQuestion } from '../src/sheet.mjs';
import { KIND, room, grows, ownerOf, keeper, gameOf, joined, laterOf, playerOf } from '../src/wallet.mjs';
import { seal } from '../vendor/dex-frontier/vendor/living-seed/src/genome.mjs';
import { generate, exportPriv, importPriv } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/keys.mjs';
import { utf8, canonical } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';
import { sha256Hex } from '../vendor/dex-frontier/vendor/living-seed/vendor/seed-library/sha256.mjs';
import { vocabOf } from '../src/talker.mjs';
import { setOfDomain, ruleOf, ruleOwn } from './words.js';
import { json } from './files.js';

/** me: the key that signs; keys: those the same player had before it; was: others who have played in this browser, each whole;
 *  away: another tab has the game; tell and moved: how the page hears of it */
export const E = { me: null, keys: [], was: [], away: false, tell: () => {}, moved: () => {}, maker: null, man: null, vocab: null, admission: null, lines: new Map(), log: null, reg: null, refused: new Map(), cards: new Map(), shown: new Map(), lent: new Map(), owns: [], notes: {}, hero: null, heroId: null, memory: null, checked: new Set(), st: null, ready: null, whole: null };
const no = (why) => ({ ok: false, why });

// ── what this browser keeps ───────────────────────────────────────────────────────────────────────────────────────────
// A player is one record: the key, the progress, the life of every card, the sheets, the notes, the hero. One tab writes it,
// the one you look at. Every write asks the storage, in the same step, whether the game is still this tab's; a tab you come
// back to takes the game and reads the player first. So what is won in one tab is never written over by another.
const TAB = crypto.randomUUID(), KEPT = ['key', 'keys', 'game', 'tail', 'owns', 'notes', 'hero', 'hero-memory', 'hero-acts', 'me', 'was', 'checked', 'known'];
let dbp = null, held = null, saving = 0;
const db = () => (dbp ||= new Promise((res, rej) => { const r = indexedDB.open('digi-card', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(held = r.result); r.onerror = () => rej(r.error); }));
/** one step in the storage: all of it or none. What fn returns is handed on once the step has ended */
const step = async (fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('kv', 'readwrite'), r = fn(t.objectStore('kv')); t.oncomplete = () => res(r); t.onerror = t.onabort = () => rej(t.error); }); };
const heard = (q, f) => { q.onsuccess = () => f(q.result); };
export const load = (k) => step((s) => { const r = {}; heard(s.get(k), (x) => { r.x = x; }); return r; }).then((r) => r.x, () => undefined);
/** keep these, if the game is this tab's → true once they are kept */
async function put(parts) {
  if (E.away) return false;
  try { const r = await step((s) => { const r = {}; heard(s.get('tab'), (t) => { r.mine = t === TAB; if (r.mine) for (const [k, v] of Object.entries(parts)) s.put(v, k); }); return r; }); if (!r.mine) left(); return r.mine; } catch { return false; }
}
export const save = (k, v) => put({ [k]: v });
let whole = false, late = false;                           // whole: a player is being changed for another, and nothing is written until all of it can be
/** progress, written once the moment has passed */
export const keepState = () => { clearTimeout(saving); saving = 0; if (whole) late = true; else saving = setTimeout(keepNow, 250); };
const keepNow = () => { clearTimeout(saving); saving = 0; return put({ game: E.st }); };
/** a tab closed or left inside that moment loses nothing: written there and then, and as the page goes committed before it is gone */
const keepLast = (going) => { if (!saving || !held || E.away) return; if (!going) { keepNow(); return; } clearTimeout(saving); saving = 0; try { const t = held.transaction('kv', 'readwrite'); t.objectStore('kv').put(E.st, 'game'); if (t.commit) t.commit(); } catch { /* the page is closing: there is nobody left to tell */ } };

/** One change after another: each is signed on the life the last one left. None is made while another tab has the game: it waits until this one is looked at
 *  again. One that could not be written, because the game had just gone there, is made again then, on what is held then */
const GONE = Symbol('the game is in another tab'), waiting = []; let line = Promise.resolve();
/** resolves at once, or when this tab has the game again: long work that ends meanwhile waits here with what it found */
export const back = () => (E.away ? new Promise((go) => { waiting.push(go); }) : null);
const next = (f) => { const r = line.then(f); line = r.catch(() => {}); return r; }, inTurn = async (f) => { for (;;) { while (E.away) await back(); try { return await next(() => { if (E.away) throw GONE; return f(); }); } catch (e) { if (e !== GONE) throw e; } } }, atOnce = (f) => inTurn(async () => { whole = true; try { return await f(); } finally { whole = false; if (late) { late = false; keepState(); } } });
const air = 'BroadcastChannel' in globalThis ? new BroadcastChannel('kardlings') : null;
/** another tab has the game now: this one stands still until it is looked at again */
function left() { clearTimeout(saving); saving = 0; if (!E.away) { E.away = true; E.moved(null); } }
if (air) air.onmessage = () => load('tab').then((t) => { if (t && t !== TAB) left(); });
/** all this browser keeps; and if somebody is looking at this tab, the game is its own from the same step on. mine: it was already, and nothing is read */
async function claim() {
  const look = !document.hidden, r = await step((s) => { const r = { look }; heard(s.get('tab'), (t) => { r.mine = t === TAB; if (r.mine) return; if (look) s.put(TAB, 'tab'); for (const k of KEPT) heard(s.get(k), (x) => { r[k] = x; }); }); return r; });
  if (look && !r.mine && air) air.postMessage(1); return r;
}
/** this tab is looked at: what was won in another meanwhile is read before anything else happens here */
export const seen = () => next(async () => {
  if (!E.st || document.hidden) return; const r = await claim().catch(() => ({ mine: true })); if (r.mine && !E.away) return;
  const was = new Map([...E.cards].map(([id, c]) => [id, c.v.head])); if (r.mine) E.away = false; else await enter(r); if (E.away) return;
  E.moved([...E.cards.keys()].filter((id) => E.cards.get(id).v.head !== was.get(id))); for (const go of waiting.splice(0)) go();
});
if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', () => (document.hidden ? keepLast(false) : seen())); for (const [e, f] of [['pagehide', () => keepLast(true)], ['blur', () => keepLast(false)], ['focus', seen], ['pageshow', seen]]) addEventListener(e, f); }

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

// ── the player: a key, and all that goes with it ──────────────────────────────────────────────────────────────────────
const lives = () => [...E.cards.values()].map((c) => c.d), hands = () => [E.me, ...E.keys].map((k) => k.pub);
/** the player as this browser keeps one */
const player = () => ({ key: E.me, keys: E.keys, game: E.st, tail: lives(), owns: E.owns, notes: E.notes, hero: E.hero, 'hero-memory': E.memory });
/** somebody who has not played yet, in a browser whose sound and timer are set */
const nobody = (key) => ({ key, keys: [], game: gameOf({ play: { sound: E.st.play.sound, rope: E.st.play.rope } }), tail: [], owns: [], notes: {}, hero: null, 'hero-memory': null });
/** go on as this player. Nothing is written here */
async function become(p) {
  const had = new Map([...E.cards.values()].map((c) => [JSON.stringify(c.d), c])), cards = new Map(), st = gameOf(p.game);
  for (const d of p.tail || []) { const c = had.get(JSON.stringify(d)) || { d, v: await verify(d) }; if (c.v.ok) cards.set(c.v.id, c); }
  st.clears = st.clears.map((c) => c.clear || c); for (const [id, a] of Object.entries(gameOf({ heroActs: p['hero-acts'] }).heroActs)) { const x = st.heroActs[id] || { asked: 0, keyed: 0 }; st.heroActs[id] = { asked: x.asked + a.asked, keyed: x.keyed + a.keyed }; }   // its own page counted beside the game once
  Object.assign(E, { me: { pub: p.key.pub, priv: p.key.priv }, keys: p.keys || [], st, cards, owns: (p.owns || []).map((o) => (o.key ? o : { key: o.set, name: o.opts.name, text: o.text, opts: o.opts, title: o.opts.name })), notes: p.notes || {}, hero: p.hero || null, memory: p['hero-memory'] || null });
  for (const o of E.owns) spread(o); await heroNow(); settle();
}
/** the player this browser keeps, or somebody new */
async function enter(kept) {
  const key = [kept.key, kept.me, E.me].find((k) => k && k.pub && k.priv) || (await generate());
  E.was = kept.was || []; E.checked = new Set(kept.checked || []); await become({ ...kept, key }); E.away = !kept.look;
  if (!kept.key || kept['hero-acts']) await put({ key: E.me, game: E.st, me: null, 'hero-acts': null });
}

// ── the player's cards: the lives this browser has signed or been given since the drop ───────────────────────────────
let round = 0, drop = null;
/** the thousand cards of the drop, replayed once, behind the game: seconds of work for one hand, so the first turn comes before it */
const replayed = () => (drop ||= new Promise((go) => { setTimeout(go, 4000); }).then(() => { allHands(); return work('drop'); }).then((r) => { if (!r.ok) throw new Error('the drop does not replay here: ' + r.why); E.whole = { ms: r.ms, n: r.n, decoder: r.whole }; return r.reg; }));
/** every life held here, recorded over the drop. One the record refuses is named, and stays where it was */
function settle() {
  const at = ++round, run = async () => {
    let reg = await replayed(); const refused = new Map();
    for (const [id, { d }] of E.cards) { if (at !== round) return E.ready; const r = await record(reg, d, { rerun }); if (r.ok) reg = r.reg; else refused.set(id, r.why); }
    if (at !== round) return E.ready; Object.assign(E, { reg, refused }); return E.whole;
  };
  E.ready = run(); E.ready.catch(() => {}); return E.ready;
}
/** a life meets the one held here: the card's next step, or, where two of one card part, the one that stands (src/wallet.mjs). had: the one here does */
async function meet(d) {
  const v = await verify(d); if (!v.ok) return v; const c = E.cards.get(v.id); if (c && keeper(c.d, d, hands()) !== d) return { ok: true, id: v.id, v: c.v, had: true };
  await E.ready; const r = await record(E.reg, d, { rerun }), hold = () => { E.cards.set(v.id, { d, v }); return { ok: true, id: v.id, v }; }; if (r.ok) { E.reg = r.reg; return hold(); }
  if (!c || standing(E.reg, d, v.id).standing !== 'forked') return r;
  const h = hold(); await settle(); if (!E.refused.has(v.id)) return h; const why = E.refused.get(v.id); E.cards.set(v.id, c); await settle(); return no(why);
}
let asked = false, told = false;
/** ask the browser to hold on to what it keeps here. Firefox asks the player, so there it waits for the key file */
const lasting = (now) => { if (asked || !(now || navigator.userAgentData) || !navigator.storage || !navigator.storage.persist) return; asked = true; navigator.storage.persist().catch(() => {}); };
/** your cards are written down. A browser that cannot keep them is named, once, after the good news */
async function stored(parts = { tail: lives() }) {
  const ok = await put(parts); if (ok) lasting(); else if (E.away) throw GONE; else if (!told) { told = true; setTimeout(() => E.tell('This browser is not keeping your cards: its storage is full or switched off. Save your key file'), 2600); } return ok;
}
/** put a card's life on record; sheet: the one of yours it grew on. → { ok, id } | a refusal */
export const keep = (d, sheet = null) => inTurn(async () => { const { homes } = E.st, id = sheet && (await verify(d)).id; if (id) E.st.homes = { ...homes, [id]: sheet }; const r = await meet(d); if (!r.ok) E.st.homes = homes; else if (!r.had) await stored({ tail: lives(), game: E.st }); return r; });
/** your cards, strongest first where the number is known */
export const mine = () => [...E.cards.values()].filter((c) => c.v.owner === E.me.pub).map((c) => c.v);
export const lifeOf = (id) => (E.cards.has(id) ? E.cards.get(id).d : E.log && E.log.get(id)) || null;
export const lineOf = (id) => E.lines.get(id) || null;
export const isMine = (id) => E.cards.has(id) && E.cards.get(id).v.owner === E.me.pub;
/** is this key yours, or was it? */
export const isMe = (pub) => hands().includes(pub);

/** which records a card reads: a business by name, one of your own sheets, or nothing this browser holds */
export function homeOf(v) {
  const domain = v.genome.organs[0].split(' ')[2], set = setOfDomain(domain);
  if (set) return { set };
  const key = E.st.homes[v.id], own = E.owns.find((o) => (key ? o.key === key : o.name === domain));
  return own ? { own: { key: own.key, text: own.text, opts: own.opts }, sheet: own } : null;
}
async function rerun(receipt, v, k, d) {
  if (receipt.kind === 'drop') return { ok: true };                 // #0001's own receipt, checked when the drop was replayed
  const key = sha256Hex(v.id + ':' + k + ':' + JSON.stringify(receipt)), home = homeOf(v);
  if (E.checked.has(key) || !home) return { ok: true };             // a level measured on a sheet that is not here stands as whoever held the card signed it
  const r = await work('recheck', { ...home, sheet: undefined, dossier: d, receipt, k });
  if (r.ok) { E.checked.add(key); save('checked', [...E.checked]); }
  return r;
}
/** the drop's cards nobody on this device has been given yet, of one business */
export const freeOf = (set) => poolOf([...E.lines.values()].map((l) => ({ ...l, card: l.card })), set).filter((c) => !E.cards.has(c.id));
/** a card from the drop, signed over to you by the drop's maker (its key is public, so your browser can sign the gift) */
export const take = async (id) => {
  if (!E.log) await E.genesis; const d = E.log.get(id); if (!d) return no('the drop has no card ' + id);
  return inTurn(async () => { if (E.cards.has(id)) return no('that card has already been given out here'); const g = await give(d, E.maker, E.me.pub), r = g.ok ? await meet(g.dossier) : g; if (r.ok) await stored(); return r; });
};
let given = 0;
/** the next serial of yours, off the clock: two devices with one key never give the same */
export const nextSerial = () => (given = Math.max(given, Math.floor(Date.now() / 1000) - 1, ...[...E.cards.values()].filter((c) => c.v.maker === E.me.pub).map((c) => c.v.serial)) + 1);

/** a card as the table takes it: the recipes its mind grows from, its kit's after its own */
export function fielded(v) {
  const kit = ((E.st.loadouts[v.id] || {}).nodes || []).map((n) => E.cards.get(n.card)).filter((c) => c && c.v.owner === E.me.pub).map((c) => c.v);
  return { id: v.id, recipes: [v, ...kit].flatMap((x) => recipesOf(x).map((r) => r.recipe)), bar: Math.round(v.genome.gate.auc * 1e6) };
}

/** sign what a card carries as it all stands now: its kit cards, and the apps (by their item ids). Nothing carried is no kit */
export const wear = (id, nodes, tools = []) => inTurn(() => equip(id, nodes, tools));
async function equip(id, nodes, tools) {
  const items = (await heldApps()).filter((a) => tools.includes(a.v.id)); if (!nodes.length && !items.length) { delete E.st.loadouts[id]; keepState(); return { ok: true, loadout: null }; }
  const r = await work('equip', { cards: [id, ...nodes].map(lifeOf), items: items.map((a) => a.item), keys: E.me }); if (r.ok) { E.st.loadouts[id] = r.loadout; keepState(); } return r;
}
/** a kit is signed for each card as it stands: sign again after one changes, and take apart a kit whose card has gone */
async function refit() {
  for (const [id, lo] of Object.entries(E.st.loadouts)) {
    const held = [id, ...lo.nodes.map((n) => n.card)].map((c) => E.cards.get(c)); if (held.some((c) => !c || c.v.owner !== E.me.pub)) { delete E.st.loadouts[id]; keepState(); continue; }
    if ([lo.head, ...lo.nodes.map((n) => n.head)].every((h, k) => h === held[k].v.head)) continue; if (!(await equip(id, lo.nodes.map((n) => n.card), lo.tools)).ok) { delete E.st.loadouts[id]; keepState(); }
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
export const holdApp = (name) => inTurn(async () => {
  const has = (await heldApps()).find((a) => a.v.body.app === name); if (has) return { ok: true, id: has.v.id }; const { apps } = await gear(), r = await mintApp(E.me, apps, name), v = r.ok ? await verifyItem(r.item, apps) : r; if (!v.ok) return v;
  E.st.items = [...E.st.items, r.item].slice(-200); keepState(); return { ok: true, id: v.id };
});

// ── your record: what you made, and what your parties measured, each entry through its own gate (src/earn.mjs) ─────────
let filing = null;
export const logbook = () => (filing ||= (async () => {
  const { st } = E, vs = mine(), r = await work('ledger', { ledger: E.st.record || null, cards: vs.map((v) => lifeOf(v.id)), ids: vs.map((v) => v.id), items: (await heldApps()).map((a) => a.item), clears: E.st.clears, parties: E.st.parties || {}, bosses: [...worlds().values()], keys: E.me, at: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z') });
  if (r.ok && st === E.st) { st.record = r.ledger; keepState(); } return r;                    // not if the player has been read again meanwhile: it is filed the next time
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
/** a sheet laid out for the match worker, and kept with the player's others */
const spread = async (o) => { if (table.has.has(o.key)) return; table.has.add(o.key); await play('own', { key: o.key, text: o.text, opts: o.opts, plan: o.plan }); };
export const addSheet = (s) => inTurn(async () => { E.owns = [...E.owns.filter((o) => o.key !== s.key), s]; await spread(s); return put({ owns: E.owns, game: E.st }); });
/** the cards of yours that read one sheet */
export const grownFrom = (key) => mine().filter((v) => { const h = homeOf(v); return Boolean(h && h.own) && h.own.key === key; });
/** your cards whose sheet is not in this browser: dropped here again, it wakes them */
export const asleep = () => mine().filter((v) => !homeOf(v) && E.st.homes[v.id]);
/** what a card of a sheet carries when it is saved: written here where its sheet is, else the note it arrived with */
export async function noteFor(v) {
  const home = homeOf(v), n = E.notes[v.id]; if (home && home.set) return null;
  if (home) { const r = await work('note', { own: home.own, cards: [lifeOf(v.id)], title: home.sheet.title, plan: home.sheet.plan }); return r.ok ? { it: r.it } : r; }
  return n ? { sent: n.sent, it: { ...n.note, card: v.id } } : null;
}
/** a note's number and rules, as whoever measured them signed them: for a card whose sheet is not in this browser → { gate, rules, by, title } | null */
export const asSigned = (note) => (note && note.has ? { gate: note.gate, by: note.by, title: note.note.title, rules: note.note.mind.organs.flatMap((o) => o.body.rules).map((r) => ({ ...r, say: ruleOwn(r, note.note.plan), up: r.w > 0 })) } : null);
/** that note signed by you, with these rows of its sheet or none → { ok, note, sent } | null for a card that needs none | a refusal */
async function signed(v, table = null) {
  const n = await noteFor(v); if (!n || n.why) return n; if (n.sent) return { ok: true, sent: n.sent };
  const r = await work('signNote', { keys: E.me, it: { ...n.it, table } }); return r.ok ? { ok: true, note: { ...n.it, has: true, by: E.me.pub, table: null }, sent: { manifest: r.manifest, payloadB64: r.payloadB64 } } : r;
}
/**
 * Forget a sheet's rows, here and in every worker. Each of its cards keeps the note it would carry if it were saved now:
 * its rules, how a sheet is read for it and the scale it ranks on, so it scores sheets as before. → { ok } | a refusal
 */
export const dropSheet = (key) => inTurn(async () => {
  const list = grownFrom(key), notes = {}; for (const v of list) { const r = await signed(v); if (!r.ok) return r; notes[v.id] = { note: r.note, sent: r.sent }; }
  const gone = new Set(list.map((v) => v.id)); E.notes = { ...E.notes, ...notes }; E.owns = E.owns.filter((o) => o.key !== key); E.st.play.pins = E.st.play.pins.filter((id) => !gone.has(id));
  await Promise.all([put({ notes: E.notes, owns: E.owns, game: E.st }), ...[table, ...pool].map((h) => { h.has.delete(key); return h.ask({ op: 'unown', key }); })]); return { ok: true, cards: list.length };
});
/** a card as a picture. rows: send the sheet's rows with it, so it can be measured again and played anywhere */
export async function picture(id, rows = false) {
  const { v, d } = E.cards.get(id), n = await noteFor(v), home = homeOf(v); if (n && n.why) return n;
  return work('png', { card: d, keys: E.me, ...(n && n.sent ? { sent: n.sent } : n ? { it: { ...n.it, table: rows && home ? home.own.text : null } } : {}) });
}
/** what a card carried, put with a player's things: its rows as a sheet, or its note beside it. The rows are held in one place, so forgetting them forgets them */
function unpack(p, id, note, sent) {
  p.game.homes = { ...p.game.homes, [id]: note.data }; if (p.owns.some((o) => o.key === note.data)) return; if (!note.table) { p.notes = { ...p.notes, [id]: { note, sent } }; return; }
  p.owns = [...p.owns, { key: note.data, name: note.name, title: note.note.title, ask: sayQuestion(note.note.plan.question), text: note.table, opts: { target: 'outcome', positive: 'yes', name: note.name }, plan: note.note.plan, from: note.by }];
}
/** a card of yours arrives in a picture. What it carries is laid out first, so its levels can be measured on its own rows; if the card is refused, that goes too */
export const receive = (d, note, sent) => inTurn(async () => {
  await E.ready; const { notes, owns } = E, { homes } = E.st, v = await verify(d); if (!v.ok) return v;
  if (note && note.has) { const p = player(); unpack(p, v.id, note, sent); Object.assign(E, { notes: p.notes, owns: p.owns }); await Promise.all(p.owns.map(spread)); }
  const old = E.keys.find((k) => k.pub === v.owner), g = old ? await give(d, old, E.me.pub) : { ok: true, dossier: d }, r = g.ok ? await meet(g.dossier) : g; if (!r.ok) { Object.assign(E, { notes, owns }); E.st.homes = homes; return r; }
  await stored({ tail: lives(), notes: E.notes, owns: E.owns, game: E.st }); return r;
});
/** seal a grown mind as a card of yours; sheet: the one of yours it grew on */
export async function mint(name, fixed, sheet = null) {
  const s = await seal({ name, parents: [], gate: { auc: 0.6 }, organs: [fixed] }, E.me); if (!s.ok) return s;
  const serial = nextSerial(), c = await issue(s.text, E.me, { serial, to: E.me.pub, theme: themeOf(serial), generation: 0 }); return c.ok ? keep(c.dossier, sheet) : c;
}
const FULL = { level: 'this card’s life is full. It takes no more levels, and can still be fused or given on', skin: 'what is left of this card’s life is kept for levels and a gift: it takes no more skins' };
/** a card's life has room for 40 entries; the last is kept so it can always be given on (src/wallet.mjs) */
const change = (id, sign, what) => inTurn(async () => { const n = await sign(lifeOf(id)); if (!n.ok) return n; if (what && !room(n.dossier, what)) return no(FULL[what]); const r = await meet(n.dossier); if (r.ok) { await stored(); await refit(); } return r; });
/** can it take another level? null, or why not */
export const fullUp = (id) => (grows(lifeOf(id)) ? null : FULL.level);
/** add a proven receipt (a level), a new skin, or hand a card on */
export const grown = (id, receipt) => change(id, (d) => addReceipt(d, E.me, receipt), 'level');
export const skin = (id, theme) => change(id, (d) => reskin(d, E.me, theme), 'skin');
export const hand = (id, to) => change(id, (d) => give(d, E.me, to));

// ── the key file: a player, whole ─────────────────────────────────────────────────────────────────────────────────────
const hexOf = (k) => exportPriv(k).catch(() => null);      // null for a key this game kept locked on 28 December
const worth = (p) => p.tail.length + p.owns.length + p.game.play.played > 0;
/** others who have played in this browser, the last one first */
export const others = () => E.was.map((p) => { const keys = [p.key, ...p.keys].map((k) => k.pub); return { pub: p.key.pub, keys, cards: p.tail.filter((d) => keys.includes(ownerOf(d))).length, played: p.game.play.played }; }).reverse();
/** your key, your cards and the notes they carry, your kits, apps, hero and progress. Nothing is signed or changed by saving. rows: your sheets' rows too */
export const keyFile = (rows = false) => atOnce(async () => {
  let pkcs8 = await hexOf(E.me); if (!pkcs8) { const r = await renew(); if (!r.ok) return r; pkcs8 = await hexOf(E.me); } lasting(true);
  const old = (await Promise.all(E.keys.map(async (k) => ({ pub: k.pub, pkcs8: await hexOf(k) })))).filter((k) => k.pkcs8), cards = mine().map((v) => lifeOf(v.id)), notes = {}, sent = new Set();
  for (const v of mine()) { const h = homeOf(v), own = h && h.own, full = rows && own && !sent.has(own.key), r = await signed(v, full ? own.text : null); if (!r || !r.ok) continue; notes[v.id] = r.sent; if (full) sent.add(own.key); }
  E.st.play.saved = new Date().toISOString(); await put({ game: E.st });
  return { ok: true, name: 'digi-wallet-' + E.me.pub.slice(0, 8) + '.json', cards: cards.length, sheets: E.owns.length - sent.size, bytes: utf8(JSON.stringify({ kind: KIND, key: { pub: E.me.pub, pkcs8 }, old, cards, gone: lives().filter((d) => !cards.includes(d)), notes, hero: E.hero, game: E.st })) };
});
/** the player in a key file, as this browser keeps one */
async function read(f) {
  const open = async (k) => { const x = await importPriv(k.pkcs8).catch(() => null); return x && x.pub === k.pub ? x : null; }, key = await open(f.key); if (!key) return no('the key in this file is not the one it names');
  const p = { ...nobody(key), keys: (await Promise.all(f.old.map(open))).filter(Boolean), game: f.game || gameOf({}), hero: f.hero }, refused = [];
  for (const d of [...f.cards, ...f.gone]) {
    const v = await verify(d); if (!v.ok) { refused.push(v.why); continue; } p.tail.push(d); const sent = f.notes[v.id], n = sent ? await work('checkNote', { card: d, sent }) : null; if (n && n.ok) unpack(p, v.id, n, sent);
  }
  return { ok: true, p, refused };
}
/** Two records of one player as one. a's key signs from here on: what b's keys hold is signed over to it, and they stay beside it, so a gift signed
 *  to one of them still finds you. full: lives with no room left for that. cards: how many came */
async function one(a, b) {
  const to = a.key.pub, keys = [...new Map([...a.keys, b.key, ...b.keys].map((k) => [k.pub, k])).values()].filter((k) => k.pub !== to), pubs = [to, ...keys.map((k) => k.pub)], signer = (pub) => keys.find((k) => k.pub === pub), all = new Map(), full = []; let cards = 0;
  for (const d of a.tail) { const v = await verify(d); if (v.ok) all.set(v.id, d); }
  for (const d of b.tail) {
    const v = await verify(d), had = v.ok && all.get(v.id); if (!v.ok || (had && keeper(had, d, pubs) !== d)) continue;
    const k = signer(v.owner), g = k ? await give(d, k, to) : { ok: true, dossier: d }; if (!g.ok) { full.push(d); continue; } all.set(v.id, g.dossier); if (k || v.owner === to) cards++;
  }
  const same = b.key.pub === to, items = [], { apps } = !same && b.game.items.length ? await gear() : {};
  for (const item of b.game.items) { const v = same ? null : await verifyItem(item, apps), k = v && v.ok && signer(v.owner), g = k ? await giveItem(item, k, to, apps) : null; items.push(g && g.ok ? g.item : item); }
  return { full, cards, p: { key: a.key, keys, tail: [...all.values()], game: joined(a.game, { ...b.game, items }), owns: [...b.owns.filter((o) => !a.owns.some((x) => x.key === o.key)), ...a.owns], notes: { ...b.notes, ...a.notes }, hero: same ? laterOf(a.hero, b.hero) : a.hero || b.hero, 'hero-memory': a['hero-memory'] || b['hero-memory'] } };
}
/** Go on as this player, and hear what the record says of every card. One it refuses goes back to how it was here (held: the lives before), or out → [{ id, why }] */
async function goOn(p, held) {
  Object.assign(p.game.play, { sound: E.st.play.sound, rope: E.st.play.rope }); await become(p); await E.ready; const out = [], here = new Map(); for (const d of held) { const v = await verify(d); if (v.ok) here.set(v.id, { d, v }); }
  for (const [id, why] of E.refused) { const c = here.get(id); if (c && JSON.stringify(c.d) === JSON.stringify(E.cards.get(id).d)) continue; out.push({ id, why }); if (c) E.cards.set(id, c); else E.cards.delete(id); }
  if (out.length) await settle(); await refit();
  if (!(await heroNow()) && E.hero) { const h = await heroOk(E.hero); if (h.ok && isMe(h.owner) && isMine(h.card)) await crowned(h.card, h.caps, h.budget); } return out;     // crowned with a key you had before: crowned again with the one you have
}
const knows = (a, b) => [a.key, ...a.keys].some((k) => k.pub === b.key.pub);       // b's key is a's, or was
/** Open a key file and go on as the player in it. If that is you, on this device or with a key you had before, the two records become one. Anybody else who has played here stays in this browser, whole */
export const openKeyFile = (file) => atOnce(async () => {
  const f = playerOf(file), x = f.ok ? await read(f) : f; if (!x.ok) return x; await E.ready; const now = player(), { was } = E, { p } = x, had = [now, ...was].find((q) => knows(q, p) || knows(p, q)) || null;
  try {
    const next = had ? (await one(...(knows(had, p) ? [had, p] : [p, had]))).p : p, out = await goOn(next, had ? had.tail : []), stays = had !== now && worth(now);
    E.was = [...was.filter((q) => q !== had), ...(stays ? [now] : [])]; await stored({ ...player(), was: E.was }); return { ok: true, cards: mine().length, played: E.st.play.played, refused: [...x.refused, ...out.map((o) => o.why)], stays };
  } catch (e) { E.was = was; await become(now); if (e === GONE) throw e; return no('this key file could not be opened'); }
});
/** go on as somebody else who has played in this browser; whoever is here now stays, whole */
export const goOnAs = (pub) => atOnce(async () => {
  const next = E.was.find((p) => p.key.pub === pub), now = player(); if (!next) return no('that player is not in this browser');
  Object.assign(next.game.play, { sound: E.st.play.sound, rope: E.st.play.rope }); E.was = [...E.was.filter((p) => p !== next), ...(worth(now) ? [now] : [])]; await become(next); await stored({ ...player(), was: E.was }); return { ok: true, cards: mine().length };
});
/** another player of this browser and you, as one, with the key you have now. A card that cannot be signed over stays with theirs */
async function fetchOver(pub) {
  const from = E.was.find((p) => p.key.pub === pub); if (!from) return no('that player is not in this browser'); await E.ready; const now = player(), { was } = E;
  try {
    const { p, full, cards } = await one(now, from), out = new Set((await goOn(p, now.tail)).map((o) => o.id)), stay = [...full]; for (const d of from.tail) { const v = await verify(d); if (v.ok && out.has(v.id)) stay.push(d); }
    E.was = [...was.filter((q) => q !== from), ...(stay.length ? [{ ...from, tail: stay, game: gameOf({}), owns: [], hero: null }] : [])]; await stored({ ...player(), was: E.was }); return { ok: true, cards, stay: stay.length };
  } catch (e) { E.was = was; await become(now); if (e === GONE) throw e; return no('their cards could not be signed over: nothing was changed'); }
}
export const bringOver = (pub) => atOnce(() => fetchOver(pub));
/** A key this game kept locked cannot go into a file. Once, and only for a key made on 28 December: a new key, and everything signed over to it */
async function renew() {
  const now = player(), { was } = E; E.was = [...was, now]; await become(nobody(await generate())); const r = await fetchOver(now.key.pub); if (!r.ok) { E.was = was; await become(now); } return r;
}

// ── the hero ──────────────────────────────────────────────────────────────────────────────────────────────────────────
async function crowned(id, caps, budget) {
  const { v } = E.cards.get(id), home = homeOf(v), r = await crown(E.me, { card: id, set: home && home.set, theme: v.theme, caps, budget, at: new Date().toISOString() });
  if (r.ok) Object.assign(E, { hero: r.hero, heroId: id }); return r;
}
export const crownCard = (id, caps = ['talk'], budget = 0) => inTurn(async () => { const r = await crowned(id, caps, budget); if (r.ok) await save('hero', r.hero); return r; });
/** the hero as its pass stands, and how far it has come */
export async function heroNow() {
  const ok = E.hero ? await heroOk(E.hero) : null; if (!ok || !ok.ok || ok.owner !== E.me.pub || !isMine(ok.card)) { E.heroId = null; return null; }
  E.heroId = ok.card; const did = E.st.heroActs[ok.card] || {}, m = E.memory && E.memory.memory;
  return { ...ok, level: levelOf({ crowned: true, asked: did.asked || 0, remembered: m ? Object.entries(m).reduce((s, [k, l]) => s + (k !== 'skin' && Array.isArray(l) ? l.length : 0), 0) : 0, trained: facts(E.cards.get(ok.card).v).stage, keyed: did.keyed || 0, geared: E.st.loadouts[ok.card] ? 1 : 0 }) };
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
  const [man, vocab, admission, maker, kept] = await Promise.all([json('drop/manifest.json'), json('data/vocab.json'), json('drop/admission.json'), demoMaker(), claim().catch(() => ({ look: true }))]);
  Object.assign(E, { man, vocab, admission, maker }); for (const l of [{ ...man.first, serial: 1 }, ...man.cards]) E.lines.set(l.card, l);
  for (const [k, x] of Array.isArray(kept.known) ? kept.known : []) known.set(k, x);
  await enter(kept); if (E.away) seen(); return E;                 // a tab opened behind another has the game once it is looked at
}
export const seeds = seedsFor;
export { chaptersOf, facts };
