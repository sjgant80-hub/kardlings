// game/codex.js — THE CODEX: the numbers inside the panels that explain the game. The panels themselves are plain HTML in
// index.html (short lines, never a page to read); this fills in what only a run can say: one real case read by a real
// card, the drop replayed in this browser, the mutation gate's receipt and its age, and what the work costs by hand.
//
// Part of the I/O shell. Every figure is a kernel's: src/mind.mjs, src/registry.mjs, src/evidence.mjs, src/cost.mjs,
// src/teamcase.mjs, with prices from data/prices.lock.json and the estate's basis, each with its source and date.
import { E, work } from './engine.js';
import { nameOf, askOf, num, linesOf } from './words.js';
import { $, el, fill, btn } from './dom.js';
import { costCase, YEARS } from '../src/cost.mjs';
import { teamCase } from '../src/teamcase.mjs';
import { readReceipt, standingOf, ageOf, agoText, WINDOW_DAYS } from '../src/evidence.mjs';

const json = (p) => fetch(p).then((r) => (r.ok ? r.json() : null)).catch(() => null);

export function codexViews({ P, sound }) {
  const V = {}; let at = 0, busy = false, lock = null, basis = null;

  // ── one case, read by a card ──────────────────────────────────────────────────────────────────────────────
  V.how = async (_, page) => {
    const spot = $('#trace', page), first = [...E.lines.values()].filter((l) => l.domain === 'telco-account').sort((a, b) => b.gate - a.gate)[0], a = askOf('telco');
    const go = async () => { if (busy) return; busy = true; const r = await work('trace', { set: 'telco', cards: [first.card], n: (at += 137) }); busy = false; if (!r.ok) return fill(spot, el('p', { class: 'red' }, r.why)); const place = Math.round((100 * r.below) / r.of), right = r.call === r.was;
      return fill(spot, el('h3', { class: 'ends' }, nameOf(first.card) + ' reads one customer', el('span', {}, 'points')), el('ul', { class: 'rules' }, linesOf(r.rules).map((x) => el('li', { class: (x.up ? 'up' : 'down') + (x.on ? '' : ' off') }, x.say, el('b', {}, x.on ? (x.w > 0 ? '+' : '−') + Math.abs(x.w).toFixed(1) : '')))), el('div', { class: 'meter' }, el('i', { style: 'width:' + place + '%' })), el('p', { class: 'note' }, 'Likelier to leave than ' + place + ' of every 100'),
        el('p', { class: 'big word ' + (right ? 'teal' : 'red') }, nameOf(first.card) + ' says: ' + (r.call ? a.yes : a.no), el('small', {}, ' · what happened: ' + (r.was ? a.yes : a.no) + (right ? ' ✓' : ' ✗'))), el('div', { class: 'row' }, btn('Another customer', () => { sound.play('over'); go(); }))); };
    fill(spot, el('p', { class: 'wait' }, 'Opening the records…')); go();
  };

  // ── what this browser has checked, and what GitHub's runner did ─────────────────────────────────────────────────────
  V.proof = async (_, page) => {
    const here = $('#proof-here', page), gate = $('#proof-gate', page); E.ready.then((w) => fill(here, el('b', { class: 'teal' }, num(w.n)), ' cards replayed from nothing in this browser, in ' + (w.ms / 1000).toFixed(1) + ' s'), (e) => fill(here, el('b', { class: 'red' }, String(e.message || e))));
    const got = readReceipt(await json('data/witness/receipt.json')); if (!got.ok) return fill(gate, el('b', { class: 'red' }, got.why)); const x = got.r, now = Date.now(), age = ageOf(x.finished, now), then = Math.max(now, Date.parse(x.finished)), hash = async (src) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await (await fetch(src)).arrayBuffer()))].map((b) => b.toString(16).padStart(2, '0')).join('');
    // on a device whose clock is behind the receipt, the files are still compared: as of the moment it was written
    const stand = await Promise.all(x.kernels.map(async (k) => standingOf(x, { src: k.src, sha256: await hash(k.src).catch(() => '') }, then, WINDOW_DAYS))), good = stand.filter((s) => s.state === 'held' || s.state === 'stale').length;
    return fill(gate, el('b', { class: 'teal' }, num(x.killed) + ' of ' + num(x.total)), ' broken copies caught across ' + x.kernels.length + ' rule files, on GitHub’s own machine', age.ok ? ' ' + agoText(age.days) : '', '. ', el('b', { class: good === stand.length ? 'teal' : 'red' }, good + ' of ' + stand.length), ' are byte for byte the files this page runs · ', el('a', { href: 'https://github.com/sjgant80-hub/kardlings/actions/runs/' + x.run, target: '_blank', rel: 'noopener' }, 'see the run'));
  };

  // ── what the same work costs: by hand, rented, and on your own card ─────────────────────────────────────────────────
  const money = (x) => (x < 0.01 ? 'under 1p' : x < 100 ? '£' + x.toFixed(2) : '£' + num(Math.round(x)));
  V.brochure = async (_, page) => {
    lock ||= await json('data/prices.lock.json'); basis ||= await json('vendor/sovereign-enterprise/data/basis.json'); const cases = $('#c-cases', page), minutes = $('#c-minutes', page), seats = $('#c-seats', page), out = $('#c-out', page);
    const tell = () => {
      const n = Math.round(10 ** Number(cases.value) / 100) * 100, m = Number(minutes.value), s = Number(seats.value); $('#c-cases-n', page).textContent = num(n) + ' cases a year'; $('#c-minutes-n', page).textContent = m + (m === 1 ? ' minute' : ' minutes') + ' each by hand'; $('#c-seats-n', page).textContent = s + (s === 1 ? ' seat' : ' seats') + ' of rented AI';
      const c = costCase({ cases: n / 12, minutes: m, tokensIn: 150, tokensOut: 2, ms: 0.1 }, lock), t = teamCase(basis, { cases: Math.max(1, Math.round(n / 12)), minutes: m, seats: s, years: YEARS }); if (!c.ok || !t.ok) return fill(out, el('p', { class: 'red' }, c.why || t.why));
      const rows = [['Read by hand', c.total.hand, 'foe'], ['Rented AI seats', t.over.rentSeats - t.over.today, 'foe'], ['Rented AI by the call', c.total.rented, 'foe'], ['Your own card', c.total.card, 'me']], top = Math.max(...rows.map((r) => r[1]));
      return fill(out, el('ul', { class: 'rows cost' }, rows.map(([label, x, cls]) => el('li', { class: cls }, el('b', {}, label), el('span', { class: 'track' }, el('u', { class: cls, style: 'width:' + Math.max(0.6, (100 * x) / top).toFixed(1) + '%' })), el('span', { class: 'n' }, money(x))))), el('p', { class: 'note' }, YEARS + ' years. Staff time at the National Living Wage. ' + c.used.sources.length + ' sources, checked ' + c.used.sources[0].checked + ': ', [...new Map(c.used.sources.map((q) => [new URL(q.source).host.replace(/^www\./, ''), q.source]))].slice(0, 6).map(([h, u], k) => [k ? ' · ' : '', el('a', { href: u, target: '_blank', rel: 'noopener' }, h)])));
    };
    for (const i of [cases, minutes, seats]) i.oninput = tell; tell();
  };
  return V;
}
