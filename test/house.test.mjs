// house.test.mjs — house.html, Kardlings in plain words, holds to the AI Native house standard and cannot drift: the
// seven-rule ship gate and the reading check (vendored from house-standard, pinned in vendor/SOURCES.json); house.html is
// exactly what tools/build-house.mjs builds from the records; every rule a sealed verdict marks failed is named in a red
// row before any fold; it uses none of the words the game's copy never uses; the game itself gains one link and no more.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import STANDARD from '../vendor/house/standard.mjs';
import { check as plain } from '../vendor/house/plain.mjs';
import { build } from '../tools/build-house.mjs';
import { copyHits } from '../src/copy.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').split('\r\n').join('\n');
const html = read('house.html');
const text = (h) => h.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const beforeFolds = (h) => { let o = h.slice(h.indexOf('<body')); for (;;) { const t = o.replace(/<details\b(?:(?!<details\b)[\s\S])*?<\/details>/g, ' '); if (t === o) return o; o = t; } };

test('house: house.html passes all seven house-standard rules and the reading check', () => {
  const r = STANDARD.check(html), p = plain(html);
  assert.equal(r.pass, true, r.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join('\n'));
  assert.equal(p.pass, true, p.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join('\n'));
});
test('house: house.html is exactly what tools/build-house.mjs builds', () => { assert.equal(html, build()); });
test('house: every rule a sealed verdict marks failed is named before any fold, in a red row marked FAILED', () => {
  const open = beforeFolds(html);
  const failed = [];
  for (const d of readdirSync(new URL('../data/', import.meta.url)).filter((n) => /^organ-\d+$/.test(n))) {
    const v = JSON.parse(read(`data/${d}/verdict.json`));
    for (const x of v.verdicts) if (!x.pass) failed.push(d.slice(6) + '·' + x.id);
  }
  assert.ok(failed.length > 0, 'the records have failed rules, so this test must see them');
  for (const key of failed) {
    const at = open.indexOf(`data-rule="${key}"`);
    assert.ok(at > 0, key + ' is not in view');
    const row = open.slice(open.lastIndexOf('<div', at), open.indexOf('</div></div>', at));
    assert.ok(row.startsWith('<div class="srow red"') && row.includes('<span class="tag rd">FAILED</span>'), key + ' is not a red FAILED row');
  }
});
test('house: the page uses none of the words the game\u2019s copy never uses, and never says breed', () => {
  assert.deepEqual(copyHits(text(html)).map((h) => h.word), []);
  assert.doesNotMatch(text(html), /\bbreed/i);
});
test('house: the credit line, the supplier, support and the name Kar are on the page, and it links to the game', () => {
  const t = text(html);
  for (const s of ['Powered by the Konomi architecture, created by Thomas Frumkin.', 'AI Native Solutions', 'Built by Kar', 'Support is agreed per deployment']) assert.ok(t.includes(s), s);
  assert.match(html, /<a class="door" href="index\.html">Play the game<\/a>/);
  assert.match(read('index.html'), /<a href="house\.html">Kardlings in plain words: what it is, what it proves, and what failed<\/a>/);
});
