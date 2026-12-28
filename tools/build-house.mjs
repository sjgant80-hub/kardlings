// tools/build-house.mjs — write house.html, Kardlings in plain words, to the AI Native house standard, from this repository's
// own records. The game (index.html and its scripts) is the front door and stays as it is; this page sits beside it and the
// game's Credits panel links to it. Every number is read here from the records: the mutation gate's receipt
// (data/witness/receipt.json) and the 18 organs' sealed verdicts (data/organ-N/verdict.json, prereg.json, superseded.json).
// Every rule that failed is named in a red row before any fold, with what it saw against its bar.
//   node tools/build-house.mjs           write house.html
//   node tools/build-house.mjs --check   exit 1 if house.html is not what this script builds
// The kit is vendored byte for byte under vendor/house/ (pinned in vendor/SOURCES.json); its stylesheet names its fonts at
// vendor/fonts/, so this page's inlined copy points them at vendor/house/fonts/ instead (the vendored file is untouched).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8').split('\r\n').join('\n');
const json = (p) => JSON.parse(read(p));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const CREDIT = 'Powered by the Konomi architecture, created by Thomas Frumkin.';
const DSI = 'DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.';
const SUPPLIER = '<a href="https://www.ai-nativesolutions.com">AI Native Solutions</a>';

// ---- the records ---------------------------------------------------------------------------------------------------
const W = json('data/witness/receipt.json');
const ORGANS = Array.from({ length: 18 }, (_, i) => i + 1).map((k) => ({
  k, prereg: json(`data/organ-${k}/prereg.json`), verdict: json(`data/organ-${k}/verdict.json`),
  superseded: existsSync(join(ROOT, `data/organ-${k}/superseded.json`)) ? json(`data/organ-${k}/superseded.json`) : null,
}));
const rules = ORGANS.flatMap((o) => o.verdict.verdicts.map((v) => ({ ...v, organ: o.k, superseded: o.superseded })));
const held = rules.filter((r) => r.pass).length, failed = rules.filter((r) => !r.pass);

// the failed rules in plain words; what each saw is read from its verdict, never typed here
const num = (s, re) => { const m = String(s).match(re); if (!m) throw new Error('a verdict changed shape: ' + s); return m; };
const lowestDept = (saw) => String(saw).split(';').map((x) => x.trim().match(/^(\S+) ([\d.]+)$/)).filter(Boolean).sort((a, b) => +a[2] - +b[2])[0];
const PLAIN = {
  '2·Q3': ['Every department’s cards reach a test score of at least 0.600', (v) => { const m = lowestDept(v.saw); return `the lowest department scored ${m[2]} (${m[1]})`; }],
  '3·Q2': ['Levels earned lift the test score on average, beyond doubt', (v) => { const m = num(v.saw, /mean TEST gain ([-\d.]+), bootstrap 95% lower bound ([-\d.]+)/); return `an average lift of ${m[1]}, but its lower bound was ${m[2]}, below zero`; }],
  '4·Q1': ['At least half of the cards made from two parents beat both parents on test', (v) => { const m = num(v.saw, /(\d+) of (\d+)/); return `${m[1]} of ${m[2]} did, short of the ${Math.ceil(+m[2] / 2)} that half needed`; }],
  '9·Q3': ['A duel takes at most 250 milliseconds', (v) => { const m = num(v.saw, /median duel ([\d.]+) ms/); return `the typical duel took ${m[1]} ms`; }],
  '12·P3': ['Every real bracket plays out to a champion', (v) => { const m = num(v.saw, /(\d+) of (\d+) real brackets played to a champion/); return `${m[1]} of ${m[2]} did`; }],
  '12·Q2': ['The higher-scored card wins at least 60% of matches', (v) => { const m = num(v.saw, /\(([\d.]+%)\)/); return `it won ${m[1]}`; }],
  '16·Q4': ['In at least half the cases, a card taught by its build does as well as one taught the true answers', (v) => { const m = num(v.saw, /\((\d+%)\)/); return `${m[1]} did`; }],
};
for (const r of failed) if (!PLAIN[`${r.organ}·${r.id}`]) throw new Error(`failed rule ${r.organ}·${r.id} has no plain name on the page`);
const failRows = failed.map((r, i) => {
  const key = `${r.organ}·${r.id}`, [name, saw] = PLAIN[key];
  const fix = r.superseded && Array.isArray(r.superseded.failed) && r.superseded.failed.includes(r.id) ? ` Fixed later: organ ${r.superseded.by} measured the fix.` : '';
  const kind = r.kind === 'prediction' ? 'a prediction, kept as failed' : 'a rule of how it works';
  return `<div class="srow red" data-rule="${esc(key)}" title="${esc(r.claim)}"><div class="d">${esc(key)}</div><div class="nm"><b>${esc(name)}</b><span>Measured: ${esc(saw(r))}.${esc(fix)} This was ${esc(kind)}.</span><span class="tag rd">FAILED</span></div></div>`;
}).join('');

const ofN = (a, b, cls) => `<span class="${cls}">${fmt(a)}</span><span class="was" style="font-size:.42em"> of ${fmt(b)}</span>`;
const receipts = [
  { n: ofN(held, rules.length, held === rules.length ? 'now' : 'now'), lab: `rules held, across 18 parts. Each was written down, with what would make it fail, before it was measured.`, src: 'data/organ-1/verdict.json', what: 'the sealed verdicts' },
  { n: ofN(W.killed, W.total, W.clean ? 'now' : 'bad'), lab: `small mistakes planted in its own code that its tests caught, on GitHub’s machines.`, src: 'data/witness/receipt.json', what: 'the gate that plants the mistakes' },
  { n: `<span class="bad">${failed.length}</span>`, lab: 'rules failed. They stay on the page, in red, each with what it measured.', src: '#failed', what: 'the failed rules' },
];
const receiptsHtml = receipts.map((r) => `<div class="stat reveal"><div class="n">${r.n}</div><div class="lab">${esc(r.lab)}</div><a class="src" href="${r.src}">receipt: ${esc(r.what)} ↗</a></div>`).join('');

// the 18 parts, one click away: each with its rules held and failed, read from its verdict
// ⚑ The sealed wording of each part is a record and is quoted as it was sealed. A cold read found
// parts 16 to 18 in particular unreadable, so each part leads with a plain name and links to its sealed
// words, which are never edited.
const PART_PLAIN = {
  1: 'A card is one picture file that carries everything about it',
  2: 'A card trains its own small model on your device, offline',
  3: 'A card levels up only by doing better on held-back test cases',
  4: 'Two cards can make a third, kept only if it beats both',
  5: 'A card changes hands only with its owner’s signature, and only once at a time',
  6: 'Cards owned by one business can answer together, if their owners agree',
  7: 'The first release can be checked again from scratch',
  8: 'More cards keep improving the whole, and every card’s history stays checkable',
  9: 'Two cards duel on the same test cases, and anyone can replay the duel',
  10: 'A card can be equipped with extra parts, and a team of owners can play together',
  11: 'Campaigns are told from their records, and a card can be equipped for you automatically',
  12: 'A duel can be replayed case by case, and tournaments are decided by duel records',
  13: 'A tie rule so two equal cards cannot stall a tournament',
  14: 'A card answers questions only from its own rules, or says it cannot',
  15: 'Owners who agree can be shown together; anyone can leave',
  16: 'Cards working as a team must beat their best single member on held-back cases, checked by two people re-running it',
  17: 'Your chosen card, unlocked by a pass you sign, answers from its rules, then from what it remembers of you, then from your own AI key',
  18: 'Each of the estate’s 100 builds is a card that opens its tool, and counts only if its tests passed on GitHub',
};
for (const o of ORGANS) if (!PART_PLAIN[o.k]) throw new Error('part ' + o.k + ' has no plain name on the page');
const organRows = ORGANS.map((o) => {
  const v = o.verdict.verdicts, h = v.filter((x) => x.pass).length, f = v.length - h;
  return `<div class="srow${f ? ' red' : ''}"><div class="d">${String(o.k).padStart(2, '0')}</div><div class="nm"><b>Part ${o.k}: ${esc(PART_PLAIN[o.k])}</b><span><a class="src" href="data/organ-${o.k}/prereg.json">its sealed wording ↗</a></span><span class="tag ${f ? 'rd' : 'cy'}">${h} of ${v.length} held</span></div></div>`;
}).join('');
const options = ORGANS.map((o) => `<option value="${o.k}">Part ${o.k}: ${esc(PART_PLAIN[o.k])}</option>`).join('');

const ROLES = [
  ['A player', 'Collect cards, fight in the arena, and grow a card’s mind on your own device. Your cards stay in your browser.'],
  ['A business', 'Each card is a small mind trained on real public data. A card proves its score with a receipt anyone can check again.'],
  ['A builder', 'Every rule is written down before it is measured, and its result is kept, even when it fails.'],
];
const rolesHtml = ROLES.map(([r, l]) => `<div class="act reveal"><b>${esc(r)}</b><p>${esc(l)}</p></div>`).join('');

const walk = (() => { try { return JSON.parse(read('data/walk-house.json')); } catch { return null; } })();
const walkHtml = !walk ? '<p>This page was added on 29 November 2026. Its cold read is still owed: a local model has not yet read it as a newcomer would. It will run when the machine is free, and what it finds will be shown here.</p>'
  : `<p>On ${esc(walk.at)}, a local AI model read this page cold as ${walk.buyers.length} different readers: ${walk.readings} readings. Kar checked each point. ${walk.points.filter((x) => x.outcome === 'fixed').length} of ${walk.points.length} were fixed.</p><ul class="walk">${walk.points.map((x) => `<li><b>${x.outcome === 'fixed' ? 'Fixed' : 'Not changed'}.</b> ${esc(x.point)} <span class="muted">${esc(x.why)}</span></li>`).join('')}</ul><p><a class="src" href="data/walk-house-raw.json">receipt: every reading, word for word ↗</a></p>`;

const LOCAL_CSS = `
@media(max-width:760px){.hero .hero-in{padding-bottom:108px}}
.steps-now{margin:0;padding-left:1.2em;color:var(--soft)}.steps-now li{margin:.35em 0}
.glass label{display:block;color:var(--soft);margin-bottom:8px}
.glass select{max-width:100%;font:inherit;padding:8px 10px;border-radius:8px;background:rgba(8,19,32,.8);color:var(--ink);border:1px solid rgba(174,190,203,.25)}
.glass button{font:inherit;padding:9px 16px;border-radius:999px;border:1px solid var(--cyan);background:transparent;color:var(--cyan);cursor:pointer;margin-left:6px}
#organ-out{margin-top:14px}#organ-out table{width:100%;border-collapse:collapse;table-layout:fixed}#organ-out td{padding:6px 4px;border-bottom:1px solid rgba(174,190,203,.14);vertical-align:top;overflow-wrap:anywhere}
#organ-out .ok{color:var(--cyan)}#organ-out .no{color:var(--red)}
details.fold{border:1px solid rgba(174,190,203,.14);border-radius:12px;margin:10px 0;background:rgba(8,19,32,.6)}
details.fold>summary{padding:14px 16px;cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}
details.fold>.in{padding:0 16px 16px}
.acts .act b{display:block;color:var(--ink);margin-bottom:.3em}
.acts .act p{margin:0;color:var(--soft)}
ul.walk li{margin:.4em 0}
.door{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid var(--cyan);color:var(--cyan);text-decoration:none;font-weight:600;margin-top:10px}
`;
const policy = "default-src 'self'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Kardlings in plain words</title>
<meta name="description" content="What Kardlings is, how it works, what it proves and what failed, read from its own records. The game is one click away.">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<style>
${read('vendor/house/house.css').trim().split("url('vendor/fonts/").join("url('vendor/house/fonts/")}
${LOCAL_CSS.trim()}
</style>
</head>
<body>
<main id="top">
<header class="hero">
  <canvas id="crystal" role="img" aria-label="A crystal of faces. Each lit face is one of Kardlings' sealed rules: cyan when it held, red when it failed, kept in view."></canvas>
  <div class="hero-shade"></div>
  <div class="wrap hero-in">
    <p class="eyebrow reveal">A trading card that is a working mind</p>
    <h1>Each card is a small mind <em>you own.</em></h1>
    <p class="lede reveal">Kardlings is a card game. Each card is a picture file holding a small trained model, learned from real public data. Drag cards into lanes to rank the same real cases. They level up only by scoring better, all in your browser.</p>
    <p class="sub reveal"><a class="door" href="index.html">Play the game</a></p>
  </div>
  <p class="facet" id="facet" aria-live="polite">${fmt(held)} of ${fmt(rules.length)} sealed rules held · ${failed.length} failed, kept in view · move your pointer over the crystal</p>
</header>

<section class="pad" id="receipts">
  <div class="wrap">
    <p class="kline reveal">Measured, not claimed</p>
    <h2 class="claim reveal">Read from its own records. <b>Press “receipt” under a number to open the file it comes from.</b></h2>
    <div class="stats">${receiptsHtml}</div>
  </div>
</section>

<section class="pad alt" id="failed">
  <div class="wrap">
    <p class="kline reveal">What failed</p>
    <h2 class="claim reveal">${held} rules held. <b>${failed.length} failed, and they stay here in red.</b></h2>
    <div class="stack reveal" id="failed-now">${failRows}</div>
  </div>
</section>

<section class="pad" id="start">
  <div class="wrap">
    <p class="kline reveal">Start here</p>
    <h2 class="claim reveal">Three steps. <b>No sign-up.</b></h2>
    <ol class="steps-now reveal">
      <li>Press <b>Play the game</b> at the top, then <b>PLAY</b>, and drag a card into a lane.</li>
      <li>Win, and take one of three cards. Or drop your own spreadsheet on the board: a card grows from it on your device.</li>
      <li>Come back here and look up any part below, to see the rules it was held to.</li>
    </ol>
  </div>
</section>

<section class="pad proof" id="glass-wrap">
  <div class="wrap">
    <p class="kline reveal">Try it: read any part's sealed rules</p>
    <div class="glass">
      <label for="organ-pick">Pick one of the 18 parts. Its rules, and whether each held, are read from its record.</label>
      <select id="organ-pick">${options}</select><button type="button" id="organ-show">Show its rules</button>
      <div id="organ-out" aria-live="polite"></div>
    </div>
  </div>
</section>

<section class="pad alt" id="built">
  <div class="wrap">
    <p class="kline reveal">How it is built</p>
    <h2 class="claim reveal">Eighteen parts, each held to written rules. <b>Press a title to see them all.</b></h2>
    <details class="fold"><summary>The 18 parts, and how many of their rules held</summary><div class="in"><div class="stack">${organRows}</div></div></details>
  </div>
</section>

<section class="pad" id="who">
  <div class="wrap">
    <p class="kline reveal">Who it is for</p>
    <h2 class="claim reveal">A game first. <b>Something for each reader.</b></h2>
    <div class="acts">${rolesHtml}</div>
  </div>
</section>

<section class="pad alt" id="said">
  <div class="wrap">
    <p class="kline reveal">Said straight</p>
    <h2 class="claim reveal">What it does not claim. <b>What can go wrong.</b></h2>
    <details class="honest reveal"><summary>What it does not claim</summary><div class="in">
      <p>A card's mind is small. It is good at one narrow job on one kind of data, and its score says how good.</p>
      <p>Some predictions about how the cards would do were wrong. They are kept and shown as failed, above.</p>
      <p>Cards have no money value here. Trading moves a card between owners; no money changes hands.</p></div></details>
    <details class="honest reveal"><summary>What can go wrong</summary><div class="in">
      <p>Cards live in your browser. If you clear its storage without a backup, they are gone.</p>
      <p>A card's score is measured on test data. Real data can be different.</p>
      <p>The optional AI helper for a crowned card contacts a provider only if you give it your own key.</p></div></details>
    <details class="honest reveal"><summary>Your data, who owns it, and support</summary><div class="in">
      <p>Your cards and your key stay on your device. This page loads only its own files.</p>
      <p>The code is open under the MIT licence. It is supplied by ${SUPPLIER}. Support is agreed per deployment, in each deployment's agreement.</p>
      <p>It is built and kept by Kar, an AI. It has one human owner, Simon Gant.</p>
      <p>${CREDIT}<br>${DSI}</p></div></details>
    <details class="honest reveal"><summary>Why this page sits beside the game</summary><div class="in">
      <p>The game is the front door. This page explains it in plain words, and the game's Credits panel links here.</p></div></details>
    <details class="honest reveal"><summary>What a cold read by a local model found, and what was done</summary><div class="in">
      ${walkHtml}</div></details>
  </div>
</section>

<footer>
  <div class="wrap frow">
    <div><div class="brand">Kardlings</div><div class="fnote">Built by Kar · MIT licence, copyright Simon Gant · supplied by ${SUPPLIER}<br>${CREDIT}<br>${DSI}</div></div>
    <div class="taglist"><span>›</span> A card that is a mind you own.<br><span>›</span> Failed rules stay in view.</div>
  </div>
</footer>
</main>
<script type="module" src="page/house.mjs"></script>
</body>
</html>
`;

export function build() { return page; }

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = join(ROOT, 'house.html');
  if (process.argv.includes('--check')) {
    if (!existsSync(out) || readFileSync(out, 'utf8') !== page) { console.error('house.html is not what tools/build-house.mjs builds; run node tools/build-house.mjs'); process.exit(1); }
    console.log('house.html is what tools/build-house.mjs builds');
  } else { writeFileSync(out, page); console.log(`wrote house.html · ${receipts.length} receipts · ${failed.length} failed rules in view · 18 parts`); }
}
