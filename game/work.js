// game/work.js — THE SLOW WORK, OFF THE BOARD: painting faces, measuring builds, growing, levelling, fusing, raids and
// duels, each by the same mutation-gated kernel the tests judge. Two or three of these run at once (game/engine.js).
//
// The I/O shell: it fetches, checks the cards it is handed (each is verified here before anything is measured) and
// passes the kernels' own answers back. The key that signs a strike, a duel or a fusion comes with the job and is not kept.
import { SETS, openSet, ownGround, viewOf, digest, departments } from '../src/data.mjs';
import { organOf, searchOf, level, mindOf, seedsFor, rerun as rerunLevel, scoreRow } from '../src/mind.mjs';
import { verify, facts, issue, give, encode } from '../src/dossier.mjs';
import { replay as replayLog, record, dossierOf, empty } from '../src/registry.mjs';
import { checkDrop, decoderHash, themeOf, demoMaker } from '../src/drop.mjs';
import { recipeOf, measure, signRerun, proofOf } from '../src/build.mjs';
import { shrink, checkShrink } from '../src/shrink.mjs';
import { breed, birthCheck } from '../src/breed.mjs';
import { kitted, equip, kitChallenge, kitAccept, kitDuel } from '../src/kit.mjs';
import { challenge, accept, duel } from '../src/arena.mjs';
import { replay as framesOf } from '../src/replay.mjs';
import { strike, partyStrike, partyOf } from '../src/raid.mjs';
import { consent } from '../src/mesh.mjs';
import { cardOf, readCard } from '../src/card.mjs';
import { bracketOf, playOut } from '../src/tournament.mjs';
import { paintArt, spriteOf, checkFacts, THEMES, RAR, PIXEL } from '../vendor/pixelwhisperer/kards/kardart.mjs';
import { paintBack } from '../vendor/pixelwhisperer/kards/back.mjs';
import { buildSigil, comboName } from '../vendor/pixelwhisperer/kards/build.mjs';
import { bossSprite } from '../vendor/pixelwhisperer/kards/raid.mjs';
import { generate } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/keys.mjs';
import { sha256Hex } from '../vendor/dex-frontier/vendor/living-seed/vendor/seed-library/sha256.mjs';

const at = (p) => new URL('../' + p, import.meta.url), json = (p) => fetch(at(p)).then((r) => r.json()), bytesOf = async (p) => new Uint8Array(await (await fetch(at(p))).arrayBuffer());
const no = (why) => ({ ok: false, why });
const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make().catch((e) => { kept.delete(key); throw e; })); return kept.get(key); };

/** a business by its name, or an own table by the text its owner dropped: { set } | { own: { text, opts } } */
const groundOf = (m) => (m.own ? once('own:' + m.own.key, async () => { const g = ownGround(m.own.text, m.own.opts); if (!g.ok) throw new Error(g.why); return g; })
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

const ops = {
  /** replay the drop and every public give from nothing: each seal and signature, with the decoder the page itself runs */
  async drop() {
    const [man, log, pub] = await Promise.all([json('drop/manifest.json'), json('drop/log.json'), json('registry/log.json').catch(() => [])]), files = {}, t0 = performance.now();
    await Promise.all(Object.keys(man.decoder.files).map(async (p) => { files[p] = await digest(await bytesOf('decoder/v1/' + p)); }));
    const decoder = decoderHash(files), glog = log.slice(0, man.first.receipt.cards);
    const r = await replayLog([...log, ...pub], { rerun: async (receipt, v, k, d) => (receipt.kind === 'drop' ? checkDrop(receipt, { decoder, log: glog, maker: man.maker }) : rerunLevel(receipt, v, k, d, { ground: await groundOf({ set: v.genome.organs[0].split(' ')[2].split('-')[0] }) })) });
    return r.ok ? { reg: r.reg, ms: Math.round(performance.now() - t0), n: log.length, decoder, whole: decoder === man.decoder.hash } : r;
  },
  face,
  back({ maker, theme }) { const p = paintBack({ serial: null, maker }, theme, LW, LH); return p.ok ? { px: rgba(p.px, LW * LH), w: LW, h: LH } : p; },
  boss({ key, scale }) { return bossSprite(key, scale); },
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
  async prove(m) { const g = await groundOf(m), vs = await dossiers(m), s = await signRerun(m.keys, m.receipt, m.build, vs, g); return s.ok ? { rerun: s.rerun, proof: await proofOf(m.receipt, m.build, vs, g, [...(m.reruns || []), s.rerun]) } : s; },
  /** grow a mind on a table: the search's own dice, at the size asked for */
  async grow(m) {
    const g = await groundOf(m), domain = m.domain || g.ds.name, t0 = performance.now(), o = organOf(searchOf(domain, m.seed, m.grow), viewOf(g, domain), m.bar);
    return o.ok ? { fixed: o.fixed, gate: o.gate, state: o.state, rules: o.body.rules, ms: Math.round(performance.now() - t0) } : o;
  },
  async level(m) { const g = await groundOf(m), [v] = await dossiers(m); return level(v, g, { domain: m.domain, seed: m.seed }); },
  async fuse(m) {
    const g = await groundOf(m), [a, b] = await dossiers(m), r = await breed(a, b, g, m.keys, { seed: 1 + a.receipts.length + b.receipts.length, name: m.name });
    if (!r.born) return { born: false, why: r.why, tries: r.tries, parents: [mindOf(a, g).gate, mindOf(b, g).gate] };
    const c = await issue(r.genome, m.keys, { serial: m.serial, to: m.keys.pub, theme: themeOf(m.serial), generation: Math.max(a.generation, b.generation) + 1 }), v = await verify(c.dossier);
    return { born: true, dossier: c.dossier, gate: r.gate, parents: r.parents, tries: r.tries, check: birthCheck(v, a, b, g) };
  },
  async kit(m) { const g = await groundOf(m), [v, ...nodes] = await dossiers(m), r = kitted(v, nodes, g); return r.ok ? { gate: r.gate, alone: r.alone, lift: r.lift, slots: r.slots, rows: r.rows } : r; },
  async shrink(m) { const g = await groundOf(m), vs = await dossiers(m), b = recipeOf(vs, g), r = b.ok ? await shrink(m.keys, b.build, vs, g, { k: m.k }) : b; return r.ok ? { shrink: r.shrink, check: await checkShrink(r.shrink, b.build, vs, g, {}) } : r; },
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
      return d.ok ? { receipt: d.receipt, signed: { challenge: ch.challenge, accept: ac.accept }, scores: d.scores, y: d.y, kitted: true } : d;
    }
    const ch = await challenge(m.keys, vA, nonce); if (!ch.ok) return ch;
    const ac = await accept(rival, vB, ch.challenge); if (!ac.ok) return ac;
    const d = await duel(vA, vB, g, { challenge: ch.challenge, accept: ac.accept });
    return d.ok ? { receipt: d.receipt, signed: { challenge: ch.challenge, accept: ac.accept }, scores: d.scores, y: d.y } : d;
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
  async frames(m) { const g = await groundOf(m), [a, b] = await dossiers({ cards: m.cards }); return framesOf(m.receipt, a, b, g, m.signed); },
  async strike(m) { return strike(m.keys, await groundOf({ set: m.set }), m.domain, m.k); },
  /** a party at a world boss: each card consents by its owner's key, then the real join is measured on all of its cases */
  async party(m) {
    const g = await groundOf({ set: m.boss.set }), vs = await dossiers(m), list = [];
    for (const v of vs) { const c = await consent(m.keys, v, partyOf(m.boss.set)); if (!c.ok) return c; list.push({ v, consent: c.consent }); }
    const r = await partyStrike(m.boss, list, g);
    return r.ok ? { clear: r.clear, cleared: r.cleared, best: r.best, members: r.mesh.members.map((x) => ({ card: x.card, joined: x.joined, share: x.share, contribution: x.contribution, why: x.why || null })) } : r;
  },
  /** a card's own number on its business, and how its departments stand there */
  async read(m) { const g = await groundOf(m), vs = await dossiers(m); return { rows: g.ds.gateRows.length, cards: vs.map((v) => { const x = mindOf(v, g); return { id: v.id, gate: x.gate, organs: x.organs.map((o) => ({ domain: o.domain, state: o.state, gate: o.gate, rules: o.body ? o.body.rules : [] })) }; }), departments: departments(g) }; },
  /** the score a grown mind gave each case it was judged on: what a new row is ranked against */
  async judged(m) { const g = await groundOf(m), [v] = await dossiers(m), x = mindOf(v, g); return { scores: g.ds.gateRows.map((i) => scoreRow(x, g, i)), mind: { organs: x.organs, coupling: x.coupling, threshold: x.threshold } }; },
  async png(m) { const r = await cardOf(m.card, paintArt); return r.ok ? { png: r.png } : r; },
  async readPng(m) { const r = await readCard(m.bytes, paintArt); return r.ok ? { dossier: r.dossier } : r; },
};

self.onmessage = async ({ data: m }) => {
  let r;
  try { r = Object.prototype.hasOwnProperty.call(ops, m.op) ? { ok: true, ...(await ops[m.op](m)) } : no('unknown work'); } catch (e) { r = no(String((e && e.message) || e)); }
  const move = [r.px, r.back, r.png].filter((x) => x && x.buffer instanceof ArrayBuffer).map((x) => x.buffer);
  self.postMessage({ n: m.n, r }, move);
};
