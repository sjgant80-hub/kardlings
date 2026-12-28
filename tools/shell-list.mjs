// tools/shell-list.mjs — what the page loads, read from the code itself, so neither list can go stale by hand:
//   index.html, talk.html   every module their script imports, the match's own worker included, named up front, so a real
//                           network fetches them side by side and not one after another
//   sw.js                   every file the game needs to run with the network off, and a version cut from their bytes
//     node tools/shell-list.mjs            write both
//     node tools/shell-list.mjs --check    (CI) refuse a list that is not what the code loads
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { posix, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => readFileSync(join(ROOT, f), 'utf8');

/** every module a script imports, itself first, nearest first; an import that names no file is an error */
export function graph(entry) {
  const seen = new Set(), queue = [entry];
  while (queue.length) {
    const f = queue.shift(); if (seen.has(f)) continue; if (!existsSync(join(ROOT, f))) throw new Error(f + ' is imported and is not there'); seen.add(f);
    for (const m of read(f).matchAll(/(?:^|[;\s}])(?:import|export)\s*(?:[\w*{}\s,$]+?\s*from\s*)?['"](\.[^'"]+)['"]/g)) queue.push(posix.join(posix.dirname(f), m[1]));
  }
  return [...seen];
}

const FONTS = ['hanken-grotesk/files/hanken-grotesk-latin-wght-normal', 'jetbrains-mono/files/jetbrains-mono-latin-wght-normal', 'fraunces/files/fraunces-latin-full-italic'].map((f) => 'vendor/house/fonts/' + f + '.woff2');
const FACTS = ['drop/manifest.json', 'data/vocab.json', 'drop/admission.json'];
const DECODER = JSON.parse(read('drop/manifest.json')).decoder.files;
const KERNELS = readdirSync(join(ROOT, 'src')).filter((f) => f.endsWith('.mjs')).sort().map((f) => 'src/' + f);   // the proof panel reads each one's bytes
// everything a first visit keeps: the pages, the modules, the faces, the drop, two businesses' records
export const CORE = [...new Set(['index.html', 'talk.html', 'game/game.css', 'game/first.js', 'icon.svg', 'manifest.webmanifest', ...['game/main.js', 'game/talk.js', 'game/play.js', 'game/work.js'].flatMap(graph), ...FONTS, ...FACTS,
  'drop/log.json', 'registry/log.json', 'data/prices.lock.json', 'data/witness/receipt.json', 'vendor/sovereign-enterprise/data/basis.json', 'vendor/mint-an-app/catalogue-data.json', 'vendor/mint-an-app/mint-data.json', 'vendor/fall-kit/socket-kards.json', ...KERNELS,
  ...Object.keys(DECODER).map((f) => 'decoder/v1/' + f), 'data/telco-churn.csv', 'data/online_shoppers_intention.csv'])];
// fetched quietly once the game is up; the hospital's 19 MB waits until a raid asks for it
export const LATER = ['data/credit-default.csv', 'data/adult.data', 'data/adult.test', 'data/bank-additional-full.csv'];

const fill = (text, name, put) => { const a = `<!-- ${name}: tools/shell-list.mjs -->`, b = `<!-- /${name} -->`, i = text.indexOf(a), j = text.indexOf(b); if (i < 0 || j < i) throw new Error('no place for the ' + name); return text.slice(0, i + a.length) + '\n' + put + '\n' + text.slice(j); };
const modules = (entry, ...more) => [...new Set([...graph(entry).slice(1), ...more.flatMap(graph)])].map((f) => `<link rel="modulepreload" href="${f}">`);
const font = (f) => `<link rel="preload" as="font" type="font/woff2" href="${f}" crossorigin>`, fact = (f) => `<link rel="preload" as="fetch" href="${f}" crossorigin="anonymous">`;

export function written() {
  const index = fill(read('index.html'), 'load', [...FONTS.map(font), ...modules('game/main.js', 'game/play.js'), ...FACTS.map(fact)].join('\n')), talk = fill(read('talk.html'), 'load', [...FONTS.slice(0, 2).map(font), ...modules('game/talk.js')].join('\n'));
  const h = createHash('sha256'); for (const f of CORE) { h.update(f + '\0'); h.update(f === 'index.html' ? index : f === 'talk.html' ? talk : readFileSync(join(ROOT, f))); }
  const list = (a) => '[\n' + a.map((f) => `  '${f}',`).join('\n') + '\n]';
  const sw = read('sw.js').replace(/const VERSION = '[^']*';/, () => `const VERSION = '${h.digest('hex').slice(0, 12)}';`).replace(/const CORE = \[[^\]]*\];/, () => 'const CORE = ' + list(CORE) + ';').replace(/const LATER = \[[^\]]*\];/, () => 'const LATER = ' + list(LATER) + ';');
  return { 'index.html': index, 'talk.html': talk, 'sw.js': sw };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === join(process.argv[1])) {
  const want = written(), stale = Object.entries(want).filter(([f, t]) => read(f) !== t).map(([f]) => f), missing = [...CORE, ...LATER].filter((f) => !existsSync(join(ROOT, f)));
  if (missing.length) { console.log('named and not there: ' + missing.join(', ')); process.exit(1); }
  if (process.argv.includes('--check')) { console.log(stale.length ? 'not what the code loads: ' + stale.join(', ') + ' (run node tools/shell-list.mjs)' : `the lists are what the code loads · ${graph('game/main.js').length} modules for the game, ${CORE.length} files kept for the network being off`); process.exit(stale.length ? 1 : 0); }
  for (const f of stale) writeFileSync(join(ROOT, f), want[f]); console.log(stale.length ? 'wrote ' + stale.join(', ') : 'nothing to write', '·', CORE.length, 'files kept');
}
