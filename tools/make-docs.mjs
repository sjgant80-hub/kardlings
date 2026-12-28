// tools/make-docs.mjs — THE THREE PAPERS: the white paper, the brochure and the blueprint. Each is written once, in
// tools/papers/, from the records the game was measured into, and comes out twice: as Markdown, and as a PDF that Google
// Chrome sets. A number in a paper is the number in its record, or the paper is not printed. A page that runs over its
// foot is an error.
//
//   node tools/make-docs.mjs                  both files of all three, into docs/
//   node tools/make-docs.mjs --only brochure  one of them
//   node tools/make-docs.mjs --md             the Markdown alone (no browser)
//   node tools/make-docs.mjs --check          (CI) the Markdown is what the records say, and each PDF was printed from it
//   node tools/make-docs.mjs --shots <folder> and a picture of every page, to look at
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, posix } from 'node:path';
import { openChrome, serve, ROOT } from './chrome.mjs';
import { facts } from './papers/facts.mjs';
import { md, html, LAY } from './papers/print.mjs';
import { whitePaper } from './papers/white-paper.mjs';
import { brochure } from './papers/brochure.mjs';
import { blueprint } from './papers/blueprint.mjs';

const arg = (k) => { const i = process.argv.indexOf('--' + k); return i < 0 ? null : process.argv[i + 1] || ''; }, has = (k) => process.argv.includes('--' + k), only = arg('only'), shots = arg('shots');
const LIST = 'docs/papers.json', path = (f) => join(ROOT, f), sha = (x) => createHash('sha256').update(x).digest('hex'), read = (f) => readFileSync(path(f));
/** what a PDF is printed from: the page, how it is laid out, and the bytes of every picture and typeface it names */
const sourceOf = (page) => { const h = createHash('sha256').update(page).update('\0' + LAY), named = [...page.matchAll(/(?:src="|url\()((?:docs|cards|vendor)\/[^")]+)/g)].map((m) => posix.normalize(m[1])); for (const f of [...new Set(named)].sort()) { if (!existsSync(path(f))) throw new Error('a paper shows ' + f + ' and it is not there'); h.update(f + '\0').update(read(f)); } return h.digest('hex'); };

const F = await facts(), papers = [whitePaper(F), brochure(F), blueprint(F)].filter((p) => !only || p.file.endsWith(only)).map((p) => ({ file: 'docs/' + p.file, name: p.name, md: md(p), html: html(p) }));
if (!papers.length) { console.log('no paper is called ' + only); process.exit(1); }

if (has('check')) {
  const wrong = [], list = existsSync(path(LIST)) ? JSON.parse(read(LIST)).papers : [];
  for (const p of papers) {
    const e = list.find((x) => x.file === p.file), there = (f) => existsSync(path(f)); if (!e || !there(p.file + '.md') || !there(p.file + '.pdf')) { wrong.push(p.file + ' has not been printed'); continue; }
    if (read(p.file + '.md').toString('utf8') !== p.md) wrong.push(p.file + '.md is not what the records say'); if (e.from !== sourceOf(p.html)) wrong.push(p.file + '.pdf was printed from something else'); if (e.pdf !== sha(read(p.file + '.pdf'))) wrong.push(p.file + '.pdf is not the file that was printed');
  }
  console.log(wrong.length ? 'PAPERS STALE\n  ' + wrong.join('\n  ') + '\n  run node tools/make-docs.mjs' : 'PAPERS OK · ' + papers.map((p) => p.name.toLowerCase() + ' ' + list.find((x) => x.file === p.file).pages + ' pages').join(' · ')); process.exit(wrong.length ? 1 : 0);
}

for (const p of papers) writeFileSync(path(p.file + '.md'), p.md);
if (has('md')) { console.log('wrote ' + papers.map((p) => p.file + '.md').join(', ')); process.exit(0); }
const srv = await serve(), chrome = await openChrome({ width: 1123, height: 794 }), wrong = [], made = []; mkdirSync(path('out/papers'), { recursive: true }); if (shots) mkdirSync(shots, { recursive: true });
for (const p of papers) {
  const f = 'out/papers/' + posix.basename(p.file) + '.html'; writeFileSync(path(f), p.html);
  const page = await chrome.page(srv.url + f, { width: 1123, height: 794 }), laid = JSON.parse(await page.eval(LAY)); wrong.push(...laid.over.map((x) => p.name + ' page ' + x)); const bad = page.log.filter((l) => (l.kind === 'error' || l.kind === 'exception') && !/favicon\.ico/.test(l.text)); wrong.push(...bad.map((l) => p.name + ': ' + l.text));
  if (shots) for (let k = 0; k < laid.pages; k++) { await page.eval(`document.querySelectorAll('.page')[${k}].scrollIntoView()`); await page.shot(join(shots, posix.basename(p.file).replace('kardlings-', '') + '-' + String(k + 1).padStart(2, '0') + '.png')); }
  const starts = JSON.parse(await page.eval(`JSON.stringify([...document.querySelectorAll('.page')].reduce((all, n, k) => { const t = n.querySelector('h2'); if (t && !(t.firstChild.textContent in all)) all[t.firstChild.textContent] = k + 1; return all; }, {}))`));
  await page.pdf(path(p.file + '.pdf'), { generateDocumentOutline: true, generateTaggedPDF: true }); const pdf = read(p.file + '.pdf'); made.push({ file: p.file, name: p.name, pages: laid.pages, bytes: pdf.length, from: sourceOf(p.html), pdf: sha(pdf), starts }); console.log(`${p.name}: ${laid.pages} pages, ${Math.round(pdf.length / 1024)} KB · room left on each (mm): ${laid.room}`); await page.close();
}
await chrome.close(); srv.close();
if (wrong.length) { console.log('NOT PRINTED WELL\n  ' + wrong.join('\n  ')); process.exit(1); }
const old = existsSync(path(LIST)) ? JSON.parse(read(LIST)).papers.filter((x) => !made.some((m) => m.file === x.file)) : [];
writeFileSync(path(LIST), JSON.stringify({ kind: 'kardlings.papers', v: 1, note: 'written by tools/make-docs.mjs: what each PDF was printed from, the PDF itself (SHA-256), and the page each part starts on', papers: [...old, ...made].sort((a, b) => (a.file < b.file ? -1 : 1)) }, null, 1) + '\n');
