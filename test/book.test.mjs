// book.test.mjs — an Excel file read as the table in it: words, numbers, yes and no, days as days, empty cells in place,
// the heading found under a title; and a file that is no workbook, or that lies about itself, refused in words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { TOP, EPOCH, DAYS, showsDay, columnOf, headingAt, bookOf } from '../src/book.mjs';
import { readSheet } from '../src/sheet.mjs';
import { crc32 } from '../vendor/seed-laptop/src/parse/zip.mjs';

const u = (n, w) => Buffer.from(Array.from({ length: w }, (_, k) => (n >>> (8 * k)) & 255));
/** a zip archive holding these parts, as Excel writes one */
function zip(parts, { lie = 0 } = {}) {
  const files = [], dir = []; let at = 0;
  for (const [name, text] of Object.entries(parts)) {
    const raw = Buffer.from(text), z = deflateRawSync(raw), n = Buffer.from(name), head = Buffer.concat([u(20, 2), u(0x800, 2), u(8, 2), u(0, 4), u(crc32(new Uint8Array(raw)), 4), u(z.length, 4), u(raw.length + lie, 4), u(n.length, 2), u(0, 2)]);
    files.push(u(0x04034b50, 4), head, n, z); dir.push(u(0x02014b50, 4), u(20, 2), head, u(0, 2), u(0, 4), u(0, 4), u(at, 4), n); at += 30 + n.length + z.length;
  }
  const cd = Buffer.concat(dir), k = Object.keys(parts).length; return new Uint8Array(Buffer.concat([...files, cd, u(0x06054b50, 4), u(0, 4), u(k, 2), u(k, 2), u(cd.length, 4), u(at, 4), u(0, 2)]));
}
const REL = (...targets) => '<Relationships>' + targets.map((t, k) => '<Relationship Id="rId' + (k + 1) + '" Target="' + t + '"/>').join('') + '</Relationships>', BOOK = (...names) => '<workbook xmlns:r="x"><sheets>' + names.map((n, k) => '<sheet name="' + n + '" r:id="rId' + (k + 1) + '"/>').join('') + '</sheets></workbook>';
const SHEET = (...rows) => '<worksheet><sheetData>' + rows.map((r) => '<row>' + r + '</row>').join('') + '</sheetData></worksheet>', S = (ref, k) => '<c r="' + ref + '" t="s"><v>' + k + '</v></c>', N = (ref, v, s) => '<c r="' + ref + '"' + (s ? ' s="' + s + '"' : '') + '><v>' + v + '</v></c>';
const WORDS = '<sst><si><t>Name</t></si><si><r><t>Joined</t></r><r><t> on</t></r><rPh><t>x</t></rPh></si><si><t>Left</t></si><si><t>Ann, "A"</t></si><si><t>Bo &amp; co</t></si><si><t>Report</t></si></sst>';
const STYLES = '<styleSheet><numFmts><numFmt numFmtId="170" formatCode="[Red]&quot;day&quot; 0.00"/><numFmt numFmtId="171" formatCode="dd/mm/yyyy"/></numFmts><cellStyleXfs><xf numFmtId="14"/></cellStyleXfs><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="170"/><xf numFmtId="171"/></cellXfs></styleSheet>';
const parts = (over = {}) => ({ '[Content_Types].xml': '<Types/>', 'xl/workbook.xml': BOOK('Customers'), 'xl/_rels/workbook.xml.rels': REL('worksheets/sheet1.xml'), 'xl/sharedStrings.xml': WORDS, 'xl/styles.xml': STYLES,
  'xl/worksheets/sheet1.xml': SHEET(S('A1', 5), '', S('A3', 0) + S('B3', 1) + '<c r="C3" t="inlineStr"><is><t>Spend</t></is></c>' + S('D3', 2), S('A4', 3) + N('B4', 46023.75, 1) + N('C4', 12.5, 2) + '<c r="D4" t="b"><v>1</v></c>', S('A5', 4) + N('B5', 25569, 3) + '<c r="D5" t="b"><v>0</v></c>', '<c r="A6" t="str"><v>Cy</v></c><c r="C6" t="e"><v>#N/A</v></c><c r="D6"/><c r="F6"><v>9</v></c>'), ...over });
const open = (over) => bookOf(zip(parts(over)));

test('a workbook opens as the table in it: the title above it left out, days as days, gaps where the gaps are', async () => {
  const b = await open(); assert.equal(b.ok, true, b.why); assert.equal(b.sheet, 'Customers');
  assert.deepEqual(b.text.split('\n'), ['Name,Joined on,Spend,Left', '"Ann, ""A""",2026-01-01,12.5,yes', 'Bo & co,1970-01-01,,no', 'Cy,,,']);
  const s = readSheet(b.text); assert.equal(s.ok, true); assert.deepEqual(s.head, ['Name', 'Joined on', 'Spend', 'Left']); assert.equal(s.rows[0][0], 'Ann, "A"');
});

test('the first sheet with a table in it is the one read, whichever way its path is written', async () => {
  const two = { 'xl/workbook.xml': BOOK('Notes', 'Data'), 'xl/_rels/workbook.xml.rels': REL('/xl/worksheets/sheet1.xml', 'worksheets/sheet2.xml'), 'xl/worksheets/sheet1.xml': SHEET(S('A1', 5)), 'xl/worksheets/sheet2.xml': SHEET(S('A1', 0) + S('B1', 1), N('A2', 1) + N('B2', 2)) };
  const b = await open(two); assert.deepEqual([b.ok, b.sheet, b.text], [true, 'Data', 'Name,Joined on\n1,2']); assert.equal((await open({ ...two, 'xl/worksheets/sheet1.xml': two['xl/worksheets/sheet2.xml'] })).sheet, 'Notes');
  for (const rows of [[S('A1', 0) + S('B1', 1)], [S('A1', 0), S('A2', 1), S('A3', 2)], ['']]) assert.equal((await open({ 'xl/worksheets/sheet1.xml': SHEET(...rows) })).why, 'no sheet in this workbook holds a heading with rows under it');
  assert.equal((await open({ 'xl/_rels/workbook.xml.rels': REL('worksheets/gone.xml') })).why, 'no sheet in this workbook holds a heading with rows under it');
});

test('a workbook that keeps no shared words and no styles still opens', async () => {
  const p = parts({ 'xl/worksheets/sheet1.xml': SHEET(N('A1', 1) + N('B1', 2), N('A2', 3, 1) + N('B2', 4)) }); delete p['xl/sharedStrings.xml']; delete p['xl/styles.xml'];
  assert.equal((await bookOf(zip(p))).text, '1,2\n3,4'); assert.equal((await bookOf(zip({ ...p, 'xl/worksheets/sheet1.xml': SHEET(S('A1', 0) + N('B1', 2) + N('C1', 3), N('A2', 3) + N('B2', 4)) }))).text, ',2,3\n3,4,');
});

test('the heading is the first row with two cells or more that is at least half as full as the fullest near it', () => {
  assert.equal(headingAt([['Report'], ['a', 'b', 'c', 'd'], ['1', '2', '3', '4']]), 1); assert.equal(headingAt([['by', 'me'], ['a', 'b', 'c', 'd', 'e'], ['1', '2', '3', '4', '5']]), 1); assert.equal(headingAt([['a', 'b'], ['1', '2', '3', '4']]), 0);
  assert.equal(headingAt([['a'], ['1']]), -1); assert.equal(headingAt([['a', ' '], ['1', '2']]), 1); assert.equal(headingAt([]), -1);
  const late = [...Array.from({ length: TOP - 1 }, () => ['x']), ['a', 'b'], ['1', '2']]; assert.equal(headingAt(late), TOP - 1); assert.equal(headingAt([['x'], ...late]), -1);
});

test('a number shows a day when its format does: Excel’s own by number, any other by what its code says', () => {
  for (const id of DAYS) assert.equal(showsDay(id, undefined), true); for (const id of [0, 1, 2, 9, 13, 18, 21, 23, 45, 47, 49, 59]) assert.equal(showsDay(id, undefined), false);
  assert.equal(showsDay(170, 'yyyy-mm-dd'), true); assert.equal(showsDay(170, 'D MMM'), true); assert.equal(showsDay(170, '#,##0.00'), false); assert.equal(showsDay(170, '0 \x22days\x22'), false); assert.equal(showsDay(170, '[Yellow]0'), false); assert.equal(showsDay(170, '0\\d'), false); assert.equal(EPOCH, 25569);
});

test('a cell stands in the column its letters name', () => { assert.deepEqual(['A1', 'B2', 'Z9', 'AA1', 'AB12', 'BA3', 'AAA1'].map(columnOf), [0, 1, 25, 26, 27, 52, 702]); });

test('a file that is no workbook, or that lies about itself, is refused in words and never thrown', async () => {
  for (const bad of [null, undefined, 4, 'x', {}, new Uint8Array(4), new Uint8Array(500), new TextEncoder().encode('a,b\n1,2\n'.repeat(9))]) assert.equal((await bookOf(bad)).why, 'this is not an Excel workbook that opens: save it as .xlsx without a password, or as CSV');
  assert.equal((await bookOf(zip(parts(), { lie: 1 }))).why, 'this workbook could not be read'); assert.equal((await open({ 'xl/workbook.xml': '<!DOCTYPE x><a/>' })).why, 'this workbook could not be read'); assert.equal((await open({ 'xl/worksheets/sheet1.xml': '<worksheet>' })).why, 'this workbook could not be read');
  assert.equal((await open({ 'xl/worksheets/sheet1.xml': SHEET('<c r="12"><v>1</v></c>', N('A2', 1)) })).why, 'this workbook could not be read'); assert.equal((await bookOf(zip({ 'readme.txt': 'hello' }))).why, 'no sheet in this workbook holds a heading with rows under it');
});
