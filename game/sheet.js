// game/sheet.js — YOUR SPREADSHEET BECOMES A CARD. One drop, no form: the sheet is read, the likeliest question is asked
// of it, minds grow on it side by side, and the best one's score on rows it never saw climbs until it is played.
//
// Nothing here sends anything anywhere: the file is opened in this page, read in a worker, kept in this browser.
// Part of the I/O shell; reading, planning and scoring a sheet are src/sheet.mjs and src/book.mjs, growing is src/mind.mjs.
import { E, work, sheetWork, each, mint, addSheet, dropSheet, asleep, noteFor, keepState } from './engine.js';
import { nameOf, pts, num, ruleOwn, linesOf, ASKS } from './words.js';
import { el, fill, btn, download, busy, legend } from './dom.js';
import { utf8 } from '../vendor/dex-frontier/vendor/living-seed/vendor/keys/canon.mjs';
import { ROUNDS, searchesOf, sayQuestion, LEAST } from '../src/sheet.mjs';

const BAR = 0.6, BIG = 40e6;
const NUMBER = /\.(numbers|ods|xls|pdf|docx?)$/i;

export function sheetViews({ P, art, sound }) {
  const V = {}; let job = null, catcher = null;

  /** as many whole words of a name as fit; a single word too long is cut */
  const whole = (s, most, gap) => { if (s.length <= most) return s; const end = s.lastIndexOf(gap, most); return s.slice(0, end > 0 ? end : most); };
  /** a file's own name as a card's: a title to read, and a short name to grow under that no other sheet has */
  function called(file) {
    const plain = String(file.name || 'sheet').replace(/\.[^.]*$/, '').replace(/[_\-.]+/g, ' ').replace(/\s+/g, ' ').trim() || 'My sheet', title = whole(plain.charAt(0).toUpperCase() + plain.slice(1), 24, ' ');
    let base = whole(plain.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^[^a-z]+|-+$/g, ''), 18, '-') || 'sheet'; if (Object.prototype.hasOwnProperty.call(ASKS, base.split('-')[0])) base = 'my-' + base;
    let name = base; for (let k = 2; E.owns.some((o) => o.name === name); k++) name = base + '-' + k; return { title, name };
  }
  /** a file as a sheet's text: a CSV as it is, a workbook as the table in it */
  async function textOf(file) {
    if (file.size > BIG) return { ok: false, why: 'This file is ' + Math.round(file.size / 1e6) + ' MB and the most read here is 40' }; const bytes = new Uint8Array(await file.arrayBuffer());
    if (/\.xls[xm]$/i.test(file.name) || (bytes[0] === 80 && bytes[1] === 75)) return work('book', { bytes }); if (NUMBER.test(file.name)) return { ok: false, why: 'Save it as .xlsx or .csv, then drop that' };
    return { ok: true, text: new TextDecoder().decode(bytes) };
  }

  // ── the door: drop a sheet, or try it on a public one ─────────────────────────────────────────────────────────────────
  const drop = (label, on) => el('button', { type: 'button', class: 'dropzone', onclick: on }, el('b', {}, label), el('span', {}, 'CSV or Excel · or drop the file anywhere'));
  V.sheet = async (arg) => {
    if (arg && arg.file) return open(arg.file); if (job && job.live) return shown();
    const kept = E.owns.map((o) => ({ o, v: [...E.cards.values()].map((c) => c.v).find((v) => E.st.homes[v.id] === o.key) })).filter((x) => x.v).slice(-3), [sleeps] = asleep(), its = sleeps && E.notes[sleeps.id];
    return [P.head('Your sheet becomes a card'), drop('Choose a spreadsheet', () => pick((f) => P.show('sheet', { file: f }))),
      el('ul', { class: 'facts' }, el('li', {}, 'One row for each customer, order, call or machine'), el('li', {}, 'One column with two answers: churned, paid, renewed, failed'), el('li', {}, 'Its power is its score on rows it never saw'), el('li', {}, 'Read in this page. Nothing is uploaded: the page may only talk to itself'), its ? el('li', {}, nameOf(sleeps.id) + ' wakes when its sheet, ' + its.note.note.title + ', is dropped here again') : null),
      el('div', { class: 'row' }, btn('No file? Try IBM’s sample: 7,043 phone customers', async () => { const b = await (await fetch('data/telco-churn.csv')).blob(); P.show('sheet', { file: new File([b], 'phone customers.csv') }); }), kept.map(({ v }) => btn(nameOf(v.id) + ': ' + E.owns.find((o) => o.key === E.st.homes[v.id]).title, () => P.show('card', v.id))))];
  };
  V.sheet.wide = true;
  function pick(then) { catcher = then; P.pickFile(); }
  /** a file chosen or dropped while something here is waiting for one */
  P.catch = (file) => { const c = catcher; catcher = null; if (c) c(file); return Boolean(c); };

  async function open(file) {
    if (job) job.live = false; const t = await textOf(file); if (!t.ok) return refused(t.why); const key = 'sheet/' + performance.now(), s = await sheetWork('sheet', { key, text: t.text }); if (!s.ok) return refused(s.why);
    const v = await wakes(key); if (v) { await P.inform([v.id]); art.fresh(v.id); P.prepare(); P.say(nameOf(v.id) + ' is awake: its sheet is back'); setTimeout(() => P.show('card', v.id)); return []; }
    if (!s.questions.length) return refused('No column here has two answers with ' + LEAST + ' rows of each, so there is nothing to predict yet'); job = { key, ...called(file), ...s, at: 0, live: true }; ask(0); return [box];
  }
  /** A card of yours whose sheet was not in this browser: this may be it. The same rows, asked the same, have the same seal, so it is known for certain. → the card, awake, or null */
  async function wakes(key) {
    for (const v of asleep()) { const n = E.notes[v.id] && E.notes[v.id].note; if (!n || !n.has) continue; const question = n.note.plan.question, p = await sheetWork('plan', { key, question, name: n.name }); if (!p.ok || p.ground !== E.st.homes[v.id]) continue; await addSheet({ key: p.ground, name: n.name, title: n.note.title, ask: sayQuestion(question), text: p.text, opts: p.opts, plan: p.plan }); return v; }
    return null;
  }
  const refused = (why) => [P.head('Not this one'), el('p', { class: 'red' }, why), el('div', { class: 'row' }, btn('Choose another', () => pick((f) => P.show('sheet', { file: f })), { class: 'go' }), btn('Close', P.leave))];

  // ── growing: a few minds side by side, then deeper ones, the best so far always ready to play ────────────────────────
  async function ask(k) {
    const j = job, turn = (j.turn = (j.turn || 0) + 1); Object.assign(j, { at: k, best: null, runs: [], over: false, id: null, plan: null }); draw();
    const p = await sheetWork('plan', { key: j.key, question: j.questions[k].q, name: j.name }); if (j !== job || turn !== j.turn) return null; if (!p.ok) { j.why = p.why; j.over = true; draw(); return null; }
    j.plan = p; j.why = ''; const own = { key: p.ground, text: p.text, opts: p.opts }; draw();
    Promise.all(each('grow', searchesOf(p.ground).map((x) => ({ own, ...x, bar: BAR }))).map((q) => q.then((r) => { if (j !== job || turn !== j.turn || j.id) return; if (r.ok) { j.runs.push(r.gate); if (!j.best || r.gate > j.best.gate) { j.best = r; sound.play('keep', r.gate / 1e6); } } draw(); }))).then(() => { if (j === job && turn === j.turn && !j.id) { j.over = true; draw(); } });
    return null;
  }
  const live = () => job && job.best && job.best.state === 'live', box = el('div', {});
  function draw() { if (P.open === 'sheet') fill(box, view()); }
  function shown() { fill(box, view()); return [box]; }
  function view() {
    const j = job, b = j.best, p = j.plan, q = j.questions[j.at].q, done = j.runs.length, say = j.why || (j.over && b && !live() ? 'Best mind: ' + pts(b.gate) + '. A card needs 60, so this column cannot be read from the rest yet. Ask it something else' : '');
    return [P.head(j.title, num(j.rows) + ' rows · ' + j.columns + ' columns'),
      el('div', { class: 'chips' }, j.questions.slice(0, 6).map((x, k) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(k === j.at), onclick: () => ask(k) }, x.say + '?'))), j.questions.length > 1 ? el('p', { class: 'note' }, 'Ask it any of these' + (j.questions.slice(0, 6).some((x) => 'over' in x.q) ? '. A column of numbers is asked about its middle value' : '')) : null,
      el('div', { class: 'grow' }, el('p', { class: 'huge' + (live() ? ' on' : '') }, b ? pts(b.gate) : '50.0'), el('div', { class: 'meter', role: 'progressbar', 'aria-valuemin': '50', 'aria-valuemax': '100', 'aria-valuenow': b ? pts(b.gate) : '50' }, el('i', { style: 'width:' + Math.max(0, ((b ? b.gate : 500000) - 500000) / 5000) + '%' }), el('u', { style: 'left:20%' })), el('p', { class: 'note' }, say || (p ? 'of 100, on ' + num(p.judged) + ' rows it never saw. A coin toss gets 50 · ' + done + ' of ' + ROUNDS.length + ' minds grown, on ' + num(p.grown) + ' others' : 'Reading…'))),
      b ? el('ul', { class: 'rules' }, linesOf(b.rules.slice().sort((x, y) => Math.abs(y.w) - Math.abs(x.w)).map((r) => ({ ...r, say: ruleOwn(r, p.plan) }))).slice(0, 5).map((r) => el('li', { class: r.up ? 'up' : 'down' }, r.say))) : null, b ? legend(j.questions[j.at].say) : null,
      p && p.plan.out.length ? el('p', { class: 'note' }, 'Left out: ' + p.plan.out.slice(0, 3).map((o) => o.name + ' (' + o.why + ')').join(', ') + (p.plan.out.length > 3 ? ' and ' + (p.plan.out.length - 3) + ' more' : '')) : null,
      el('div', { class: 'row' }, btn(j.id ? 'Sealing…' : 'Play it', () => seal(q, true), { class: 'go', disabled: !live() || j.id }), btn('Keep it', () => seal(q, false), { disabled: !live() || j.id }), btn('Another sheet', () => pick((f) => P.show('sheet', { file: f }))))];
  }
  /** the best mind so far, sealed as a card of yours */
  async function seal(q, playNow) {
    const j = job; if (j.id) return; j.id = 'sealing'; draw(); const p = j.plan; await addSheet({ key: p.ground, name: j.name, title: j.title, ask: j.questions[j.at].say, text: p.text, opts: p.opts, plan: p.plan });   // first the sheet, then the card with its place on it: the page may be closed at any moment
    const r = await mint(j.name, j.best.fixed, p.ground); if (!r.ok) { j.id = null; await dropSheet(p.ground); draw(); return P.say(r.why, true); } j.live = false; job = null; art.fresh(r.id); await Promise.all([P.inform([r.id]), art.ready([r.id], 900)]); E.st.play.grew++; keepState();
    P.say(nameOf(r.id) + ' is a card: ' + pts(j.best.gate)); if (playNow) P.playIt(r.id); else { P.show('card', r.id); P.prepare(); }
  }

  // ── a card at work: a new sheet, every row ranked and called ─────────────────────────────────────────────────────────
  V.score = async (arg) => {
    const own = typeof arg === 'string', n = own ? await noteFor(E.cards.get(arg).v) : null, note = own ? n && n.it && n.it.note : arg.note, name = own ? nameOf(arg) : arg.name, out = el('div', { class: 'out', role: 'status' }); if (!note) return [P.head('Score a sheet'), el('p', { class: 'red' }, (n && n.why) || 'Only a card grown on a sheet can score one')];
    const run = async (file) => {
      if (P.open !== 'score') await P.show('score', arg); const spot = document.querySelector('.panel.show .out') || out, t = await textOf(file); if (!t.ok) return P.failed(spot, t.why); const r = await busy(spot, 'Scoring every row', work('score', { text: t.text, note })); if (!r.ok) return P.failed(spot, r.why);
      const save = () => download(utf8(r.csv), String(file.name).replace(/\.[^.]*$/, '') + '-scored.csv', 'text/csv'); save(); sound.play('land', 0.8); fill(spot, el('p', { class: 'big' }, num(r.yes), el('small', {}, ' of ' + num(r.n) + ' rows called yes')), el('ul', { class: 'facts' }, el('li', {}, 'Saved: your sheet with a rank, a call and the reasons'), el('li', {}, 'Rank 0 to 100: how many cases it was judged on score lower'), el('li', {}, 'Why: the rules each row met, for and against'), el('li', {}, 'Sort by rank, start at the top')), el('div', { class: 'row' }, btn('Save again', save)));
    };
    P.scoring = run; const cols = [...new Set(note.plan.measures.map((m) => m.from))];
    return [P.head(name + ' scores a sheet', note.title), drop('Choose the sheet to score', () => pick(run)), el('ul', { class: 'facts' }, el('li', {}, 'It reads ' + cols.slice(0, 6).join(', ') + (cols.length > 6 ? ' and ' + (cols.length - 6) + ' more' : '')), el('li', {}, 'Every row gets a rank, a yes or no, and why'), el('li', {}, 'Done in this page: nothing is uploaded')), out, el('div', { class: 'row' }, own ? btn('Back', () => P.show('card', arg)) : btn('Close', P.leave))];
  };
  return V;
}
