// tools/play-check.mjs — THE WHOLE GAME, PLAYED. One Google Chrome, real presses and real drags, from a stranger's first
// second to a run replayed from its file: every way to play, every file saved and opened again, a second machine, a phone,
// and the network off. It fails on anything that does not happen, on any panel that does not fit, and on any console error.
//
//   node tools/play-check.mjs                      everything
//   node tools/play-check.mjs --only first,own     some acts (they run in the order below)
//   node tools/play-check.mjs --canvas             without the graphics card (GitHub's runner)
//   node tools/play-check.mjs --record             and write what was measured to data/game/play.json
//   node tools/play-check.mjs --shots <folder>     and keep a picture of each act
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir, cpus } from 'node:os';
import { openChrome, serve, ROOT, sleep } from './chrome.mjs';

const arg = (k) => { const i = process.argv.indexOf('--' + k); return i < 0 ? null : process.argv[i + 1] || ''; }, has = (k) => process.argv.includes('--' + k);
const only = arg('only') ? arg('only').split(',') : null, plain = has('canvas'), shots = arg('shots'), files = mkdtempSync(join(tmpdir(), 'kardlings-play-')), said = [], wrong = [], got = {};
if (shots) mkdirSync(shots, { recursive: true });
const srv = await serve(), GPU = process.platform === 'win32' ? ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const chrome = await openChrome({ width: 1600, height: 900, args: GPU }), saved = await chrome.saves(files);
const url = (more = '', hash = '') => srv.url + '?nosw' + (plain ? '&canvas' : '') + more + hash;
let act = '';
const ok = (what, good, more = '') => { said.push(act + ': ' + what); if (!good) wrong.push(act + ': ' + what + (more ? ' · ' + more : '')); console.log((good ? '  ✓ ' : '  ✗ ') + what + (more ? '  ' + more : '')); return Boolean(good); };
const quote = (x) => JSON.stringify(x);

// ── a hand on the page ───────────────────────────────────────────────────────────────────────────────────────────────
/** what the page is asked from inside: plays a match out by the lane a card lifts most, quickly */
const INSIDE = `window.finish = async (fast = 7) => { const K = kardlings, M = K.match, S = K.scene, w = (ms) => new Promise((g) => setTimeout(g, ms)), quick = setInterval(() => S.fast(fast), 30);
  try { for (const t0 = performance.now(); M.live && !M.attract && performance.now() - t0 < 170000;) { if (S.busy || (S.phase !== 'keep' && S.phase !== 'play')) { await w(20); continue; } if (S.phase === 'keep') { await M.keep([]); continue; }
    for (let k = 0; k < 50 && !Object.keys(M.peeks).length && S.hand.length; k++) await w(20); const b = M.best3(); if (b && b.up > 0) { M.put(b.id, b.lane); await M.queue; } else await M.end(); } } finally { clearInterval(quick); S.fast(1); } };
window.late = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (/^(pointerdown|pointerup|click|keydown)$/.test(e.name)) late.push([e.name, Math.round(e.duration), Math.round(e.processingEnd - e.processingStart)]); }).observe({ type: 'event', durationThreshold: 16, buffered: true });`;
async function open(more = '', o = {}, hash = '') {
  const p = await chrome.page(url(more, hash), { width: 1600, height: 900, first: INSIDE, ...o });
  const T = {
    p, eval: p.eval, sleep,
    ready: () => p.until('window.kardlings && kardlings.times.ready', 60000, 20),
    text: () => p.eval('(document.querySelector(".panel.show") || document.body).innerText'),
    /** wait for words in the panel (or on the page) */
    sees: async (re, ms = 40000) => { const s = re.source, f = re.flags; return p.until(`new RegExp(${quote(s)}, ${quote(f)}).test((document.querySelector('.panel.show') || document.body).innerText)`, ms, 80); },
    says: async (re, ms = 20000) => p.until(`new RegExp(${quote(re.source)}, ${quote(re.flags)}).test(document.querySelector('#say').innerText)`, ms, 60),
    /** press what a person would press: a visible button that says this, with the mouse or a finger */
    press: async (label, ms = 12000) => {
      const fits = label instanceof RegExp ? `new RegExp(${quote(label.source)}, ${quote(label.flags)}).test(words)` : `words.toLowerCase().startsWith(${quote(String(label).toLowerCase())})`, find = `(() => { const box = document.querySelector('.panel.show') || document.body, all = [...box.querySelectorAll('button, a.b')].filter((b) => !b.disabled && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden'), b = all.find((x) => { const words = ((x.innerText || '') + ' ' + (x.getAttribute('aria-label') || '')).replace(/\\s+/g, ' ').trim(); return ${fits}; }); if (!b) return null; b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return JSON.stringify([r.x + r.width / 2, r.y + r.height / 2]); })()`;
      const t0 = Date.now(); let at = null; while (!at && Date.now() - t0 < ms) { at = await p.eval(find); if (!at) await sleep(80); }
      if (!at) throw new Error('nothing to press that says “' + label + '” in: ' + (await T.text()).replace(/\s+/g, ' ').slice(0, 260)); const [x, y] = JSON.parse(at); if (o.touch) await p.tap(x, y); else await p.click(x, y); await sleep(120);
    },
    /** press the nth thing a selector finds */
    pick: async (sel, n = 0, ms = 12000) => {
      const find = `(() => { const b = [...document.querySelectorAll(${quote(sel)})].filter((x) => !x.disabled && x.getClientRects().length)[${n}]; if (!b) return null; const r = b.getBoundingClientRect(); return JSON.stringify([r.x + r.width / 2, r.y + r.height / 2]); })()`;
      const t0 = Date.now(); let at = null; while (!at && Date.now() - t0 < ms) { at = await p.eval(find); if (!at) await sleep(80); } if (!at) throw new Error('nothing there: ' + sel); const [x, y] = JSON.parse(at); if (o.touch) await p.tap(x, y); else await p.click(x, y); await sleep(120);
    },
    drop: (...f) => p.drop('#file', f),
    show: (v, a) => p.eval(`kardlings.panels.show(${quote(v)}${a === undefined ? '' : ', ' + quote(a)}).then(() => true)`),
    /** the best play on the table, as a drag from the card to the lane */
    best: async () => { const s = await p.eval(`JSON.stringify((() => { const M = kardlings.match, S = kardlings.scene, b = M.best3(); if (!b) return null; const a = S.screenOf(b.id), l = S.laneBox(b.lane); return { ...b, from: [a.x + a.w / 2, a.y + a.h / 2], to: [l.x + l.w / 2, l.y + l.h * 0.72] }; })())`); return JSON.parse(s); },
    /** your own match is on the table, not the one that plays itself behind the title */
    dealt: (ms = 20000) => p.until('kardlings.match.live && !kardlings.match.attract && !kardlings.scene.busy && (kardlings.scene.phase === "keep" || kardlings.scene.phase === "play")', ms, 30),
    turn: (ms = 40000) => p.until('(kardlings.scene.phase === "play" && !kardlings.scene.busy) || !kardlings.match.live', ms, 30),
    /** the match on the table played out fast, to its last panel */
    finish: async () => { await p.eval('finish()', 180000); return p.until('kardlings.panels.open === "over" && Boolean(document.querySelector(".panel.show .lanes3"))', 20000, 40); },
    shot: (name) => (shots ? p.shot(join(shots, name + '.png')) : null),
    held: () => p.eval('kardlings.E.cards.size'),
    clean: () => { const bad = p.log.filter((l) => l.kind !== 'request' && l.kind !== 'verbose' && !/AudioContext|GPU stall|GL Driver Message/.test(l.text)); return ok('nothing in the console', !bad.length, bad.slice(0, 3).map((l) => l.kind + ' ' + l.text.slice(0, 200)).join(' | ')); },
  };
  return T;
}
const words = (s) => (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,%×-]*/gu) || []).length, median = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
/** a small firm's quotes, made up with a fixed seed: who wins the job turns on the reply time, distance, repeat custom and discount */
function quotes(n = 900) {
  let s = 20261228; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), one = (a) => a[Math.floor(r() * a.length)], rows = [];
  for (let i = 1; i <= n; i++) { const value = Math.round((400 + r() * r() * 14000) / 10) * 10, days = Math.floor(r() * r() * 21), miles = Math.round(r() * 60), repeat = r() < 0.3 ? 'yes' : 'no', source = one(['Google', 'Referral', 'Leaflet']), z = 0.9 - days * 0.22 - miles * 0.02 + (repeat === 'yes' ? 1.3 : 0) + (source === 'Referral' ? 0.8 : 0) - value / 9000; rows.push(['Q' + (1000 + i), value, days, miles, repeat, source, r() < 1 / (1 + Math.exp(-z)) ? 'Yes' : 'No']); }
  return { head: ['Quote', 'Value GBP', 'Days to reply', 'Miles away', 'Repeat customer', 'Source', 'Won'], rows };
}
const csv = (name, head, rows) => { const f = join(files, name); writeFileSync(f, [head, ...rows].map((r) => r.join(',')).join('\r\n')); return f; };
/** one card, won the ordinary way */
async function p0() { for (let k = 0; k < 9 && !(await A.held()); k++) { await A.eval('kardlings.panels.play()'); await A.finish(); if (await A.p.eval('Boolean(document.querySelector(".panel.show .tiles.three .tile"))')) { await A.pick('.panel.show .tiles.three .tile'); await A.p.until('kardlings.E.cards.size > 0', 9000); } } }
let A = null, stash = {};                                           // the first player, kept from act to act

const acts = {
  /** nobody has told you anything: land, press the one button, drag a card */
  async first() {
    A = await open(); const p = A.p; await A.ready();
    const seen = await p.eval('document.querySelector(".title").innerText'), n = words(seen); ok('the title says what this is in under 90 words', n < 90, n + ' words'); ok('no scroll: the board is the page', await p.eval('document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth'));
    await A.press('PLAY'); await A.dealt(); if (await p.eval('document.body.classList.contains("keep")')) await A.press('Keep'); await A.turn();
    await p.until('kardlings.match.best3()', 8000, 20); const b = await A.best(); await A.shot('first-turn'); await p.drag(...b.from, ...b.to); await p.until('kardlings.match.first', 4000, 10);
    const at = await p.eval('kardlings.match.first / 1000'); got.landing = { firstCard: +at.toFixed(2), ready: Math.round(await p.eval('kardlings.times.ready')) }; ok('a first card is down inside ten seconds of landing', at < 10, at.toFixed(2) + ' s');
    ok('it is on the board', await p.eval(`kardlings.match.board.lanes[${b.lane}].mine.some((u) => u.id === ${quote(b.id)})`));
  },
  /** the first match to its end, every card dragged */
  async match() {
    const p = A.p; let drags = 1;
    for (let turn = 1; turn <= 6; turn++) {
      for (let k = 0; k < 6; k++) { await p.until('Object.keys(kardlings.match.peeks).length > 0 || !kardlings.scene.hand.length', 4000, 20); const b = await A.best(); if (!b || b.up <= 0) break; await p.drag(...b.from, ...b.to); drags++; await sleep(330); if (turn === 4 && k === 0) await A.shot('mid-match'); }
      await p.eval('kardlings.match.queue'); const was = await p.eval('kardlings.match.turn'); await A.pick('#end'); await p.until(`!kardlings.match.live || (kardlings.match.turn > ${was} && kardlings.scene.phase === "play" && !kardlings.scene.busy)`, 40000, 30); if (!(await p.eval('kardlings.match.live'))) break;
    }
    ok('six turns end the match', await p.until('kardlings.panels.open === "over"', 20000, 40), drags + ' cards dragged'); const t = await A.text(); ok('it says who won, lane by lane', /Victory|Defeat|Dead level/.test(t) && /\d\d\.\d\s+v\s+\d\d\.\d/.test(t)); await A.shot('first-over');
    const r = JSON.parse(await p.eval('JSON.stringify([...document.querySelectorAll(".panel.show .rows li")].map((l) => l.innerText.replace(/\\s+/g, " ")))')); ok('every card you played is set against its own number', r.length > 0 && r.every((x) => /\d\d\.\d → \d\d\.\d/.test(x)), r.length + ' cards'); const late = JSON.parse(await p.eval('JSON.stringify(late)')), d = late.map((x) => x[1]);
    got.press = { counted: d.length, slowest: Math.max(0, ...d), over100: d.filter((x) => x > 100).length }; ok('every press is answered on screen inside 100 ms', !got.press.over100 || plain, 'slowest ' + got.press.slowest + ' ms of ' + d.length + ' that took a frame or more');
  },
  /** win one and choose one: a card signed over to a key made here */
  async win() {
    if (!A) { A = await open(); await A.ready(); await A.press('PLAY'); await sleep(400); await A.finish(); } const p = A.p; let deals = 1;
    while (!/Take one/i.test(await A.text()) && deals < 9) { await A.press((await p.eval('Boolean([...document.querySelectorAll(".panel.show button")].find((b) => /^New deal/.test(b.innerText)))')) ? 'New deal' : 'Next match'); await p.until('kardlings.match.live && !kardlings.match.attract', 9000); await A.finish(); deals++; }
    ok('a win offers one of three cards', (await p.eval('document.querySelectorAll(".panel.show .tiles.three .tile").length')) === 3, 'after ' + deals + ' matches'); await A.pick('.panel.show .tiles.three .tile', 1); ok('it says the card is yours', await A.says(/is yours, signed over by the drop/)); ok('it is in the collection', (await A.held()) === 1); await A.shot('win');
  },
  /** a match as a file: played again move for move, and refused once a digit is changed */
  async receipt() {
    const p = A.p; await A.press('Save match'); const f = await saved(/^kardlings-match-.*\.json$/); if (!ok('the match saves as a file', f)) return; const text = readFileSync(f, 'utf8'), j = JSON.parse(text); ok('a short file with no records in it', text.length < 4000, text.length + ' bytes'); await A.drop(f); ok('dropped on the board it is played again', await A.sees(/Checked[\s\S]*the same result, to the last digit/)); got.receipt = { bytes: text.length, seconds: +(/in ([\d.]+) s/.exec(await A.text()) || [])[1] };
    const bad = join(files, 'changed.json'); writeFileSync(bad, JSON.stringify({ ...j, result: { ...j.result, margin: j.result.margin + 1 } })); await A.drop(bad); ok('changed by one, it is refused and says why', await A.sees(/Refused[\s\S]*changed after it was signed/)); const junk = join(files, 'junk.json'); writeFileSync(junk, '{"a":1}'); await A.drop(junk); ok('a file that is not the game’s is refused', await A.says(/not one the game wrote/));
  },
  /** your own spreadsheet: a card grown from it, played, saved both ways, and put to work */
  async own() {
    if (!A) { A = await open(); await A.ready(); } const p = A.p, { head, rows } = quotes(), sheet = csv('quotes.csv', head, rows), t0 = Date.now(); await A.drop(sheet); ok('a mind is scored on rows it never saw', await p.until('document.querySelector(".panel.show .huge") && document.querySelector(".panel.show .huge").innerText !== "50.0"', 60000, 40)); const one = (Date.now() - t0) / 1000;
    ok('and is good enough to be a card', await p.until('document.querySelector(".panel.show .huge.on")', 90000, 60)); await p.until('/8 of 8 minds/.test(document.querySelector(".panel.show").innerText)', 120000, 200); got.own = { rows: rows.length, firstNumber: +one.toFixed(1), allMinds: +((Date.now() - t0) / 1000).toFixed(1), power: +(await p.eval('document.querySelector(".panel.show .huge").innerText')) }; await A.shot('own-sheet');
    ok('it is asked the likeliest question first', /^Won is Yes/m.test(await A.text()) || /Won is Yes\?/.test(await A.text())); await A.press('Play it'); ok('the match opens with it in your hand', await p.until('kardlings.match.live && !kardlings.match.attract && kardlings.scene.hand.some((id) => kardlings.E.cards.has(id) && !kardlings.E.lines.has(id))', 30000, 60), 'power ' + got.own.power); await A.shot('own-in-hand');
    const id = await p.eval('kardlings.scene.hand.find((id) => kardlings.E.cards.has(id) && !kardlings.E.lines.has(id))'); stash.own = id; await A.turn(); await p.eval('kardlings.home()'); await A.show('card', id);
    await A.press('Save card'); const bare = await saved(/^kardling-.*-[0-9a-f]{6}\.png$/); ok('it saves without a row', bare); await A.press('Save with its rows'); const full = await saved(/-with-rows\.png$/); ok('or with its rows, if you choose', full); if (bare && full) ok('the file without them is the smaller', readFileSync(bare).length < readFileSync(full).length, readFileSync(bare).length + ' v ' + readFileSync(full).length + ' bytes');
    const hold = readFileSync(bare); ok('not one quote number is inside the bare file', !hold.includes(Buffer.from('Q1001')) && !hold.includes(Buffer.from('Q1500'))); stash.bare = bare; stash.full = full;
    await A.press('Score a sheet'); const fresh = csv('new-quotes.csv', head.slice(0, -1), rows.map((r) => r.slice(0, -1))); await A.drop(fresh); const out = await saved(/-scored\.csv$/, 30000); if (ok('a new sheet comes back scored', out)) { const lines = readFileSync(out, 'utf8').trim().split(/\r?\n/).map((l) => l.split(',')), rank = lines[0].findIndex((h) => /rank/i.test(h)), y = rows.map((r) => r[6] === 'Yes'), s = lines.slice(1).map((l) => Number(l[rank])); stash.scored = readFileSync(out, 'utf8'); let win = 0, of = 0; s.forEach((a, i) => { if (y[i]) s.forEach((b, k) => { if (!y[k]) { of++; win += a > b ? 1 : a === b ? 0.5 : 0; } }); }); got.scored = { rows: s.length, auc: +(100 * win / of).toFixed(1) }; ok('every row ranked, and the ranks find the jobs that were won', s.length === rows.length && win / of > 0.65, got.scored.auc + ' of 100'); }
    await A.show('mykey'); await A.press('Save key file'); stash.key = await saved(/^digi-wallet-.*\.json$/, 40000); ok('the key file saves with every card on it', stash.key); stash.cards = await A.held();
  },
  /** somebody else's machine, holding nothing: the same cards from the files alone */
  async second() {
    const B = await open('', { fresh: true, width: 1280, height: 720 }), p = B.p; await B.ready(); ok('it holds nothing', (await B.held()) === 0); await B.drop(stash.full); ok('the card opens and its signatures check', await B.sees(/Every signature in its life checks/)); const n = +(/(\d\d\.\d)\s+measured again here/.exec(await B.text()) || [])[1]; ok('measured again here, it scores the same', n === got.own.power, n + ' v ' + got.own.power); await B.shot('second-card');
    await B.press('Fight it'); ok('and it fights: the card is in the rival’s deck', await p.until(`kardlings.match.live && !kardlings.match.attract && kardlings.match.cards[${quote(stash.own)}]`, 30000, 60)); await B.finish(); ok('to the end', (await p.eval('kardlings.panels.open')) === 'over'); await B.drop(stash.bare); ok('without its rows it says what it can do', await B.sees(/came without its rows: it can score a sheet, not fight/)); await B.press('Score a sheet'); await B.drop(join(files, 'new-quotes.csv')); const twice = await saved(/-scored.*\.csv$/, 30000); ok('it scores a sheet all the same', twice && readFileSync(twice, 'utf8') === stash.scored, 'byte for byte what the first machine gave');
    await B.drop(stash.key); ok('the key file brings every card back', await p.until(`kardlings.E.cards.size === ${stash.cards}`, 30000, 80), stash.cards + ' cards'); const png = Buffer.from(readFileSync(stash.full)), at = png.length - 4000; png[at] ^= 1; const cut = join(files, 'cut.png'); writeFileSync(cut, png); await B.drop(cut); ok('a picture with one bit changed is refused', await B.says(/Refused: this picture was damaged or changed/)); B.clean(); await p.close();
  },
  /** a campaign to its last stop, saved, and played again from the file on a machine that has nothing else */
  async campaign() {
    if (!A) { A = await open(); await A.ready(); } const p = A.p, phase = () => p.eval('kardlings.panels.open'); let won = false, runs = 0, t = '', t0 = Date.now(), matches = 0;
    for (; runs < 4 && !won; runs++) {
      await A.show('campaign'); await A.press(/Phone company/); let going = true;
      for (let step = 0; step < 60 && going; step++) {
        if (await p.eval('kardlings.match.live && !kardlings.match.attract')) { await A.finish(); matches++; } t = await A.text(); if (step === 1) await A.shot('campaign-map');
        if ((await phase()) === 'over') { await p.until('kardlings.panels.next2 && document.querySelector(".panel.show .row .b.go")', 5000); await A.pick('.panel.show .row .b.go'); } else if (/Take one\. It is signed/.test(t)) await A.pick('.panel.show .tiles.three:not(.done) .tile', step % 3); else if (/\n?Move on/.test(t)) await A.press('Move on');
        else if (/Play stop \d/.test(t)) await A.press('Play stop'); else if (/\nStrike/.test(t)) { await A.shot('campaign-boss'); await A.press('Strike'); await p.until('[...document.querySelectorAll(".panel.show .b")].some((b) => /^(Take the spoils|Go on)/.test(b.innerText))', 60000, 80); await A.shot('campaign-strike'); await A.pick('.panel.show .out .b.go'); } else if (/Save run/.test(t)) going = false; else if (await p.eval('Boolean(document.querySelector(".panel.show .node.go"))')) await A.pick('.panel.show .node.go'); else await sleep(200);
        await sleep(60);
      }
      ok('a run comes to its end', !going, 'run ' + (runs + 1) + ': ' + t.replace(/\s+/g, ' ').slice(0, 90)); won = /Crowned|The boss fell/.test(t); if (won) { const tiles = await p.eval('document.querySelectorAll(".panel.show .tiles.three .tile").length'), had = await A.held(); if (ok('a fallen boss leaves three of the strongest', tiles === 3)) { await A.pick('.panel.show .tiles.three .tile'); ok('one of them is yours', await p.until(`kardlings.E.cards.size === ${had + 1}`, 9000)); } }
      if (won || runs === 3) break; await A.press('Next run');
    }
    ok('the boss falls to a party of cards won on the way', won, runs + 1 + ' runs, ' + matches + ' matches'); const score = (/([\d.]+) points/.exec(t) || [])[1]; await A.shot('campaign-end'); await A.press('Save run'); const f = await saved(/^kardlings-run-.*\.json$/); if (!ok('the run saves as a file', f)) return;
    const j = JSON.parse(readFileSync(f, 'utf8')), C = await open('', { fresh: true, width: 1280, height: 720 }); await C.ready(); await C.drop(f); ok('on another machine every match and strike of it plays again', await C.sees(/played again in [\d.]+ s/, 120000), (await C.text()).replace(/\s+/g, ' ').slice(0, 160)); ok('to the same score', (await C.text()).includes(score + ' points'), score + ' points'); await C.shot('run-replayed'); got.run = { steps: j.acts.length, matches: j.proofs.length, strikes: j.strikes.length, bytes: readFileSync(f).length, seconds: +(/again in ([\d.]+) s/.exec(await C.text()) || [])[1] };
    const m = j.acts.find((a) => a.do === 'match'); m.margin += 1; const bad = join(files, 'run-changed.json'); writeFileSync(bad, JSON.stringify(j)); await C.drop(bad); ok('changed by one, it is refused and says why', await C.sees(/Refused[\s\S]*changed after it was signed/)); C.clean(); await C.p.close(); got.run.minutes = +((Date.now() - t0) / 60000).toFixed(1);
  },
  /** the forge: level, kit, fuse, a new skin, a pin, and a card given away for good */
  async forge() {
    const p = A.p, out = () => p.eval('(document.querySelector(".panel.show .out") || {}).innerText || ""'), hold = async () => JSON.parse(await p.eval('JSON.stringify([...kardlings.E.cards.values()].map((c) => ({ id: c.v.id, n: c.v.genome.organs.length, d: c.v.genome.organs.map((o) => o.split(" ")[2]).join(), g: (kardlings.E.lines.get(c.v.id) || { gate: 1e6 }).gate })))')), telco = (await hold()).filter((c) => /^telco-/.test(c.d) && c.n === 1).sort((a, b) => a.g - b.g); ok('there are cards of one business to forge', telco.length > 1, telco.length + ' of the phone company'); const one = telco[0], other = telco.find((c) => c.d !== one.d) || telco[1];
    let up = false; for (let k = 0; k < 4 && !up; k++) { await A.show('card', one.id); const had = await p.eval('document.querySelector(".panel.show .big").innerText'); await A.press('Level up'); await p.until(`/levelled/.test(document.querySelector('#say').innerText) || /^Best of \\d+: /.test((document.querySelector('.panel.show .out') || {}).innerText || '')`, 90000, 80); up = (await p.eval('document.querySelector(".panel.show .big").innerText')) !== had; } ok('a level is a better mind, found and measured, or it says the odds', up || /searches here/.test(await out()), up ? await p.eval('document.querySelector("#say").innerText') : await out()); await A.shot('levelled');
    await A.show('card', one.id); await A.press('Kit it'); ok('a kit is tried on real cards', await p.until(`/Kitted with/.test(document.querySelector('#say').innerText) || /None of your/.test((document.querySelector('.panel.show .out') || {}).innerText || '')`, 60000, 80), await p.eval('document.querySelector("#say").innerText'));
    await A.press('Fuse'); await p.until('document.querySelector(".panel.show .tiles .tile")', 9000); const at = (await p.eval(`[...document.querySelectorAll('.panel.show .tiles .tile')].findIndex((t) => t.getAttribute('aria-label') && t.getAttribute('aria-label').includes(kardlings.panels.nameOf(${quote(other.id)})))`)); await A.pick('.panel.show .tiles .tile', Math.max(0, at)); ok('a fusion is kept only if it beats both parents', await p.until(`/beats both parents/.test(document.querySelector('#say').innerText) || /No card: after/.test((document.querySelector('.panel.show .out') || {}).innerText || '')`, 90000, 80), (await p.eval('document.querySelector("#say").innerText')).slice(0, 90) || (await out()).slice(0, 90)); await A.shot('fused');
    await A.show('card', one.id); const theme = () => p.eval(`kardlings.E.cards.get(${quote(one.id)}).v.theme`), was = await theme(); await A.press('New skin'); ok('a new skin is painted', await p.until(`kardlings.E.cards.get(${quote(one.id)}).v.theme !== ${quote(was)}`, 15000)); await A.press('Pin to deck'); ok('a card pins to the deck', await p.until('kardlings.E.st.play.pins.length > 0', 5000));
    const C = await open('', { fresh: true, width: 1280, height: 720 }); await C.ready(); const to = await C.eval('kardlings.E.me.pub'), n = await A.held(); await A.show('give', other.id); await A.pick('.panel.show input.in'); await p.send('Input.insertText', { text: to }); await A.press('Give it'); const g = await saved(new RegExp('-for-' + to.slice(0, 8) + '\\.png$')); ok('a card is given away as a picture', g); ok('and it is no longer yours', await p.until(`!kardlings.panels.isMine(${quote(other.id)})`, 9000), n + ' held before'); await C.drop(g); ok('their key opens it as theirs', await C.p.until('kardlings.E.cards.size === 1', 15000)); C.clean(); await C.p.close();
  },
  /** the arena: a ranked match, the daily deal, a signed duel fought again from its file, a cup */
  async arena() {
    const p = A.p; await A.show('arena'); const was = (await A.text()).match(/\n(\d{3,4}) · place/); await A.pick('.panel.show .doors.one .door'); await p.until('kardlings.match.live && !kardlings.match.attract', 20000); await A.finish(); await A.show('arena'); ok('a ranked match moves the rating', /\d won of \d/.test(await A.text()), (was || [])[1] + ' to ' + ((await A.text()).match(/(\d{3,4}) · place \d+ of \d+/) || [])[0]); await A.shot('arena');
    await A.press(/^Daily deal/); await p.until('kardlings.match.live && !kardlings.match.attract', 20000); await A.finish(); ok('the daily deal gives a result to share', /Copy my result/.test(await A.text()));
    await A.show('duel'); await A.pick('.panel.show .tiles.three .tile', 1); ok('a duel is fought on 64 cases', await A.sees(/wins|Level/, 40000)); await A.shot('duel'); await p.until('[...document.querySelectorAll(".panel.show .b")].some((b) => /^Save receipt/.test(b.innerText))', 20000); await A.press('Save receipt'); const f = await saved(/^kardlings-duel-.*\.json$/); if (ok('its receipt saves', f)) { await A.drop(f); ok('and the duel is fought again from it', await A.sees(/Checked[\s\S]*the same scores, to the last digit/)); const j = JSON.parse(readFileSync(f, 'utf8')); j.receipt.a.auc += 1; const bad = join(files, 'duel-changed.json'); writeFileSync(bad, JSON.stringify(j)); await A.drop(bad); ok('changed by one, it is refused', await A.sees(/Refused[\s\S]*re-fought here/)); }
    await A.show('cup'); await A.press('Start the cup'); ok('a cup has one winner', await A.sees(/lifts the cup|wins it/, 60000), ((await A.text()).match(/.*(lifts the cup|wins it).*/) || [])[0]); await A.shot('cup');
  },
  /** raids: a party at a world boss, and one search at a department nobody has opened */
  async raids() {
    const p = A.p; await A.show('raids'); ok('six world bosses and eight locked departments', (await p.eval('document.querySelectorAll(".panel.show .doors .door").length')) === 14); await A.shot('raids'); await A.press(/Phone company/); await A.press('Strike'); ok('the party is measured on every case', await A.sees(/beats \d\d\.\d: the boss falls|of the \d\d\.\d it takes: [\d.]+ short/, 60000), ((await A.text()).match(/\d\d\.\d\s+(beats|of the)[^\n]*/) || [''])[0]); await A.shot('raid');
    await A.show('raids'); await A.press(/Credit cards: Billing/); const t0 = Date.now(); await A.press('Strike 1'); ok('a strike is one real search', await A.sees(/of the 60 it takes|opens it/, 170000), ((Date.now() - t0) / 1000).toFixed(1) + ' s'); got.strike = +((Date.now() - t0) / 1000).toFixed(1); await A.shot('locked');
  },
  /** a hero: crowned, asked, given two apps; a guild joined and left */
  async hero() {
    const p = A.p; await A.show('hero'); if (/Crown a hero/.test(await A.text())) await A.pick('.panel.show .tiles .tile'); ok('a card is crowned', await A.sees(/Level \d/)); await A.shot('hero'); await A.press('Ask it'); await A.pick('.panel.show .chips .chip'); ok('it answers from its own rules', await A.sees(/From its \d+ rules/)); await A.pick('.panel.show input.in'); await p.eval('document.querySelector(".panel.show input.in").select()'); await p.send('Input.insertText', { text: 'what is the capital of France' }); await A.press('Ask'); ok('and says so when it cannot', await A.sees(/rather than guess/)); await A.shot('ask');
    await A.show('gear'); await A.pick('.panel.show .tiles .tile'); ok('an app says what it is in place of', await p.until('kardlings.panels.open === "app"', 9000)); await A.shot('app');
    await A.show('guild'); await A.pick('.panel.show input.in'); await p.send('Input.insertText', { text: 'the plumbers' }); await A.press('Join'); ok('a guild is joined with a signature', await A.sees(/the-plumbers · 1 of 12/)); await A.press('Leave'); ok('and left with one', await A.sees(/the-plumbers · 0 of 12/)); await A.show('record'); ok('the record of it all is on one page', /entries/.test(await A.text())); await A.shot('record');
  },
  /** every panel, at a laptop's size and a phone's: it fits, no paragraph, eight points at most, every paper there */
  async panels() {
    const id = 'x', B = await open('', { fresh: true, width: 1280, height: 720 }), p = B.p; await B.ready(); const first = await p.eval('[...kardlings.E.lines.values()].find((l) => l.domain === "telco-account").card');
    const list = [['menu'], ['how'], ['proof'], ['reds'], ['brochure'], ['security'], ['blueprint'], ['credits'], ['cards'], ['mykey'], ['card', first], ['sheet'], ['campaign'], ['arena'], ['raids'], ['raid', 'telco'], ['locked', 'credit-billing'], ['guild'], ['hero'], ['gear']];
    for (const [w, h, tag] of [[1280, 720, 'laptop'], [390, 844, 'phone']]) { await p.size(w, h); await sleep(500); const bad = [];
      for (const [v, a] of list) { await B.show(v, a); await sleep(v === 'how' || v === 'brochure' ? 900 : 260); const r = JSON.parse(await p.eval(`JSON.stringify((() => { const n = document.querySelector('.panel.show'); if (!n) return { none: true }; const b = n.getBoundingClientRect(); return { over: Math.max(0, n.scrollHeight - n.clientHeight, Math.round(b.bottom - innerHeight), Math.round(-b.top)), wide: Math.max(0, n.scrollWidth - n.clientWidth, Math.round(b.right - innerWidth)), points: Math.max(0, ...[...n.querySelectorAll('ul.facts, ol')].map((u) => u.children.length)), long: Math.max(0, ...[...n.querySelectorAll('p, li')].map((e) => (e.innerText.match(/\\S+/g) || []).length)), small: [...n.querySelectorAll('button, a.b')].filter((x) => x.getClientRects().length && x.getBoundingClientRect().height < 24).length }; })())`)); if (r.none || r.over > 1 || r.wide > 1 || r.points > 8 || r.long > 45 || r.small) bad.push(v + ' ' + JSON.stringify(r)); if (shots) await B.shot(tag + '-' + v); }
      ok('all ' + list.length + ' panels fit a ' + tag + ', eight points at most, nothing over 45 words', !bad.length, bad.join(' · ')); }
    const links = JSON.parse(await p.eval('JSON.stringify([...new Set([...document.querySelectorAll("a[download]")].map((a) => a.getAttribute("href")))])')), gone = links.filter((l) => !existsSync(join(ROOT, l))); ok('every paper it offers is there', links.length >= 6 && !gone.length, gone.join(', ') || links.length + ' files'); void id; B.clean(); await p.close();
  },
  /** no mouse at all; and every refusal says why */
  async keys() {
    const B = await open('', { fresh: true, width: 1280, height: 720 }), p = B.p; await B.ready(); await p.key('Enter'); await B.dealt(); if (await p.eval('document.body.classList.contains("keep")')) await p.key('e'); await B.turn(); await p.until('kardlings.match.best3()', 8000, 20);
    const dear = await p.eval('kardlings.scene.hand.findIndex((id) => kardlings.match.cards[id].cost > kardlings.scene.energy)'); if (dear >= 0) { await p.key(String(dear + 1)); ok('a card you cannot pay for says what it costs', await B.says(/costs \d: you have \d energy/, 4000), await p.eval('document.querySelector("#say").innerText')); }
    const b = await B.best(), k = await p.eval(`kardlings.scene.hand.indexOf(${quote(b.id)})`); await p.key(String(k + 1)); await p.key(String(b.lane + 1)); ok('two keys play a card', await p.until(`kardlings.match.board.lanes[${b.lane}].mine.length === 1`, 4000)); await p.key('e'); ok('E ends the turn', await p.until('kardlings.match.turn === 2', 20000)); await B.turn(); await p.key('Escape'); ok('Esc opens the menu, the match waits', (await p.eval('kardlings.panels.open')) === 'menu' && /Back to the match/.test(await B.text())); await p.key('Escape'); ok('and closes it', !(await p.eval('kardlings.panels.open')));
    const said = await p.eval('document.querySelectorAll("#hand button, #lanes button").length'); ok('a screen reader has the hand and the lanes as buttons', said >= 4, said + ' buttons'); const bad = join(files, 'one.csv'); writeFileSync(bad, 'a,b\n1,2\n3,4\n'); await B.drop(bad); ok('a sheet with nothing to predict is refused in words', await B.sees(/Not this one/), (await B.text()).replace(/\s+/g, ' ').slice(0, 120)); B.clean(); await p.close();
  },
  /** the addresses already out in the world still land */
  async links() { for (const [hash, re] of [['#card=12', /drop 0*12\b|#0*12\b|0012/], ['#gear', /hero/i], ['#hero', /hero/i], ['#what-is-it', /How to play/], ['#proof', /Proof/]]) { const B = await open('', { fresh: true, width: 1280, height: 720 }, hash); await B.ready(); ok(hash + ' opens its panel', await B.sees(re, 9000)); await B.p.close(); } const B = await open('', { fresh: true, width: 1280, height: 720 }, '#first-game'); await B.ready(); ok('#first-game deals a match', await B.p.until('kardlings.match.live && !kardlings.match.attract', 15000)); await B.p.close(); },
  /** a phone in one hand: the same match by touch */
  async phone() {
    const B = await open('', { fresh: true, width: 390, height: 844, scale: 2, mobile: true, touch: true }), p = B.p; await B.ready(); await B.press('PLAY'); await B.dealt(); if (await p.eval('document.body.classList.contains("keep")')) await B.press('Keep'); await B.turn(); await B.shot('phone-turn1'); let n = 0;
    for (let turn = 1; turn <= 6; turn++) { for (let k = 0; k < 5; k++) { await p.until('Object.keys(kardlings.match.peeks).length > 0 || !kardlings.scene.hand.length', 4000, 20); const b = await B.best(); if (!b || b.up <= 0) break; if (n % 3 === 2) { await p.tap(...b.from); await sleep(160); await p.tap(...b.to); } else await p.finger(...b.from, ...b.to); n++; await sleep(360); } await p.eval('kardlings.match.queue'); if (turn === 4) await B.shot('phone-turn4'); const was = await p.eval('kardlings.match.turn'); await B.pick('#end'); await p.until(`!kardlings.match.live || (kardlings.match.turn > ${was} && kardlings.scene.phase === "play" && !kardlings.scene.busy)`, 40000, 30); if (!(await p.eval('kardlings.match.live'))) break; }
    ok('a whole match by touch', await p.until('kardlings.panels.open === "over"', 20000, 40), n + ' cards by drag and by tap'); await B.shot('phone-over'); B.clean(); await p.close();
  },
  /** the hero's own page: asked, told, remembering, and nothing sent */
  async talk() {
    if (!A) { A = await open(); await A.ready(); } if (!(await A.held())) { await A.show('menu'); await p0(); } if (!(await A.p.eval('Boolean(kardlings.E.heroId)'))) { await A.show('hero'); await A.pick('.panel.show .tiles .tile'); await A.sees(/Level \d/); await sleep(600); }
    const p = await chrome.page(srv.url + 'talk.html', { width: 1280, height: 720, requests: true }), log = () => p.eval('document.querySelector("#view").innerText'), ask = async (q) => { await p.eval('document.querySelector("#q").focus()'); await p.send('Input.insertText', { text: q }); await p.key('Enter'); await sleep(500); return p.eval('[...document.querySelectorAll("#view .a")].pop().innerText'); }, press = (w) => p.eval(`[...document.querySelectorAll('button')].find((b) => b.innerText.startsWith(${quote(w)})).click()`);
    ok('it opens on your hero', await p.until('window.talk && document.querySelector("#q")', 40000, 80), await p.eval('document.querySelector("#who").innerText')); const chip = await p.eval('(() => { const c = document.querySelector("#view .chips.asks .chip"); c.click(); return c.innerText; })()'); await sleep(500); const said1 = await p.eval('[...document.querySelectorAll("#view .a")].pop().innerText'); ok('asked “' + chip + '” it answers from its rules', /from its rules/i.test(said1), said1.replace(/\s+/g, ' ').slice(0, 160));
    const none = await ask('Where do I work?'); ok('it says when it knows nothing', /cannot answer|remembers nothing/i.test(none), none.replace(/\s+/g, ' ').slice(0, 120)); await press('Memory'); await sleep(200); await p.eval('document.querySelector("#view textarea").focus()'); await p.send('Input.insertText', { text: 'I work as a plumber in Leeds\nI prefer short answers' }); await press('Keep these lines'); await sleep(900); const mem = await log(); ok('told two things, it keeps two', /plumber/i.test(mem) && /short answers/i.test(mem), mem.replace(/\s+/g, ' ').slice(-120)); await press('Talk'); await sleep(200);
    const knows = await ask('What do I prefer?'); ok('and answers from them', /remembers of you/i.test(knows) && /short answers/i.test(knows), knows.replace(/\s+/g, ' ').slice(0, 160)); if (shots) await p.shot(join(shots, 'talk.png')); await press('Your own AI'); await sleep(200); await press('Let it use my key'); await sleep(200); ok('no key, no call', /Paste your key first/.test(await log()));
    const away = p.log.filter((l) => l.kind === 'request' && !l.text.startsWith(srv.url) && !/^(data|blob):/.test(l.text)); ok('it asks nobody for anything', !away.length, away.slice(0, 3).map((l) => l.text).join(' ')); await p.close();
  },
  /** one visit, then no network: the server is gone too */
  async offline() {
    const p = await chrome.page(srv.url + (plain ? '?canvas' : ''), { width: 1280, height: 720, first: INSIDE, fresh: true, requests: true }); ok('the game is kept after one visit', await p.until('window.kardlings && kardlings.kept', 90000, 100)); ok('and the larger records after it', await p.until('(async () => { const c = await caches.open((await caches.keys())[0]); return (await c.keys()).some((r) => /bank-additional/.test(r.url)); })()', 120000, 400)); srv.close(); await p.offline(true); p.log.length = 0; await p.send('Page.reload', {}); await sleep(400); ok('it opens again with the network off', await p.until('window.kardlings && kardlings.times && kardlings.times.ready', 60000, 60));
    await p.eval('kardlings.panels.play().then(() => finish())', 180000); ok('and plays a match to its end', await p.until('kardlings.panels.open === "over"', 20000)); await p.eval('kardlings.panels.show("proof")'); ok('the whole drop replays from nothing', await p.until('/1,000 cards replayed from nothing/.test(document.querySelector(".panel.show").innerText)', 90000, 200)); const lost = p.log.filter((l) => l.kind === 'error' || l.kind === 'exception'), away = p.log.filter((l) => l.kind === 'request' && !l.text.startsWith(srv.url) && !/^(data|blob):/.test(l.text)); ok('nothing it needs is missing', !lost.length, lost.slice(0, 3).map((l) => l.text.slice(0, 160)).join(' | ')); ok('nothing is asked of anybody else', !away.length); await p.close();
  },
};

const t0 = Date.now();
for (const [name, run] of Object.entries(acts)) {
  if (only && !only.includes(name)) continue; act = name; const s = Date.now(); console.log(name);
  try { await run(); } catch (e) { ok('played to the end', false, String(e.message || e).slice(0, 400)); if (shots && A) await A.p.shot(join(shots, 'stopped-' + name + '.png')).catch(() => {}); } console.log('  ' + ((Date.now() - s) / 1000).toFixed(1) + ' s');
}
if (A) { act = 'console'; A.clean(); }
await chrome.close(); srv.close(); rmSync(files, { recursive: true, force: true });
if (has('record') && !wrong.length) { mkdirSync(join(ROOT, 'data/game'), { recursive: true }); writeFileSync(join(ROOT, 'data/game/play.json'), JSON.stringify({ kind: 'kardlings.play', v: 1, at: new Date().toISOString(), browser: chrome.version, processor: cpus()[0].model.trim(), checks: said.length, ...got }, null, 1) + '\n'); }
console.log(JSON.stringify(got)); console.log(wrong.length ? 'PLAY FAILED · ' + wrong.length + ' of ' + said.length + '\n' + wrong.map((w) => '  ' + w).join('\n') : 'PLAY OK · ' + said.length + ' checks in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s'); process.exit(wrong.length ? 1 : 0);
