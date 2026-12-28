#!/usr/bin/env node
// tools/page-check.mjs — THE PAGES' OWN GATE: everything about the live pages that can be settled by reading them. Playing
// them is tools/play-check.mjs; setting the papers is tools/make-docs.mjs. It holds the brief of 28 December 2026:
//
//   short      under 1,250 words on the whole page, no paragraph over 45, no panel with more than 8 bullets
//   true       every number the page says is worked out here from the record it was measured into
//   credited   both credits, word for word, in the footer, the blueprint and the credits panel, and in every paper
//   wired      every element a script reaches for is there, every button does something, every link lands on a file
//   closed     the game may talk to its own address only; the one page that may reach an AI provider reaches four
//   said well  no price, nothing marked coming, none of the words src/copy.mjs keeps out, and never the word below
//
// The house look is off the board, on Simon Gant's word of that day: "ignore standard, needs to work as easy as
// Hearthstone". No header, no column of prose, no house chrome. The standard's seven measured rules hold all the same, and are
// asked here: receipts with their record one press away, a wall of failures, the stack, the colours, the credit.
//   → PAGE OK | PAGE BROKEN (exit 1)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { copyHits, organ10Bare, pageText } from '../src/copy.mjs';
import { SANDBOX } from '../src/sandbox.mjs';
import STANDARD from '../vendor/house/standard.mjs';
import { PAIRS } from '../witness-all.mjs';
import { CREDITS, LIVE, PAPERS_OF_HIS } from './papers/facts.mjs';

const url = (p) => new URL('../' + p, import.meta.url), at = (p) => readFileSync(url(p), 'utf8'), json = (p) => JSON.parse(at(p)), there = (p) => existsSync(url(p)), problems = [], bad = (...x) => problems.push(x.join(' ')), all = (text, re) => [...text.matchAll(re)], words = (t) => t.split(/\s+/).filter(Boolean).length;
const PAGES = ['index.html', 'talk.html', 'house.html'], html = Object.fromEntries(PAGES.map((p) => [p, at(p)])), index = html['index.html'], files = readdirSync(url('game')).filter((f) => f.endsWith('.js')), game = Object.fromEntries(files.map((f) => [f, at('game/' + f)])), scripts = Object.values(game).join('\n');
const inside = (page, open, close) => { const a = page.indexOf(open), b = a < 0 ? -1 : page.indexOf(close, a); return b < 0 ? '' : page.slice(a, b); }, panel = (id) => inside(index, `id="p-${id}"`, '</section>').replace(/<\/?a\b[^>]*>/g, ''), body = (page) => page.slice(page.indexOf('<body')), prose = (md) => md.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]*`/g, ' ').replace(/\]\([^)\s]*\)/g, ']');   // neither code nor the address behind a link is something the page says
const strings = (x) => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : []);

// ── short ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
const count = words(pageText(body(index))); if (count > 1250) bad('the game’s page holds', count, 'words, every panel counted: the limit is 1,250');
for (const p of ['index.html', 'talk.html']) for (const [, t] of all(html[p], /<p\b[^>]*>([\s\S]*?)<\/p>/g)) if (words(pageText(t)) > 45) bad(p, 'has a paragraph of', words(pageText(t)), 'words:', pageText(t).slice(0, 60));
for (const [, id, t] of all(index, /<section class="panel[^"]*" id="p-([a-z]+)"[^>]*>([\s\S]*?)<\/section>/g)) { const li = all(t.replace(/<ul class="flow"[\s\S]*?<\/ul>/, ''), /<(?:li|summary)\b[^>]*>([\s\S]*?)<\/(?:li|summary)>/g).map((x) => pageText(x[1])); if (li.length > 8) bad('the', id, 'panel has', li.length, 'bullets: the limit is 8'); for (const l of li) if (words(l) > 30) bad('a bullet in', id, 'runs to', words(l), 'words:', l.slice(0, 60)); }

// ── true: the page's numbers, from the records ──────────────────────────────────────────────────────────────────────────
const verdicts = Array.from({ length: 18 }, (_, k) => json(`data/organ-${k + 1}/verdict.json`).verdicts), rulings = verdicts.flat(), saw = (k, id) => verdicts[k - 1].find((v) => v.id === id).saw, minus = (s) => s.replace(/-(?=\d)/g, '−'), kit = saw(10, 'Q3').match(/\d+ of \d+/g), admission = json('drop/admission.json').departments, man = json('drop/manifest.json');
const SAYS = {
  title: [kit[0], kit[1]],
  proof: [rulings.length + '</b> predictions', `<b>${rulings.filter((v) => v.pass).length}</b> held`, `<b>${rulings.filter((v) => !v.pass).length}</b> failed`, kit[0], kit[1], ...saw(10, 'Q3').match(/[\d.]+%/g), saw(16, 'Q1').match(/^\d+ of \d+/)[0], (1 + man.cards.length).toLocaleString('en-GB') + '</b> cards'],
  reds: [saw(16, 'Q4').match(/^\d+ of \d+/)[0], '+' + saw(3, 'Q2').match(/gain ([\d.]+)/)[1], minus(saw(3, 'Q2').match(/bound (-?[\d.]+)/)[1]), saw(2, 'Q3').match(/shop-context ([\d.]+)/)[1], (100 * saw(2, 'Q3').match(/shop-context ([\d.]+)/)[1]).toFixed(1) + '</b> is the shop-context', '+' + (100 * saw(3, 'Q2').match(/gain ([\d.]+)/)[1]).toFixed(1) + '</b> points', saw(4, 'Q1').match(/^\d+ of \d+/)[0], saw(4, 'Q2').match(/^\d+ of \d+/)[0], saw(9, 'Q3').match(/[\d.]+ ms/)[0], saw(12, 'P3').match(/(\d+ of \d+) real brackets/)[1], saw(12, 'Q2').match(/[\d.]+%/)[0], saw(3, 'Q1').match(/^\d+ of \d+/)[0], saw(13, 'P2').match(/^\d+ of \d+/)[0], saw(13, 'Q2').match(/[\d.]+%/)[0], 'The other ' + (saw(2, 'Q3').match(/0\.\d+/g).filter((x) => Number(x) >= 0.6).length) + ' made it', `${admission.filter((d) => !d.admitted).length} of ${admission.length}`, 'organ 6’s test had a dry run'],
  blueprint: [new Set(PAIRS.map(([src]) => src)).size + ' rule files'],
};
for (const [id, want] of Object.entries(SAYS)) { const t = id === 'title' ? inside(index, '<section class="title"', '</section>') : panel(id); for (const w of want) if (!t.includes(w)) bad('the', id, 'panel does not say “' + w.replace(/<\/?b>/g, '') + '”, which is what the record holds'); }
for (const k of new Set(verdicts.flatMap((vs, i) => (vs.some((v) => !v.pass) ? [i + 1] : [])))) if (!new RegExp('organ ' + k + '\\b', 'i').test(panel('reds'))) bad('organ', k, 'failed a prediction and the page does not say so');

const papers = there('docs/papers.json') ? json('docs/papers.json').papers : [];
for (const [, f, n, title] of all(index, /href="(docs\/kardlings-[a-z-]+)\.pdf#page=(\d+)" title="([^"]+)"/g)) { const p = papers.find((x) => x.file === f); if (!p || !p.starts || p.starts[title] !== Number(n)) bad('a link opens', f + '.pdf at page', n, 'for “' + title + '”, which starts on page', p && p.starts ? p.starts[title] : 'unknown'); }
for (const x of STANDARD.check(index).rules) if (!x.pass) bad('the house standard,', x.id, x.name + ':', x.why);

// ── credited ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const foot = (p) => inside(html[p], '<footer', '</footer>');
for (const c of CREDITS) {
  for (const [where, t] of [['the game’s footer', foot('index.html')], ['the talk page’s footer', foot('talk.html')], ['the blueprint panel', panel('blueprint')], ['the credits panel', panel('credits')], ['house.html', pageText(html['house.html'])], ['README.md', at('README.md')], ['NOTICE', at('NOTICE')], ['llms.txt', at('llms.txt')]]) if (!t.replace(/\s+/g, ' ').includes(c)) bad(where, 'does not carry the credit “' + c.slice(0, 34) + '…” word for word');
}
for (const paper of PAPERS_OF_HIS) for (const [where, t] of [['the credits panel', panel('credits')], ['NOTICE', at('NOTICE')]]) if (!t.replace(/\s+/g, ' ').includes(paper)) bad(where, 'does not name Gary W. Floyd’s paper “' + paper + '”');
if (!index.includes('https://www.ai-nativesolutions.com')) bad('the supplier is not named');

// ── wired ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
const ids = (p) => new Set(all(html[p], /\sid="([^"]+)"/g).map((m) => m[1])), views = new Set([...all(scripts, /\b(?:V|views)\.([a-z0-9]+) = /g).map((m) => m[1]), ...all(index, /id="p-([a-z]+)"/g).map((m) => m[1])]), css = at('game/game.css');
const made = new Set(all(scripts, /\bid: '([a-z0-9-]+)'/g).map((m) => m[1])), moved = new Set(all(inside(game['panels.js'], 'const MOVED', '\n'), /'([a-z0-9 -]+)'/g).flatMap((m) => m[1].split(' '))), answers = (h) => views.has(h) || moved.has(h) || h === 'first-game' || /^card=\d{1,4}$/.test(h);   // what a script puts on the page itself; and what an address after the # opens
for (const f of files) for (const [, id] of all(game[f], /\$\('#([a-z0-9-]+)'\)/g)) if (!ids(f === 'talk.js' ? 'talk.html' : 'index.html').has(id) && !made.has(id)) bad('game/' + f, 'reaches for #' + id + ', which its page does not have');
for (const id of ids('index.html')) if (!id.startsWith('p-') && !scripts.includes(`'#${id}`) && !scripts.includes(`'${id}'`) && !new RegExp('#' + id + '\\b').test(css) && !new RegExp("#'? ?\\+").test(id)) { const stem = id.replace(/-[a-z]+$/, '-'); if (!scripts.includes('#' + stem)) bad('nothing uses the element #' + id); }
for (const [, name] of [...all(index, /data-open="([a-z]+)"/g), ...all(scripts, /P\.show\('([a-z0-9]+)'/g)]) if (!views.has(name)) bad('a control opens “' + name + '”, and there is no such panel');
for (const p of ['index.html', 'talk.html']) for (const [tag] of all(html[p], /<button\b[^>]*>/g)) { const id = (/\sid="([^"]+)"/.exec(tag) || [])[1]; if (!/data-open="|class="x"/.test(tag) && !(id && scripts.includes("$('#" + id + "')"))) bad(p, 'has a button that does nothing:', tag); }
for (const p of PAGES) {
  for (const [, , to] of all(html[p], /\s(href|src)="([^"]*)"/g)) { if (/^(https:|data:)/.test(to)) continue; if (/^http:|^\/\//.test(to)) { bad(p, 'links to', to); continue; } const [path, hash] = to.split('#'), page = !path || path === './' ? (path ? 'index.html' : p) : path; if (!there(page)) bad(p, 'links to', to + ', which is not there'); else if (hash && html[page] && !ids(page).has(hash) && !(page === 'index.html' && answers(hash))) bad(p, 'links to', to + ', and nothing there answers to it'); }
  for (const [tag] of all(html[p], /<a\b[^>]*target="_blank"[^>]*>/g)) if (!/rel="noopener/.test(tag)) bad(p, 'opens a page that could reach back:', tag.slice(0, 80));
  if (!/<meta name="viewport" content="width=device-width, ?initial-scale=1/.test(html[p])) bad(p, 'has no phone viewport');
}
if (!moved.size) bad('the old addresses are not sent anywhere');
for (const f of ['docs/posts.json', 'docs/posts.md', 'README.md', 'llms.txt', 'house.html']) for (const [, h] of all(at(f), /sjgant80-hub\.github\.io\/kardlings\/#([\w=-]+)/g)) if (!answers(h)) bad(f, 'sends people to #' + h + ', and nothing answers to it');

// ── closed ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const REPO = 'https://github.com/sjgant80-hub/kardlings', FOUR = ['https://api.anthropic.com', 'https://api.openai.com', 'https://generativelanguage.googleapis.com', 'https://openrouter.ai'], policy = (p) => (html[p].match(/http-equiv="Content-Security-Policy" content="([^"]*)"/) || [])[1], ours = (more, frame) => `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'${more}; worker-src 'self'; manifest-src 'self'; ${frame}object-src 'none'; base-uri 'self'; form-action 'none'`;
if (policy('index.html') !== ours('', "frame-src 'self'; ")) bad('the game’s own rules let it reach further than its own address, or are not as reviewed');
if (policy('talk.html') !== ours(FOUR.map((h) => ' ' + h).join(''), '')) bad('the talk page’s rules are not this address and the four AI providers, exactly');
if (!/connect-src 'self';/.test(policy('house.html') || '')) bad('house.html may reach another address');
for (const f of files) {
  for (const [to] of all(game[f], /https?:\/\/[a-z0-9.-]+(?:\/[\w-]+){0,2}/g)) if (!(f === 'talk.js' && FOUR.some((h) => to.startsWith(h + '/'))) && !to.startsWith(LIVE.split('/').slice(0, 3).join('/')) && to !== REPO) bad('game/' + f, 'names', to);
  if (/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/.test(game[f])) bad('game/' + f, 'writes markup or runs text as code');
  for (const [frame] of all(game[f], /el\('iframe', \{[^}]*/g)) if (!/sandbox: SANDBOX\.join\(' '\)/.test(frame)) bad('game/' + f, 'opens a frame outside the box');
}
if (SANDBOX.includes('allow-same-origin') || /allow-same-origin/.test(scripts + index)) bad('a boxed app would share the game’s own storage');

// ── said well ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const metas = (p) => all(html[p], /<meta (?:name|property)="[^"]+" content="([^"]*)"/g).map((m) => m[1]).join('\n'), manifest = json('manifest.webmanifest'); let ld = null; try { ld = JSON.parse(index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]); } catch { bad('the page’s structured data is missing or does not parse'); }
/** the words a script can put on the screen: its strings of two words or more */
const spoken = (js) => all(js.replace(/^\s*\/\/.*$/gm, ''), /'((?:[^'\\\n]|\\.)*)'/g).map((m) => m[1]).filter((s) => /[a-z] [a-z]/i.test(s)).join('\n');
const PAPERS = ['white-paper', 'brochure', 'blueprint'].map((n) => 'docs/kardlings-' + n), paper = (f) => prose(at(f + '.md')).replace(/\n## The \d+ rulings, word for word[\s\S]*?(?=\n## |$)/, '\n').replace(/(\n## Sources and credits\n)[\s\S]*?(?=\n### Law)/, '$1');   // the sealed rulings, and the titles other people gave what they published, stand as they were written
const SAID = [...PAGES.map((p) => [p, pageText(html[p])]), ...PAGES.map((p) => [p + '’s meta tags', metas(p)]), ['the structured data', strings(ld).join('\n')], ['the web manifest', [manifest.name, manifest.short_name, manifest.description].join('\n')], ['llms.txt', prose(at('llms.txt'))], ['README.md', prose(at('README.md'))], ['docs/posts.md', prose(at('docs/posts.md'))], ['docs/posts.json', strings(json('docs/posts.json')).join('\n')], ...files.map((f) => ['game/' + f, spoken(game[f])])];
for (const f of PAPERS) { if (!there(f + '.md') || !there(f + '.pdf')) { bad(f, 'has not been printed: node tools/make-docs.mjs'); continue; } SAID.push([f + '.md', paper(f)]); for (const c of CREDITS) if (!at(f + '.md').includes(c)) bad(f, 'does not carry both credits word for word'); }
for (const [name, text] of SAID) {
  for (const h of copyHits(text)) bad(name, 'says “' + h.word + '”:', h.context.slice(0, 90)); for (const c of organ10Bare(text)) bad(name, 'quotes organ 10 without its disclosure:', c.slice(0, 90));
  const never = (re, why) => { for (const m of all(text, re)) bad(name, why, '“' + m[0].trim().slice(0, 90) + '”'); };
  never(/.{0,40}\b(breed|breeds|breeding|bred|breeder|offspring)\b(?!’).{0,40}/gi, 'does not say fuse:'); never(/.{0,40}\b(coming soon|not built yet|not in yet|TODO|TBD|under construction)\b.{0,40}/gi, 'marks something unfinished:'); never(/.{0,40}\bdemos?\b.{0,40}/gi, 'calls this something it is not:'); never(/.{0,30}\b(qwen|llama|mistral|gemma|ollama)\b.{0,30}/gi, 'names a model that is nobody’s business:'); never(/ThunderStruck Services|Gary Floyd/g, 'misnames a credit:');
}
for (const [name, text, money] of [...PAGES.map((p) => [p, html[p], '[£$€]\\s?\\d']), ...files.map((f) => ['game/' + f, game[f], '[£€]\\s?\\d|\\$\\d+[.,]\\d'])]) for (const m of all(text, new RegExp('.{0,20}(?:' + money + '|\\/mo\\b|per seat|priceCurrency|"@type":\\s*"Offer"|pricing).{0,20}', 'gi'))) bad(name, 'carries a price:', m[0]);   // in a script $1 is a piece of a match, so there a dollar needs its pence

// ── what the page tells other machines ──────────────────────────────────────────────────────────────────────────────────
const meta = (k) => (index.match(new RegExp(`<meta (?:name|property)="${k}" content="([^"]*)"`)) || [])[1] || '', picture = meta('og:image').replace(LIVE, '');
if (!index.includes(`<link rel="canonical" href="${LIVE}">`) || meta('og:url') !== LIVE || (ld && ld.url !== LIVE)) bad('the page does not name its own address'); for (const k of ['description', 'og:title', 'og:description', 'og:image:alt', 'twitter:card']) if (!meta(k)) bad('the page has no', k);
if (!picture || !there(picture)) bad('the picture a shared link shows is not there:', picture); else { const b = readFileSync(url(picture)); let k = 2; while (k < b.length && !(b[k] === 0xff && b[k + 1] >= 0xc0 && b[k + 1] <= 0xc2)) k += 2 + b.readUInt16BE(k + 2); if (b.readUInt16BE(k + 7) !== 1200 || b.readUInt16BE(k + 5) !== 630) bad('the picture a shared link shows is not 1200 × 630'); }
if (!at('README.md').split('\n').slice(0, 4).join('\n').includes(LIVE)) bad('the live address is not at the top of README.md'); if (!at('sitemap.xml').includes(LIVE)) bad('the sitemap does not name the page');
for (const f of ['README.md', 'docs/HANDOVER.md', 'llms.txt', 'NOTICE']) for (const [, p] of all(at(f).replace(/```[\s\S]*?```/g, ''), /`((?:[\w-]+\/)+[\w.-]+\.(?:mjs|js|json|md|html|css|pdf|txt|csv|yml|jsonl))`/g)) if (!p.startsWith('out/') && !there(p)) bad(f, 'names', p + ', which is not there');

// ── the gate's receipt: clean, from GitHub's own machine, for every rule file ────────────────────────────────────────────
let r = null; try { r = json('data/witness/receipt.json'); } catch { bad('the mutation gate’s receipt is missing or does not parse'); }
if (r) {
  if (r.kind !== 'kardlings.witness-receipt' || r.clean !== true || r.runner !== 'Linux' || !/^[0-9a-f]{40}$/.test(String(r.commit)) || !/^\d+$/.test(String(r.run))) bad('the gate’s receipt is not a clean one from GitHub’s runner, naming its commit and run');
  const missing = PAIRS.map(([src]) => src).filter((src) => { const k = (r.kernels || []).find((x) => x.src === src); return !k || k.clean !== true || !(k.total > 0) || k.killed !== k.total; }); if (missing.length) bad('the gate’s receipt does not show these judged clean:', missing.join(' '));
  if (json('.witness/PIN.json').commit !== (r.harness || {}).commit) bad('the gate’s receipt was not written by the pinned witness');
}

console.log(problems.length ? 'PAGE BROKEN · ' + problems.length + '\n  ' + problems.join('\n  ') : `PAGE OK · ${count} words on the whole page · ${Object.values(SAYS).flat().length} numbers as their records hold them · ${views.size} panels, every control wired, every link lands · both credits word for word · the game reaches its own address only`);
process.exit(problems.length ? 1 : 0);
